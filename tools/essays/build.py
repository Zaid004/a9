import json, re, sys, zlib
sys.path.insert(0, sys.argv[3]); from extras import EXTRAS
d=json.load(open(sys.argv[1]))
GROUPS=[('intro','مقدمة ورضوض عامة'),('ul','الطرف العلوي'),('lltr','كسور الطرف السفلي'),('pelvis','الحوض والورك'),('spinetr','كسور العمود الفقري'),('spine','أمراض العمود الفقري'),('lld','أمراض الطرف السفلي عند الأطفال والكبار'),('inf','الالتهابات والمفاصل الصناعية والمنظار'),('foot','القدم والكاحل'),('knee','الركبة والأورام')]
def R(p,s): return re.search(p,s,re.I)
def place(q):
    s=q['q']; t=q['topic']; sec=q['sec']
    if sec=='I':
        if R('Regional',t):
            if R('amputation',s): return 'ul','Amputation'
            return 'ul','Hand & Wrist Diseases'
        m={'Proximal Humerus':'Humerus','Humeral Shaft':'Humerus','Carpal Bones (Scaphoid)':'Wrist & Hand Fractures','Hand & Fingers':'Wrist & Hand Fractures','Cerebral Palsy & Motor Disorders':'Cerebral Palsy','Distal Humerus & Elbow':'Elbow','Forearm Shaft (Monteggia & Galeazzi)':'Forearm (Monteggia & Galeazzi)'}
        return 'ul', m.get(t,t)
    if sec=='II':
        if R('hip replacement',s): return 'inf','Joint Replacement'
        if R(r'TB\b|tubercul|POTTs',s): return 'spine','Spinal TB'
        if R(r'\bdisc\b|stenosis',s): return 'spine','Disc Prolapse & Stenosis'
        if R('scoliosis',s): return 'spine','Scoliosis'
        if R('spondylolisthesis|cauda',s): return 'spine','Spondylolisthesis & Cauda Equina'
        if R('infection|osteomyelitis|blisters',s): return 'inf','Bone & Joint Infection'
        if R('Avascular',t): return 'lld','Avascular Necrosis'
        if R('Femoral Neck',t): return 'lltr','Femoral Neck Fractures'
        if R('Trochanteric|Shaft',t): return 'lltr','Trochanteric & Femoral Shaft'
        return 'lltr','Tibia & Ankle'
    if sec=='III':
        if R('stenosis',s): return 'spine','Disc Prolapse & Stenosis'
        if R('Spinal|Thoracolumbar|Definitive',t): return 'spinetr','Spinal Trauma'
        if R('Acetabular',t): return 'pelvis','Acetabular Fractures'
        if R('Hip Dislocation',t): return 'pelvis','Hip Dislocation'
        if R('Pelvic',t): return 'pelvis','Pelvic Ring Injuries'
        if R('Dysplasia',t): return 'lld','DDH'
        if R('Perthes',t): return 'lld','Perthes Disease'
        if R('Slipped|Coxa',t): return 'lld','SCFE & Coxa Vara'
        return 'lld','Osteoporosis'
    if sec=='IV':
        if R('diabetic|toenail',s): return 'foot','Diabetic Foot & Toenails'
        if R('flat|cavus|postures',s): return 'foot','Flat Foot & Pes Cavus'
        if R('achilles',s): return 'foot','Achilles Tendon'
        if R('club',s): return 'foot','Club Foot'
        if R('hallux valgus',s): return 'foot','Hallux Valgus'
        return 'foot','Painful Foot'
    if R('replacement',s): return 'inf','Joint Replacement'
    if R('arthroscopy',s): return 'inf','Arthroscopy'
    if R('OA joint',s): return 'knee','Osteoarthritis'
    if R('osteosarcoma|localized swelling',s): return 'knee','Bone Tumours'
    if R('varus|valgus',s): return 'knee','Genu Varum & Valgum'
    if R('patell',s): return 'knee','Patella & Anterior Knee Pain'
    if R('cruciate',s): return 'knee','Meniscus & Ligaments'
    return 'knee','Knee Swelling & Loose Bodies'
