import json,os
h=os.path.dirname(os.path.abspath(__file__)); s=json.load(open(h+'/script.json')); g=s['gate_test']
o=["# Beeper's Gear Dispatch: story script",'','**Script approved by the owner on December 28, 2026. The voice is not chosen yet.**','',f"Skill: {s['skill']}",'']
for i,c in enumerate(s['scenes'],1):
    a=c['action']; o+=[f'## Scene {i}','',f"**Beeper says:** {c['script']}",'',f"**We see:** {c['picture']}",'',f"**The child:** {a['label']}"+(f" (answer {a['answer']})" if 'answer' in a else ''),'',f"**Alt text:** {c['alt']}",'']
    if 'hint' in c: x=c['hint']; o+=[f"**After a miss, Beeper says:** {x['script']}",'',f"**We see:** {x['picture']}",'',f"**Alt text:** {x['alt']}",'']
o+=['## After a second miss','',s['second_miss'],'','## The test problems (for the grown-up)','','A grown-up may read each problem aloud as often as the child wants. Paper and pencil are fine. Give no hints, and do not call them two-step problems.','','**Before the story (suggested):** '+g['before_the_story']['text'],'']
f=lambda q:'; '.join(f'{a} {b} {c} = {d}' for a,b,c,d in q['steps'])
o+=[f"Answer: {f(g['before_the_story'])}",'','**Two days later:**','']
for i,q in enumerate(g['two_days_later'],1): o+=[f"{i}. {q['text']} Answer: {f(q)}"]
o+=['','The gate is 2 of 3 final answers right. Write down the first-step number too: a child who stops at it, such as 62 in problem 1, has done only the first step.','']
open(h+'/SCRIPT.md','w').write('\n'.join(o))
