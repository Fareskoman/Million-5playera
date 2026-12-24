"""Builds the small test files with known results (run: python3 tests/make_test_data.py)."""
import os, datetime as dt, random
from openpyxl import Workbook

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ModernMills-Analyzer', 'test-data')
D = dt.date


def save(rel, sheets):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    wb = Workbook()
    wb.remove(wb.active)
    for name, rows, fmts in sheets:
        ws = wb.create_sheet(name)
        for r in rows:
            ws.append(r)
        for (col, fmt) in (fmts or {}).items():
            for cell in ws[col]:
                if isinstance(cell.value, (dt.date, dt.datetime)):
                    cell.number_format = fmt
    wb.save(path)


def orders_sheet(rows, title=True):
    head = []
    if title:
        head = [['شركة المطاحن الحديثة - Modern Mills'], ['تقرير الطلبات - الربع الأول 2026'], []]
    return head + [['Order No', 'Order Date', 'رمز الفرع', 'Customer', 'Order Value', 'Currency']] + rows


# 01: two orders (500, 200), three payments for the first. Expected: 2 orders, total 700 after linking.
save('01-orders-payments/orders.xlsx', [('Orders', orders_sheet([
    ['ORD-1', D(2026, 1, 15), '001', 'شركة الريان', 500, 'SAR'],
    ['ORD-2', D(2026, 2, 10), '002', 'Al Noor Trading', 200, 'SAR'],
    ['الإجمالي', None, None, None, 700, None],
]), {'B': 'yyyy-mm-dd'})])
save('01-orders-payments/payments.xlsx', [('Payments', [
    ['Payment ID', 'Order No', 'Payment Date', 'Paid Amount'],
    ['P-01', 'ORD-1', D(2026, 1, 20), 100],
    ['P-02', 'ORD-1', D(2026, 2, 5), 150],
    ['P-03', 'ORD-1', D(2026, 3, 1), 250],
], {'C': 'dd/mm/yyyy'})])

# 02: branch code 001 kept as text on both sides; Arabic header vs English header.
branches = [['Branch Code', 'Branch Name', 'Region'],
            ['001', 'Riyadh Main', 'Central'], ['002', 'Jeddah Port', 'Western'], ['003', 'Dammam', 'Eastern'],
            ['004', 'Qassim', 'Central'], ['005', 'Abha', 'Southern'], ['006', 'Tabuk', 'Northern']]
save('02-branch-code-001/orders.xlsx', [('Orders', orders_sheet([
    ['ORD-1', D(2026, 1, 15), '001', 'شركة الريان', 500, 'SAR'],
    ['ORD-2', D(2026, 2, 10), '002', 'Al Noor Trading', 200, 'SAR'],
    ['ORD-3', D(2026, 2, 12), '001', 'مؤسسة الفجر', 300, 'SAR'],
], title=False), {'B': 'yyyy-mm-dd'})])
save('02-branch-code-001/branches.xlsx', [('دليل الفروع', branches, None)])

# 03: duplicate key: code 002 appears twice with two different names.
save('03-duplicate-key/orders.xlsx', [('Orders', orders_sheet([
    ['ORD-1', D(2026, 1, 15), '001', 'شركة الريان', 500, 'SAR'],
    ['ORD-2', D(2026, 2, 10), '002', 'Al Noor Trading', 200, 'SAR'],
    ['ORD-3', D(2026, 2, 12), '002', 'مؤسسة الفجر', 300, 'SAR'],
], title=False), {'B': 'yyyy-mm-dd'})])
save('03-duplicate-key/branches_dup.xlsx', [('Branches', branches + [['002', 'Jeddah Corniche', 'Western']], None)])

# 04: one order row whose branch code (009) is not in the directory.
save('04-unmatched-row/orders.xlsx', [('Orders', orders_sheet([
    ['ORD-1', D(2026, 1, 15), '001', 'شركة الريان', 500, 'SAR'],
    ['ORD-2', D(2026, 2, 10), '002', 'Al Noor Trading', 200, 'SAR'],
    ['ORD-3', D(2026, 2, 20), '009', 'Desert Foods', 120, 'SAR'],
], title=False), {'B': 'yyyy-mm-dd'})])
save('04-unmatched-row/branches.xlsx', [('دليل الفروع', branches, None)])

