/*
 * End-to-end test of the user build, opened from file:// with the network switched off.
 * Run: node tests/e2e.js <outDir>
 * Needs Playwright + Chromium (dev machine only; the app itself needs neither).
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'ModernMills-Analyzer');
const TD = path.join(APP, 'test-data');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out'));
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  → ' + JSON.stringify(detail) : '')); }

async function openApp(browser, label) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, acceptDownloads: true, locale: 'ar-SA' });
  await ctx.setOffline(true);
  const external = [];
  await ctx.route('**/*', r => { const u = r.request().url(); if (/^(file|data|blob):/.test(u)) r.continue(); else { external.push(u); r.abort(); } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto('file://' + path.join(APP, 'index.html'));
  return { ctx, page, errors, external, label };
}
async function load(page, files) {
  // Sent as buffers so Arabic file names reach the page unchanged (Playwright path uploads drop them here).
  await page.setInputFiles('#fileInput', files.map(f => ({ name: path.basename(f), mimeType: 'application/octet-stream', buffer: fs.readFileSync(path.join(TD, f)) })));
  await page.waitForFunction(() => MMApp.state.files.length && MMApp.state.files.every(f => f.status !== 'loading'), null, { timeout: 30000 });
  await page.waitForTimeout(150);
}
const R = (page, fn, arg) => page.evaluate(fn, arg);
async function shot(page, name) { await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true }); }
async function finish(app) {
  check(app.label + ': no script errors', app.errors.length === 0, app.errors.slice(0, 3));
  check(app.label + ': no external requests', app.external.length === 0, app.external.slice(0, 3));
  await app.ctx.close();
}

