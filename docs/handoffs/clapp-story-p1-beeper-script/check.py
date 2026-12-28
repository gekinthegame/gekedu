# Checks the story limits, the sums, and that no question or number set comes from the lesson's own questions.
import json,re,sys,os
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.join(here,'../../..')
s=json.load(open(here+'/script.json')); L=json.load(open(root+'/content/lessons/grade-2/math/m2-l04/v2/lesson.json'))
words=lambda t:len(re.findall(r"[A-Za-z0-9][A-Za-z0-9'-]*",t)); bad=[]; tot=0; main=0
for c in s['scenes']:
    h=c.get('hint'); n=words(c['spokenText']); m=words(h['spokenText']) if h else 0; tot+=n+m; main+=n
    print(c['id'],n,'words, hint',m,'| about',round(n/2.2),'s, hint',round(m/2.2),'s')
    if n+m>40: bad.append(c['id']+' over 40 with its hint')
    for x in [c]+([h] if h else []):
        if words(x['spokenText'])>40: bad.append(x['id']+' over 40')
        if not(x['script'] and x['alt'] and x['picture']): bad.append(x['id']+' missing text')
        if re.search(r'\d',x['spokenText']): bad.append(x['id']+' digit in speech')
    if 'two-step' in c['script'].lower() and c['id']!='scene-4': bad.append('named early')
    if c['id']!='scene-4' and 'answer' in c['action']:
        a=str(c['action']['answer'])
        for x in (c,h):
            if a in x['script']: bad.append(x['id']+' gives answer')
print('spoken with both hints',tot,'| without hints',main)
if tot>250: bad.append('over 250')
ev=lambda a,o,b:a+b if o=='+' else a-b
for c in s['scenes']:
    if 'step' in c['action'] and ev(*c['action']['step'])!=c['action']['answer']: bad.append(c['id'])
new=[s['gate_test']['before_the_story']]+s['gate_test']['two_days_later']
sets=[]
for f in L['families']:
    for r in f['rows']: sets.append((f"{f['id']}/{r['id']}",[v for v in r['values'].values() if isinstance(v,int)]))
for q in L['questions']: sets.append((q['id'],[int(x) for x in re.findall(r'\d+',q['prompt'])]))
story=('story',[46,37,20])
for q in new:
    for a,o,b,r in q['steps']:
        if ev(a,o,b)!=r or not 0<=r<=100: bad.append(q['id']+' sum')
    if q['steps'][0][3]!=q['steps'][1][0]: bad.append(q['id']+' chain')
for name,nums in [(q['id'],[q['steps'][0][0],q['steps'][0][2],q['steps'][1][2]]) for q in new]+[story]:
    for i,v in sets+([story] if name!='story' else []):
        if len(set(nums)&set(v))>=2: bad.append(f'{name} shares two numbers with {i}: {nums} {v}')
for t in [x['script'] for x in s['scenes']]+[q['text'] for q in new]:
    if re.search(r'MA\.|unknown|equation|bar model|decompose|regroup|addend',t,re.I): bad.append('adult word: '+t)
print('compared with',len(sets),'lesson questions'); print('PROBLEMS',bad) if bad else print('no problems'); sys.exit(bool(bad))
