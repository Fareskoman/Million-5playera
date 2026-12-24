import sys, copy
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt
from numbers_hr import N
lang, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
AR = lang == 'ar'
DEPTS = N['DEPTS']
def dn(k): return DEPTS[k][1] if AR else DEPTS[k][0]
pct = lambda x, d=1: f'{x*100:.{d}f}%'
pts = lambda x: f'{x*100:+.1f}'
MON_EN = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
MON_AR = 'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split()
mon = lambda m: (MON_AR if AR else MON_EN)[m-1]
D = N['dept']; ps, pn = N['ps'], N['pn']
sal = D['SAL']; prd = D['PRD']
prd_share = prd['hc'] / N['hc']
resign = dict(N['reasons'])['Resignation']
monthly_max_rank = sorted(N['monthly'], reverse=True).index(N['monthly'][-1]) + 1
reqs = sorted(N['reqs'], key=lambda r: -r['days'])[:5]
def cands(n):
    if AR:
        return 'لا يوجد مرشحون بعد' if n == 0 else ('مرشح واحد قيد الإجراء' if n == 1 else ('مرشحان قيد الإجراء' if n == 2 else f'{n} مرشحين قيد الإجراء'))
    return 'No candidates yet' if n == 0 else f'{n} candidate{"s" if n > 1 else ""} in process'
