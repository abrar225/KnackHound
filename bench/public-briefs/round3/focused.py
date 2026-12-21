"""Secondary audit of underserved categories after observing keyword contamination.
No build output was inspected before choosing these strata. Keep separate from main.
"""
from pathlib import Path
import json
import sys
base = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(base))
import sample as original

strata = {
    'research': r'(?:sources|evidence|studies|scientific|research papers?|references|academic|journal articles?|citations?)',
    'writing': r'emails?|e-mails?|rewrite|rephrase|proofread|apology|letter to|write (?:a |an )?(?:message|letter|note)',
    'meals': r'recipes?|cook|cooking|meal|meals|dinners?|lunch|breakfast|ingredients|vegetarian|vegan',
    'fitness': r'work.?outs?|exercises?|exercising|fitness|gym|strength training|push.ups?|cardio|marathon|jogging|weightlifting|bodyweight',
}
if __name__ == '__main__':
    archive, first, output = sys.argv[1:]
    exclude = original.sample(archive) + json.loads(Path(first).read_text())
    rows = original.sample(archive, strata=strata, exclude=exclude, seed='knackhound-audit3-', count_per_group=6)
    Path(output).write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
