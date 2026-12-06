"""Checks the exported files: PPTX structure/direction/fonts/charts, XLSX types, PDF text. Run: python3 tests/verify_outputs.py <outDir>"""
import sys, os, glob, zipfile, re, json, subprocess
from pptx import Presentation
from pptx.util import Emu
from openpyxl import load_workbook
import datetime as dt

OUT = sys.argv[1]
res = []
def check(name, ok, detail=None):
    res.append((name, bool(ok)))
    print(('PASS ' if ok else 'FAIL ') + name + (('  -> ' + str(detail)) if detail is not None else ''))

for f in sorted(glob.glob(os.path.join(OUT, '*Deck_*.pptx'))):
    lang = 'AR' if '_AR_' in f else 'EN'
    tag = os.path.basename(f)
    prs = Presentation(f)
    check(f'{tag}: 16:9', abs(prs.slide_width / prs.slide_height - 16 / 9) < 0.01, (prs.slide_width, prs.slide_height))
    z = zipfile.ZipFile(f)
    slides_xml = [z.read(n).decode('utf8') for n in sorted(z.namelist()) if re.match(r'ppt/slides/slide\d+\.xml$', n)]
    charts = [n for n in z.namelist() if re.match(r'ppt/charts/chart\d+\.xml$', n)]
    check(f'{tag}: native PowerPoint charts present', len(charts) >= 1, len(charts))
    tables = sum(1 for s in prs.slides for sh in s.shapes if sh.has_table)
    check(f'{tag}: editable tables present', tables >= 1, tables)
    texts = sum(1 for s in prs.slides for sh in s.shapes if sh.has_text_frame and sh.text_frame.text.strip())
    check(f'{tag}: titles/paragraphs are editable text boxes', texts >= len(prs.slides) * 2, texts)
    allx = ''.join(slides_xml)
    rtl = len(re.findall(r'rtl="1"', allx))
    if lang == 'AR':
        check(f'{tag}: Arabic paragraphs set RTL + right aligned', rtl > 10 and 'algn="r"' in allx, rtl)
        check(f'{tag}: Arabic body font Tahoma (cs + latin)', 'typeface="Tahoma"' in allx)
        heads = set(re.findall(r'<a:latin typeface="([^"]+)"', allx))
        check(f'{tag}: heading font Co Headline or declared fallback', bool(heads & {'Co Headline', 'Tahoma'}), heads)
    else:
        # English paragraphs LTR; an Arabic note kept as-is would be RTL
        check(f'{tag}: English paragraphs LTR/left aligned', 'algn="l"' in allx)
        heads = set(re.findall(r'<a:latin typeface="([^"]+)"', allx))
        check(f'{tag}: heading Gotham or declared fallback, body Arial', ('Gotham' in heads or 'Arial' in heads) and 'Arial' in heads, heads)
    sizes = sorted(set(int(x) / 100 for x in re.findall(r'<a:rPr[^>]* sz="(\d+)"', allx)))
    print('   font sizes used:', sizes)
    # overflow check: text boxes inside slide
    W, H = prs.slide_width, prs.slide_height
    bad = [(i + 1, sh.name) for i, s in enumerate(prs.slides) for sh in s.shapes if sh.left is not None and (sh.left < 0 or sh.top < 0 or sh.left + sh.width > W + 10 or sh.top + sh.height > H + 10)]
    check(f'{tag}: every shape inside the slide', not bad, bad[:5])
    for i, s in enumerate(prs.slides):
        t = [sh.text_frame.text for sh in s.shapes if sh.has_text_frame and sh.text_frame.text.strip()]
        print(f'   slide {i+1}:', ' | '.join(x.replace("\n", " / ")[:90] for x in t[:3]))

for f in sorted(glob.glob(os.path.join(OUT, '*Data_*.xlsx'))):
    tag = os.path.basename(f)
    wb = load_workbook(f)
    print('  sheets:', wb.sheetnames)
    data = wb.worksheets[1]
    hdr = [c.value for c in data[1]]
    rows = list(data.iter_rows(min_row=2, values_only=True))
    check(f'{tag}: filtered data rows with source file/sheet/row', len(rows) > 0 and isinstance(rows[0][2], int), (len(rows), rows[0][:3]))
    types = {}
    for i, h in enumerate(hdr):
        vals = [r[i] for r in rows if r[i] is not None]
        types[h] = type(vals[0]).__name__ if vals else None
    print('  types:', types)
    check(f'{tag}: dates stored as dates', any(t == 'datetime' for t in types.values()))
    check(f'{tag}: amounts stored as numbers', any(t in ('int', 'float') for h, t in types.items() if h and h not in (hdr[2],)))
    codes = [r[i] for r in rows for i, h in enumerate(hdr) if h and ('رمز' in str(h) or 'code' in str(h).lower())]
    check(f'{tag}: codes keep leading zeros as text', codes and all(isinstance(c, str) for c in codes if c is not None) and any(str(c).startswith('0') for c in codes), codes[:4])
    rtl = 'rightToLeft="1"' in zipfile.ZipFile(f).read('xl/workbook.xml').decode() or any(ws.sheet_view.rightToLeft for ws in wb.worksheets)
    if '_AR_' in f: check(f'{tag}: Arabic workbook opens right-to-left', rtl)
    summ = wb.worksheets[0]
    print('  summary:', [[c for c in r if c is not None][:3] for r in summ.iter_rows(min_row=1, max_row=5, values_only=True)])

for f in sorted(glob.glob(os.path.join(OUT, '*Report_*.pdf'))):
    tag = os.path.basename(f)
    txt = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True, text=True).stdout
    pages = subprocess.run(['pdfinfo', f], capture_output=True, text=True).stdout
    np = re.search(r'Pages:\s+(\d+)', pages).group(1)
    if '_AR' in tag:
        check(f'{tag}: Arabic text extractable/searchable', 'أهم النتائج' in txt or 'النتائج' in txt, np + ' pages')
    else:
        check(f'{tag}: English text extractable', 'Key findings' in txt, np + ' pages')
    fonts = subprocess.run(['pdffonts', f], capture_output=True, text=True).stdout
    print('  fonts:', ' / '.join(l.split()[0] for l in fonts.splitlines()[2:]))

print(f"\n{sum(1 for _, ok in res if ok)}/{len(res)} output checks passed")
sys.exit(0 if all(ok for _, ok in res) else 1)
