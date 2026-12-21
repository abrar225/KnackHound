"""Disjoint follow-up sample from the same Apache-2.0 OpenAssistant source."""
from pathlib import Path
import sys
import json

base = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(base))
import sample as original

extra = {
    'research': r'research|evidence|scientific|studies|sources|references|journal articles?|bibliography',
    'writing': r'letters?|message to|write a short|proof read|improve my writing|rewrite',
    'meals': r'recipes?|cook(?:ing)?|ingredients?|snacks?|vegetarian|vegan',
    'fitness': r'cardio|muscles?|gym|strength training|exercising|training|marathon|jogging|running|stretching|push.ups?',
    'developer': r'python|javascript|programming|reactjs|sql|docker|git',
    'design': r'design|logo|typography|color palette|html|ux|websites?',
    'study': r'learn|teach|lessons?|studying|study for|tutor',
    'office': r'business|company|manager|project management|workplace|meeting|career|job interview|salary|hiring'
}

if __name__ == '__main__':
    archive, output = sys.argv[1:]
    prior = original.sample(archive)
    assert set(x['id'] for x in prior) == set(json.loads((base / 'labels.json').read_text()))
    pools = {k: v+'|'+extra[k] for k,v in original.STRATA.items()}
    panel = original.sample(archive, strata=pools, exclude=prior, seed='knackhound-round3-', count_per_group=10)
    Path(output).write_text(json.dumps(panel, indent=2, ensure_ascii=False)+'\n')
