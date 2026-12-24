"""Preview of the HR financial management deck. Figures copied from the Power BI screenshots (30 Nov 2026)."""
import sys, copy
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt
from pptx.oxml.ns import qn
lang, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
AR = lang == 'ar'
L = lambda en, ar: ar if AR else en
# ---------- figures (from the screenshots) ----------
OFFICIAL_YTD = 21_594_767; NOV_OFFICIAL = 1_630_223
HR_YTD = 12_849_112; HR_BUDGET = 19_337_190; CASUAL = 8_701_626; CASUAL_NONHR = 8_153_252; CASUAL_HR = 548_374
HR_MONTHLY = [1_445_505, 1_498_606, 335_039, 1_367_684, 1_442_034, 1_207_516, 1_109_880, 1_296_002, 1_287_911, 1_086_924]
HR_MONTHLY.append(HR_YTD - sum(HR_MONTHLY))            # November, from the YTD total
assert abs(HR_MONTHLY[-1] - 772_012) <= 1
CC = [  # code, en, ar, budget, ytd, status
 ('300103', 'Human Capital – HQ', 'رأس المال البشري – المقر', 7_104_776, 5_571_211, 'ok'),
 ('300106', 'OD & TA Head – HQ', 'التطوير التنظيمي والاستقطاب – المقر', 7_024_868, 3_552_736, 'ok'),
 ('310102', 'HR & Admin – Al Jumum', 'الموارد البشرية والإدارية – الجموم', 3_991_618, 2_596_057, 'ok'),
 ('320102', 'HR & Admin – Khamis', 'الموارد البشرية والإدارية – خميس مشيط', 857_593, 769_173, 'ok'),
 ('330102', 'HR & Admin – Al Jouf', 'الموارد البشرية والإدارية – الجوف', 358_335, 359_479, 'over'),
 ('410060', 'HR – HQ', 'الموارد البشرية – المقر', 0, 457, 'zero')]
assert sum(c[3] for c in CC) == HR_BUDGET and abs(sum(c[4] for c in CC) - HR_YTD) <= 1   # rows add to 12,849,113: display rounding
SUBFN = [('Outsource Manpower', 'العمالة الخارجية', 8.7), ('Payroll & Benefits', 'الرواتب والمزايا', 4.6), ('Other HR Expenses', 'مصاريف موارد بشرية أخرى', 4.3),
 ('Learning & Development', 'التعلم والتطوير', 2.1), ('Organisation Development', 'التطوير التنظيمي', 1.1), ('Talent Acquisition', 'استقطاب المواهب', 0.6),
 ('HR Operations & Compliance', 'العمليات والامتثال', 0.3), ('Employee Relations', 'علاقات الموظفين', 0.0)]
LOC = [('Al Jumum', 'الجموم', 3.5), ('Khamis', 'خميس مشيط', 2.7), ('Al Jouf', 'الجوف', 1.3), ('Jeddah', 'جدة', 0.6), ('Head Office', 'المقر الرئيسي', 0.3), ('Qasim', 'القصيم', 0.2), ('Jazan', 'جازان', 0.1)]
TRAVEL_BUDGET = 2_403_660; TRAVEL_YTD = 1_558_104; TRAVEL_FIN = 60_967; TRAVEL_SUPP = 1_497_136
assert abs(TRAVEL_FIN + TRAVEL_SUPP - TRAVEL_YTD) <= 1   # 1,558,103 vs card 1,558,104: display rounding
TRAVEL = [('Local – hotel', 'محلي – فنادق', 1_070_798, 349_051), ('Local – fare', 'محلي – تذاكر', 635_907, 499_892), ('Local – others', 'محلي – أخرى', 345_574, 404_030),
 ('Local – car rental', 'محلي – تأجير سيارات', 161_213, 164_279), ('Foreign – air fare', 'خارجي – طيران', 117_151, 91_617), ('Foreign – hotel', 'خارجي – فنادق', 45_588, 32_984), ('Foreign – others', 'خارجي – أخرى', 27_429, 16_250)]
