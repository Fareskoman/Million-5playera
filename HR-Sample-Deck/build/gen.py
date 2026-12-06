import random, datetime as dt, json, sys
from collections import Counter, defaultdict
random.seed(20261130)
D = lambda y,m,d=1: dt.date(y,m,d)
def mend(y,m):
    n = D(y+(m==12), m%12+1) ; return n - dt.timedelta(days=1)
MONTHS=[]; y,m=2024,12
for _ in range(24): MONTHS.append((y,m)); y,m=(y+(m==12), m%12+1)
DEPTS={ # key: (en, ar, size, saudi share, monthly leave prob)
 'PRD':('Production','الإنتاج',380,.22,.0125),'MNT':('Maintenance','الصيانة',140,.18,.010),
 'QLT':('Quality','الجودة',60,.45,.007),'SCM':('Supply Chain','سلاسل الإمداد',150,.30,.010),
 'SAL':('Sales','المبيعات',110,.55,.011),'FIN':('Finance','المالية',35,.70,.006),
 'HRD':('Human Capital','رأس المال البشري',25,.85,.006),'ITD':('IT','تقنية المعلومات',20,.60,.008)}
REASONS=[('Resignation','استقالة',.55),('End of contract','انتهاء العقد',.25),('Termination','إنهاء خدمة',.12),('Retirement','تقاعد',.08)]
GRADES=['G1','G2','G3','G4','G5','G6','G7']
emps=[]; seq=0
def new(dept, hire, saudi_p):
    global seq; seq+=1
    g=random.choices(GRADES,[30,28,18,12,7,3,2])[0]
    e=dict(id='E%05d'%seq, dept=dept, saudi=random.random()<saudi_p, grade=g, hire=hire, leave=None, reason=None)
    emps.append(e); return e
start=D(2024,11,30)
for k,(en,ar,n,sp,lp) in DEPTS.items():
    for _ in range(n):
        new(k, start - dt.timedelta(days=random.randint(60, 365*15)), sp)
for (y,m) in MONTHS:
    last=mend(y,m)
    active=[e for e in emps if e['leave'] is None]
    leavers=0; byd=Counter()
    for e in active:
        lp=DEPTS[e['dept']][4]
        if e['saudi'] and e['dept']=='PRD': lp*=1.35   # Saudi turnover higher in production
        if random.random()<lp:
            e['leave']=D(y,m,random.randint(1,last.day)); e['reason']=random.choices([r[0] for r in REASONS],[r[2] for r in REASONS])[0]
            byd[e['dept']]+=1
    sp_boost = .18 if y==2026 else .05
    for k,c in byd.items():
        hires=c + (1 if random.random()<.25 else 0)
        for _ in range(hires):
            new(k, D(y,m,random.randint(1,last.day)), min(.95, DEPTS[k][3]+sp_boost))
def active_at(day): return [e for e in emps if e['hire']<=day and (e['leave'] is None or e['leave']>day)]
snap={}
for (y,m) in MONTHS:
    a=active_at(mend(y,m)); snap[(y,m)]=a
out={}
cur=(2026,11); prev_y=(2025,11)
a=snap[cur]; b=snap[prev_y]
out['headcount']=len(a); out['headcount_ly']=len(b)
out['saudi']=sum(e['saudi'] for e in a); out['saudi_pct']=out['saudi']/len(a); out['saudi_pct_ly']=sum(e['saudi'] for e in b)/len(b)
last12=MONTHS[-12:]; prev12=MONTHS[:12]
def turnover(ms, dept=None, saudi=None):
    lo=mend(*ms[0]).replace(day=1); hi=mend(*ms[-1])
    L=[e for e in emps if e['leave'] and lo<=e['leave']<=hi and (dept is None or e['dept']==dept) and (saudi is None or e['saudi']==saudi)]
    hc=[len([e for e in snap[mm] if (dept is None or e['dept']==dept) and (saudi is None or e['saudi']==saudi)]) for mm in ms]
    return len(L), sum(hc)/len(hc), len(L)/(sum(hc)/len(hc)), L
n,avg,t,L=turnover(last12); out.update(leavers12=n, avg12=avg, turnover12=t)
n2,avg2,t2,_=turnover(prev12); out.update(leavers12_ly=n2, turnover12_ly=t2)
out['reasons']=Counter(e['reason'] for e in L)
out['by_dept']={k:dict(hc=len([e for e in a if e['dept']==k]), saudi=sum(e['saudi'] for e in a if e['dept']==k)/max(1,len([e for e in a if e['dept']==k])),
   saudi_ly=sum(e['saudi'] for e in b if e['dept']==k)/max(1,len([e for e in b if e['dept']==k])), t=turnover(last12,k)[2], t_ly=turnover(prev12,k)[2]) for k in DEPTS}
out['trend']=[(f'{y}-{m:02d}',len(snap[(y,m)])) for (y,m) in MONTHS]
out['prd_saudi_t']=turnover(last12,'PRD',True)[2]; out['prd_nonsaudi_t']=turnover(last12,'PRD',False)[2]
json.dump(out, open(sys.argv[1]+'/numbers.json','w'), default=str, indent=1, ensure_ascii=False)
import pickle; pickle.dump(dict(emps=emps, DEPTS=DEPTS, REASONS=REASONS, MONTHS=MONTHS), open(sys.argv[1]+'/data.pkl','wb'))
print(json.dumps(out, default=str, ensure_ascii=False, indent=1)[:3000])