# 05: long Arabic names to test wrapping in slides and tables.
long_branch = 'فرع المنطقة الشرقية الرئيسي لخدمات التوزيع والتخزين المبرد والمستودعات الإقليمية'
rows = []
day = D(2026, 1, 3)
names = [long_branch, 'فرع الرياض', 'فرع جدة A-12', 'Riyadh Q3 Hub']
for i in range(36):
    rows.append([f'S-{i+1:03d}', day + dt.timedelta(days=i * 2), names[i % 4], 'دقيق فاخر 45 كجم' if i % 2 else 'نخالة القمح', 1000 + (i % 5) * 250])
save('05-long-arabic-title/مبيعات الفروع حسب المنطقة والمنتج للربع الأول من عام 2026.xlsx', [(
    'المبيعات', [['تقرير مبيعات الفروع التفصيلي حسب المنطقة والمنتج وقنوات التوزيع للربع الأول من عام ٢٠٢٦'], [],
                 ['رقم الفاتورة', 'التاريخ', 'اسم الفرع', 'المنتج', 'قيمة المبيعات']] + rows, {'B': 'yyyy-mm-dd'})])

# 07: a messy sheet: titles, repeated header, totals, unreadable cell, ambiguous text dates,
# blank vs zero, two currencies, Arabic-Indic digits, codes with leading zeros, a partial last month.
hdr = ['رقم الطلب', 'رقم البند', 'تاريخ الطلب', 'رمز الفرع', 'المنتج', 'الكمية', 'المبلغ', 'العملة', 'نسبة الخصم']
messy = [['Modern Mills Co.'], ['Monthly order lines report'], [], hdr]
random.seed(7)
order = 100
prod = ['دقيق فاخر', 'نخالة', 'دقيق أبيض', 'Semolina']
lines = []
d0 = D(2026, 1, 1)
for k in range(60):
    if k % 3 == 0:
        order += 1
    d = d0 + dt.timedelta(days=int(k * 74 / 60))  # Jan 1 .. Mar 15
    if d > D(2026, 3, 15):
        d = D(2026, 3, 15)
    amt = 100 + (k % 7) * 50
    lines.append([f'SO-{order}', (k % 3) + 1, d.strftime('%d/%m/%Y'), f'{(k % 4) + 1:03d}', prod[k % 4], (k % 5) + 1, amt, 'SAR' if k % 10 else 'USD', f'{(k % 4) * 5}%'])
lines[4][2] = '03/04/2026'.replace('04', '01')  # 03/01/2026: ambiguous text date
lines[5][2] = '05/02/2026'  # ambiguous
lines[6][6] = '١٬٢٥٠'  # Arabic digits = 1250
lines[7][6] = 'n/a'  # unreadable amount
lines[8][6] = 0  # real zero
lines[9][6] = None  # blank
messy += lines[:30] + [hdr] + lines[30:] + [['المجموع', None, None, None, None, None, 99999, None, None]]
save('07-messy-sheet/order_lines_messy.xlsx', [('Lines', messy, None), ('Notes', [['هذه ورقة ملاحظات بلا بيانات جدولية']], None)])

# 09: a broken file.
os.makedirs(os.path.join(ROOT, '09-broken-file'), exist_ok=True)
with open(os.path.join(ROOT, '09-broken-file', 'broken.xlsx'), 'wb') as f:
    f.write(b'PK\x03\x04 this is not really a workbook ' + bytes(range(64)))

print('ok', ROOT)

# 06: two months with the same columns (stack), CSV with Arabic headers; Feb uses Arabic-Indic digits.
# All dates have day <= 12, so the day/month order must be confirmed by the user.
import csv
os.makedirs(os.path.join(ROOT, '06-append-months'), exist_ok=True)
def write_csv(name, rows, enc='utf-8-sig'):
    with open(os.path.join(ROOT, '06-append-months', name), 'w', newline='', encoding=enc) as f:
        csv.writer(f).writerows(rows)
h = ['رقم الفاتورة', 'التاريخ', 'رمز الفرع', 'المبيعات']
write_csv('sales_jan.csv', [h] + [[f'INV-{i:03d}', f'{(i % 12) + 1:02d}/01/2026', f'{(i % 3) + 1:03d}', 1000 + i * 10] for i in range(1, 13)])
ar = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')
write_csv('sales_feb.csv', [h] + [[f'INV-{i:03d}', f'{(i % 12) + 1:02d}/02/2026', f'{(i % 3) + 1:03d}', f'{900 + i * 10:,}'.translate(ar).replace(',', '٬')] for i in range(13, 25)])
print('csv ok')