assert sum(t[2] for t in TRAVEL) == TRAVEL_BUDGET and abs(sum(t[3] for t in TRAVEL) - TRAVEL_YTD) <= 1
EST_2027 = 14_718_074
assert round(HR_YTD * 12 / 11 * 1.05) == EST_2027
M = lambda v, d=2: (f'{v/1e6:.{d}f} مليون' if AR else f'{v/1e6:.{d}f}M')
pct = lambda x, d=1: f'{x*100:.{d}f}%'
used = HR_YTD / HR_BUDGET; casual_share = CASUAL / OFFICIAL_YTD; nonhr_share = CASUAL_NONHR / CASUAL
mar_nov = (HR_MONTHLY[2], HR_MONTHLY[-1]); nov_vs_oct = HR_MONTHLY[-1] / HR_MONTHLY[-2] - 1
MON = L('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov', 'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر').split()
SRC_PREFIX = L('Preview — figures copied from Power BI screenshots, to be reconciled with the CSV export. ', 'معاينة – الأرقام منقولة من صور Power BI، وتُطابق لاحقًا مع ملفات CSV. ')
T = dict(
 footer=L('Confidential – preview  •  YTD to 30 Nov 2026', 'سري – معاينة  •  حتى 30 نوفمبر 2026'),
 cover=(L(['HR FINANCIAL REPORT'], ['التقرير المالي للموارد البشرية']), L(['HR Spend & Budget,', 'MMC & Hassad'], ['الموارد البشرية:', 'المصروفات والميزانية']),
        L(['Year to date, 1 January – 30 November 2026'], ['المطاحن الحديثة وحصاد – من بداية السنة حتى 30 نوفمبر 2026']),
        L(['Human Capital   •   Preview from Power BI screenshots   •   December 2026'], ['رأس المال البشري   •   معاينة من صور Power BI   •   ديسمبر 2026'])),
 msg_title=L('Three messages for management', 'ثلاث رسائل للإدارة'),
 msgs=L([('HR budget 66% used', f'HR cost centres spent SAR {M(HR_YTD)} of {M(HR_BUDGET)} approved, with 92% of the year elapsed.'),
         ('Casual labour leads', f'SAR {M(CASUAL)} YTD, {pct(casual_share,0)} of reported actuals; {pct(nonhr_share,0)} sits on non-HR cost centres.'),
         ('Two cost centres to act on', 'Al Jouf (330102) is over its annual budget; HR-HQ (410060) has spend against a zero budget.')],
        [('استُخدم 66% من ميزانية HR', f'صرفت مراكز تكلفة الموارد البشرية {M(HR_YTD)} ريال من {M(HR_BUDGET)} معتمدة، وقد مضى 92% من السنة.'),
         ('العمالة المؤقتة في المقدمة', f'{M(CASUAL)} ريال منذ بداية السنة، أي {pct(casual_share,0)} من الفعلي، و{pct(nonhr_share,0)} منها على مراكز غير HR.'),
         ('مركزان يحتاجان إجراء', 'الجوف (330102) تجاوز ميزانيته السنوية، والمقر (410060) عليه صرف مقابل ميزانية صفر.')]),
 kpi_title=L('HR spend at a glance', 'المصروفات في أرقام'),
 kpis=L([(M(OFFICIAL_YTD), 'Official reported actuals YTD (SAR), MMC & Hassad'), (M(HR_YTD), 'Spent by the 6 HR cost centres YTD (SAR)'),
         (pct(used), f'of the approved HR budget ({M(HR_BUDGET)}) used, 92% of the year elapsed'), (M(CASUAL), f'Casual labour YTD (SAR), {pct(casual_share,0)} of actuals')],
        [(M(OFFICIAL_YTD), 'الفعلي الرسمي منذ بداية السنة (ريال)، المطاحن الحديثة وحصاد'), (M(HR_YTD), 'صرف مراكز تكلفة الموارد البشرية الست (ريال)'),
         (pct(used), f'من ميزانية HR المعتمدة ({M(HR_BUDGET)}) مستخدمة، وقد مضى 92% من السنة'), (M(CASUAL), f'العمالة المؤقتة منذ بداية السنة (ريال)، {pct(casual_share,0)} من الفعلي')]),
 kpi_src=SRC_PREFIX + L('Power BI pages 2 and 4.', 'صفحتا 2 و4 في Power BI.'),
 takeaway=L('TAKEAWAY', 'الخلاصة'),
 line=(L('HR cost-centre spend by month', 'صرف مراكز HR شهريًا'),
       L(f'Most months ran between SAR 1.09M and 1.50M. March was {M(mar_nov[0])} (includes a −194,529 L&D reversal) and November {M(mar_nov[1])}, {pct(nov_vs_oct,0)} vs October.',
         f'أغلب الأشهر بين 1.09 و1.50 مليون ريال. مارس كان {M(mar_nov[0])} (يشمل عكس قيد تدريب بقيمة 194,529-)، ونوفمبر {M(mar_nov[1])}، بتغير {pct(nov_vs_oct,0)} عن أكتوبر.'),
       L('HR cost centres', 'مراكز HR'), SRC_PREFIX + L('SAR thousands. Power BI page 3.', 'بآلاف الريالات. صفحة 3 في Power BI.')),
 tbl_budget=(L('HR cost centres: budget vs reported', 'مراكز HR: الميزانية مقابل الفعلي'),
       L(['Cost centre', 'Approved budget', 'Reported YTD', 'Used', 'Status'], ['مركز التكلفة', 'الميزانية المعتمدة', 'الفعلي حتى تاريخه', 'المستخدم', 'الحالة'])),
 status=dict(ok=L('Within budget', 'ضمن الميزانية'), over=L('Over annual budget', 'تجاوز الميزانية'), zero=L('Spend vs zero budget', 'صرف بلا ميزانية')),
 total=L('Total', 'الإجمالي'),
 sub=(L('Outsourced manpower is the largest HR line', 'العمالة الخارجية أكبر بند في الموارد البشرية'),
      L('Outsource manpower (8.7M) is almost twice payroll & benefits (4.6M). Learning & development follows at 2.1M.',
        'العمالة الخارجية (8.7 مليون) قرابة ضعف الرواتب والمزايا (4.6 مليون)، ويليها التعلم والتطوير بـ2.1 مليون.'),
      SRC_PREFIX + L('SAR millions, rounded as shown in Power BI page 2.', 'بملايين الريالات، مقرّبة كما في صفحة 2 في Power BI.')),
 cas=(L('Casual labour sits mostly outside HR budgets', 'العمالة المؤقتة أغلبها خارج ميزانيات HR'),
      L(f'SAR {M(CASUAL)} YTD; {M(CASUAL_NONHR)} ({pct(nonhr_share,0)}) is booked on non-HR cost centres, led by packing in Al Jumum (2.15M) and Khamis (1.09M).',
        f'{M(CASUAL)} ريال منذ بداية السنة، منها {M(CASUAL_NONHR)} ({pct(nonhr_share,0)}) على مراكز غير HR، وأكبرها التعبئة في الجموم (2.15 مليون) وخميس مشيط (1.09 مليون).'),
      SRC_PREFIX + L('SAR millions by location. Power BI page 5.', 'بملايين الريالات حسب الموقع. صفحة 5 في Power BI.')),
 trv=(L('Travel: 65% of budget used, two lines over', 'السفر: 65% من الميزانية، وبندان متجاوزان'),
      L(f'SAR {M(TRAVEL_YTD)} reported against a {M(TRAVEL_BUDGET)} company-wide budget. Non-HR travel after Aug 2026 is not yet available, so usage is understated.',
        f'{M(TRAVEL_YTD)} ريال مقابل ميزانية {M(TRAVEL_BUDGET)} للشركة كلها. سفر غير HR بعد أغسطس 2026 غير متوفر بعد، فالاستخدام الفعلي أعلى من الظاهر.'),
      L(('Approved budget', 'Reported YTD'), ('الميزانية المعتمدة', 'الفعلي حتى تاريخه')),
      SRC_PREFIX + L('SAR thousands. Power BI page 10.', 'بآلاف الريالات. صفحة 10 في Power BI.')),
 plan_title=L('2027 HR estimate — not approved', 'تقدير 2027 للموارد البشرية – غير معتمد'),
 plan=L([(M(EST_2027), '2027 HR estimate — NOT APPROVED'), (M(HR_BUDGET), 'Approved HR budget 2026'), (M(HR_YTD), 'HR actuals 2026, to 30 Nov'), ('—', '2027 approved HR budget: not yet provided')],
        [(M(EST_2027), 'تقدير 2027 – غير معتمد'), (M(HR_BUDGET), 'ميزانية HR المعتمدة 2026'), (M(HR_YTD), 'فعلي HR لعام 2026 حتى 30 نوفمبر'), ('—', 'ميزانية 2027 المعتمدة: لم تصل بعد')]),
 plan_src=SRC_PREFIX + L('Estimate = 2026 actuals × 12/11 × 1.05 (Planning_Assumptions.csv). Power BI page 12.', 'التقدير = فعلي 2026 × 12/11 × 1.05 (Planning_Assumptions.csv). صفحة 12 في Power BI.'),
 dec=(L('Decisions and data needed', 'المطلوب من الإدارة'),
      L(['Item', 'Why it matters', 'Status', 'Owner', 'Due'], ['البند', 'السبب', 'الحالة', 'المسؤول', 'الموعد']),
      L([['Approve 2027 HR budget', '2027 tracking has no approved baseline', 'Pending'], ['Confirm 310102 budget', 'Two conflicting 2026 budget sources', 'Pending'],
         ['Act on 330102 Al Jouf', '100.3% of annual budget used', 'Open'], ['Budget for 410060 HR-HQ', 'Spend of 457 against a zero budget', 'Open'],
         ['Non-HR travel, Sep–Nov', 'Travel usage of 65% is understated', 'Pending']],
        [['اعتماد ميزانية HR لعام 2027', 'لا يوجد أساس معتمد لمتابعة 2027', 'معلّق'], ['تأكيد ميزانية 310102', 'مصدران متعارضان لميزانية 2026', 'معلّق'],
         ['إجراء بشأن 330102 الجوف', 'استخدم 100.3% من الميزانية السنوية', 'مفتوح'], ['ميزانية لـ410060 المقر', 'صرف 457 مقابل ميزانية صفر', 'مفتوح'],
         ['بيانات سفر غير HR لسبتمبر–نوفمبر', 'نسبة استخدام السفر 65% أقل من الحقيقة', 'معلّق']]),
      L('To confirm', 'يُحدَّد')),
 dq=(L('Data quality and coverage', 'جودة البيانات وحدود التغطية'),
     L(['Item', 'Effect on the figures', 'Count / value', 'Power BI page', 'Status'], ['البند', 'الأثر على الأرقام', 'العدد / القيمة', 'صفحة Power BI', 'الحالة']),
     L([['High-severity item', 'Pending review before sign-off', '1', '14', 'Pending'], ['Actuals but no budget', 'Utilisation not computed', '4 cost centres', '11', 'Open'],
        ['Zero budget with spend', 'Shown as spend vs zero budget', '14 cost centres', '11', 'Open'], ['Supplementary travel', 'Not verified against Finance', 'SAR 1.50M', '9', 'Pending'],
        ['310816 classification', 'Non-HR until Finance confirms', '1 cost centre', '7', 'Pending']],
       [['بند عالي الخطورة', 'بانتظار المراجعة قبل الاعتماد', '1', '14', 'معلّق'], ['فعلي بدون ميزانية', 'لا تُحسب نسبة الاستخدام', '4 مراكز', '11', 'مفتوح'],
        ['ميزانية صفر مع صرف', 'يظهر كصرف بلا ميزانية', '14 مركزًا', '11', 'مفتوح'], ['السفر التكميلي', 'غير مطابق مع المالية', '1.50 مليون ريال', '9', 'معلّق'],
        ['تصنيف 310816', 'غير HR حتى تؤكد المالية', 'مركز واحد', '7', 'معلّق']]))
)
NOTES = L([
 'Preview only. Every figure is copied from the Power BI screenshots of 17 Dec 2026 and will be replaced by the CSV export, then reconciled to Power BI.',
 'Each message is backed by a later slide.',
 'Official actuals = Finance reported actuals for MMC and Hassad, all cost centres in scope. Utilisation = HR cost-centre reported actuals ÷ approved HR cost-centre budget (same scope). 92% = 11 of 12 months.',
 'November is derived as HR YTD minus January–October (772,011; Power BI shows 772,012 because of rounding).',
 'Used = reported YTD ÷ approved annual budget. Annual budgets are not phased by month, so no YTD budget variance is shown. The rows add up to 12,849,113 against a total of 12,849,112 (display rounding in Power BI).',
 'Sub-function comes from GL_Mapping.csv. Values are the rounded labels from the Power BI chart; the export will give exact figures.',
 'Casual labour = GL 61030507 for MMC and Hassad from the casual-labour extract plus casual labour on HR cost centres, de-duplicated by month.',
 'Combined YTD = Finance lines + supplementary travel (Jan–Aug 2026). Lines matched to Finance are excluded to avoid double counting.',
 'The estimate is an analytical scenario, excluded from every approved-budget measure.',
 'Owners and due dates to be agreed in the meeting.',
 'Full detail stays in Power BI: page 13 Transaction Details and page 14 Data Quality.', ''],
 ['معاينة فقط. كل الأرقام منقولة من صور Power BI بتاريخ 17 ديسمبر 2026، وتُستبدل بملفات CSV المصدّرة ثم تُطابق مع Power BI.',
 'كل رسالة لها شريحة تشرحها لاحقًا.',
 'الفعلي الرسمي = الفعلي المسجل في المالية للمطاحن الحديثة وحصاد لكل مراكز التكلفة. نسبة الاستخدام = فعلي مراكز HR ÷ ميزانيتها المعتمدة (النطاق نفسه). 92% = 11 شهرًا من 12.',
 'نوفمبر محسوب كإجمالي HR منذ بداية السنة ناقص يناير إلى أكتوبر (772,011، ويظهر 772,012 في Power BI بسبب التقريب).',
 'المستخدم = الفعلي حتى تاريخه ÷ الميزانية السنوية المعتمدة. الميزانيات غير موزعة شهريًا، فلا يُعرض انحراف حتى تاريخه. مجموع الصفوف 12,849,113 مقابل إجمالي 12,849,112 (تقريب في عرض Power BI).',
 'الفئة الفرعية من GL_Mapping.csv. القيم مقرّبة من عناوين الرسم في Power BI، والتصدير يعطي الأرقام الدقيقة.',
 'العمالة المؤقتة = الحساب 61030507 للمطاحن الحديثة وحصاد من مستخلص العمالة المؤقتة، مع العمالة المؤقتة على مراكز HR، بدون تكرار حسب الشهر.',
 'الفعلي المجمّع = سطور المالية + السفر التكميلي (يناير–أغسطس 2026). السطور المطابقة للمالية مستبعدة لتجنب الازدواج.',
 'التقدير سيناريو تحليلي، ومستبعد من كل مقاييس الميزانية المعتمدة.',
 'المسؤولون والمواعيد تُحدَّد في الاجتماع.',
 'التفاصيل الكاملة في Power BI: صفحة 13 تفاصيل المعاملات، وصفحة 14 جودة البيانات.', ''])

