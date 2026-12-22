'use strict';

// Accept complete, explicit label calculations only. Never infer a food's weight,
// preparation, nutrient density or serving count from an ingredient name.
const row = /^(\d{1,6}(?:\.\d{1,4})?)\s*g\s+(?:at|with|@)\s*(\d{1,4}(?:\.\d{1,4})?)\s*(kcal|calories|g\s+(?:protein|fat|carbs|fiber|fibre))\s*(?:per|\/)\s*([1-9]\d{0,3})\s*g$/;
const macro = /^(\d{1,5}(?:\.\d{1,4})?)\s*g\s+(protein|fat|carbs|carbohydrates)$/;
function display(x) {
  return x > 0 && x < 0.01 ? '<0.01' : String(Math.round((x + Number.EPSILON) * 100) / 100);
}

function calculate(task) {
  const text = task.trim().toLowerCase().replace(/[?.!]$/, '').trim()
    .replace(/\s+/g, ' ').replace(/\bgrams?\b/g, 'g').replace(/\bfibre\b/g, 'fiber');
  const request = text.match(/^(?:(?:please |can you )?(?:calculate|estimate|compute) (?:the )?|what (?:are|is) the |how (?:many|much) )?(?:total )?(calories|kcal|energy|protein|fat|carbs|fiber|nutrition) (?:(?:are|is) )?(?:in|from|for|of) /);
  const answer = text.slice(request?.[0].length || 0).match(/^(.*?)(?:,? (?:split into |makes |for )?([1-9]\d{0,3}) servings?)?$/);
  if (!answer) return;
  const portions = Number(answer[2] || 1);
  const parts = answer[1].split(/\s*(?:, and |,|\+| and |;)\s*/);
  if (!parts.length || parts.length > 32) return;

  const entries = parts.map(part => part.match(row));
  let total = 0, unit, formula;
  if (entries.every(Boolean)) {
    for (const [,grams, value, raw, basis] of entries) {
      const key = raw.replace('calories', 'kcal');
      if ((unit && key !== unit) || +grams === 0 || +value > +basis * (key === 'kcal' ? 9 : 1)) return;
      unit = key;
      total += +grams * +value / +basis;
    }
    formula = 'Sum grams × label value ÷ label grams.';
  } else {
    const macros = new Map();
    for (const part of parts) {
      const m = part.match(macro);
      if (!m) return;
      macros.set(m[2].replace('carbohydrates','carbs'), Number(m[1]));
    }
    if (parts.length !== 3 || macros.size !== 3) return;
    unit = 'kcal';
    total = 4 * (macros.get('protein') + macros.get('carbs')) + 9 * macros.get('fat');
    formula = 'Estimate from grams using 4 × (protein + carbs) + 9 × fat. Label values may differ.';
  }
  const target = request?.[1];
  if (target && target !== 'nutrition' && unit !== (/^(?:calories|kcal|energy)$/.test(target) ? 'kcal' : 'g ' + target)) return;
  const each = portions > 1 ? ', ' + display(total / portions) + ' ' + unit + ' per serving (' + portions + ' equal servings)' : '';
  return display(total) + ' ' + unit + ' total' + each + '. ' + formula;
}
// One label, one basis. Reject competing amounts instead of completing a
// partial recipe. Keep stated energy distinct from the 4/4/9 approximation.
function labelEnergy(task) {
  const text = task.toLowerCase().replace(/\bgrams?\b/g, 'g').replace(/\s+/g, ' ');
  if (!/\b(?:label|nutrition(?:al)? (?:facts|information)|package|packet)\b/.test(text) ||
      !/(?:calories|kcal)\b/.test(text) ||
      /\d,\d|[+×]|[-−]\s*\d|\d\s*[%/]|(?:^|\s)\.\d|\b(?:plus|twice|times|half|each|additional|extra|servings|cups?|ounces?|oz|kg|ml|net carbs|alcohol|sugar alcohols?|saturated|unsaturated|per serving)\b/.test(text.replace(/\b(carbs?|carbohydrates?|proteins?|fat|energy|iron|calcium|cholesterol) - (?=\d)/g, '$1 '))) return;
  const bases = [...text.matchAll(/\bper (\d{1,4}(?:\.\d+)?)\s*g\b/g)];
  if (bases.length !== 1 || !+bases[0][1]) return;
  const basis = +bases[0][1];
  const rest = text.replace(bases[0][0], ' ');
  const energy = [...rest.matchAll(/\b(\d{1,5}(?:\.\d+)?)\s*(?:kcal|calories)\b/g)];
  if (energy.length > 1 || +energy[0]?.[1] > 9 * basis) return;
  const grams = [...rest.matchAll(/\b(\d+(?:\.\d+)?)\s*g\b/g)];
  const portion = rest.match(/\b(?:i (?:ate|used|had|eat|weighed)|(?:my )?portion (?:is|was)) (\d{1,6}(?:\.\d+)?)\s*g\b(?! (?:and|with|of|or)\b)/);
  if (portion && grams.length === 1 && energy.length && +portion[1] > 0 &&
      !/\b(?:protein|fat|carbs?|carbohydrates?)\b/.test(rest)) {
    return display(+portion[1] * +energy[0][1] / basis) + ' kcal for ' + portion[1] + ' g at ' + energy[0][1] + ' kcal per ' + basis + ' g.';
  }
  if (grams.length !== 3 || /\b(?:ate|used|eat|portion|serving|bag|whole pack)\b/.test(rest)) return;
  const amounts = [];
  // Consume each field only once so one weight cannot fill two adjacent fields.
  const fields = /\b(?:(carbohydrates?|carbs?|proteins?|fat)(?:\s*[:=]| -)?\s*(\d{1,4}(?:\.\d+)?)\s*g|(\d{1,4}(?:\.\d+)?)\s*g (?:of )?(carbohydrates?|carbs?|proteins?|fat))\b/g;
  for (const [, before, left, right, after] of rest.matchAll(fields)) {
    const key = (before || after)[0];
    const index = { c: 0, p: 1, f: 2 }[key];
    if (amounts[index] !== undefined) return;
    amounts[index] = Number(left ?? right);
  }
  const [carbs, protein, fat] = amounts;
  if (![carbs, protein, fat].every(Number.isFinite) || carbs + protein + fat > basis) return;
  const estimate = display(4 * (carbs + protein) + 9 * fat);
  return 'Per ' + basis + ' g of food, 4 × (' + carbs + ' g carbs + ' + protein + ' g protein) + 9 × ' + fat +
    ' g fat ≈ ' + estimate + ' kcal.' + (energy.length ? ' Use the declared ' + energy[0][1] + ' kcal for tracking.' : '');
}
module.exports = { calculate, labelEnergy };
