import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "../motion-playbook-source/node_modules/playwright-core/index.mjs";
import replay from "../../bench/claude-replay.cjs";

const origin = process.env.KNACKHOUND_TEST_ORIGIN;
if (!origin) throw new Error("Set KNACKHOUND_TEST_ORIGIN to the running production build URL.");

test("the board uses one lookup, honors the external search switch and expands on demand", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(10000);
    const calls = [], errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      const url = new URL(request.url());
      if (request.method() === "POST" && url.pathname === "/api/kit") {
        calls.push({ format: url.searchParams.get("format"), body: request.postDataJSON() });
      }
    });
    await page.goto(origin + "/mcp", { waitUntil: "networkidle" });
    await page.getByRole("checkbox", { name: /Search trusted sites/ }).uncheck();
    await page.getByRole("textbox", { name: /Describe your task/ }).fill(replay.request.task);
    await page.getByRole("button", { name: "Find my kit" }).click();
    const expand = page.getByRole("button", { name: "Show all stages and details" });
    await expand.waitFor();
    await page.getByText(/Move a card by keyboard.*focus.*reduced motion/).first().waitFor();
    assert.deepEqual(calls, [{ format: "card", body: { task: replay.request.task, upstream: false } }]);
    await expand.click();
    await expand.waitFor({ state: "detached" });
    assert.deepEqual(calls.map(c => c.format), ["card", "detail"]);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