p = Presentation(src); S = list(p.slides)
def tx(slide, name): return [sh for sh in slide.shapes if sh.name == name][0]
def set_runs(par, text):
    rs = par.runs; rs[0].text = text
    for r in rs[1:]: r._r.getparent().remove(r._r)
def set_paras(shape, texts):
    tf = shape.text_frame; ps_ = tf.paragraphs
    while len(ps_) < len(texts): tf._txBody.append(copy.deepcopy(ps_[-1]._p)); ps_ = tf.paragraphs
    for extra in ps_[len(texts):]: extra._p.getparent().remove(extra._p)
    for par, t in zip(tf.paragraphs, texts): set_runs(par, t)
def by_text(slide, start): return [sh for sh in slide.shapes if sh.has_text_frame and sh.text_frame.text.startswith(start)]
for i, s in enumerate(S, 1):
    for sh in by_text(s, '[Security classification]'): set_paras(sh, [T['footer']])
    for sh in s.shapes:
        if sh.has_text_frame and sh.text_frame.text.strip().isdigit() and sh.left > Inches(12): set_paras(sh, [str(i)])
    s.notes_slide.notes_text_frame.text = NOTES[i-1]
s = S[0]
for nm, t in zip(['Text 0', 'Text 1', 'Text 2', 'Text 3'], T['cover']): set_paras(tx(s, nm), t)
s = S[1]; set_paras(tx(s, 'Text 0'), [T['msg_title']])
for h, (a, b) in zip(['Text 3', 'Text 7', 'Text 11'] if AR else ['Text 6', 'Text 10', 'Text 14'], T['msgs']):
    set_paras(tx(s, h), [a]); set_paras(tx(s, 'Text %d' % (int(h.split()[1]) + 1)), [b])
