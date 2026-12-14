/* Shared helpers: digits, names, dates, number formatting. No DOM here so tests can run in Node. */
(function (root) {
  var U = {};

  var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

  // Arabic-Indic digits -> ASCII, Arabic decimal/thousands separators, strip direction marks and NBSP.
  U.normalizeDigits = function (s) {
    if (s == null) return '';
    return String(s).replace(/[٠-٩۰-۹]/g, function (ch) { return AR_DIGITS[ch]; })
      .replace(/٫/g, '.').replace(/٬/g, ',').replace(/،/g, ',')
      .replace(/[‎‏‪-‮⁦-⁩؜]/g, '')
      .replace(/ /g, ' ').trim();
  };

  // Normalise a column/field name for matching: Arabic letter variants, case, punctuation.
  U.normName = function (s) {
    return U.normalizeDigits(s).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[_\-./\\()\[\]:#،,]+/g, ' ').replace(/\s+/g, ' ').trim();
  };

  // Concept dictionary used to match "رمز الفرع" with "Branch Code" and to guess column roles.
  var CONCEPTS = {
    code: ['code', 'id', 'no', 'number', 'num', 'ref', 'key', 'رمز', 'كود', 'رقم', 'معرف', 'مرجع'],
    branch: ['branch', 'store', 'site', 'location', 'فرع', 'الفرع', 'فروع', 'الفروع', 'موقع', 'المعرض'],
    order: ['order', 'invoice', 'po', 'so', 'طلب', 'الطلب', 'طلبيه', 'الطلبيه', 'فاتوره', 'الفاتوره', 'امر'],
    customer: ['customer', 'client', 'account', 'عميل', 'العميل', 'زبون', 'الزبون'],
    product: ['product', 'item', 'sku', 'material', 'منتج', 'المنتج', 'صنف', 'الصنف', 'ماده', 'الماده'],
    payment: ['payment', 'receipt', 'installment', 'دفعه', 'الدفعه', 'سداد', 'السداد', 'قسط'],
    name: ['name', 'اسم', 'الاسم'],
    date: ['date', 'day', 'تاريخ', 'التاريخ', 'يوم'],
    amount: ['amount', 'value', 'sales', 'revenue', 'price', 'cost', 'total', 'paid', 'net', 'gross', 'مبلغ', 'المبلغ', 'قيمه', 'القيمه', 'مبيعات', 'المبيعات', 'ايراد', 'الايراد', 'ايرادات', 'سعر', 'السعر', 'تكلفه', 'التكلفه', 'مدفوع', 'المدفوع', 'صافي', 'اجمالي'],
    balance: ['balance', 'closing', 'ending', 'outstanding', 'رصيد', 'الرصيد', 'المتبقي'],
    qty: ['qty', 'quantity', 'units', 'count', 'pcs', 'كميه', 'الكميه', 'عدد', 'العدد', 'وحدات'],
    percent: ['percent', 'percentage', 'pct', 'rate', 'ratio', 'margin', 'share', '%', 'نسبه', 'النسبه', 'معدل', 'هامش'],
    currency: ['currency', 'curr', 'ccy', 'عمله', 'العمله'],
    status: ['status', 'state', 'stage', 'حاله', 'الحاله', 'وضع'],
    region: ['region', 'city', 'area', 'zone', 'منطقه', 'المنطقه', 'مدينه', 'المدينه'],
    open: ['open', 'opened', 'created', 'start', 'received', 'فتح', 'انشاء', 'الانشاء', 'بدايه', 'استلام'],
    close: ['close', 'closed', 'resolved', 'end', 'completed', 'اغلاق', 'الاغلاق', 'اقفال', 'انتهاء', 'حل'],
    ticket: ['ticket', 'case', 'incident', 'request', 'تذكره', 'التذكره', 'بلاغ', 'البلاغ', 'طلب دعم'],
    line: ['line', 'row', 'seq', 'بند', 'البند', 'سطر']
  };
  U.CONCEPTS = CONCEPTS;
  U.conceptsOf = function (name) {
    var n = U.normName(name), words = n.split(' '), out = [];
    Object.keys(CONCEPTS).forEach(function (k) {
      var hit = CONCEPTS[k].some(function (w) {
        w = U.normName(w) || w;
        if (w === '%') return n.indexOf('%') >= 0;
        if (w.indexOf(' ') >= 0) return n.indexOf(w) >= 0;
        return words.indexOf(w) >= 0 || (w.length >= 4 && words.some(function (x) { return x.indexOf(w) === 0; }));
      });
      if (hit) out.push(k);
    });
    if (/%/.test(String(name))) { if (out.indexOf('percent') < 0) out.push('percent'); }
    return out;
  };
  U.nameSimilarity = function (a, b) {
    var na = U.normName(a), nb = U.normName(b);
    if (!na || !nb) return 0;
    if (na === nb) return 1;
    var ca = U.conceptsOf(a), cb = U.conceptsOf(b);
    var inter = ca.filter(function (x) { return cb.indexOf(x) >= 0; });
    var uni = ca.concat(cb.filter(function (x) { return ca.indexOf(x) < 0; }));
    var s = uni.length ? inter.length / uni.length : 0;
    var wa = na.split(' '), wb = nb.split(' ');
    var wi = wa.filter(function (x) { return wb.indexOf(x) >= 0; }).length;
    var ws = wi / Math.max(wa.length, wb.length);
    return Math.max(s, ws);
  };

  // ---------- Numbers ----------
  var CURRENCY_TOKENS = /(sar|usd|eur|aed|gbp|kwd|qar|bhd|omr|egp|jod|ر\.?\s?س\.?|ريال|دولار|درهم|يورو|\$|€|£)/gi;
  U.CURRENCY_CODES = ['SAR', 'USD', 'EUR', 'AED', 'GBP', 'KWD', 'QAR', 'BHD', 'OMR', 'EGP', 'JOD', 'CNY', 'JPY', 'INR'];
  // Returns {value, percent} or null when the text is not a number.
  U.parseNumber = function (input) {
    if (input == null) return null;
    if (typeof input === 'number') return isFinite(input) ? { value: input, percent: false } : null;
    var s = U.normalizeDigits(input);
    if (!s) return null;
    var neg = false, pct = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    s = s.replace(CURRENCY_TOKENS, '').trim();
    if (/%$/.test(s)) { pct = true; s = s.slice(0, -1).trim(); }
    if (/^-/.test(s)) { neg = !neg; s = s.slice(1).trim(); }
    if (/-$/.test(s)) { neg = !neg; s = s.slice(0, -1).trim(); }
    if (!/^[0-9][0-9,]*(\.[0-9]+)?$|^\.[0-9]+$/.test(s)) return null;
    // thousands separators must be in groups of 3
    if (s.indexOf(',') >= 0 && !/^[0-9]{1,3}(,[0-9]{3})*(\.[0-9]+)?$/.test(s)) return null;
    var v = parseFloat(s.replace(/,/g, ''));
    if (!isFinite(v)) return null;
    if (neg) v = -v;
    if (pct) v = v / 100;
    return { value: v, percent: pct };
  };
  U.hasLeadingZero = function (s) { return /^0[0-9]+$/.test(U.normalizeDigits(s)); };

  // ---------- Dates (stored as day numbers: days since 1970-01-01 UTC) ----------
  U.dayFromYMD = function (y, m, d) {
    if (!(y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    var t = Date.UTC(y, m - 1, d);
    var dt = new Date(t);
    if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return Math.round(t / 86400000);
  };
  U.dayFromSerial = function (serial) {
    // Excel 1900 system; serial 60 is the fake 29-Feb-1900.
    if (!(serial > 0 && serial < 2958466)) return null;
    var whole = Math.floor(serial);
    if (whole > 60) whole -= 1;
    return Math.round((Date.UTC(1899, 11, 31) / 86400000)) + whole;
  };
  U.ymd = function (day) {
    var dt = new Date(day * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  };
  U.isoDay = function (day) {
    if (day == null) return '';
    var p = U.ymd(day);
    return p.y + '-' + (p.m < 10 ? '0' : '') + p.m + '-' + (p.d < 10 ? '0' : '') + p.d;
  };
  U.daysInMonth = function (y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

  // Parse a date written as text. order: 'DMY' | 'MDY' | null (unknown).
  // Returns {day, ambiguous, first, second} or null.
  U.parseDateString = function (input, order) {
    var s = U.normalizeDigits(input);
    if (!s) return null;
    s = s.replace(/[T\s]+\d{1,2}:\d{2}(:\d{2})?(\.\d+)?\s*(am|pm|ص|م)?\s*(z|[+-]\d{2}:?\d{2})?$/i, '').trim();
    var m;
    if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) {
      var d0 = U.dayFromYMD(+m[1], +m[2], +m[3]);
      return d0 == null ? null : { day: d0, ambiguous: false };
    }
    if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/))) {
      var a = +m[1], b = +m[2], y = +m[3];
      if (m[3].length === 2) y += (y < 70 ? 2000 : 1900);
      var dmy = U.dayFromYMD(y, b, a), mdy = U.dayFromYMD(y, a, b);
      if (dmy == null && mdy == null) return null;
      var amb = dmy != null && mdy != null && a !== b;
      var day;
      if (order === 'MDY') day = mdy; else if (order === 'DMY') day = dmy;
      else day = amb ? null : (dmy != null ? dmy : mdy);
      return { day: day, ambiguous: amb, first: a, second: b, onlyDMY: dmy != null && mdy == null, onlyMDY: mdy != null && dmy == null };
    }
    var MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
      'يناير': 1, 'فبراير': 2, 'مارس': 3, 'ابريل': 4, 'أبريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'اغسطس': 8, 'أغسطس': 8, 'سبتمبر': 9, 'اكتوبر': 10, 'أكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12 };
    if ((m = s.match(/^(\d{1,2})[\s\-/]+([A-Za-z؀-ۿ]+)[\s\-/,]+(\d{4})$/))) {
      var mo = MONTHS[m[2].toLowerCase().slice(0, 3)] || MONTHS[m[2]];
      if (mo) { var dd = U.dayFromYMD(+m[3], mo, +m[1]); return dd == null ? null : { day: dd, ambiguous: false }; }
    }
    if ((m = s.match(/^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/))) {
      var mo2 = MONTHS[m[1].toLowerCase().slice(0, 3)];
      if (mo2) { var d2 = U.dayFromYMD(+m[3], mo2, +m[2]); return d2 == null ? null : { day: d2, ambiguous: false }; }
    }
    return null;
  };

  // Excel number formats that represent dates
  U.isDateFormat = function (z) {
    if (!z || typeof z !== 'string') return false;
    var f = z.replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '');
    return /[dmy]/i.test(f) && !/^[#0.,%\s]*$/.test(f) && !/general/i.test(f);
  };

  // ---------- Formatting ----------
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  U.monthName = function (m, lang) { return (lang === 'ar' ? MONTHS_AR : MONTHS_EN)[m - 1]; };
  U.fmtDay = function (day, lang) {
    if (day == null) return '';
    var p = U.ymd(day);
    return lang === 'ar' ? (p.d + ' ' + MONTHS_AR[p.m - 1] + ' ' + p.y) : (p.d + ' ' + MONTHS_EN[p.m - 1] + ' ' + p.y);
  };
  U.fmtNum = function (v, decimals) {
    if (v == null || !isFinite(v)) return '–';
    if (decimals == null) decimals = Math.abs(v) >= 100 || Number.isInteger(v) ? 0 : 2;
    var s = Math.abs(v).toFixed(decimals).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 ? '-' : '') + s.join('.');
  };
  U.fmtCompact = function (v, lang) {
    if (v == null || !isFinite(v)) return '–';
    var a = Math.abs(v);
    var suf = lang === 'ar' ? [' مليار', ' مليون', ' ألف'] : ['B', 'M', 'K'];
    if (a >= 1e9) return U.fmtNum(v / 1e9, 2) + suf[0];
    if (a >= 1e6) return U.fmtNum(v / 1e6, a >= 1e8 ? 0 : 2) + suf[1];
    if (a >= 1e4) return U.fmtNum(v / 1e3, a >= 1e5 ? 0 : 1) + suf[2];
    return U.fmtNum(v);
  };
  U.fmtPct = function (v, decimals) {
    if (v == null || !isFinite(v)) return '–';
    return U.fmtNum(v * 100, decimals == null ? 1 : decimals) + '%';
  };
  U.escapeHtml = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  U.colLetter = function (i) { var s = ''; i += 1; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
  var seq = 0;
  U.uid = function (p) { seq += 1; return (p || 'id') + seq.toString(36) + Math.random().toString(36).slice(2, 6); };
  U.hasArabic = function (s) { return /[؀-ۿ]/.test(String(s || '')); };
  U.hash = function (obj) {
    var s = typeof obj === 'string' ? obj : JSON.stringify(obj);
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  };
  U.round = function (v, d) { var f = Math.pow(10, d == null ? 6 : d); return Math.round(v * f) / f; };

  root.MM = root.MM || {};
  root.MM.U = U;
  if (typeof module !== 'undefined' && module.exports) module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
