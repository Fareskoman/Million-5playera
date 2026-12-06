/*
 * Combining tables: append files with the same structure, suggest and check relationships,
 * build the joined view. Measures are later summed once per source row, so a join never inflates totals.
 */
(function (root) {
  var U = root.MM.U;
  var M = {};

  function colsOf(t) { return t.columns.map(function (c) { return U.normName(c.name); }); }

  // ---------- Append (same structure) ----------
  // Returns groups of table ids that look like the same report for different periods.
  M.suggestAppends = function (tables) {
    var groups = [], used = {};
    tables.forEach(function (a, i) {
      if (used[a.id]) return;
      var g = [a.id];
      var ca = colsOf(a);
      for (var j = i + 1; j < tables.length; j++) {
        var b = tables[j];
        if (used[b.id]) continue;
        var cb = colsOf(b);
        var inter = ca.filter(function (x) { return cb.indexOf(x) >= 0; }).length;
        var score = inter / Math.max(ca.length, cb.length);
        if (score >= 0.8 && ca.length >= 2) { g.push(b.id); used[b.id] = true; }
      }
      if (g.length > 1) { used[a.id] = true; groups.push({ ids: g }); }
    });
    return groups;
  };

  // Union of tables (columns matched by normalised name). Each record keeps its own file/sheet/row.
  M.appendTables = function (tables, name) {
    var first = tables[0];
    var cols = [], byName = {};
    tables.forEach(function (t) {
      t.columns.forEach(function (c) {
        var k = U.normName(c.name);
        if (!byName[k]) { byName[k] = { key: 'a' + cols.length, name: c.name, role: c.role, numeric: c.numeric, isBalance: c.isBalance, concepts: c.concepts, stats: { filled: 0, blank: 0, distinct: 0 }, unreadable: [] }; cols.push(byName[k]); }
      });
    });
    var records = [];
    tables.forEach(function (t) {
      t.records.forEach(function (r) {
        var nr = { row: r.row, file: t.file, sheet: t.sheet, v: {}, bad: {} };
        t.columns.forEach(function (c) {
          var tc = byName[U.normName(c.name)];
          nr.v[tc.key] = r.v[c.key];
          if (r.bad[c.key]) nr.bad[tc.key] = r.bad[c.key];
        });
        records.push(nr);
      });
      t.columns.forEach(function (c) { var tc = byName[U.normName(c.name)]; (c.unreadable || []).forEach(function (u) { tc.unreadable.push({ row: u.row, text: u.text, file: t.file }); }); tc.stats.filled += c.stats.filled; tc.stats.blank += c.stats.blank; if (c.needsDateOrder) tc.needsDateOrder = true; });
    });
    var issues = { totalRows: [], repeatedHeaders: [], emptyRows: 0 };
    tables.forEach(function (t) {
      t.issues.totalRows.forEach(function (x) { var y = Object.assign({}, x, { file: t.file, values: {} }); Object.keys(x.values || {}).forEach(function (k) { var c = t.columns.filter(function (cc) { return cc.key === k; })[0]; if (c) y.values[byName[U.normName(c.name)].key] = x.values[k]; }); issues.totalRows.push(y); });
      t.issues.repeatedHeaders.forEach(function (x) { issues.repeatedHeaders.push(Object.assign({ file: t.file }, x)); });
    });
    var out = {
      id: U.uid('u'), appended: tables.map(function (t) { return t.id; }), file: tables.map(function (t) { return t.file; }).join(' + '),
      sheet: tables.map(function (t) { return t.sheet; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' + '),
      name: name || first.sheet, columns: cols, records: records, issues: issues
    };
    root.MM.P.describeGrain(out);
    return out;
  };

  // ---------- Relationships ----------
  function keyOf(r, cols) {
    var parts = [];
    for (var i = 0; i < cols.length; i++) {
      var v = r.v[cols[i]];
      if (v == null || v === '') return null;
      parts.push(typeof v === 'string' ? U.normalizeDigits(v).trim().toUpperCase() : String(v));
    }
    return parts.join('\u0001');
  }
  M.keyOf = keyOf;
  function keyIndex(t, cols) {
    var m = {};
    t.records.forEach(function (r, i) { var k = keyOf(r, cols); if (k == null) return; (m[k] = m[k] || []).push(i); });
    return m;
  }

  // Suggest relations between pairs of tables. Looks at real values first, names second.
  M.suggestRelations = function (tables) {
    var out = [];
    for (var i = 0; i < tables.length; i++) for (var j = 0; j < tables.length; j++) {
      if (i === j) continue;
      var child = tables[i], parent = tables[j];
      var best = null;
      child.columns.forEach(function (cc) {
        if (['id', 'category', 'text', 'number'].indexOf(cc.role) < 0) return;
        parent.columns.forEach(function (pc) {
          if (['id', 'category', 'text', 'number'].indexOf(pc.role) < 0) return;
          var pIdx = keyIndex(parent, [pc.key]);
          var pKeys = Object.keys(pIdx).length;
          if (!pKeys) return;
          var dupParent = Object.keys(pIdx).filter(function (k) { return pIdx[k].length > 1; }).length;
          // Parent side must be (almost) unique to be a lookup.
          if (dupParent / pKeys > 0.2) return;
          var total = 0, hit = 0;
          child.records.forEach(function (r) { var k = keyOf(r, [cc.key]); if (k == null) return; total++; if (pIdx[k]) hit++; });
          if (!total) return;
          var overlap = hit / total;
          var nameSim = U.nameSimilarity(cc.name, pc.name);
          if (overlap < 0.3 || (overlap < 0.6 && nameSim < 0.3)) return;
          if (cc.role === 'number' && pc.role === 'number' && nameSim < 0.5) return;
          var score = overlap * 0.7 + nameSim * 0.3;
          if (!best || score > best.score) best = { childTable: child.id, parentTable: parent.id, childCols: [cc.key], parentCols: [pc.key], overlap: overlap, nameSim: nameSim, score: score };
        });
      });
      if (best) out.push(best);
    }
    // Keep one direction per pair (the one where the parent side is unique).
    out.sort(function (a, b) { return b.score - a.score; });
    var seen = {}, res = [];
    out.forEach(function (r) {
      var k = [r.childTable, r.parentTable].sort().join('|');
      if (seen[k]) return;
      seen[k] = true;
      r.id = U.uid('r'); r.status = 'proposed'; r.resolutions = {};
      res.push(r);
    });
    return res;
  };

  // Full check of one relation: sample matches, unmatched rows, duplicates both sides, conflicts.
  M.analyzeRelation = function (rel, tablesById) {
    var child = tablesById[rel.childTable], parent = tablesById[rel.parentTable];
    var pIdx = keyIndex(parent, rel.parentCols), cIdx = keyIndex(child, rel.childCols);
    var unmatched = [], matched = [], blanks = 0;
    child.records.forEach(function (r, i) {
      var k = keyOf(r, rel.childCols);
      if (k == null) { blanks++; return; }
      if (pIdx[k]) { if (matched.length < 6) matched.push({ key: k.split('\u0001').join(' / '), childRow: r.row, parentRow: parent.records[pIdx[k][0]].row }); }
      else unmatched.push({ key: k.split('\u0001').join(' / '), row: r.row, file: r.file || child.file });
    });
    var dupParent = [], conflicts = [];
    Object.keys(pIdx).forEach(function (k) {
      if (pIdx[k].length < 2) return;
      var rows = pIdx[k].map(function (i) { return parent.records[i]; });
      dupParent.push({ key: k.split('\u0001').join(' / '), rows: rows.map(function (r) { return r.row; }) });
      // Conflict when another text/category column differs between the duplicates.
      var differs = parent.columns.filter(function (c) {
        if (rel.parentCols.indexOf(c.key) >= 0) return false;
        var vals = rows.map(function (r) { return r.v[c.key] == null ? '' : String(r.v[c.key]); });
        return vals.some(function (v) { return v !== vals[0]; });
      });
      if (differs.length) conflicts.push({ key: k, label: k.split('\u0001').join(' / '), indices: pIdx[k], columns: differs.map(function (c) { return c.key; }) });
    });
    var dupChild = Object.keys(cIdx).filter(function (k) { return cIdx[k].length > 1; }).length;
    var maxPerKey = 0; Object.keys(cIdx).forEach(function (k) { if (cIdx[k].length > maxPerKey) maxPerKey = cIdx[k].length; });
    rel.check = {
      matched: matched, matchedCount: child.records.length - unmatched.length - blanks, unmatched: unmatched, unmatchedCount: unmatched.length, blankKeys: blanks,
      dupParent: dupParent, dupChildKeys: dupChild, maxPerKey: maxPerKey, conflicts: conflicts,
      childRows: child.records.length, parentRows: parent.records.length,
      unresolved: conflicts.filter(function (c) { return rel.resolutions[c.key] == null; }).length
    };
    return rel.check;
  };

  // ---------- Joined view ----------
  // Starts from the base table and walks accepted relations. Returns {rows:[{s:{tableId: recIdx}}], tables:[ids], notes}
  M.buildJoined = function (state) {
    var byId = state.tablesById;
    var base = state.baseTable && byId[state.baseTable] ? state.baseTable : (state.activeTables[0] || null);
    if (!base) return { rows: [], tables: [], base: null };
    var rels = state.relations.filter(function (r) { return r.status === 'accepted' && byId[r.childTable] && byId[r.parentTable]; });
    var included = [base];
    var rows = byId[base].records.map(function (r, i) { var s = {}; s[base] = i; return { s: s }; });
    var conflictRows = 0;
    var changed = true;
    while (changed) {
      changed = false;
      for (var q = 0; q < rels.length; q++) {
        var rel = rels[q];
        var hasC = included.indexOf(rel.childTable) >= 0, hasP = included.indexOf(rel.parentTable) >= 0;
        if (hasC === hasP) continue;
        var parent = byId[rel.parentTable], child = byId[rel.childTable];
        if (hasC) {
          // lookup: attach the parent row (many-to-one). Conflicting duplicate keys wait for the user's decision.
          var pIdx = keyIndex(parent, rel.parentCols);
          rows.forEach(function (row) {
            var ci = row.s[rel.childTable];
            if (ci == null || ci < 0) { row.s[rel.parentTable] = -1; return; }
            var k = keyOf(child.records[ci], rel.childCols);
            var list = k == null ? null : pIdx[k];
            if (!list) { row.s[rel.parentTable] = -1; return; }
            if (list.length > 1) {
              var conflict = rel.check && rel.check.conflicts.filter(function (c) { return c.key === k; })[0];
              if (conflict) {
                var chosen = rel.resolutions[k];
                if (chosen == null) { row.s[rel.parentTable] = -2; conflictRows++; return; }
                row.s[rel.parentTable] = chosen; return;
              }
            }
            row.s[rel.parentTable] = list[0];
          });
          included.push(rel.parentTable);
        } else {
          // expand: each parent row repeats for its child rows (one-to-many). Parent rows without children stay.
          var cIdx = keyIndex(child, rel.childCols);
          var next = [];
          rows.forEach(function (row) {
            var pi = row.s[rel.parentTable];
            var k = pi != null && pi >= 0 ? keyOf(parent.records[pi], rel.parentCols) : null;
            var list = k == null ? null : cIdx[k];
            if (!list) { var s0 = Object.assign({}, row.s); s0[rel.childTable] = -1; next.push({ s: s0 }); return; }
            list.forEach(function (ci) { var s1 = Object.assign({}, row.s); s1[rel.childTable] = ci; next.push({ s: s1 }); });
          });
          rows = next;
          included.push(rel.childTable);
        }
        changed = true;
      }
    }
    return { rows: rows, tables: included, base: base, conflictRows: conflictRows };
  };

  // Field list across included tables. id = tableId + '.' + colKey
  M.fieldsOf = function (state, joined) {
    var out = [];
    joined.tables.forEach(function (tid) {
      var t = state.tablesById[tid];
      t.columns.forEach(function (c) {
        out.push({ id: tid + '.' + c.key, table: tid, key: c.key, name: c.name, role: c.role, numeric: c.numeric, isBalance: c.isBalance, concepts: c.concepts || [], tableLabel: state.tableLabel(tid) });
      });
    });
    return out;
  };

  // Impact of the join on rows and totals, per amount field. Shows why totals are summed once per source row.
  M.joinImpact = function (state, joined) {
    var impact = { baseRows: state.tablesById[joined.base].records.length, joinedRows: joined.rows.length, totals: [] };
    joined.tables.forEach(function (tid) {
      var t = state.tablesById[tid];
      t.columns.forEach(function (c) {
        if (c.role !== 'amount') return;
        var source = 0; t.records.forEach(function (r) { if (r.v[c.key] != null) source += r.v[c.key]; });
        var naive = 0, seen = {}, dedup = 0;
        joined.rows.forEach(function (row) {
          var i = row.s[tid]; if (i == null || i < 0) return;
          var v = t.records[i].v[c.key]; if (v == null) return;
          naive += v;
          if (!seen[i]) { seen[i] = true; dedup += v; }
        });
        impact.totals.push({ table: tid, col: c.name, source: U.round(source, 6), naive: U.round(naive, 6), kept: U.round(dedup, 6) });
      });
    });
    return impact;
  };

  // ---------- Workspace state (shared by the app and the tests) ----------
  M.newState = function () {
    var st = {
      files: [], tables: [], tablesById: {}, appends: [], unions: [], activeTables: [], relations: [], baseTable: null,
      analysis: {}, labels: {}, fieldIndex: {}, deck: { slides: [] }, notes: [], uiLang: 'ar', exportLang: 'ar',
      editLang: 'ar', fontPolicy: 'auto', currencyLabel: ''
    };
    st.tableLabel = function (tid) {
      var t = st.tablesById[tid];
      if (!t) return '';
      if (t.appended) return t.name + ' (' + t.appended.length + ')';
      var base = t.file.replace(/\.(xlsx|xlsm|xls|csv|txt)$/i, '');
      var multi = st.tables.filter(function (x) { return x.file === t.file; }).length > 1;
      return multi ? base + ' › ' + t.sheet : base;
    };
    return st;
  };
  // Recompute active tables: stacked groups replace their members.
  M.refreshActive = function (st) {
    st.tablesById = {};
    st.tables.forEach(function (t) { st.tablesById[t.id] = t; });
    var hidden = {};
    st.unions = st.appends.filter(function (a) { return a.accepted; }).map(function (a) {
      var members = a.ids.map(function (id) { return st.tablesById[id]; }).filter(Boolean);
      if (members.length < 2) return null;
      var u = a.union && a.union.sig === sigOf(members) ? a.union : M.appendTables(members, members[0].sheet === 'Sheet1' ? members.map(function (m) { return m.file.replace(/\.[^.]+$/, ''); }).join(' + ') : members[0].sheet);
      u.sig = sigOf(members);
      if (a.union && a.union.id) u.id = a.union.id;
      a.union = u;
      members.forEach(function (m) { hidden[m.id] = true; });
      return u;
    }).filter(Boolean);
    st.unions.forEach(function (u) { st.tablesById[u.id] = u; });
    st.activeTables = st.tables.filter(function (t) { return !hidden[t.id]; }).map(function (t) { return t.id; }).concat(st.unions.map(function (u) { return u.id; }));
    st.relations = st.relations.filter(function (r) { return st.activeTables.indexOf(r.childTable) >= 0 && st.activeTables.indexOf(r.parentTable) >= 0; });
    if (!st.baseTable || st.activeTables.indexOf(st.baseTable) < 0) st.baseTable = st.activeTables[0] || null;
  };
  function sigOf(members) { return members.map(function (m) { return m.id + ':' + m.records.length + ':' + m.columns.map(function (c) { return c.role + c.dateOrder; }).join(','); }).join('|'); }

  // Default main table: the one that is "many" side most often (orders over branch directory),
  // preferring tables with amounts and dates.
  M.pickBase = function (st) {
    var score = {};
    st.activeTables.forEach(function (id) {
      var t = st.tablesById[id];
      score[id] = (t.columns.some(function (c) { return c.role === 'amount'; }) ? 3 : 0) + (t.columns.some(function (c) { return c.role === 'date'; }) ? 2 : 0);
    });
    st.relations.forEach(function (r) { if (r.status !== 'rejected') { score[r.childTable] += 1; score[r.parentTable] += 1.5; } });
    // A pure lookup (only a parent, never a child) should not be the base.
    st.activeTables.forEach(function (id) {
      var isParentOnly = st.relations.some(function (r) { return r.parentTable === id; }) && !st.relations.some(function (r) { return r.childTable === id; });
      var hasAmount = st.tablesById[id].columns.some(function (c) { return c.role === 'amount'; });
      if (isParentOnly && !hasAmount) score[id] -= 10;
    });
    var best = st.activeTables.slice().sort(function (a, b) { return score[b] - score[a]; })[0];
    return best || null;
  };

  root.MM = root.MM || {};
  root.MM.M = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