def kpi_slide(s, title, cards, srcline):
    set_paras(tx(s, 'Text 0'), [title])
    for v, (a, b) in zip(['Text 2', 'Text 5', 'Text 8', 'Text 11'] if AR else ['Text 5', 'Text 8', 'Text 11', 'Text 14'], cards):
        sh = tx(s, v); set_paras(sh, [a])
        if len(a) > 7: sh.text_frame.paragraphs[0].runs[0].font.size = Pt(26)
        set_paras(tx(s, 'Text %d' % (int(v.split()[1]) + 1)), [b])
    set_paras(tx(s, 'Text 13' if AR else 'Text 16'), [srcline])
kpi_slide(S[2], T['kpi_title'], T['kpis'], T['kpi_src'])
src_proto = copy.deepcopy(tx(S[2], 'Text 13')._element) if AR else None
def chart_of(slide): return [sh for sh in slide.shapes if sh.has_chart][0].chart
def tahoma(ch):
    for el in ch._chartSpace.iter():
        if el.get('typeface') == 'Arial': el.set('typeface', 'Tahoma')
def take(slide, title, text, srcline):
    set_paras(tx(slide, 'Text 0'), [title])
    if AR:
        set_paras(tx(slide, 'Text 2'), [T['takeaway']]); set_paras(tx(slide, 'Text 3'), [text])
        el = copy.deepcopy(src_proto); mx = max(int(e.get('id')) for e in slide.shapes._spTree.iter(qn('p:cNvPr')))
        for e in el.iter(qn('p:cNvPr')): e.set('id', str(mx + 1)); e.set('name', 'Source')
        slide.shapes._spTree.append(el); sh = slide.shapes[-1]; sh.top = Inches(6.55); set_paras(sh, [srcline])
    else:
        set_paras(tx(slide, 'Text 5'), [T['takeaway']]); set_paras(tx(slide, 'Text 6'), [text]); set_paras(tx(slide, 'Text 7'), [srcline])
