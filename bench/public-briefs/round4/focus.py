"""Add topic-specific requests disjoint from all sampled panels, before scoring."""
import json
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import sample as original

strata = {
    'research': r'(?:papers?|academic|literature review|research|evidence|references|citations?|scientific studies|peer.reviewed)',
    'meals': r'(?:recipes?|meal[s]?|dinner|lunch|breakfast|cook|cooking|vegetarian|vegan|snacks?|ingredients?)',
    'fitness': r'(?:work.?outs?|exercise[s]?|fitness|gym|endurance|yoga|running|push.ups?|muscle[s]?|stretching|cycling|athletic|hiking|swimming|marathon|run faster|jogging|cardio|strength training)',
}
if __name__ == '__main__':
    archive, main, focus, panel, output = sys.argv[1:]
    exclude = original.sample(archive)
    for source in [main, focus, panel]:
        exclude.extend(json.loads(Path(source).read_text()))
    rows = original.sample(archive, strata=strata, exclude=exclude, count_per_group=12, seed='knackhound-round4-focus-')
    # Manual topic screen before running either arm. Most 'running' hits were software.
    movement = original.sample(archive, strata={'fitness': r'work.?outs?|exercise[s]?|fitness|gym|endurance|yoga|push.ups?|muscle[s]?|stretching|cycling|athletic|hiking|swimming|marathon|run faster|jogging|cardio|strength training|bodybuilding|biceps?|lifting|sprint|physically fit|train for|stamina|walks every|walk every|physical activity|healthy habits|stay fit|physical health|out of shape|get in shape|physically active|running shoes|playing sports|deadlift|bench press|strengthen|flexibility|physical training|in good shape|athletes?|burn fat'}, exclude=exclude+rows,
                               count_per_group=3, seed='knackhound-movement-')
    rows = [rows[i] for i in [0,1,2,3,4,9,11,12,14,16,19,20,21,22,23,29]] + [movement[0]]
    Path(output).write_text(json.dumps(rows, ensure_ascii=False, indent=2)+'\n')
