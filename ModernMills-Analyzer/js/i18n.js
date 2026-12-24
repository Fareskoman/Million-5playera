/* Interface and export text in Arabic and English. Data values (names, products, codes) are never translated. */
(function (root) {
  var U = root.MM.U;
  var S = {
    appTitle: { ar: 'محلّل بيانات المطاحن الحديثة', en: 'Modern Mills Data Analyzer' },
    uiLang: { ar: 'لغة الواجهة', en: 'Interface' },
    exportLang: { ar: 'لغة التصدير', en: 'Export language' },
    langAr: { ar: 'العربية', en: 'العربية' }, langEn: { ar: 'English', en: 'English' }, langBoth: { ar: 'النسختان', en: 'Both' },
    stepFiles: { ar: '١. الملفات', en: '1. Files' }, stepLinks: { ar: '٢. الربط', en: '2. Links' }, stepAnalysis: { ar: '٣. التحليل', en: '3. Analysis' },
    stepDeck: { ar: '٤. عرض الإدارة', en: '4. Management deck' }, stepExport: { ar: '٥. التصدير', en: '5. Export' },
    dropTitle: { ar: 'اسحب ملفات Excel أو CSV هنا', en: 'Drop Excel or CSV files here' },
    dropSub: { ar: 'XLSX وXLS وCSV — ملف واحد أو عدة ملفات. لا تغادر البيانات هذا الجهاز.', en: 'XLSX, XLS and CSV — one file or several. Your data stays on this computer.' },
    chooseFiles: { ar: 'اختر ملفات', en: 'Choose files' },
    addMore: { ar: 'أضف ملفات أخرى', en: 'Add more files' },
    emptyWorkspace: { ar: 'مساحة العمل فارغة. ابدأ بملف.', en: 'The workspace is empty. Start with a file.' },
    stReading: { ar: 'قراءة الملف {pct}%', en: 'Reading file {pct}%' }, stParsing: { ar: 'تحليل بنية المصنف…', en: 'Parsing the workbook…' },
    stSheet: { ar: 'تجهيز الورقة {index} من {total}: {name}', en: 'Preparing sheet {index} of {total}: {name}' }, stBuilding: { ar: 'تحديد العناوين وأنواع الأعمدة…', en: 'Finding headers and column types…' },
    errType: { ar: 'نوع الملف غير مدعوم. استخدم XLSX أو XLS أو CSV.', en: 'Unsupported file type. Use XLSX, XLS or CSV.' },
    errRead: { ar: 'تعذّر قراءة الملف من القرص.', en: 'The file could not be read from disk.' },
    errEmpty: { ar: 'الملف فارغ أو لا يحتوي أوراقًا بها بيانات.', en: 'The file is empty or has no sheets with data.' },
    errPassword: { ar: 'الملف محمي بكلمة مرور. افتحه في Excel واحفظه بدون حماية ثم أعد المحاولة.', en: 'The file is password-protected. Save it without a password in Excel and try again.' },
    errCorrupt: { ar: 'تعذّر فهم محتوى الملف، وقد يكون تالفًا أو بامتداد لا يطابق محتواه.', en: 'The file contents could not be understood. It may be damaged or its extension may not match its contents.' },
    errUnknown: { ar: 'تعذّرت قراءة الملف لسبب غير معروف.', en: 'The file could not be read for an unknown reason.' },
    fileFailed: { ar: 'لم يُقرأ', en: 'Not read' }, otherFilesOk: { ar: 'بقية الملفات متاحة.', en: 'The other files are still available.' },
    remove: { ar: 'إزالة', en: 'Remove' }, sheets: { ar: 'الأوراق', en: 'Sheets' }, useSheet: { ar: 'استخدم هذه الورقة', en: 'Use this sheet' },
    hiddenSheet: { ar: 'ورقة مخفية', en: 'hidden sheet' }, rowsCount: { ar: '{n} صف', en: '{n} rows' },
    headerRow: { ar: 'صف العناوين', en: 'Header row' }, headerRowN: { ar: 'الصف {n}', en: 'Row {n}' },
    hdrFirst: { ar: 'اخترنا الصف الأول لأنه يحتوي أسماء أعمدة نصية تليها بيانات.', en: 'We picked the first row: it holds text column names followed by data.' },
    hdrAfter: { ar: 'تجاوزنا {skipped} صفًا في الأعلى (عنوان تقرير أو اسم شركة أو صفوف فارغة)، واخترنا أول صف فيه أسماء أعمدة.', en: 'We skipped {skipped} row(s) at the top (report title, company name or blanks) and picked the first row of column names.' },
    hdrUser: { ar: 'اخترت هذا الصف يدويًا.', en: 'You picked this row.' },
    hdrGuess: { ar: 'لم نجد صف عناوين واضحًا. راجع الاختيار.', en: 'No clear header row was found. Please check the choice.' },
    sample: { ar: 'عينة من الصفوف', en: 'Sample rows' }, excelRow: { ar: 'صف Excel', en: 'Excel row' },
    columns: { ar: 'الأعمدة', en: 'Columns' }, colType: { ar: 'النوع', en: 'Type' }, displayName: { ar: 'اسم العرض', en: 'Display name' },
    displayAr: { ar: 'بالعربية', en: 'Arabic' }, displayEn: { ar: 'بالإنجليزية', en: 'English' },
    role_id: { ar: 'معرّف / كود', en: 'ID / code' }, role_date: { ar: 'تاريخ', en: 'Date' }, role_amount: { ar: 'مبلغ', en: 'Amount' },
    role_quantity: { ar: 'كمية', en: 'Quantity' }, role_percent: { ar: 'نسبة', en: 'Percentage' }, role_number: { ar: 'رقم', en: 'Number' },
    role_currency: { ar: 'عملة', en: 'Currency' }, role_category: { ar: 'فئة', en: 'Category' }, role_text: { ar: 'نص', en: 'Text' },
    rowMeans: { ar: 'ماذا يمثّل الصف؟', en: 'What does one row represent?' },
    grainEmpty: { ar: 'لا توجد صفوف بيانات تحت العناوين.', en: 'There are no data rows under the headers.' },
    grainNoId: { ar: 'لم نجد عمودًا يعرّف الصف، لذلك نعامل كل صف كسجل مستقل ({n} صفًا).', en: 'No identifying column was found, so each of the {n} rows is treated as its own record.' },
    grainOnePer: { ar: 'صف لكل «{col}»: القيم لا تتكرر في {n} صفًا.', en: 'One row per "{col}": the values never repeat across {n} rows.' },
    grainLineWithin: { ar: 'صف لكل بند داخل «{col}»: يتكرر «{col}» (في المتوسط {avg} صف، وحتى {max})، بينما «{col}» مع «{partner}» لا يتكرران. لذلك نعدّ {keys} قيمة مميزة لـ«{col}» وليس {n}.', en: 'One row per line within "{col}": "{col}" repeats (avg {avg} rows, up to {max}), while "{col}" + "{partner}" is unique. So we count {keys} distinct "{col}" values, not {n}.' },
    grainRepeats: { ar: 'يتكرر «{col}» في عدة صفوف ({keys} قيمة مميزة في {n} صفًا)، لذلك نعدّ القيم المميزة.', en: '"{col}" repeats across rows ({keys} distinct values in {n} rows), so we count distinct values.' },
    quality: { ar: 'ملاحظات الجودة', en: 'Quality notes' }, noIssues: { ar: 'لا ملاحظات على هذه الورقة.', en: 'No issues on this sheet.' },
    qTotalRows: { ar: '{count} صف إجمالي استبعدناه من الحساب حتى لا يتضاعف المجموع.', en: '{count} total row(s) excluded so totals are not counted twice.' },
    qTotalImpact: { ar: 'قيمته في «{col}»: {v}', en: 'Its value in "{col}": {v}' },
    qRepeatedHeader: { ar: '{count} صف يكرر العناوين داخل البيانات، استبعدناه.', en: '{count} repeated header row(s) inside the data were excluded.' },
    qUnreadable: { ar: '{count} خلية غير مقروءة في «{col}» ({role}). تُحتسب فارغة ولا تدخل في المجموع.', en: '{count} unreadable cell(s) in "{col}" ({role}). They count as blank and stay out of totals.' },
    qAmbiguousDate: { ar: 'التواريخ في «{col}» تحتمل قراءتين ({count} قيمة، مثل {ex}). اختر الترتيب:', en: 'Dates in "{col}" can be read two ways ({count} values, e.g. {ex}). Choose the order:' },
    dmy: { ar: 'يوم/شهر/سنة', en: 'Day/Month/Year' }, mdy: { ar: 'شهر/يوم/سنة', en: 'Month/Day/Year' },
    examples: { ar: 'أمثلة', en: 'Examples' }, rowsWord: { ar: 'عدد الصفوف', en: 'row count' },
    continueLinks: { ar: 'التالي: الربط بين الملفات', en: 'Next: link the files' }, continueAnalysis: { ar: 'التالي: التحليل', en: 'Next: analysis' },
    blankVsZero: { ar: 'فارغ', en: 'blank' },
    // links
    linksIntro: { ar: 'راجع الاقتراحات قبل التنفيذ. لن نربط أي جدول قبل موافقتك.', en: 'Review the suggestions first. No table is linked until you accept.' },
    appendTitle: { ar: 'ملفات بنفس البنية (ضم الصفوف)', en: 'Files with the same structure (stack rows)' },
    appendDesc: { ar: 'هذه الأوراق لها الأعمدة نفسها، مثل مبيعات شهرين. ضمّها يضع صفوفها في جدول واحد مع الاحتفاظ بمصدر كل صف.', en: 'These sheets share the same columns, like two months of sales. Stacking puts their rows in one table and keeps each row\'s source.' },
    appendDo: { ar: 'اضمّها في جدول واحد', en: 'Stack into one table' }, appendUndo: { ar: 'افصلها', en: 'Keep separate' },
    relTitle: { ar: 'ربط جدولين بمفتاح', en: 'Link two tables by a key' },
    relDesc: { ar: '«{child}» يشير إلى «{parent}» عبر الحقل المقترح.', en: '"{child}" points to "{parent}" through the suggested field.' },
    relFields: { ar: 'الحقول', en: 'Fields' }, relChildKey: { ar: 'المفتاح في «{t}»', en: 'Key in "{t}"' }, relParentKey: { ar: 'المفتاح في «{t}»', en: 'Key in "{t}"' },
    relAddField: { ar: '+ حقل إضافي', en: '+ another field' },
    relOverlap: { ar: 'تطابق القيم: {pct} من صفوف «{t}»', en: 'Values found: {pct} of "{t}" rows' },
    relSample: { ar: 'عينة من المطابقات', en: 'Sample matches' }, relKey: { ar: 'المفتاح', en: 'Key' },
    relUnmatched: { ar: 'لم نجد مقابلًا لـ {n} صف في «{t}». راجع الصفوف.', en: 'No match for {n} row(s) in "{t}". Review the rows.' },
    relAllMatched: { ar: 'كل الصفوف وجدت مقابلًا.', en: 'Every row found a match.' },
    relDupParent: { ar: 'مفاتيح مكررة في «{t}»: {n}', en: 'Duplicate keys in "{t}": {n}' },
    relDupChild: { ar: 'مفاتيح تتكرر في «{t}»: {n} (متوقع عندما يكون للطلب عدة دفعات أو بنود)', en: 'Keys repeating in "{t}": {n} (expected when an order has several payments or lines)' },
    relConflict: { ar: 'الرمز «{key}» يظهر في «{t}» بقيم مختلفة. اختر الصف الصحيح قبل تحليل هذا البعد:', en: 'Code "{key}" appears in "{t}" with different values. Pick the right row before analysing this dimension:' },
    relConflictPending: { ar: '{n} تعارض بانتظار قرارك. الصفوف المرتبطة به تظهر تحت «تعارض غير محسوم».', en: '{n} conflict(s) waiting for your decision. Related rows show as "Unresolved conflict".' },
    relAccept: { ar: 'نفّذ الربط', en: 'Apply link' }, relReject: { ar: 'حلّل كلًّا على حدة', en: 'Analyse separately' }, relUndo: { ar: 'تراجع', en: 'Undo' },
    relAccepted: { ar: 'مربوط', en: 'Linked' }, relRejected: { ar: 'مستقل', en: 'Separate' }, relProposed: { ar: 'مقترح', en: 'Suggested' },
    noRelations: { ar: 'لم نجد علاقة واضحة بين الجداول. يمكنك تحليل كل جدول بمفرده أو إضافة ربط يدويًا.', en: 'No clear relationship was found. Analyse each table alone or add a link manually.' },
    manualLink: { ar: 'إضافة ربط يدوي', en: 'Add a link manually' }, from: { ar: 'من', en: 'From' }, to: { ar: 'إلى', en: 'To' }, add: { ar: 'إضافة', en: 'Add' },
    baseTable: { ar: 'الجدول الأساسي للتحليل', en: 'Main table for analysis' },
    baseHelp: { ar: 'كل صف في الجدول الأساسي هو نقطة البداية. الجداول المربوطة تضيف أعمدة أو صفوفًا.', en: 'Each row of the main table is the starting point. Linked tables add columns or rows.' },
    impactTitle: { ar: 'أثر الربط', en: 'Effect of the links' },
    impactRows: { ar: 'عدد الصفوف: {a} في الجدول الأساسي ← {b} بعد الربط', en: 'Rows: {a} in the main table → {b} after linking' },
    impactTotal: { ar: '«{col}» من «{t}»: يبقى {kept}. الجمع المباشر على الصفوف المربوطة كان سيعطي {naive}.', en: '"{col}" from "{t}": stays {kept}. A plain sum over the linked rows would give {naive}.' },
    impactSame: { ar: '«{col}» من «{t}»: {kept} (لم يتغير)', en: '"{col}" from "{t}": {kept} (unchanged)' },
    // analysis
    measure: { ar: 'المقياس', en: 'Measure' }, aggregation: { ar: 'طريقة التجميع', en: 'Aggregation' }, dimension: { ar: 'البعد', en: 'Dimension' },
    dateField: { ar: 'حقل التاريخ', en: 'Date field' }, granularity: { ar: 'الفترة', en: 'Period' }, none: { ar: 'بدون', en: 'None' },
    agg_sum: { ar: 'مجموع', en: 'Sum' }, agg_avg: { ar: 'متوسط', en: 'Average' }, agg_count: { ar: 'عدد الصفوف', en: 'Row count' }, agg_distinct: { ar: 'عدد القيم المميزة', en: 'Distinct count' }, agg_min: { ar: 'أدنى قيمة', en: 'Minimum' }, agg_max: { ar: 'أعلى قيمة', en: 'Maximum' },
    gran_auto: { ar: 'تلقائي', en: 'Auto' }, gran_day: { ar: 'يوم', en: 'Day' }, gran_month: { ar: 'شهر', en: 'Month' }, gran_quarter: { ar: 'ربع سنة', en: 'Quarter' }, gran_year: { ar: 'سنة', en: 'Year' },
    filters: { ar: 'الفلاتر', en: 'Filters' }, all: { ar: 'الكل', en: 'All' }, clearFilters: { ar: 'مسح الفلاتر', en: 'Clear filters' }, dateFrom: { ar: 'من تاريخ', en: 'From' }, dateTo: { ar: 'إلى تاريخ', en: 'To' },
    currency: { ar: 'العملة', en: 'Currency' }, currencyNote: { ar: 'العملات لا تُجمع معًا. المعروض: {c}.', en: 'Currencies are never added together. Showing: {c}.' },
    ratio: { ar: 'نسبة من بسط ومقام', en: 'Ratio from numerator and denominator' }, numerator: { ar: 'البسط', en: 'Numerator' }, denominator: { ar: 'المقام', en: 'Denominator' },
    domain_sales: { ar: 'يبدو الملف ملف مبيعات/مبالغ.', en: 'This looks like a sales / amounts file.' },
    domain_tickets: { ar: 'يبدو الملف ملف تذاكر أو طلبات دعم.', en: 'This looks like a support tickets file.' },
    domain_generic: { ar: 'نوع الملف غير واضح. هذا وصف الحقول والقيم والنواقص؛ اختر المقياس والبعد وطريقة التجميع.', en: 'The file type is not clear. Here is a profile of the fields, values and gaps; choose the measure, dimension and aggregation.' },
    keyFindings: { ar: 'أهم النتائج', en: 'Key findings' }, trend: { ar: 'الاتجاه عبر الزمن', en: 'Trend over time' }, comparisonBy: { ar: 'المقارنة حسب {d}', en: 'Comparison by {d}' },
    detailTable: { ar: 'التفاصيل حسب {d}', en: 'Detail by {d}' }, share: { ar: 'الحصة', en: 'Share' }, change: { ar: 'التغير', en: 'Change' }, value: { ar: 'القيمة', en: 'Value' }, rowsN: { ar: 'الصفوف', en: 'Rows' },
    current: { ar: 'الحالية', en: 'Current' }, previous: { ar: 'السابقة', en: 'Previous' },
    profile: { ar: 'وصف الحقول', en: 'Field profile' }, filled: { ar: 'معبأ', en: 'Filled' }, blanks: { ar: 'فارغ', en: 'Blank' }, zeros: { ar: 'أصفار', en: 'Zeros' }, distinct: { ar: 'مميز', en: 'Distinct' }, topValues: { ar: 'أكثر القيم', en: 'Top values' }, range: { ar: 'المدى', en: 'Range' },
    showDetails: { ar: 'طريقة الحساب', en: 'How it is calculated' },
    detailsTitle: { ar: 'تفاصيل المؤشر', en: 'Indicator details' }, formula: { ar: 'طريقة الحساب', en: 'Calculation' }, source: { ar: 'المصدر', en: 'Source' }, exclusions: { ar: 'استبعادات وملاحظات مؤثرة', en: 'Exclusions and notes that affect it' },
    close: { ar: 'إغلاق', en: 'Close' }, period: { ar: 'الفترة', en: 'Period' }, unit: { ar: 'الوحدة', en: 'Unit' },
    others: { ar: 'أخرى', en: 'Other' }, blankValue: { ar: '(فارغ)', en: '(blank)' }, conflictValue: { ar: 'تعارض غير محسوم', en: 'Unresolved conflict' }, noMatchValue: { ar: 'بلا مطابقة', en: 'No match' },
    kpiTotal: { ar: '{agg} {m}', en: '{agg} of {m}' }, kpiDistinct: { ar: 'عدد «{f}» المميزة', en: 'Distinct "{f}"' }, kpiAvgPer: { ar: 'متوسط {m} لكل «{f}»', en: 'Average {m} per "{f}"' },
    kpiRows: { ar: 'عدد الصفوف', en: 'Rows' }, kpiRatio: { ar: '{a} ÷ {b}', en: '{a} ÷ {b}' }, kpiCloseDays: { ar: 'وسيط مدة الإغلاق', en: 'Median time to close' },
    mSumOnce: { ar: '{agg} «{m}» من «{table}». كل صف مصدر يُحتسب مرة واحدة حتى لو تكرر بعد الربط.', en: '{agg} of "{m}" from "{table}". Each source row counts once, even if the link repeats it.' },
    mBalance: { ar: '«{m}» رصيد: نأخذ آخر قيمة في الفترة لكل سجل ثم نجمعها، ولا نجمع الأرصدة عبر الأيام.', en: '"{m}" is a balance: we take the latest value in the period for each record and add those, never adding balances across days.' },
    mCount: { ar: 'عدد صفوف المصدر بعد الفلاتر والاستبعادات.', en: 'Number of source rows after filters and exclusions.' },
    mDistinct: { ar: 'عدد القيم المميزة لـ«{f}». الملف يحتوي {rows} صفًا لأن القيمة تتكرر في عدة بنود.', en: 'Distinct values of "{f}". The file has {rows} rows because a value repeats across lines.' },
    mAvgPer: { ar: 'المجموع {total} ÷ العدد المميز {n}.', en: 'Total {total} ÷ distinct count {n}.' },
    mRatio: { ar: 'مجموع البسط {num} ÷ مجموع المقام {den}. لا نأخذ متوسط النسب.', en: 'Sum of numerator {num} ÷ sum of denominator {den}. We never average percentages.' },
    mRatioZero: { ar: 'المقام صفر، فلا يمكن حساب النسبة.', en: 'The denominator is zero, so the ratio cannot be calculated.' },
    mCloseDays: { ar: 'الفرق بين تاريخ الفتح والإغلاق لـ{closed} تذكرة مغلقة. {open} مفتوحة، و{invalid} بتواريخ غير صالحة استُبعدت.', en: 'Days between open and close for {closed} closed tickets. {open} still open; {invalid} with invalid dates were left out.' },
    xTotalRows: { ar: '{count} صف إجمالي مستبعد من {source} (الصفوف {rows}).', en: '{count} total row(s) excluded from {source} (rows {rows}).' },
    xTotalRowsVal: { ar: 'قيمتها {v} ولو أُدخلت لتضاعف المجموع.', en: 'They are worth {v}; including them would double-count.' },
    xRepeatedHeaders: { ar: '{count} صف عناوين مكرر مستبعد من {source} (الصفوف {rows}).', en: '{count} repeated header row(s) excluded from {source} (rows {rows}).' },
    xUnreadable: { ar: '{count} خلية غير مقروءة في «{col}» من {source} (الصفوف {rows}؛ مثل {ex}).', en: '{count} unreadable cell(s) in "{col}" from {source} (rows {rows}; e.g. {ex}).' },
    xAmbiguousDates: { ar: '{count} تاريخ ملتبس في «{col}» من {source} لم يدخل الحساب بعد. حدّد ترتيب اليوم والشهر في خطوة الملفات.', en: '{count} ambiguous date(s) in "{col}" from {source} are not counted yet. Choose day/month order in the Files step.' },
    xUnmatched: { ar: 'لم نجد مقابلًا في «{target}» لـ {count} صف من «{source}» (مثل {keys}). بقيت في الحساب تحت «بلا مطابقة».', en: 'No match in "{target}" for {count} row(s) of "{source}" (e.g. {keys}). They stay in the totals under "No match".' },
    xUnmatchedVal: { ar: 'قيمتها {v}.', en: 'They are worth {v}.' },
    xConflicts: { ar: '{count} رمز مكرر بأسماء مختلفة في «{source}» ({keys}) بانتظار قرارك.', en: '{count} code(s) duplicated with different names in "{source}" ({keys}) await your decision.' },
    xFiltered: { ar: '{count} صف خارج الفلاتر الحالية.', en: '{count} row(s) outside the current filters.' },
    xOtherCurrency: { ar: '{count} صف بعملة أخرى ({list}) غير داخل في الأرقام المعروضة بـ{shown}.', en: '{count} row(s) in another currency ({list}) are not in the figures shown in {shown}.' },
    xNoDate: { ar: '{count} صف بلا تاريخ صالح في «{col}» لا يظهر في الرسم الزمني.', en: '{count} row(s) without a valid date in "{col}" do not appear in the time chart.' },
    iUp: { ar: '{m} ارتفع {diff} ({pct}) ليصل إلى {cur}. الفترة: {range}، مقارنة بـ{prev} في الفترة السابقة ({prevRange}).', en: '{m} rose {diff} ({pct}) to {cur} in {range}, against {prev} in {prevRange}.' },
    iDown: { ar: '{m} انخفض {diff} ({pct}) ليصل إلى {cur}. الفترة: {range}، مقارنة بـ{prev} في الفترة السابقة ({prevRange}).', en: '{m} fell {diff} ({pct}) to {cur} in {range}, against {prev} in {prevRange}.' },
    iFlat: { ar: '{m} بقي عند {cur} دون تغيير. الفترة: {range}، مقارنة بالفترة السابقة ({prevRange}).', en: '{m} stayed at {cur} in {range}, the same as {prevRange}.' },
    iPrevZero: { ar: '{m} بلغ {cur} مقابل صفر في الفترة السابقة ({prevRange}). الفترة: {range}. الفرق {diff}، ولا يمكن حساب نسبة التغير لأن قيمة الفترة السابقة صفر.', en: '{m} reached {cur} in {range} against zero in {prevRange}. The difference is {diff}; a % change cannot be calculated from zero.' },
    iPartial: { ar: 'الفترة الأخيرة غير مكتملة، لذلك قارنّا أول {days} يومًا من كل فترة.', en: 'The latest period is incomplete, so we compared the first {days} days of each period.' },
    iPeak: { ar: 'أعلى قيمة لـ{m} كانت {v} في {period}.', en: 'The highest {m} was {v} in {period}.' },
    iTopShare: { ar: '«{val}» يمثّل {share} من {m} ({v} من {total})، من بين {n} قيمة لـ{dim}. الفترة: {range}.', en: '"{val}" accounts for {share} of {m} ({v} of {total}) in {range}, out of {n} {dim} values.' },
    iMemberDown: { ar: 'أكبر انخفاض في {dim}: «{val}» نزل {diff} ({pct}) من {prev} إلى {cur}. المقارنة: {range} مقابل {prevRange}.', en: 'Largest drop by {dim}: "{val}" fell {diff} ({pct}) from {prev} to {cur} ({prevRange} vs {range}).' },
    iMemberDownZero: { ar: 'أكبر انخفاض في {dim}: «{val}» نزل {diff} إلى {cur}.', en: 'Largest drop by {dim}: "{val}" fell {diff} to {cur}.' },
    iMemberUp: { ar: 'أكبر زيادة في {dim}: «{val}» ارتفع {diff} ({pct}) من {prev} إلى {cur}. المقارنة: {range} مقابل {prevRange}.', en: 'Largest rise by {dim}: "{val}" rose {diff} ({pct}) from {prev} to {cur} ({prevRange} vs {range}).' },
    iMemberUpZero: { ar: 'أكبر زيادة في {dim}: «{val}» بلغ {cur} مقابل صفر في الفترة السابقة؛ الفرق {diff} ولا تُحسب نسبة التغير.', en: 'Largest rise by {dim}: "{val}" reached {cur} from zero in the previous period; difference {diff}, no % change from zero.' },
    iGrain: { ar: 'الملف فيه {rows} صفًا لكنها تخص {n} قيمة مميزة من «{f}»، لأن القيمة تتكرر في عدة بنود.', en: 'The file has {rows} rows but they belong to {n} distinct "{f}" values, because a value repeats across lines.' },
    iTickets: { ar: 'وسيط مدة الإغلاق {med} لـ{closed} تذكرة مغلقة، وما زالت {open} مفتوحة.', en: 'Median time to close is {med} across {closed} closed tickets; {open} are still open.' },
    iUnmatched: { ar: '{n} صف بقيمة {v} لم تجد مقابلًا في «{target}».', en: '{n} row(s) worth {v} found no match in "{target}".' },
    noData: { ar: 'لا توجد بيانات بعد. ارفع ملفًا من خطوة الملفات.', en: 'No data yet. Add a file in the Files step.' },
    noRowsAfterFilter: { ar: 'لا توجد صفوف تطابق الفلاتر الحالية.', en: 'No rows match the current filters.' },
    // deck
    prepareDeck: { ar: 'إعداد عرض الإدارة', en: 'Prepare management deck' }, rebuildDeck: { ar: 'أعد إنشاء المسودة', en: 'Rebuild the draft' },
    rebuildConfirm: { ar: 'سيُستبدل ترتيب الشرائح ونصوصها المولّدة. نصوصك اليدوية في الشرائح الحالية ستُحذف. متابعة؟', en: 'This replaces the slide order and generated text. Manual text on current slides will be lost. Continue?' },
    deckEmpty: { ar: 'لم تُنشأ مسودة بعد. اضغط «إعداد عرض الإدارة».', en: 'No draft yet. Press "Prepare management deck".' },
    slide: { ar: 'شريحة', en: 'Slide' }, slideTitle: { ar: 'العنوان', en: 'Title' }, slideBody: { ar: 'النص', en: 'Text' }, visual: { ar: 'الرسم أو الجدول', en: 'Chart or table' },
    editLang: { ar: 'لغة النص الذي تحرره', en: 'Language of the text you edit' },
    vis_none: { ar: 'بدون', en: 'None' }, vis_trend: { ar: 'خط: الاتجاه الزمني', en: 'Line: trend over time' }, vis_byDim: { ar: 'أعمدة: المقارنة حسب البعد', en: 'Bars: comparison by dimension' },
    vis_byDimChange: { ar: 'أعمدة: الفترة الحالية مقابل السابقة', en: 'Bars: current vs previous period' }, vis_table: { ar: 'جدول: التفاصيل', en: 'Table: detail' }, vis_kpis: { ar: 'بطاقات المؤشرات', en: 'KPI cards' }, vis_quality: { ar: 'قائمة ملاحظات الجودة', en: 'Quality notes list' },
    addSlide: { ar: '+ شريحة', en: '+ Slide' }, deleteSlide: { ar: 'حذف', en: 'Delete' }, moveUp: { ar: '▲', en: '▲' }, moveDown: { ar: '▼', en: '▼' },
    staleBadge: { ar: 'تغيّرت البيانات — راجع نصك', en: 'Data changed — check your text' }, markReviewed: { ar: 'راجعتها', en: 'Reviewed' },
    editedBadge: { ar: 'نص يدوي', en: 'Manual text' }, generatedText: { ar: 'النص المولّد الحالي', en: 'Current generated text' }, resetText: { ar: 'استخدم النص المولّد', en: 'Use generated text' },
    notes: { ar: 'ملاحظاتي', en: 'My notes' }, addNote: { ar: 'أضف ملاحظة', en: 'Add note' }, importTxt: { ar: 'استيراد TXT (UTF-8)', en: 'Import TXT (UTF-8)' },
    noteText: { ar: 'نص الملاحظة', en: 'Note text' }, noteSlide: { ar: 'الشريحة', en: 'Slide' }, noteLang: { ar: 'لغة النص', en: 'Text language' }, newNoteSlide: { ar: 'شريحة ملاحظات جديدة', en: 'New notes slide' },
    noteAr: { ar: 'النص العربي', en: 'Arabic text' }, noteEn: { ar: 'النص الإنجليزي', en: 'English text' }, noteMissing: { ar: 'لا يوجد نص بهذه اللغة', en: 'No text in this language' },
    kind_title: { ar: 'غلاف', en: 'Cover' }, kind_kpis: { ar: 'مؤشرات', en: 'KPIs' }, kind_insight: { ar: 'ملاحظة مع رسم', en: 'Finding + chart' }, kind_table: { ar: 'جدول', en: 'Table' }, kind_quality: { ar: 'الجودة والمنهجية', en: 'Quality & method' }, kind_notes: { ar: 'ملاحظات', en: 'Notes' }, kind_text: { ar: 'نص', en: 'Text' },
    coverTitle: { ar: 'تقرير الأداء', en: 'Performance report' }, coverSub: { ar: '{m} · {range}', en: '{m} · {range}' },
    kpiSlideTitle: { ar: 'المؤشرات الرئيسية', en: 'Key indicators' }, qualitySlideTitle: { ar: 'نطاق البيانات وطريقة الحساب', en: 'Data scope and method' },
    notesSlideTitle: { ar: 'ملاحظات', en: 'Notes' }, tableSlideTitle: { ar: '{m} حسب {d}', en: '{m} by {d}' }, contd: { ar: '(تابع)', en: '(cont.)' },
    filtersLine: { ar: 'الفلاتر: {f}', en: 'Filters: {f}' }, sourceLine: { ar: 'المصدر: {s}', en: 'Source: {s}' }, preparedOn: { ar: 'أُعدّ في {d}', en: 'Prepared {d}' },
    // export
    exportFormats: { ar: 'الصيغ', en: 'Formats' }, fmtPptx: { ar: 'PowerPoint ‏(PPTX)', en: 'PowerPoint (PPTX)' }, fmtPdf: { ar: 'تقرير PDF', en: 'PDF report' }, fmtXlsx: { ar: 'Excel ‏(XLSX)', en: 'Excel (XLSX)' },
    exportBtn: { ar: 'صدّر الملفات', en: 'Export files' }, exportPreview: { ar: 'معاينة التصدير', en: 'Export preview' },
    fontsCheck: { ar: 'الخطوط', en: 'Fonts' }, fontAvailable: { ar: 'متوفر على هذا الجهاز', en: 'installed on this computer' }, fontMissing: { ar: 'غير مثبت على هذا الجهاز — البديل: {f}', en: 'not installed here — fallback: {f}' },
    fontPolicy: { ar: 'الخط داخل ملف PowerPoint', en: 'Font written into the PowerPoint file' }, fontPolicyBrand: { ar: 'خط الهوية (يظهر صحيحًا على الأجهزة المثبت عليها)', en: 'Brand font (displays correctly where installed)' }, fontPolicyFallback: { ar: 'البديل المحلي (يظهر بنفس الشكل على أي جهاز)', en: 'Local fallback (looks the same on any computer)' },
    translateReview: { ar: 'ملاحظات بلا ترجمة', en: 'Notes without a translation' },
    translateReviewDesc: { ar: 'هذه الملاحظات مكتوبة بلغة واحدة فقط، والتصدير يشمل {lang}. اختر لكل ملاحظة:', en: 'These notes exist in one language only, and the export includes {lang}. Choose for each note:' },
    tAdd: { ar: 'أضف الترجمة', en: 'Add a translation' }, tKeep: { ar: 'أبقها كما هي', en: 'Keep as written' }, tExclude: { ar: 'استبعدها من هذه النسخة', en: 'Leave it out of this version' },
    continueExport: { ar: 'متابعة التصدير', en: 'Continue export' }, cancel: { ar: 'إلغاء', en: 'Cancel' },
    exported: { ar: 'تم إنشاء: {f}', en: 'Created: {f}' }, pdfHint: { ar: 'يفتح مربع الطباعة: اختر «حفظ بتنسيق PDF». اسم الملف المقترح: {f}', en: 'The print dialog opens: choose "Save as PDF". Suggested file name: {f}' },
    pdfNext: { ar: 'افتح نسخة PDF التالية ({l})', en: 'Open the next PDF version ({l})' },
    staleWarn: { ar: '{n} شريحة تغيّرت بياناتها بعد تحرير نصها. راجعها أو صدّر كما هي.', en: '{n} slide(s) had data changes after you edited their text. Review them or export as is.' },
    exportAnyway: { ar: 'صدّر كما هي', en: 'Export anyway' }, goReview: { ar: 'راجع الشرائح', en: 'Review slides' },
    report: { ar: 'تقرير', en: 'Report' }, summary: { ar: 'ملخص المؤشرات', en: 'KPI summary' }, filteredData: { ar: 'البيانات المفلترة', en: 'Filtered data' }, sourceFile: { ar: 'الملف', en: 'File' }, sourceSheet: { ar: 'الورقة', en: 'Sheet' }, sourceRow: { ar: 'رقم الصف', en: 'Row' },
    indicator: { ar: 'المؤشر', en: 'Indicator' }, method: { ar: 'طريقة الحساب', en: 'Method' }, note: { ar: 'ملاحظة', en: 'Note' }, count: { ar: 'العدد', en: 'Count' },
    working: { ar: 'جارٍ العمل…', en: 'Working…' }, saved: { ar: 'حُفظ', en: 'Saved' },
    days: { ar: 'يوم', en: 'days' }, rowsUnit: { ar: 'صف', en: 'rows' },
    unitMoney: { ar: 'المبالغ بـ{c}', en: 'Amounts in {c}' }, unitAmount: { ar: 'المبالغ', en: 'Amounts' }, unitCount: { ar: 'عدد', en: 'Count' }, unitQty: { ar: 'كمية', en: 'Quantity' }, unitPct: { ar: 'نسبة مئوية', en: 'Percent' }, unitNum: { ar: 'قيمة', en: 'Value' }, unitDays: { ar: 'أيام', en: 'Days' },
    offlineNote: { ar: 'يعمل بدون إنترنت. لا تُرسل البيانات إلى أي خدمة.', en: 'Works offline. Data is never sent anywhere.' },
    labelsTitle: { ar: 'أسماء العرض للفئات', en: 'Display names for categories' }, labelsHelp: { ar: 'الأسماء والأكواد تبقى كما في المصدر. أضف اسم عرض عربي أو إنجليزي عند الحاجة.', en: 'Names and codes stay as in the source. Add an Arabic or English display name where needed.' },
    original: { ar: 'الأصل', en: 'Original' }, fieldNames: { ar: 'أسماء الحقول', en: 'Field names' }, categoryValues: { ar: 'قيم الفئة', en: 'Category values' }
  };

  var I = {};
  I.S = S;
  I.t = function (lang, key, params) {
    var e = S[key];
    var s = e ? (e[lang] || e.en) : key;
    if (params) s = s.replace(/\{(\w+)\}/g, function (m, k) { return params[k] != null ? params[k] : ''; });
    return s;
  };

  // Field / value labels honour user display names; otherwise the source text as is.
  // Display names are stored per column name, so the same column keeps its label across files.
  I.fieldKey = function (state, id) {
    var f = state.fieldIndex && state.fieldIndex[id];
    return U.normName(f ? f.name : id);
  };
  I.fieldLabel = function (state, id, lang) {
    var l = state.labels['f:' + I.fieldKey(state, id)];
    if (l && l[lang]) return l[lang];
    var f = state.fieldIndex && state.fieldIndex[id];
    return f ? f.name : id;
  };
  I.valueLabel = function (state, fieldId, v, lang) {
    if (v === root.MM.A.CONFLICT) return I.t(lang, 'conflictValue');
    if (v === root.MM.A.NOMATCH) return I.t(lang, 'noMatchValue');
    if (v == null || v === '') return I.t(lang, 'blankValue');
    var l = state.labels['v:' + I.fieldKey(state, fieldId) + ':' + v];
    return l && l[lang] ? l[lang] : String(v);
  };
  I.money = function (code, lang) {
    if (!code) return '';
    if (lang === 'ar') return { SAR: 'ريال', USD: 'دولار', EUR: 'يورو', AED: 'درهم' }[code] || code;
    return code;
  };
  I.fmtValue = function (v, unit, lang, compact) {
    if (v == null || !isFinite(v)) return '–';
    unit = unit || {};
    if (unit.kind === 'percent') return U.fmtPct(v);
    if (unit.kind === 'days') return U.fmtNum(v, v % 1 ? 1 : 0) + ' ' + I.t(lang, 'days');
    var n = compact ? U.fmtCompact(v, lang) : U.fmtNum(v, unit.kind === 'money' ? (Math.abs(v) < 1000 && v % 1 ? 2 : 0) : null);
    if (unit.kind === 'money' && unit.code) return lang === 'ar' ? n + ' ' + I.money(unit.code, lang) : unit.code + ' ' + n;
    return n;
  };
  I.unitLabel = function (unit, lang) {
    if (!unit) return '';
    if (unit.kind === 'money') {
      if (!unit.code) return I.t(lang, 'unitAmount');
      if (lang === 'ar') return { SAR: 'المبالغ بالريال السعودي', USD: 'المبالغ بالدولار الأمريكي', EUR: 'المبالغ باليورو', AED: 'المبالغ بالدرهم الإماراتي' }[unit.code] || ('المبالغ بعملة ' + unit.code);
      return I.t(lang, 'unitMoney', { c: unit.code });
    }
    return I.t(lang, { count: 'unitCount', qty: 'unitQty', percent: 'unitPct', days: 'unitDays' }[unit.kind] || 'unitNum');
  };
  // Arabic ranges use words ("من ... إلى ...") so numbers never flip around a dash in right-to-left text.
  I.fmtRange = function (from, to, lang) {
    if (from == null) return '';
    var a = U.ymd(from), b = U.ymd(to);
    var M = function (m) { return U.monthName(m, lang); };
    var ar = lang === 'ar';
    var span = function (x, y) { return ar ? 'من ' + x + ' إلى ' + y : x + '–' + y; };
    var spanWide = function (x, y) { return ar ? 'من ' + x + ' إلى ' + y : x + ' – ' + y; };
    if (a.d === 1 && b.d === U.daysInMonth(b.y, b.m)) {
      if (a.y === b.y && a.m === b.m) return M(a.m) + ' ' + a.y;
      if (a.y === b.y) return span(M(a.m), M(b.m)) + ' ' + a.y;
      return spanWide(M(a.m) + ' ' + a.y, M(b.m) + ' ' + b.y);
    }
    if (from === to) return U.fmtDay(from, lang);
    if (a.y === b.y && a.m === b.m) return span(a.d, b.d) + ' ' + M(a.m) + ' ' + a.y;
    if (a.y === b.y) return spanWide(a.d + ' ' + M(a.m), b.d + ' ' + M(b.m)) + ' ' + a.y;
    return spanWide(U.fmtDay(from, lang), U.fmtDay(to, lang));
  };
  // Render a {code, params} message, formatting typed parameters for the language.
  I.render = function (state, msg, lang) {
    var p = {};
    Object.keys(msg.params || {}).forEach(function (k) {
      var v = msg.params[k];
      if (v && typeof v === 'object' && v.t) {
        if (v.t === 'field') p[k] = I.fieldLabel(state, v.id, lang);
        else if (v.t === 'rows') p[k] = I.t(lang, 'rowsWord');
        else if (v.t === 'val') p[k] = I.valueLabel(state, v.f, v.v, lang);
        else if (v.t === 'num') p[k] = I.fmtValue(v.v, v.u, lang);
        else if (v.t === 'pct') p[k] = v.v == null ? '–' : U.fmtPct(v.v);
        else if (v.t === 'range') p[k] = I.fmtRange(v.from, v.to, lang);
        else if (v.t === 'bucket') p[k] = root.MM.A.bucketLabel(v.b, v.g, lang);
      } else if (k === 'agg') p[k] = I.t(lang, 'agg_' + v);
      else if (typeof v === 'number') p[k] = U.fmtNum(v);
      else if (v === null) p[k] = '–';
      else p[k] = v;
    });
    return I.t(lang, msg.code, p);
  };

  root.MM = root.MM || {};
  root.MM.I = I;
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