assert monthly_max_rank == 2 and N['monthly'][-1] == 14
T = {
 'footer': 'سري – بيانات تجريبية  •  30 نوفمبر 2026' if AR else 'Confidential – test data  •  30 Nov 2026',
 'cover': (['تقرير القوى العاملة'], ['تحديث رأس المال البشري،', 'نوفمبر 2026'], ['نموذج مبني على بيانات تجريبية، للمراجعة قبل ربط البيانات الفعلية'], ['رأس المال البشري   •   المطاحن الحديثة   •   30 نوفمبر 2026']) if AR else
          (['WORKFORCE REPORT'], ['Human Capital Update,', 'November 2026'], ['Sample deck built on test data, for review before real data is connected'], ['Human Capital   •   Modern Mills   •   30 November 2026']),
 'msg_title': 'ثلاث رسائل لشهر نوفمبر' if AR else 'Three messages for November',
 'msgs': [
   ('التوطين يرتفع والإنتاج ينخفض', f'نسبة الشركة وصلت {pct(N["sa"])} ({pts(N["sa"]-N["sa_ly"])} نقطة خلال سنة)، والإنتاج نزل إلى {pct(prd["sa"])}.'),
   (f'الدوران عند {pct(N["to"])}', f'مقابل {pct(N["to_ly"])} قبل سنة. المبيعات تضاعفت تقريبًا إلى {pct(sal["to"])}.'),
   ('فجوة البقاء في الإنتاج', f'السعوديون في الإنتاج غادروا بنسبة {pct(ps["to"])} مقابل {pct(pn["to"])} لغير السعوديين.')] if AR else [
   ('Saudization up, Production down', f'Company rate reached {pct(N["sa"])} ({pts(N["sa"]-N["sa_ly"])} pts in a year). Production fell to {pct(prd["sa"])}.'),
   (f'Turnover at {pct(N["to"])}', f'Up from {pct(N["to_ly"])} a year earlier. Sales nearly doubled to {pct(sal["to"])}.'),
   ('Retention gap in Production', f'Saudi staff in Production left at {pct(ps["to"])}, against {pct(pn["to"])} for non-Saudi colleagues.')],
 'kpi_title': 'القوى العاملة في أرقام' if AR else 'Workforce at a glance',
 'kpis': [
   (f'{N["hc"]:,}', f'موظف في 30 نوفمبر 2026 ({N["hc_ly"]:,} قبل سنة)'),
   (pct(N['sa']), f'نسبة التوطين ({pct(N["sa_ly"])} قبل سنة)'),
   (pct(N['to']), f'معدل الدوران لآخر 12 شهرًا ({pct(N["to_ly"])} قبلها)'),
   (str(N['open']), f'وظيفة شاغرة، {N["over90"]} منها مفتوحة أكثر من 90 يومًا')] if AR else [
   (f'{N["hc"]:,}', f'Employees on 30 Nov 2026 ({N["hc_ly"]:,} a year earlier)'),
   (pct(N['sa']), f'Saudization ({pct(N["sa_ly"])} a year earlier)'),
   (pct(N['to']), f'Turnover, last 12 months ({pct(N["to_ly"])} the year before)'),
   (str(N['open']), f'Open positions, {N["over90"]} open more than 90 days')],
 'kpi_src': 'المصدر: ملف الموظفين ومتابعة التوظيف (بيانات تجريبية)، 30 نوفمبر 2026' if AR else 'Source: HR master file and recruitment tracker (test data), 30 Nov 2026',
 'src12': 'المصدر: ملف الموظفين (بيانات تجريبية)، آخر 12 شهرًا حتى 30 نوفمبر 2026 مقابل الـ12 شهرًا السابقة' if AR else 'Source: HR master file (test data); 12 months to 30 Nov 2026 vs the 12 months before',
 'srcsnap': 'المصدر: ملف الموظفين (بيانات تجريبية)، 30 نوفمبر 2026 مقابل 30 نوفمبر 2025' if AR else 'Source: HR master file (test data); 30 Nov 2026 vs 30 Nov 2025',
 'takeaway': 'الخلاصة' if AR else 'TAKEAWAY',
 'bar1': ('دوران المبيعات تضاعف تقريبًا خلال سنة' if AR else 'Sales turnover nearly doubled',
          f'المبيعات خسرت {sal["lv"]} موظفًا خلال 12 شهرًا مقابل {sal["lv_ly"]} في السنة السابقة. المالية وتقنية المعلومات ارتفعتا أيضًا، لكنهم {D["FIN"]["lv"]} و{D["ITD"]["lv"]} أشخاص في فرق صغيرة.' if AR else
          f'Sales lost {sal["lv"]} people in 12 months, against {sal["lv_ly"]} the year before. Finance and IT also rose, but that is {D["FIN"]["lv"]} and {D["ITD"]["lv"]} people in small teams.',
          ('آخر 12 شهرًا', 'الـ12 شهرًا السابقة') if AR else ('Last 12 months', 'Previous 12 months')),
 'bar2': ('التوطين انخفض في الإنتاج وتقنية المعلومات فقط' if AR else 'Saudization fell only in Production and IT',
          f'نسبة الشركة ارتفعت من {pct(N["sa_ly"])} إلى {pct(N["sa"])}. الإنتاج، وفيه {pct(prd_share,0)} من الموظفين، نزل من {pct(prd["sa_ly"])} إلى {pct(prd["sa"])}، وهذا يحدّ من ارتفاع النسبة الإجمالية.' if AR else
          f'The company rate rose from {pct(N["sa_ly"])} to {pct(N["sa"])}. Production, with {pct(prd_share,0)} of staff, fell from {pct(prd["sa_ly"])} to {pct(prd["sa"])} and holds the total back.',
          ('نوفمبر 2026', 'نوفمبر 2025') if AR else ('Nov 2026', 'Nov 2025')),
 'line': (f'المغادرون ارتفعوا من {N["lv_ly"]} إلى {N["lv"]} خلال سنة' if AR else f'Leavers up from {N["lv_ly"]} to {N["lv"]} in a year',
          f'غادر {N["lv"]} موظفًا خلال آخر 12 شهرًا، بزيادة {N["lv"]-N["lv_ly"]} عن السنة السابقة. نوفمبر سجّل {N["monthly"][-1]} مغادرًا، ثاني أعلى شهر في السنة.' if AR else
          f'{N["lv"]} people left in the last 12 months, {N["lv"]-N["lv_ly"]} more than the year before. November had {N["monthly"][-1]} leavers, the second-highest month.',
          ('ديسمبر 2025 – نوفمبر 2026', 'ديسمبر 2024 – نوفمبر 2025') if AR else ('Dec 2025 – Nov 2026', 'Dec 2024 – Nov 2025')),
 'donut_title': 'الاستقالة وراء أكثر من نصف حالات المغادرة' if AR else 'Resignations drive more than half of exits',
 'donut_text': f'من {N["lv"]} مغادرًا خلال آخر 12 شهرًا، استقال {resign} ({pct(resign/N["lv"],0)}). انتهاء العقد والتقاعد يمثلان أغلب الباقي.' if AR else
               f'Of {N["lv"]} leavers in the last 12 months, {resign} resigned. End of contract and retirement account for most of the rest.',
 'donut_head': 'What this shows',
 'donut_call': (pct(resign/N['lv'],0), f'  of exits were resignations ({resign} of {N["lv"]})'),
 'table_title': 'أقدم خمس وظائف شاغرة' if AR else 'Five positions open the longest',
 'table_head': ['الوظيفة', 'الإدارة', 'المرحلة', 'أيام مفتوحة', 'ملاحظة'] if AR else ['Position', 'Department', 'Stage', 'Days open', 'Note'],
 'cmp_title': 'الإنتاج: دوران السعوديين مقابل غيرهم' if AR else 'Production: Saudi vs non-Saudi retention',
 'cmp': (('الموظفون السعوديون', [f'{ps["hc"]} موظفًا ({pct(ps["hc"]/prd["hc"])} من الإنتاج)', f'الدوران لآخر 12 شهرًا: {pct(ps["to"])}', f'{ps["lv"]} مغادرًا خلال آخر 12 شهرًا', f'{pct(ps["resign"],0)} من المغادرين استقالوا']),
         ('غير السعوديين', [f'{pn["hc"]} موظفًا ({pct(pn["hc"]/prd["hc"])} من الإنتاج)', f'الدوران لآخر 12 شهرًا: {pct(pn["to"])}', f'{pn["lv"]} مغادرًا خلال آخر 12 شهرًا', f'{pct(pn["resign"],0)} من المغادرين استقالوا'])) if AR else
        (('Saudi employees', [f'{ps["hc"]} employees ({pct(ps["hc"]/prd["hc"])} of Production)', f'12-month turnover: {pct(ps["to"])}', f'{ps["lv"]} leavers in the last 12 months', f'{pct(ps["resign"],0)} of leavers resigned']),
         ('Non-Saudi employees', [f'{pn["hc"]} employees ({pct(pn["hc"]/prd["hc"])} of Production)', f'12-month turnover: {pct(pn["to"])}', f'{pn["lv"]} leavers in the last 12 months', f'{pct(pn["resign"],0)} of leavers resigned'])),
}
NOTES_AR = [
 'نموذج للمراجعة. كل الأرقام في هذا العرض من بيانات تجريبية محاكاة لـ24 شهرًا، وليست بيانات الشركة.',
 'الرسائل الثلاث مأخوذة من الشرائح التالية. كل رقم هنا له شريحة تشرحه.',
 f'عدد الموظفين: الموظفون على رأس العمل في آخر يوم من الشهر.\nالتوطين: عدد السعوديين ÷ إجمالي الموظفين في التاريخ نفسه ({N["saudi_n"]} ÷ {N["hc"]}). هذه نسبة بسيطة، وليست حساب نطاقات الرسمي.\nالدوران: عدد المغادرين خلال 12 شهرًا ÷ متوسط عدد الموظفين في نهاية كل شهر من الأشهر الـ12 ({N["lv"]} ÷ {N["avg"]:.1f}).\nالوظائف الشاغرة: طلبات التوظيف المفتوحة في 30 نوفمبر 2026.',
 'الدوران لكل إدارة = مغادرو الإدارة خلال 12 شهرًا ÷ متوسط عدد موظفيها. في الفرق الصغيرة (أقل من 40 موظفًا) شخص أو شخصان يغيّران النسبة كثيرًا، فاقرأها بالأعداد لا بالنسب.',
 'التوطين لكل إدارة في 30 نوفمبر 2026 مقابل 30 نوفمبر 2025. الإدارات مرتبة حسب عدد الموظفين.',
 'عدد المغادرين في كل شهر حسب تاريخ ترك العمل. الخط الذهبي آخر 12 شهرًا، والبني الـ12 شهرًا التي قبلها.',
 'أسباب المغادرة كما هي مسجلة في ملف الموظفين لآخر 12 شهرًا.',
 f'{N["open"]} وظيفة شاغرة في المجموع، {N["over90"]} منها مفتوحة أكثر من 90 يومًا. الأيام محسوبة من تاريخ فتح الطلب حتى 30 نوفمبر 2026.',
 f'للنقاش: المغادرون السعوديون من الإنتاج أغلبهم لم يستقيلوا ({pct(ps["resign"],0)} فقط استقالوا مقابل {pct(pn["resign"],0)} لغير السعوديين). الأسباب الأخرى (انتهاء العقد، إنهاء الخدمة، التقاعد) تحتاج مراجعة قبل اقتراح أي حل.',
 '']
