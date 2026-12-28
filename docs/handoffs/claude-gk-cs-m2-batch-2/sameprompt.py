"""Lists any worksheet question whose prompt text is also the prompt of a check question or another worksheet question.
The checker's duplicate rule also looks at the order of the choices; this looks at the prompt alone, which is stricter.
python3 sameprompt.py <candidate root>"""
import json, glob, sys
bad = 0
for f in sorted(glob.glob(sys.argv[1] + '/content/lessons/grade-k/computer-science/*/v1/lesson.json')):
    seen = {}
    def walk(o):
        if isinstance(o, dict):
            if 'id' in o and 'prompt' in o and isinstance(o.get('data'), dict):
                seen.setdefault(' '.join(o['prompt'].lower().split()), []).append(o['id'])
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    walk(json.load(open(f)))
    for p, ids in seen.items():
        if len(ids) > 1:
            bad += 1; print(f.split('/')[-3], ids, '|', p[:70])
print('same prompts:', bad)
