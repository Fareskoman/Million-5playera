// Writes an old-format .xls (BIFF8) support tickets file. Run: node tests/make_xls.js
const path = require('path');

const { XLSX } = require('./load.js');
const rows = [['Ticket ID', 'Status', 'Opened On', 'Closed On', 'Category']];
const st = ['Closed', 'Closed', 'Open', 'Closed', 'In Progress'];
for (let i = 1; i <= 20; i++) {
  const o = new Date(Date.UTC(2026, 0, i)); const c = new Date(Date.UTC(2026, 0, i + (i % 5) + 1));
  const s = st[i % 5];
  rows.push(['T-' + String(i).padStart(4, '0'), s, o, s === 'Closed' ? c : null, i % 2 ? 'Billing' : 'Delivery']);
}
const ws = XLSX.utils.aoa_to_sheet(rows, { cellDates: true, dateNF: 'yyyy-mm-dd' });
const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Tickets');
const out = path.join(__dirname, '../ModernMills-Analyzer/test-data/08-support-tickets/tickets.xls');
require('fs').mkdirSync(path.dirname(out), { recursive: true });
require('fs').writeFileSync(out, Buffer.from(XLSX.write(wb, { bookType: 'biff8', type: 'array' })));
console.log('xls ok');
