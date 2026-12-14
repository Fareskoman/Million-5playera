"""All figures for the sample deck, computed from the simulated workforce (data.pkl)."""
import pickle, random, datetime as dt
from collections import Counter
HR='/tmp/claude-0/s/931528232601/scratchpad/hr'
d=pickle.load(open(HR+'/data.pkl','rb')); emps=d['emps']; DEPTS=d['DEPTS']; MONTHS=d['MONTHS']
def mend(y,m): return (dt.date(y+(m==12), m%12+1, 1) - dt.timedelta(days=1))
def active(day, f=lambda e: True): return [e for e in emps if e['hire']<=day and (e['leave'] is None or e['leave']>day) and f(e)]
def leavers(ms, f=lambda e: True):
    lo=dt.date(*ms[0],1); hi=mend(*ms[-1]); return [e for e in emps if e['leave'] and lo<=e['leave']<=hi and f(e)]
def turnover(ms, f=lambda e: True):
    L=leavers(ms,f); avg=sum(len(active(mend(*m),f)) for m in ms)/len(ms); return len(L)/avg, len(L), avg
CUR, LY = MONTHS[-12:], MONTHS[:12]
asof=mend(*MONTHS[-1]); asof_ly=mend(*MONTHS[11])
N={}
a=active(asof); b=active(asof_ly)
N['hc'],N['hc_ly']=len(a),len(b)
N['sa'],N['sa_ly']=sum(e['saudi'] for e in a)/len(a), sum(e['saudi'] for e in b)/len(b)
N['saudi_n']=sum(e['saudi'] for e in a)
N['to'],N['lv'],N['avg']=turnover(CUR); N['to_ly'],N['lv_ly'],_=turnover(LY)
N['monthly']=[len(leavers([m])) for m in CUR]; N['monthly_ly']=[len(leavers([m])) for m in LY]
N['month_keys']=CUR
N['dept']={}
for k in DEPTS:
    f=lambda e,k=k: e['dept']==k
    ak=active(asof,f); bk=active(asof_ly,f)
    N['dept'][k]=dict(hc=len(ak), sa=sum(e['saudi'] for e in ak)/len(ak), sa_ly=sum(e['saudi'] for e in bk)/len(bk),
                     to=turnover(CUR,f)[0], to_ly=turnover(LY,f)[0], lv=turnover(CUR,f)[1], lv_ly=turnover(LY,f)[1])
R=Counter(e['reason'] for e in leavers(CUR)); N['reasons']=[(r,R[r]) for r,_,_ in sorted(d['REASONS'], key=lambda x:-R[x[0]])]
N['reason_ar']={r[0]:r[1] for r in d['REASONS']}
for tag,flag in (('ps',True),('pn',False)):
    f=lambda e,flag=flag: e['dept']=='PRD' and e['saudi']==flag
    t,lv,avg=turnover(CUR,f); L=leavers(CUR,f)
    N[tag]=dict(hc=len(active(asof,f)), to=t, lv=lv, resign=sum(e['reason']=='Resignation' for e in L)/max(1,lv),
                tenure=sum((e['leave']-e['hire']).days/365.25 for e in L)/max(1,lv))
# open requisitions (simulated, same seed family)
rnd=random.Random(7)
ROLES=[('Shift Supervisor','مشرف وردية','PRD'),('Mill Operator','مشغّل مطحنة','PRD'),('Electrical Technician','فني كهرباء','MNT'),
 ('Mechanical Technician','فني ميكانيكا','MNT'),('Quality Analyst','محلل جودة','QLT'),('Warehouse Coordinator','منسق مستودعات','SCM'),
 ('Key Account Manager','مدير حسابات رئيسية','SAL'),('Sales Representative','مندوب مبيعات','SAL'),('Financial Analyst','محلل مالي','FIN'),
 ('Fleet Planner','مخطط أسطول','SCM'),('HR Business Partner','شريك أعمال موارد بشرية','HRD'),('Data Engineer','مهندس بيانات','ITD')]
STAGES=[('Sourcing','البحث عن مرشحين'),('Interviewing','المقابلات'),('Offer','العرض الوظيفي'),('On hold','متوقف مؤقتًا')]
reqs=[]
for i in range(23):
    r=ROLES[rnd.randrange(len(ROLES))]; days=rnd.choice([rnd.randint(8,60)]*3+[rnd.randint(61,150)])
    st=STAGES[rnd.choices(range(4),[35,35,18,12])[0]]
    reqs.append(dict(id='REQ-%03d'%(101+i), en=r[0], ar=r[1], dept=r[2], days=days, opened=asof-dt.timedelta(days=days), stage=st, cands=rnd.randint(0,6) if st[0]!='Sourcing' else 0))
N['reqs']=reqs; N['open']=len(reqs); N['over90']=sum(r['days']>90 for r in reqs)
N['asof']=asof; N['DEPTS']=DEPTS
if __name__=='__main__':
    import json; print(json.dumps({k:v for k,v in N.items() if k not in('reqs','DEPTS')}, default=str, indent=0, ensure_ascii=False)[:2500])
    for r in sorted(reqs,key=lambda r:-r['days'])[:6]: print(r)
