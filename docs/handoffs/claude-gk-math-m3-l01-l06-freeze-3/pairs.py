"""Chad's #3611 wordless rules on the which-equation pools: python3 pairs.py candidate"""
import json, re, sys, glob
for f in sorted(glob.glob(sys.argv[1] + '/content/lessons/grade-k/math/m3-l0[16]/v1/lesson.json')):
    base = f.rsplit('/', 1)[0]
    key = json.load(open(base + '/key.json'))
    def find(o, id):
        if isinstance(o, dict):
            if id in o and isinstance(o[id], dict) and 'answer' in o[id]: return o[id]['answer']
            for v in o.values():
                r = find(v, id)
                if r: return r
        elif isinstance(o, list):
            for v in o:
                r = find(v, id)
                if r: return r
    def walk(o, out):
        if isinstance(o, dict):
            if re.fullmatch(r'c-(match|eq)-\d', str(o.get('id', ''))) and 'prompt' in o: out.append(o)
            for v in o.values(): walk(v, out)
        elif isinstance(o, list):
            for v in o: walk(v, out)
        return out
    items = walk(json.load(open(f)), [])
    def answer(o): return find(key, o['id'])
    hits = {'copyTwoElseMinus': 0, 'copyTwoElsePlus': 0, 'copyAndVote': 0, 'inverse-pair': 0}
    for o in items:
        nums = re.findall(r'\d+', o['prompt'])[:2]
        opts = [(x['id'], x['label']) for x in o['data']['options']]
        copy = [(i, t) for i, t in opts if re.findall(r'\d+', t)[:2] == nums]
        right = answer(o)
        for name, sign in (('copyTwoElseMinus', '-'), ('copyTwoElsePlus', '+')):
            pick = next((i for i, t in copy if sign in t), copy[0][0] if copy else opts[0][0])
            hits[name] += pick == right
        signs = [('+' if '+' in t else '-') for _, t in opts]
        vote = max('+-', key=signs.count)
        pick = next((i for i, t in copy if vote in t), opts[0][0])
        hits['copyAndVote'] += pick == right
        # earlier inverse rule: choose the choice whose partner fact (same three numbers, other sign) is also offered
        def trip(t): return tuple(sorted(re.findall(r'\d+', t)))
        partner = [i for i, t in opts if sum(trip(u) == trip(t) for _, u in opts) > 1]
        hits['inverse-pair'] += (partner[0] if partner else opts[0][0]) == right
    print(base.split('/')[-2], len(items), 'items', hits)