(async () => {
  const browser = await chromium.launch();

  // ---- 1. Two orders (500, 200), three payments for the first ----
  {
    const app = await openApp(browser, '01 orders+payments'); const p = app.page;
    check('01: workspace starts empty', await R(p, () => MMApp.state.files.length === 0 && !!document.querySelector('.drop')));
    await load(p, ['01-orders-payments/orders.xlsx', '01-orders-payments/payments.xlsx']);
    const hdr = await R(p, () => MMApp.state.files[0].sheets[0].headerIndex);
    check('01: header row found under the title rows (Excel row 4)', hdr === 3, hdr);
    const total = await R(p, () => MMApp.state.tables[0].issues.totalRows.map(r => r.row));
    check('01: total row detected and excluded', total.length === 1 && total[0] === 7, total);
    const grain = await R(p, () => MMApp.state.tables.map(t => t.grain.code));
    check('01: payments read as rows within an order', grain[1] === 'grainLineWithin', grain);
    const before = await R(p, () => MMApp.state.relations.map(r => r.status));
    check('01: link suggested, not applied before review', before.length === 1 && before[0] === 'proposed', before);
    await p.click('button[data-step="links"]');
    await p.click('button[data-act="rel-status"][data-v="accepted"]');
    await shot(p, '01-links');
    const imp = await R(p, () => document.body.innerText.includes('1,700') && document.body.innerText.includes('700'));
    check('01: link impact shows kept 700 vs plain sum 1,700', imp);
    const k = await R(p, () => ({ rows: MMApp.result.joined.rows.length, kpis: MMApp.result.kpis.map(k => [k.id, k.value]) }));
    check('01: 4 joined rows, order count stays 2', k.rows === 4 && k.kpis.find(x => x[0] === 'entities')[1] === 2, k);
    check('01: order value stays 700 after linking', k.kpis.find(x => x[0] === 'total')[1] === 700, k);
    await finish(app);
  }

  // ---- 2. Branch code 001, Arabic header vs English header ----
  {
    const app = await openApp(browser, '02 branch 001'); const p = app.page;
    await load(p, ['02-branch-code-001/orders.xlsx', '02-branch-code-001/branches.xlsx']);
    const r = await R(p, () => { const st = MMApp.state, rel = st.relations[0]; const c = st.tablesById[rel.childTable], pa = st.tablesById[rel.parentTable];
      return { child: c.columns.find(x => x.key === rel.childCols[0]).name, parent: pa.columns.find(x => x.key === rel.parentCols[0]).name, unmatched: rel.check.unmatchedCount, code: c.records[0].v[rel.childCols[0]] }; });
    check('02: "رمز الفرع" matched with "Branch Code" by values', r.child === 'رمز الفرع' && r.parent === 'Branch Code', r);
    check('02: code 001 keeps its leading zeros', r.code === '001', r.code);
    check('02: no unmatched rows', r.unmatched === 0, r.unmatched);
    await p.click('button[data-step="links"]');
    await p.click('button[data-act="rel-status"][data-v="accepted"]');
    const by = await R(p, () => MMApp.result.byDim.items.map(i => [i.value, i.v]));
    check('02: sales by branch name after link', JSON.stringify(by) === JSON.stringify([['Riyadh Main', 800], ['Jeddah Port', 200]]), by);
    await finish(app);
  }

  // ---- 3. Duplicate key with two names ----
  {
    const app = await openApp(browser, '03 duplicate key'); const p = app.page;
    await load(p, ['03-duplicate-key/orders.xlsx', '03-duplicate-key/branches_dup.xlsx']);
    await p.click('button[data-step="links"]');
    const c = await R(p, () => MMApp.state.relations[0].check.conflicts.map(x => ({ key: x.label, n: x.indices.length })));
    check('03: duplicate code 002 with two names shown as conflict', c.length === 1 && c[0].key === '002' && c[0].n === 2, c);
    check('03: both rows displayed for the decision', await R(p, () => document.querySelectorAll('input[data-act="resolve"]').length === 2));
    await p.click('button[data-act="rel-status"][data-v="accepted"]');
    const pending = await R(p, () => MMApp.result.byDim.items.map(i => i.value).includes(MM.A.CONFLICT));
    check('03: unresolved rows kept apart until decided', pending);
    await p.check('input[data-act="resolve"] >> nth=1');
    const after = await R(p, () => MMApp.result.byDim.items.map(i => [i.value, i.v]));
    check('03: after choosing, branch analysis uses the chosen name', JSON.stringify(after) === JSON.stringify([['Jeddah Corniche', 500], ['Riyadh Main', 500]]) || JSON.stringify(after) === JSON.stringify([['Riyadh Main', 500], ['Jeddah Corniche', 500]]), after);
    await shot(p, '03-conflict');
    await finish(app);
  }

  // ---- 4. Unmatched row ----
  {
    const app = await openApp(browser, '04 unmatched'); const p = app.page;
    await load(p, ['04-unmatched-row/orders.xlsx', '04-unmatched-row/branches.xlsx']);
    await p.click('button[data-step="links"]');
    const txt = await R(p, () => document.body.innerText);
    check('04: message names the unmatched row count', /لم نجد مقابلًا لـ 1 صف/.test(txt));
    await p.click('button[data-act="rel-status"][data-v="accepted"]');
    await p.click('button[data-act="toggle-unmatched"]');
    const lst = await R(p, () => document.body.innerText.includes('009'));
    check('04: unmatched key 009 listed with its row', lst);
    const tot = await R(p, () => MMApp.result.total.value);
    check('04: unmatched row stays in the total (820)', tot === 820, tot);
    await finish(app);
  }

  // ---- 5. Stack two months (CSV), ambiguous dates, Arabic digits ----
  {
    const app = await openApp(browser, '06 append csv'); const p = app.page;
    await load(p, ['06-append-months/sales_jan.csv', '06-append-months/sales_feb.csv']);
    const amb = await R(p, () => MMApp.state.tables.map(t => t.columns.find(c => c.role === 'date').needsDateOrder));
    check('06: 03/04-style dates wait for a day/month decision', amb.every(Boolean), amb);
    const feb = await R(p, () => MMApp.state.tables[1].records[0].v);
    check('06: Arabic-Indic digits read as numbers (١٬٠٣٠ → 1030)', Object.values(feb).includes(1030), feb);
    await shot(p, '06-files');
    await p.click('button[data-act="date-order"][data-order="DMY"] >> nth=0');
    await p.click('button[data-step="links"]');
    await p.click('button[data-act="append"][data-v="1"]');
    const s = await R(p, () => ({ tables: MMApp.state.activeTables.length, rows: MMApp.result.rows.length, gran: MMApp.result.gran, pts: MMApp.result.series.points.map(x => x.value) }));
    check('06: stacked into one table of 24 rows', s.tables === 1 && s.rows === 24, s);
    check('06: monthly trend Jan/Feb after the date decision', s.gran === 'month' && s.pts.length === 2, s);
    await finish(app);
  }

  // ---- 6. Tickets (.xls) and a broken file next to it ----
  {
    const app = await openApp(browser, '08 tickets + broken'); const p = app.page;
    await load(p, ['08-support-tickets/tickets.xls', '09-broken-file/broken.xlsx']);
    const st = await R(p, () => MMApp.state.files.map(f => [f.name, f.status, f.error || '']));
    check('09: broken file reported by name, the other file stays available', st[0][1] === 'ok' && st[1][1] === 'error' && st[1][2] === 'errCorrupt', st);
    check('09: error message visible', await R(p, () => document.body.innerText.includes('broken.xlsx') && document.body.innerText.includes('تعذّر')));
    await p.click('button[data-step="analysis"]');
    const r = await R(p, () => ({ domain: MMApp.result.domain, t: MMApp.result.tickets }));
    check('08: support tickets recognised, closing time from valid dates', r.domain === 'tickets' && r.t.closed === 12 && r.t.open === 8, r);
    await finish(app);
  }

  // ---- 7. Main flow: messy sheet, filters, deck editing, notes, export AR + EN ----
  {
    const app = await openApp(browser, '07 main flow'); const p = app.page;
    await load(p, ['07-messy-sheet/order_lines_messy.xlsx', '05-long-arabic-title/مبيعات الفروع حسب المنطقة والمنتج للربع الأول من عام 2026.xlsx']);
    const q = await R(p, () => { const t = MMApp.state.tables[0]; return { total: t.issues.totalRows.length, rep: t.issues.repeatedHeaders.length, bad: t.columns.find(c => c.role === 'amount').unreadable.length, blank: t.records.filter(r => r.v[t.columns.find(c => c.role === 'amount').key] === null).length, zero: t.records.filter(r => r.v[t.columns.find(c => c.role === 'amount').key] === 0).length, grain: t.grain.code, sheets: MMApp.state.files[0].sheets.map(s => s.use) }; });
    check('07: total row, repeated header and unreadable cell detected', q.total === 1 && q.rep === 1 && q.bad === 1, q);
    check('07: blank and zero kept apart', q.zero === 1 && q.blank === 2, q);
    check('07: line items within an order detected', q.grain === 'grainLineWithin', q.grain);
    check('07: notes sheet without data not selected', q.sheets[0] === true && q.sheets[1] === false, q.sheets);
    // analyse the messy sheet only (the other file is used for the long-title deck below)
    await R(p, () => { MMApp.state.baseTable = MMApp.state.tables[0].id; });
    await p.click('button[data-step="links"]');
    await p.selectOption('select[data-name="base"]', await R(p, () => MMApp.state.tables[0].id));
    await p.click('button[data-step="analysis"]');
    const a = await R(p, () => ({ cur: MMApp.result.currencies, cmp: MMApp.result.comparison && { partial: MMApp.result.comparison.partial, days: MMApp.result.comparison.days }, kpi: MMApp.result.kpis.map(k => [k.id, k.value]) }));
    check('07: currencies kept apart (SAR shown, USD separate)', a.cur.length === 2 && a.cur[0] === 'SAR', a.cur);
    check('07: incomplete last month compared on the same days', a.cmp && a.cmp.partial === true, a.cmp);
    check('07: distinct orders counted (not rows)', a.kpi.find(x => x[0] === 'entities')[1] < 60, a.kpi);
    await shot(p, '07-analysis-ar');
    // filter changes everything from one calculation
    const before = await R(p, () => MMApp.result.total.value);
    const prodFilter = await R(p, () => Object.keys(MMApp.state.fieldIndex).find(id => MMApp.state.fieldIndex[id].name === 'المنتج'));
    await p.click('details[data-filter="' + prodFilter + '"] > summary');
    await p.check('details[data-filter="' + prodFilter + '"] input[value="نخالة"]');
    const after = await R(p, () => ({ total: MMApp.result.total.value, by: MMApp.result.byDim.items.map(i => i.value) }));
    check('07: filter updates KPI and table together', after.total < before && after.by.length === 1 && after.by[0] === 'نخالة', { before, after });
    await p.click('button[data-act="clear-filters"]');
    // deck
    await p.click('button[data-act="prepare-deck"]');
    const n = await R(p, () => MMApp.state.deck.slides.map(s => s.kind));
    check('07: draft deck built from the material', n.length >= 5 && n[0] === 'title', n);
    await p.click('.sl-item >> nth=2');
    await p.fill('textarea[data-slide-field="title"]', 'ملاحظتي: مبيعات Q3 في الفرع A-12 تحتاج متابعة');
    await p.click('button[data-act="edit-lang"][data-l="en"]');
    await p.fill('textarea[data-slide-field="title"]', 'My note: Q3 sales at branch A-12 need follow-up');
    // add an Arabic-only note on this slide
    await p.fill('#noteText', 'ملاحظة يدوية: تم إيقاف خط الإنتاج يومين في مارس (المصدر: إدارة المصنع).');
    await p.selectOption('#noteLang', 'ar');
    await p.click('button[data-act="note-add"]');
    // a filter change after editing must keep the manual text and flag the slide
    await p.click('button[data-step="analysis"]');
    await R(p, (f) => { document.querySelector('details[data-filter="' + f + '"]').open = true; }, prodFilter);
    await p.check('details[data-filter="' + prodFilter + '"] input[value="دقيق أبيض"]');
    await p.check('details[data-filter="' + prodFilter + '"] input[value="Semolina"]');
    await p.click('button[data-step="deck"]');
    const s3 = await R(p, () => { const s = MMApp.state.deck.slides[2]; return { stale: s.stale, ar: s.user.title.ar, en: s.user.title.en }; });
    check('07: manual text kept after filter change', s3.ar.startsWith('ملاحظتي') && s3.en.startsWith('My note'), s3);
    check('07: slide flagged for review after its data changed', s3.stale === true, s3.stale);
    await shot(p, '07-deck-stale');
    // move a slide, add and delete one
    await p.click('.sl-item >> nth=3 >> button[data-act="sl-move"][data-d="-1"]');
    await p.selectOption('select[data-name="add-kind"]', 'text');
    await p.click('button[data-act="sl-add"]');
    await p.fill('textarea[data-slide-field="title"]', 'Temporary slide');
    const cnt = await R(p, () => MMApp.state.deck.slides.length);
    await p.click('.sl-item.sel button[data-act="sl-del"]');
    check('07: add / delete slide', await R(p, (c) => MMApp.state.deck.slides.length === c - 1, cnt));
    const order = await R(p, () => MMApp.state.deck.slides.map(s => s.id));
    // switch UI language: data, edits and slide order survive
    await p.selectOption('#uiLang', 'en');
    const kept = await R(p, (o) => JSON.stringify(MMApp.state.deck.slides.map(s => s.id)) === JSON.stringify(o) && MMApp.state.files.length === 2 && MMApp.state.notes.length === 1 && document.documentElement.dir === 'ltr', order);
    check('07: interface language switch keeps files, edits and slide order', kept);
    await shot(p, '07-deck-en-ui');
    // export both languages; Arabic-only note must be reviewed for the English version
    await p.click('button[data-step="export"]');
    await p.selectOption('select[data-name="exportLang2"]', 'both');
    await shot(p, '07-export');
    const downloads = [];
    p.on('download', d => downloads.push(d));
    await p.click('button[data-act="do-export"]');
    // stale warning
    await p.waitForSelector('button[data-act="export-anyway"]');
    await p.click('button[data-act="export-anyway"]');
    await p.waitForSelector('button[data-act="tr-apply"]');
    check('07: Arabic-only note shown for review before the English export', await R(p, () => document.querySelector('#modalBody').innerText.includes('إيقاف خط الإنتاج')));
    await p.fill('textarea[data-tr="0"]', 'Manual note: the production line stopped for two days in March (source: plant management).');
    await p.click('button[data-act="tr-apply"]');
    for (let i = 0; i < 40 && downloads.length < 4; i++) await p.waitForTimeout(250);
    for (const d of downloads) await d.saveAs(path.join(OUT, d.suggestedFilename()));
    const names = downloads.map(d => d.suggestedFilename()).sort();
    check('07: separate AR and EN files for each format', names.length === 4 && names.some(n => /Deck_AR/.test(n)) && names.some(n => /Deck_EN/.test(n)) && names.some(n => /Data_AR/.test(n)) && names.some(n => /Data_EN/.test(n)), names);
    // PDF: same HTML the print dialog uses, rendered by the browser's PDF engine
    for (const l of ['ar', 'en']) {
      const html = await R(p, (lang) => MM.R.html(MMApp.state, MMApp.result, lang), l);
      const pg = await app.ctx.newPage();
      await pg.setContent(html, { waitUntil: 'load' });
      await pg.pdf({ path: path.join(OUT, 'ModernMills_Report_' + l.toUpperCase() + '.pdf'), preferCSSPageSize: true, printBackground: true });
      await pg.close();
    }
    check('07: print path runs without errors', await R(p, () => MM.R.print(MMApp.state, MMApp.result, 'ar').then(() => true)));
    fs.writeFileSync(path.join(OUT, 'state-07.json'), JSON.stringify(await R(p, () => ({
      total: MMApp.result.total.value, currency: MMApp.result.cfg.currency, kpis: MMApp.result.kpis.map(k => [k.id, k.value]),
      byDim: MMApp.result.byDim.items.map(i => [i.value, i.v]), rows: MMApp.result.allRows.length, slides: MMApp.state.deck.slides.length
    })), null, 1));
    await finish(app);
  }

  // ---- 8. Long Arabic title deck, both languages ----
  {
    const app = await openApp(browser, '05 long arabic'); const p = app.page;
    await load(p, ['05-long-arabic-title/مبيعات الفروع حسب المنطقة والمنتج للربع الأول من عام 2026.xlsx']);
    await p.click('button[data-step="analysis"]');
    await p.click('button[data-act="prepare-deck"]');
    await p.click('.sl-item >> nth=2');
    await p.fill('textarea[data-slide-field="title"]', 'فرع المنطقة الشرقية الرئيسي لخدمات التوزيع والتخزين المبرد حقق أعلى حصة من مبيعات الربع الأول، ويحتاج العنوان الطويل إلى سطر ثانٍ دون قص');
    await shot(p, '05-deck');
    await p.click('button[data-step="export"]');
    await p.selectOption('select[data-name="exportLang2"]', 'both');
    await p.uncheck('input[data-act="fmt"][value="pdf"]');
    await p.uncheck('input[data-act="fmt"][value="xlsx"]');
    const downloads = []; p.on('download', d => downloads.push(d));
    await p.click('button[data-act="do-export"]');
    for (let i = 0; i < 40 && downloads.length < 2; i++) await p.waitForTimeout(250);
    for (const d of downloads) await d.saveAs(path.join(OUT, 'long_' + d.suggestedFilename()));
    check('05: long-title decks exported', downloads.length === 2, downloads.map(d => d.suggestedFilename()));
    await finish(app);
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'e2e-results.json'), JSON.stringify(results, null, 1));
  const failed = results.filter(r => !r.ok);
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed');
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