def fmt(ch, f, axis_f=None):
    pl = ch.plots[0]; pl.has_data_labels = True; pl.data_labels.number_format = f; pl.data_labels.number_format_is_linked = False
    for se in pl.series: se.data_labels.number_format = f; se.data_labels.number_format_is_linked = False
    ch.value_axis.maximum_scale = None; ch.value_axis.minimum_scale = None
    ch.value_axis.tick_labels.number_format = axis_f or f; ch.value_axis.tick_labels.number_format_is_linked = False
def bar(slide, cats, series, f, title, text, srcline):
    cd = CategoryChartData(); cd.categories = cats
    for nm, vals in series: cd.add_series(nm, vals)
    ch = chart_of(slide); ch.replace_data(cd); fmt(ch, f); ch.has_legend = len(series) > 1
    if ch.has_legend: ch.legend.include_in_layout = False
    take(slide, title, text, srcline)
    if AR: tahoma(ch)
# 4 monthly HR spend (line, SAR thousands)
cd = CategoryChartData(); cd.categories = MON; cd.add_series(T['line'][2], [round(v / 1000) for v in HR_MONTHLY])
ch = chart_of(S[3]); ch.replace_data(cd); fmt(ch, '#,##0'); ch.has_legend = False
for se in ch.plots[0].series: se.smooth = False
take(S[3], T['line'][0], T['line'][1], T['line'][3])
if AR: tahoma(ch)
# tables
STATUS_COL = {'ok': '3E7C3A', 'over': 'B8862A', 'zero': 'B8862A'}
def grow(tbl, n):
    trs = tbl._tbl.tr_lst
    while len(tbl._tbl.tr_lst) < n:
        k = len(tbl._tbl.tr_lst); src_tr = trs[1 + (k - 1) % 2]   # keep the zebra pattern
        tbl._tbl.append(copy.deepcopy(src_tr))