NOTES_EN = [
 'Sample for review. Every figure in this deck comes from 24 months of simulated test data, not company data.',
 'The three messages come from the slides that follow; each number has a slide behind it.',
 f'Headcount: employees active on the last day of the month.\nSaudization: Saudi employees ÷ all employees on the same date ({N["saudi_n"]} ÷ {N["hc"]}). A simple ratio, not the official Nitaqat calculation.\nTurnover: leavers in 12 months ÷ average of the 12 month-end headcounts ({N["lv"]} ÷ {N["avg"]:.1f}).\nOpen positions: open requisitions on 30 Nov 2026.',
 'Department turnover = the department\'s leavers in 12 months ÷ its average headcount. In teams under 40 people, one or two leavers move the rate a lot; read those as counts, not percentages.',
 'Saudization by department on 30 Nov 2026 vs 30 Nov 2025, departments ordered by headcount.',
 'Leavers per month by leaving date. Gold = last 12 months, brown = the 12 months before.',
 'Leaving reasons as recorded in the HR master file, last 12 months.',
 f'{N["open"]} open positions in total, {N["over90"]} open more than 90 days. Days counted from the requisition date to 30 Nov 2026.',
 f'For discussion: most Saudi leavers from Production did not resign ({pct(ps["resign"],0)} resigned vs {pct(pn["resign"],0)} for non-Saudi). The other reasons (end of contract, termination, retirement) need a closer look before proposing a fix.',
 '']

