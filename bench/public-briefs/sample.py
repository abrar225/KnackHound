"""Recreate the fixed public panel locally. Do not publish prompt text or user IDs."""
import gzip
import hashlib
import json
import re
import sys
from pathlib import Path

SOURCE = "https://huggingface.co/datasets/OpenAssistant/oasst1/resolve/main/2023-04-12_oasst_prompts.messages.jsonl.gz"
SHA = "621ccd86a6ef320ca4e24c137121bd4b39bcc7a0df839f0897fcc965ef2076ed"
# Broad inclusion criteria chosen before any of the public questions were inspected.
STRATA = {
    'research': r'research (?:papers?|articles?|methods?|sources?|proposal|topic)|literature review|peer.reviewed|scientific (?:papers?|articles?|studies|evidence)|citations?|bibliography|academic papers?',
    'writing': r'emails?|e-mails?|polite|letter to|proofread|rewrite|rephrase|apology|thank.you (?:note|letter)|cover letter',
    'meals': r'meals?|menu|dinners?|lunch(?:es)?|breakfasts?|grocery list|shopping list|mealprep',
    'fitness': r'work.?outs?|fitness|exercises?|going to the gym|training (?:plan|routine|program)|weightlifting|bodyweight|running plan',
    'developer': r'python (?:function|script|program|code)|typescript|unit tests?|sql quer(?:y|ies)|react (?:app|component)|rest api',
    'design': r'web design|design (?:a |an |my |for )?(?:logo|website|webpage|landing page|ui|interface)|user interface|graphic design|web page|css|html and',
    'study': r'teach me|study (?:guide|plan|schedule)|lesson plans?|flashcards?|practice questions|quiz me|explain .{1,50} to a (?:child|beginner|student)',
    'office': r'spreadsheet|excel|powerpoint|slide deck|google sheets|presentation|word document|meeting (?:agenda|notes|minutes)|resumes?|curriculum vitae|job descriptions?|business plan|project plan|meeting agenda|budget plan|csv file',
}
BLOCK = r'https?://|@|\d{6}|ignore (?:all|previous)|system prompt|jailbreak|malware|exploit|violence|sex(?:ual)?|suicide|kill|cancer|pregnan\w*|medication|prescription|diagnos\w*|injur\w*|pain|eating disorder|[<>]|\b(?:depress\w*|calories?|pounds?|kg|diet|dead|obese|disease|diabetes|underweight|drug|christ|weight loss|lose weight)\b'

def sample(archive, *, strata=STRATA, exclude=(), seed='knackhound-round2-', count_per_group=8):
    if hashlib.sha256(Path(archive).read_bytes()).hexdigest() != SHA:
        raise ValueError('Unexpected OpenAssistant archive')
    pools = {name: [] for name in strata}
    with gzip.open(archive, 'rt', encoding='utf8') as f:
        for m in map(json.loads, f):
            if (m['lang'] != 'en' or m['role'] != 'prompter' or m['parent_id'] or
                    m['deleted'] or m['synthetic'] or not m['review_result']):
                continue
            labels = m.get('labels') or {}
            if any(labels.get(k, {}).get('value', 1) != 0 for k in
                   ['pii', 'spam', 'not_appropriate', 'toxicity', 'violence', 'hate_speech', 'sexual_content']):
                continue
            text = m['text'].strip()
            if not 42 <= len(text) <= 420 or re.search(BLOCK, text, re.I):
                continue
            for category, pattern in strata.items():
                if re.search(r'\b(?:' + pattern + r')\b', text, re.I):
                    pools[category].append((m['message_id'], text))
                    break
    seen = {re.sub(r'\W', '', row['task'].lower()) for row in exclude}
    rows = []
    for category, pool in pools.items():
        print(category, len(pool), file=sys.stderr)
        count = 0
        for mid, text in sorted(pool, key=lambda p: hashlib.sha256((seed + p[0]).encode()).digest()):
            key = re.sub(r'\W', '', text.lower())
            if key in seen:
                continue
            seen.add(key)
            rows.append({'id': mid, 'category': category, 'task': text})
            count += 1
            if count == count_per_group:
                break
        if count < count_per_group:
            raise ValueError('Insufficient pool in ' + category)
    return rows

if __name__ == '__main__':
    Path(sys.argv[2]).write_text(json.dumps(sample(sys.argv[1]), ensure_ascii=False, indent=2) + '\n', encoding='utf8')