def fill_table(slide, title, rows, colors=None, bold_last=False):
    set_paras(tx(slide, 'Text 0'), [title])
    tbl = [sh for sh in slide.shapes if sh.has_table][0].table; grow(tbl, len(rows))
    for ri, row in enumerate(rows):
        cells = list(reversed(row)) if AR else row
        for ci, val in enumerate(cells):
            cell = tbl.cell(ri, ci); par = cell.text_frame.paragraphs[0]; set_runs(par, val)
            logical = 4 - ci if AR else ci
            r0 = par.runs[0]
            if ri > 0 and colors and logical == 2 and colors[ri - 1]: r0.font.color.rgb = RGBColor.from_string(colors[ri - 1]); r0.font.bold = True
            elif ri > 0 and logical == 0: r0.font.bold = True
            elif ri > 0: r0.font.bold = False; r0.font.color.rgb = RGBColor.from_string('302829')
            if ri > 0 and bold_last and ri == len(rows) - 1:
                r0.font.bold = True; cell.fill.solid(); cell.fill.fore_color.rgb = RGBColor.from_string('F1DAB0')
    return tbl
rows = [T['tbl_budget'][1]]; cols = []
for code, en, ar, b, y, st in CC:
    rows.append([f'{code} – {L(en, ar)}', f'{b:,}', f'{y:,}', pct(y / b) if b else '—', T['status'][st]])