p = Presentation(src); S = list(p.slides)
def tx(slide, name): return [sh for sh in slide.shapes if sh.name == name][0]
def set_runs(par, text):
    rs = par.runs; rs[0].text = text
    for r in rs[1:]: r._r.getparent().remove(r._r)
def set_paras(shape, texts):
    tf = shape.text_frame; ps_ = tf.paragraphs
    while len(ps_) < len(texts):
        tf._txBody.append(copy.deepcopy(ps_[-1]._p)); ps_ = tf.paragraphs
    for extra in ps_[len(texts):]: extra._p.getparent().remove(extra._p)
    for par, t in zip(tf.paragraphs, texts): set_runs(par, t)
def by_text(slide, start):
    return [sh for sh in slide.shapes if sh.has_text_frame and sh.text_frame.text.startswith(start)]
# footers and page numbers
for i, s in enumerate(S, 1):
    for sh in by_text(s, '[Security classification]'): set_paras(sh, [T['footer']])
    for sh in s.shapes:
        if sh.has_text_frame and sh.text_frame.text.strip().isdigit() and sh.left > Inches(12): set_paras(sh, [str(i)])
    s.notes_slide.notes_text_frame.text = (NOTES_AR if AR else NOTES_EN)[i-1]
# 1 cover
s = S[0]
for nm, t in zip(['Text 0', 'Text 1', 'Text 2', 'Text 3'], T['cover']): set_paras(tx(s, nm), t)
# 2 messages
s = S[1]; set_paras(tx(s, 'Text 0'), [T['msg_title']])
heads = ['Text 3', 'Text 7', 'Text 11'] if AR else ['Text 6', 'Text 10', 'Text 14']
for h, (a, b) in zip(heads, T['msgs']):
    set_paras(tx(s, h), [a]); set_paras(tx(s, 'Text %d' % (int(h.split()[1]) + 1)), [b])
