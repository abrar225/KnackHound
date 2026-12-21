"""Sample a disjoint English panel from the pinned OASST1 archive."""
from pathlib import Path
import sys
import json

base = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(base))
import sample as original

groups = {
    'research': r'research|evidence|academic|scientific|papers?|studies|cite|references|citations?|peer.reviewed|sources',
    'writing': r'e-?mails?|letters?|rewrite|rephrase|proofread|edit (?:this|the)|write a (?:short |brief )?(?:message|note|apology|paragraph)|thank.you',
    'meals': r'recipes?|cook|cooking|meals?|grocery list|shopping list|ingredients?|vegetarian|vegan|dinners?|breakfast|lunch|snacks?|food prep',
    'fitness': r'work.?outs?|exercises?|physical activity|athletic|athletes?|fitness|gym|weightlifting|bodybuilding|bodyweight|strength training|marathon|cardio|push.ups?|jogging|stretching|pull.ups?|muscles?|cycling|bike rides?|sports?|yoga|swimming|endurance|running (?:faster|a|for|every)|run a|squats?|sit.ups?|bench press|hiking|physical training|athletics',
    'developer': r'python|programming|typescript|sql|javascript|java|docker|reactjs|code|django|postgresql',
    'design': r'web design|graphic design|design (?:a|an|my)|website|logo|css|html|typography|ux|user interface|color palette',
    'study': r'learn|studying|study for|teach|lessons?|explain to a|quiz me|tutor',
    'office': r'excel|csv|spreadsheets?|presentations?|slides?|business plan|interview|job description|resume|hiring|workplace|meeting|salary|job application|career'
}
if __name__ == '__main__':
    archive, main, focus, output = sys.argv[1:]
    exclude = original.sample(archive)
    for filename, labels in [(main,'round3'),(focus,'round3/focused')]:
        previous = json.loads(Path(filename).read_text())
        assert {r['id'] for r in previous} == set(json.loads((base/labels/'labels.json').read_text()))
        exclude.extend(previous)
    rows = original.sample(archive, strata=groups, exclude=exclude, count_per_group=8, seed='knackhound-round4-')
    Path(output).write_text(json.dumps(rows, ensure_ascii=False, indent=2)+'\n')
