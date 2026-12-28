import json,glob,sys
sc=json.load(open('/Users/quinonesfam/Desktop/gekeducation/docs/handoffs/claude-gk-cs-scope-freeze-2/candidate/content/curriculum/grade-k/computer-science-scope.json'))
S={}
def walk(o):
    if isinstance(o,dict):
        if 'worksheet' in o and 'code' in o: S[o['id'].lower()]=o
        for v in o.values(): walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
walk(sc)
bad=0
for b in sys.argv[1:]:
    for f in sorted(glob.glob(b+'/candidate/content/lessons/grade-k/computer-science/*/v1/lesson.json')):
        d=json.load(open(f)); s=S[d['lessonId'].split('/')[-1]]
        diffs=[]
        if d['title']!=s['worksheet']: diffs.append(('title',d['title'],s['worksheet']))
        if d['skillId']!=s['skill']: diffs.append(('skill',d['skillId'],s['skill']))
        if d['standard']!='computer-science/'+s['code']: diffs.append(('standard',d['standard'],s['code']))
        if sorted(d['prerequisites'])!=sorted('computer-science/'+p for p in s['prereqs']): diffs.append(('prereqs',d['prerequisites'],s['prereqs']))
        for x in diffs: print(d['lessonId'],x); bad+=1
print('differences:',bad)