# 3 KPIs
s = S[2]; set_paras(tx(s, 'Text 0'), [T['kpi_title']])
vals = ['Text 2', 'Text 5', 'Text 8', 'Text 11'] if AR else ['Text 5', 'Text 8', 'Text 11', 'Text 14']
for v, (a, b) in zip(vals, T['kpis']):
    set_paras(tx(s, v), [a]); set_paras(tx(s, 'Text %d' % (int(v.split()[1]) + 1)), [b])
set_paras(tx(s, 'Text 13' if AR else 'Text 16'), [T['kpi_src']])
src_proto = copy.deepcopy(tx(s, 'Text 13')._element) if AR else None
# chart helpers
def chart_of(slide): return [sh for sh in slide.shapes if sh.has_chart][0].chart
def fonts_tahoma(chart):
    for el in chart._chartSpace.iter():
        if el.get('typeface') in ('Arial',): el.set('typeface', 'Tahoma')
def take(slide, title, text, srcline):
    set_paras(tx(slide, 'Text 0'), [title])
    if AR:
        set_paras(tx(slide, 'Text 2'), [T['takeaway']]); set_paras(tx(slide, 'Text 3'), [text])
        el = copy.deepcopy(src_proto)
        mx = max(int(e.get('id')) for e in slide.shapes._spTree.iter() if e.tag.endswith('}cNvPr'))
        for e in el.iter():
            if e.tag.endswith('}cNvPr'): e.set('id', str(mx + 1)); e.set('name', 'Source')
        slide.shapes._spTree.append(el)
        src_sh = slide.shapes[-1]; src_sh.top = Inches(6.55); set_paras(src_sh, [srcline])
    else:
        set_paras(tx(slide, 'Text 5'), [T['takeaway']]); set_paras(tx(slide, 'Text 6'), [text]); set_paras(tx(slide, 'Text 7'), [srcline])
def pct_axes(ch, fmt='0.0%'):
    pl = ch.plots[0]; pl.has_data_labels = True
    pl.data_labels.number_format = fmt; pl.data_labels.number_format_is_linked = False
    ch.value_axis.tick_labels.number_format = '0%'; ch.value_axis.tick_labels.number_format_is_linked = False
    ch.value_axis.maximum_scale = None; ch.value_axis.minimum_scale = 0
    for se in pl.series:
        se.data_labels.number_format = fmt; se.data_labels.number_format_is_linked = False
# 4 turnover by department
order1 = sorted(D, key=lambda k: -D[k]['to'])
cd = CategoryChartData(number_format='0.0%'); cd.categories = [dn(k) for k in order1]
cd.add_series(T['bar1'][2][0], [round(D[k]['to'], 4) for k in order1]); cd.add_series(T['bar1'][2][1], [round(D[k]['to_ly'], 4) for k in order1])
ch = chart_of(S[3]); ch.replace_data(cd); pct_axes(ch); take(S[3], T['bar1'][0], T['bar1'][1], T['src12'])
# 5 Saudization by department
order2 = sorted(D, key=lambda k: -D[k]['hc'])
cd = CategoryChartData(number_format='0.0%'); cd.categories = [dn(k) for k in order2]
cd.add_series(T['bar2'][2][0], [round(D[k]['sa'], 4) for k in order2]); cd.add_series(T['bar2'][2][1], [round(D[k]['sa_ly'], 4) for k in order2])
ch = chart_of(S[4]); ch.replace_data(cd); pct_axes(ch); take(S[4], T['bar2'][0], T['bar2'][1], T['srcsnap'])
# 6 monthly leavers
cd = CategoryChartData(number_format='0'); cd.categories = [mon(m) for (_, m) in N['month_keys']]
cd.add_series(T['line'][2][0], N['monthly']); cd.add_series(T['line'][2][1], N['monthly_ly'])
ch = chart_of(S[5]); ch.replace_data(cd); ch.value_axis.maximum_scale = None
for se in ch.plots[0].series: se.smooth = False
ch.value_axis.tick_labels.number_format = '0'; ch.value_axis.tick_labels.number_format_is_linked = False
take(S[5], T['line'][0], T['line'][1], T['src12'])
if AR: fonts_tahoma(ch)
# 7 leaving reasons
names = [('\u200f' + N['reason_ar'][r] + ' (' + pct(n / N['lv'], 0) + ')\u200f') if AR else (r + '  ' + pct(n / N['lv'], 0)) for r, n in N['reasons']]
cd = CategoryChartData(number_format='0'); cd.categories = names; cd.add_series('Leavers' if not AR else 'المغادرون', [n for _, n in N['reasons']])
ch = chart_of(S[6]); ch.replace_data(cd)
for pt_, col in zip(ch.plots[0].series[0].points, ['DBA33A', '352720', '8F806E', 'E9E2D5']):
    pt_.format.fill.solid(); pt_.format.fill.fore_color.rgb = RGBColor.from_string(col)