IMP=[ # (group or None, regex on question, note)
 ('foot','forefoot','د. محمود أكد عليها حيل وكوّزهم بيها: Mention 5 causes of forefoot pain'),
 ('foot','heel|midfoot|hindfoot|hallux','د. محمود: الـpainful foot مهم ويجي هواي بالامتحان'),
 ('foot','club','د. محمود أكد عليها: ممكن تجي MCQ أو إيسي (CAVE والتصحيح الجراحي)'),
 ('foot','flat','د. محمود أكد على الفرق بين الـflexible والـrigid flat foot'),
 ('lld','SCFE|slipped','د. علي ركز عليها: العلاج حسب درجة الـslip ونسبة الجهة الثانية 25–40%'),
 ('lld','DDH|dysplasia','د. علي ركز على الـDDH حيل'),
 ('lld','Perthes','د. علي: حيل حيل مهم وكوّزهم بيه'),
 ('lld','avascular|necrosis','د. علي: الـosteonecrosis حيل حيل مهم وكوّزهم بيه'),
 ('lld','osteoporo','د. علي: Take home message عن الـvertebral fractures، إيسي'),
 ('pelvis','unstable pelvic|pelvic ring|pelvic fracture|Pelvic instability','د. علي: حيل حيل حيل أكد على الحوض، يسأله MCQ وإيسي'),
 ('pelvis','complications of the posterior hip|traumatic hip dislocations','د. علي أكد على مضاعفات الـposterior hip dislocation'),
 ('spinetr','Management of vertebral fractures','د. علي: مهم جداً ويجي هواي أسئلة منه'),
 ('spine','scoliosis','د. فراس: أنواع الـscoliosis جابها لطلاب العام بالفاينل'),
 ('spine','acute lumbar disc','د. فراس: الـdisc prolapse إمسكيوات مضمونة'),
 ('spine','stenosis','د. فراس أكد عليها: Write 5 causes of lumbar spine stenosis'),
 ('spine','spondylolisthesis','د. فراس: التصنيف (DDPPPL) مهم'),
 ('spine',r'TB\b|tubercul|POTTs','د. فراس: الـTB endemic بالعراق، مهم'),
 ('inf','hip replacement','د. فراس أكد على الـTHR وعلى الإضافات (الاستطبابات والتأهيل)'),
 ('inf','arthroscopy','د. فراس: الـindications مهمة، أكد عليها حيل حيل'),
 ('inf','infection|osteomyelitis','د. فراس أكد على الالتهابات حيل حيل'),
 ('lltr','75-year-old with femoral neck','د. فراس: مضاعفات كسر عنق الفخذ Very very important'),
 ('knee','swelling|locking','من الأسئلة المهمة بملزمة الركبة (سنين سابقة)'),
 ('knee','patella','من الأسئلة المهمة بملزمة الركبة (سنين سابقة)'),
 ('knee','varus','من الأسئلة المهمة بملزمة الركبة: الـintercondylar والـintermalleolar distance'),
 ('ul','supracondylar','د. عمار أكد عليها حيل حيل لأنها very common'),
 ('ul','elbow joint dislocation|elbow dislocation','د. عمار: بالكوع early active exercise مو passive، مهمة جداً'),
 ('ul','Neer','مؤشر عليها مهم بملف المهمات'),
 ('ul','humeral shaft','مؤشر عليها مهم بملف المهمات (الـradial nerve)'),
 ('ul','scaphoid','مؤشر عليها مهم بملف المهمات'),
 ('ul','amputation','مرشحة من ملف المهمات (principles of technique)'),
]
items=[]
def iid(s): return format(zlib.crc32(s.encode()),'x')
for q in d:
    g,t=place(q); s=q['q']; past=False; yr=''
    m=re.match(r'6th Grade Muadala:\s*(.*)',s)
    if m: past=True; s=m.group(1)
    m=re.search(r'\s*\[([^\]]+)\]\s*$',s)
    if m: yr=m.group(1).replace(' Exam',''); s=s[:m.start()]
    imp=''
    for gg,rx,note in IMP:
        if gg==g and R(rx,s): imp=note; break
    items.append(dict(id=iid(q['q']),g=g,t=t,q=s,past=past,yr=yr,imp=imp,src=['Essay Questions (UoBCOM 97)'],ref=q['ref'],a=q['a']))
for e in EXTRAS:
    items.append(dict(id=iid(e['q']),g=e['g'],t=e['t'],q=e['q'],past=False,yr='',imp=e.get('imp',''),src=e['src'],ref=[],a=e['a']))
order={g:i for i,(g,_) in enumerate(GROUPS)}
# ترتيب: حسب المجموعة، وبداخلها حسب أول ظهور للموضوع
first={}
for i,x in enumerate(items): first.setdefault((x['g'],x['t']),i)
items=[x for _,x in sorted(enumerate(items),key=lambda p:(order[p[1]['g']],first[(p[1]['g'],p[1]['t'])],p[0]))]
seen=set(); ded=[]
for x in items:
    if x['id'] in seen: print('dup:',x['q'][:70]); continue
    seen.add(x['id']); ded.append(x)
items=ded
for x in items:
    x={k:v for k,v in x.items()}
out={'groups':[{'id':g,'name':n} for g,n in GROUPS],'items':items}
js='// بنك إيسيات الكسور: مولّد من ملفات الإيسيات اللي نزلها زيد. لا تعدله باليد، عدّل tools/essays/build.py أو extras.py\nwindow.A9_ESSAYS = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
open(sys.argv[2],'w').write(js)
import collections
print(len(items), sum(1 for x in items if x['imp']), sum(1 for x in items if x['past']), len(js)//1024,'KB')
for g,_ in GROUPS: print(g, collections.Counter(x['t'] for x in items if x['g']==g))