rows.append([T['total'], f'{HR_BUDGET:,}', f'{HR_YTD:,}', pct(used), T['status']['ok']])
# status is logical column 4 here, colour it; reuse colour hook on column 4
tbl = fill_table(S[4], T['tbl_budget'][0], rows, bold_last=True)
for ri, (_, _, _, _, _, st) in enumerate(CC, 1):
    c = tbl.cell(ri, 0 if AR else 4).text_frame.paragraphs[0].runs[0]; c.font.color.rgb = RGBColor.from_string(STATUS_COL[st]); c.font.bold = st != 'ok'
for ri in range(1, len(rows)):          # numbers right-aligned
    for ci in ((1, 2, 3) if not AR else (1, 2, 3)):
        tbl.cell(ri, ci).text_frame.paragraphs[0].alignment = 3 if not AR else 3
xml_bar = chart_of(S[5]).plots[0]._element
xml_bar.find(qn('c:barDir')).set('val', 'bar')
bar(S[5], [L(e, a) for e, a, _ in SUBFN], [(L('YTD', 'منذ بداية السنة'), [v for *_, v in SUBFN])], '0.0', T['sub'][0], T['sub'][1], T['sub'][2])
chart_of(S[5]).category_axis.reverse_order = True
bar(S[6], [L(e, a) for e, a, _ in LOC], [(L('Casual labour YTD', 'العمالة المؤقتة'), [v for *_, v in LOC])], '0.0', T['cas'][0], T['cas'][1], T['cas'][2])
bar(S[7], [L(e, a) for e, a, _, _ in TRAVEL], [(T['trv'][2][0], [round(b / 1000) for *_, b, _ in TRAVEL]), (T['trv'][2][1], [round(y / 1000) for *_, y in TRAVEL])],
    '#,##0', T['trv'][0], T['trv'][1], T['trv'][3])
kpi_slide(S[8], T['plan_title'], T['plan'], T['plan_src'])
dec_rows = [T['dec'][1]] + [r + [T['dec'][3], T['dec'][3]] for r in T['dec'][2]]
fill_table(S[9], T['dec'][0], dec_rows, colors=['B8862A'] * 5)
dq_rows = [T['dq'][1]] + T['dq'][2]
fill_table(S[10], T['dq'][0], dq_rows)
for ri in range(1, len(dq_rows)):   # status colour in last column
    c = [sh for sh in S[10].shapes if sh.has_table][0].table.cell(ri, 0 if AR else 4).text_frame.paragraphs[0].runs[0]
    c.font.color.rgb = RGBColor.from_string('B8862A'); c.font.bold = True
if AR:
    for s in S:
        for el in s.shapes._spTree.iter(qn('a:rPr'), qn('a:endParaRPr')): el.set('lang', 'ar-SA')
        for el in s.shapes._spTree.iter(qn('a:pPr')):
            if el.get('algn') == 'r': el.set('rtl', '1')
p.core_properties.title = T['cover'][0][0]
p.save(out); print('saved', out)