if AR:
    fonts_tahoma(ch); take(S[6], T['donut_title'], T['donut_text'], T['src12'])
else:
    s = S[6]; set_paras(tx(s, 'Text 0'), [T['donut_title']]); set_paras(tx(s, 'Text 4'), [T['donut_head']]); set_paras(tx(s, 'Text 5'), [T['donut_text']])
    c = tx(s, 'Text 7').text_frame.paragraphs[0].runs; c[0].text, c[1].text = T['donut_call']
# 8 table
s = S[7]; set_paras(tx(s, 'Text 0'), [T['table_title']])
tbl = [sh for sh in s.shapes if sh.has_table][0].table
STAGE_COL = {'Offer': '3E7C3A', 'Interviewing': 'B8862A', 'Sourcing': 'B8862A', 'On hold': '5D5D5D'}
rows = [T['table_head']] + [[r['ar'] if AR else r['en'], dn(r['dept']), r['stage'][1] if AR else r['stage'][0], str(r['days']), cands(r['cands'])] for r in reqs]
for ri, row in enumerate(rows):
    cells = list(reversed(row)) if AR else row
    for ci, val in enumerate(cells):
        par = tbl.cell(ri, ci).text_frame.paragraphs[0]; set_runs(par, val)
        logical = 4 - ci if AR else ci
        if ri > 0 and logical == 2:
            par.runs[0].font.color.rgb = RGBColor.from_string(STAGE_COL[reqs[ri-1]['stage'][0]])
# 9 comparison
s = S[8]; set_paras(tx(s, 'Text 0'), [T['cmp_title']])
(ha, la), (hb, lb) = T['cmp']
if AR:
    set_paras(tx(s, 'Text 2'), [ha]); set_paras(tx(s, 'Text 3'), la); set_paras(tx(s, 'Text 5'), [hb]); set_paras(tx(s, 'Text 6'), lb)
else:
    set_paras(tx(s, 'Text 5'), [ha]); set_paras(tx(s, 'Text 6'), la); set_paras(tx(s, 'Text 8'), [hb]); set_paras(tx(s, 'Text 9'), lb)
# Arabic runs tagged as Arabic so spell-check and fonts behave
if AR:
    from pptx.oxml.ns import qn
    for s in S:
        for el in s.shapes._spTree.iter(qn('a:rPr'), qn('a:endParaRPr')):
            el.set('lang', 'ar-SA')
        for el in s.shapes._spTree.iter(qn('a:pPr')):
            if el.get('algn') == 'r': el.set('rtl', '1')
    for sh in S[8].shapes:
        if sh.has_text_frame: print('cmp rtl', [pp._p.pPr.get('rtl') if pp._p.pPr is not None else None for pp in sh.text_frame.paragraphs])
p.core_properties.title = T['cover'][0][0] + ' – ' + T['cover'][1][1]
p.save(out); print('saved', out)
