(function (root) {
  function trim(s) { return String(s == null ? '' : s).replace(/^[\s\u3000]+|[\s\u3000]+$/g, ''); }
  function up(s) { return trim(s).toUpperCase(); }

  function specialOf(code) {
    var c = trim(code);
    var i = c.lastIndexOf('-');
    if (i <= 0) return '';
    if (/S$/i.test(c.slice(0, i))) return c;
    return c.slice(0, i) + 'S' + c.slice(i);
  }

  function buildIndex(rows) {
    var idx = { byCode: {}, byBarcode: {}, list: [] };
    for (var i = 0; i < (rows || []).length; i++) {
      var r = rows[i] || [];
      var code = trim(r[0]);
      if (!code) continue;
      var item = { code: code, name: trim(r[1]) };
      idx.byCode[up(code)] = item;
      idx.list.push(item);
      var b1 = trim(r[2]), b2 = trim(r[3]);
      if (b1) idx.byBarcode[b1] = item;
      if (b2) idx.byBarcode[b2] = item;
    }
    return idx;
  }

  function isSpecial(idx, item) {
    var c = item.code, i = c.lastIndexOf('-');
    if (i <= 1 || !/S$/i.test(c.slice(0, i))) return false;
    if (/[(（]特[)）]/.test(item.name)) return true;
    return !!idx.byCode[up(c.slice(0, i - 1) + c.slice(i))];
  }

  function specialItemOf(idx, item) {
    if (isSpecial(idx, item)) return { ok: true, item: item };
    var c = item.code, i = c.lastIndexOf('-');
    var s = i > 0 ? c.slice(0, i) + 'S' + c.slice(i) : '';
    if (!s) return { ok: false, msg: '這個商品沒有特價品號（' + item.code + '）' };
    var hit = idx.byCode[up(s)];
    if (!hit) return { ok: false, msg: '清冊沒有這個特價品號（' + s + '）' };
    return { ok: true, item: hit };
  }

  function resolve(idx, raw) {
    var v = trim(raw);
    if (!v) return { ok: false, msg: '請掃描條碼或輸入代號' };
    var item = idx.byBarcode[v] || idx.byCode[v.toUpperCase()];
    if (!item) return { ok: false, msg: '清冊找不到這個條碼或代號' };
    return specialItemOf(idx, item);
  }

  function allSpecials(idx) {
    var out = [];
    for (var i = 0; i < idx.list.length; i++) if (isSpecial(idx, idx.list[i])) out.push(idx.list[i]);
    return out;
  }

  function search(idx, kw) {
    var k = up(kw);
    if (!k) return [];
    var out = [], all = allSpecials(idx);
    for (var i = 0; i < all.length && out.length < 30; i++) {
      var it = all[i];
      if (up(it.name).indexOf(k) >= 0 || up(it.code).indexOf(k) >= 0) out.push(it);
    }
    return out;
  }

  root.SB = { specialOf: specialOf, buildIndex: buildIndex, resolve: resolve, search: search, allSpecials: allSpecials };
})(window);
