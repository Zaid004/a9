import pdfplumber, json, re, sys
SRC='/root/.claude/uploads/c05b0460-e821-5880-b75d-855343fddbaa/94b173b0-ORTHOPAEDIC_SURGERY_ESSAY_QUESTIONS_Interactive_Index.pdf'
pdf=pdfplumber.open(SRC)
out=[]; cur=None; topic=None; sec=None; secs=[]
def clean(s): return re.sub(r'\s+',' ',s).strip()
for pi,p in enumerate(pdf.pages):
    if pi<5: continue
    sec={True:'I'}.get(pi<26) or ('II' if pi<47 else 'III' if pi<70 else 'IV' if pi<78 else 'V')
    tabs=[t for t in p.find_tables() if len(t.rows[0].cells)>1 and t.bbox[0]>20]
    big=[w for w in p.extract_words(extra_attrs=['size']) if w['size']>50]
    if big:
                secs.append(sec); continue
    tb=[t.bbox for t in tabs]
    words=p.extract_words(extra_attrs=['fontname','size'],keep_blank_chars=False)
    lines={}
    for w in words:
        if w['top']<30 or w['top']>800: continue
        cx=(w['x0']+w['x1'])/2; cy=(w['top']+w['bottom'])/2
        if any(b[0]-2<=cx<=b[2]+2 and b[1]-2<=cy<=b[3]+2 for b in tb): continue
        k=round(w['top']/3)
        lines.setdefault(k,[]).append(w)
    items=[]
    for k in sorted(lines):
        ws=sorted(lines[k],key=lambda w:w['x0'])
        txt=' '.join(w['text'] for w in ws)
        if txt.strip() in ('Back to subject index',): continue
        items.append((ws[0]['top'],'L',ws,txt))
    for t in tabs:
        rows=[[clean(c or '') for c in r] for r in t.extract()]
        items.append((t.bbox[1],'T',rows,None))
    items.sort(key=lambda x:x[0])
    for top,kind,ws,txt in items:
        if kind=='T':
            if cur: cur['a'].append({'t':ws})
            continue
        f=ws[0]['fontname']; sz=round(ws[0]['size'],1); bold='Bold' in f; x=ws[0]['x0']
        if txt.startswith('SECTION'): sec=txt.split()[-1]; continue
        if sz>=20: continue
        if bold and 14.5<=sz<20: topic=clean(txt).title() if txt.isupper() else clean(txt); continue
        if bold and 12.5<=sz<14.5:
            m=re.match(r'^(\d+)\.\s+(.*)',txt)
            if m:
                cur={'sec':sec,'topic':topic,'n':int(m.group(1)),'q':m.group(2),'ref':[],'a':[]}; out.append(cur)
            elif cur and not cur['a'] and not cur['ref']: cur['q']+=' '+txt
            continue
        if cur is None: continue
        if sz<10:
            if not cur['a']: cur['ref'].append(clean(txt))
            continue
        if bold and sz>=11.5:
            cur['a'].append({'h':clean(txt)}); continue
        t=clean(txt)
        if t.startswith('•'):
            cur['a'].append({'li':t[1:].strip()})
        elif cur['a'] and ('li' in cur['a'][-1] or 'p' in cur['a'][-1]) and x>55:
            key='li' if 'li' in cur['a'][-1] else 'p'; cur['a'][-1][key]+=' '+t
        else:
            cur['a'].append({'p':t})
for q in out: q['q']=clean(q['q'])
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,indent=0)
print(len(out))
import collections
print(collections.Counter((q['sec'],q['topic']) for q in out).most_common(200))
