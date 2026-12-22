<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>特價條碼</title>
<script src="../inventory/api.js"></script>
<script src="logic.js"></script>
<script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/zxing-wasm@2.2.4/dist/iife/reader/index.js"></script>
<style>
  :root { --ink:#1f2328; --sub:#6b7280; --line:#e5e7eb; --bg:#f7f7f5; --card:#fff; --accent:#8b1e1e; }
  * { box-sizing:border-box; }
  html, body { margin:0; background:var(--bg); color:var(--ink); font-family:-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif; font-size:15px; line-height:1.6; }
  header { position:sticky; top:0; z-index:10; background:#fff; border-bottom:1px solid var(--line); padding:12px 16px; }
  .bar { max-width:760px; margin:0 auto; display:flex; align-items:center; justify-content:space-between; gap:12px; }
  h1 { margin:0; font-size:18px; font-weight:700; }
  #status { font-size:13px; color:var(--sub); }
  main { max-width:760px; margin:0 auto; padding:16px; }
  .panel { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:16px; }
  .row { display:flex; gap:8px; }
  input[type=text] { flex:1; min-width:0; font:inherit; font-size:17px; padding:10px 12px; border:1px solid #cfd4da; border-radius:6px; background:#fff; color:var(--ink); }
  input[type=text]:focus { outline:none; border-color:var(--ink); }
  button { font:inherit; border-radius:6px; border:1px solid #cfd4da; background:#fff; color:var(--ink); padding:9px 14px; cursor:pointer; white-space:nowrap; }
  button:active { background:#f0f0ee; }
  button.primary { background:var(--ink); border-color:var(--ink); color:#fff; }
  button.danger { color:var(--accent); border-color:#e3c4c4; }
  .tools { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }
  .tools .sp { flex:1; }
  #msg { display:none; margin-top:12px; padding:10px 12px; border-left:3px solid var(--ink); background:#f3f4f6; font-size:14px; }
  #msg.err { border-left-color:var(--accent); background:#fbf1f1; color:var(--accent); }
  #msg.show { display:block; }
  #results { margin-top:10px; border:1px solid var(--line); border-radius:6px; overflow:hidden; display:none; }
  #results.show { display:block; }
  #results button { display:flex; width:100%; justify-content:space-between; gap:12px; border:0; border-bottom:1px solid var(--line); border-radius:0; text-align:left; padding:10px 12px; }
  #results button:last-child { border-bottom:0; }
  #results .c { color:var(--sub); font-size:13px; font-variant-numeric:tabular-nums; }
  .listhead { display:flex; justify-content:space-between; align-items:baseline; margin:24px 2px 10px; }
  .listhead b { font-size:15px; }
  .listhead span { font-size:13px; color:var(--sub); }
  #list { display:flex; flex-direction:column; gap:16px; }
  .empty { text-align:center; color:var(--sub); padding:40px 16px; background:var(--card); border:1px dashed var(--line); border-radius:8px; }
  .item { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:24px 16px; }
  .item .top { display:flex; justify-content:space-between; align-items:baseline; gap:12px; margin-bottom:8px; }
  .item .nm { font-weight:600; }
  .item .no { color:var(--sub); font-size:13px; }
  .item .bc { display:flex; justify-content:center; background:#fff; }
  .item .bc svg { max-width:100%; height:auto; }
  .item .ctl { display:flex; align-items:center; justify-content:flex-end; gap:8px; margin-top:10px; font-size:14px; color:var(--sub); }
  .item .ctl button { padding:4px 12px; }
  .item .ctl .q { min-width:2em; text-align:center; color:var(--ink); font-variant-numeric:tabular-nums; }
  #cam { display:none; position:fixed; inset:0; z-index:50; background:#000; flex-direction:column; }
  #cam.show { display:flex; }
  #cam video { flex:1; width:100%; object-fit:cover; min-height:0; }
  #cam .guide { position:absolute; left:8%; right:8%; top:35%; height:22%; border:2px solid rgba(255,255,255,.85); border-radius:8px; pointer-events:none; }
  #cam .camfoot { background:#111; color:#fff; padding:14px 16px calc(14px + env(safe-area-inset-bottom)); display:flex; align-items:center; gap:12px; }
  #cam .camfoot span { flex:1; font-size:14px; }
  #printArea { display:none; }
  @media print {
    @page { size:A4; margin:12mm; }
    body { background:#fff; }
    header, main, #cam { display:none !important; }
    #printArea { display:grid; grid-template-columns:1fr 1fr; column-gap:15mm; row-gap:15mm; }
    .pc { break-inside:avoid; text-align:center; padding:4mm 0; }
    .pc .nm { font-size:10pt; margin-bottom:2mm; }
    .pc svg { width:100%; height:auto; }
  }
</style>
</head>
<body>
<header><div class="bar"><h1>特價條碼</h1><span id="status">讀取清冊中…</span></div></header>
<main>
  <div class="panel">
    <div class="row">
      <input type="text" id="q" placeholder="掃描條碼，或輸入代號／關鍵字（例：甜橙）" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
      <button type="button" class="primary" id="btnGo">加入</button>
    </div>
    <div id="results"></div>
    <div id="msg"></div>
    <div class="tools">
      <button type="button" id="btnCam">相機掃描</button>
      <button type="button" id="btnAll">加入全部特價品</button>
      <span class="sp"></span>
      <button type="button" id="btnPrint">列印</button>
      <button type="button" class="danger" id="btnClear">清空</button>
    </div>
  </div>
  <div class="listhead"><b>清單</b><span id="count"></span></div>
  <div id="list"></div>
</main>
<div id="cam">
  <video id="camVideo" playsinline muted></video>
  <div class="guide"></div>
  <div class="camfoot"><span id="camHint">對準瓶身條碼，掃到會自動加入</span><button type="button" id="btnCamClose">完成</button></div>
</div>
<div id="printArea"></div>
<script>
(function () {
  var LIST_KEY = 'sb.list.v1', CAT_KEY = 'sb.catalog.v1';
  var idx = null, list = [], msgTimer = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var touch = 'ontouchstart' in window;
  function refocus() { if (!touch) $('q').focus(); }

  function say(text, err) {
    var m = $('msg');
    m.textContent = text;
    m.className = 'show' + (err ? ' err' : '');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { m.className = ''; }, err ? 4000 : 2000);
  }

  function loadList() {
    try { var v = JSON.parse(localStorage.getItem(LIST_KEY) || '[]'); list = Array.isArray(v) ? v : []; } catch (e) { list = []; }
  }
  function saveList() { try { localStorage.setItem(LIST_KEY, JSON.stringify(list)); } catch (e) {} }

  function barcodeSvg(code) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    try {
      JsBarcode(svg, code, { format: 'CODE128', width: 2, height: 64, margin: 22, fontSize: 16, textMargin: 4, font: 'monospace', background: '#ffffff', lineColor: '#000000' });
    } catch (e) { return null; }
    return svg;
  }

  function render() {
    var box = $('list');
    box.innerHTML = '';
    var total = 0;
    list.forEach(function (it) { total += it.qty; });
    $('count').textContent = list.length ? list.length + ' 項，列印 ' + total + ' 張' : '';
    if (!list.length) { box.innerHTML = '<div class="empty">還沒有品項。掃描瓶身條碼或輸入關鍵字加入。</div>'; return; }
    list.forEach(function (it, i) {
      var d = document.createElement('div');
      d.className = 'item';
      d.innerHTML = '<div class="top"><span class="nm">' + esc(it.name) + '</span><span class="no">' + esc(it.code) + '</span></div><div class="bc"></div>'
        + '<div class="ctl">列印張數<button type="button" data-a="dec" data-i="' + i + '">−</button><span class="q">' + it.qty + '</span><button type="button" data-a="inc" data-i="' + i + '">＋</button><button type="button" class="danger" data-a="del" data-i="' + i + '">移除</button></div>';
      var svg = barcodeSvg(it.code);
      if (svg) d.querySelector('.bc').appendChild(svg); else d.querySelector('.bc').textContent = '這個代號無法產生條碼';
      box.appendChild(d);
    });
  }

  function addItem(item, silent) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].code === item.code) {
        list[i].qty++;
        saveList(); render();
        if (!silent) say('已加入：' + item.name + '（' + item.code + '），列印張數 ' + list[i].qty);
        return;
      }
    }
    list.unshift({ code: item.code, name: item.name, qty: 1 });
    saveList(); render();
    if (!silent) say('已加入：' + item.name + '（' + item.code + '）');
  }

  function hideResults() { $('results').className = ''; $('results').innerHTML = ''; }
  function showResults(arr) {
    var r = $('results');
    r.innerHTML = arr.map(function (it, i) {
      return '<button type="button" data-r="' + i + '"><span>' + esc(it.name) + '</span><span class="c">' + esc(it.code) + '</span></button>';
    }).join('');
    r._items = arr;
    r.className = arr.length ? 'show' : '';
  }

  function submit(raw) {
    if (!idx) { say('清冊還在讀取，請稍候', true); return; }
    var v = String(raw || '').trim();
    if (!v) return;
    var r = SB.resolve(idx, v);
    if (r.ok) { addItem(r.item); $('q').value = ''; hideResults(); return; }
    if (!/^\d+$/.test(v)) {
      var hits = SB.search(idx, v);
      if (hits.length === 1) { addItem(hits[0]); $('q').value = ''; hideResults(); return; }
      if (hits.length > 1) { showResults(hits); say('找到 ' + hits.length + ' 項，請點選要加入的品項'); $('q').select(); return; }
      if (r.msg === '清冊找不到這個條碼或代號') { say('找不到含「' + v + '」的特價品', true); return; }
    }
    say(r.msg, true);
    $('q').select();
  }

  var typeTimer = null;
  $('q').addEventListener('input', function () {
    clearTimeout(typeTimer);
    var v = this.value.trim();
    if (!v || /^\d+$/.test(v) || !idx) { hideResults(); return; }
    typeTimer = setTimeout(function () { showResults(SB.search(idx, v)); }, 200);
  });
  $('q').addEventListener('keydown', function (e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' || (e.key === 'Tab' && this.value.trim())) { e.preventDefault(); clearTimeout(typeTimer); submit(this.value); }
  });
  $('btnGo').addEventListener('click', function () { submit($('q').value); refocus(); });
  $('results').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-r]'); if (!b) return;
    addItem(this._items[Number(b.getAttribute('data-r'))]);
    $('q').value = ''; hideResults(); refocus();
  });

  $('list').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    var i = Number(b.getAttribute('data-i')), a = b.getAttribute('data-a');
    if (!list[i]) return;
    if (a === 'inc') list[i].qty++;
    else if (a === 'dec') list[i].qty = Math.max(1, list[i].qty - 1);
    else if (a === 'del') list.splice(i, 1);
    saveList(); render(); refocus();
  });

  document.addEventListener('keydown', function (e) {
    if (touch || camOpen || e.ctrlKey || e.metaKey || e.altKey) return;
    var el = document.activeElement;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
    if (e.key && e.key.length === 1) { $('q').focus(); return; }
    if (e.key === 'Enter') { e.preventDefault(); $('q').focus(); }
  }, true);

  $('btnAll').addEventListener('click', function () {
    if (!idx) { say('清冊還在讀取，請稍候', true); return; }
    var all = SB.allSpecials(idx), added = 0;
    all.forEach(function (it) {
      for (var i = 0; i < list.length; i++) if (list[i].code === it.code) return;
      list.push({ code: it.code, name: it.name, qty: 1 }); added++;
    });
    saveList(); render();
    say(added ? '已加入 ' + added + ' 項特價品（共 ' + all.length + ' 項）' : '全部特價品都已在清單中');
  });

  $('btnClear').addEventListener('click', function () {
    if (!list.length) return;
    if (!confirm('確定清空清單？')) return;
    list = []; saveList(); render(); refocus();
  });

  function buildPrint() {
    var area = $('printArea');
    area.innerHTML = '';
    list.forEach(function (it) {
      for (var n = 0; n < it.qty; n++) {
        var c = document.createElement('div');
        c.className = 'pc';
        c.innerHTML = '<div class="nm">' + esc(it.name) + '</div>';
        var svg = barcodeSvg(it.code);
        if (svg) c.appendChild(svg);
        area.appendChild(c);
      }
    });
  }
  window.addEventListener('beforeprint', buildPrint);
  $('btnPrint').addEventListener('click', function () {
    if (!list.length) { say('清單是空的', true); return; }
    buildPrint();
    window.print();
  });

  var camOpen = false, camGen = 0, camTimer = null, camLast = '', camLastAt = 0;
  var ZXOPT = { formats: ['EAN13', 'EAN8', 'UPCA', 'Code128'], tryHarder: true, tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 1 };
  function stopCam() {
    camGen++; clearTimeout(camTimer);
    var v = $('camVideo');
    if (v.srcObject) { try { v.srcObject.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} v.srcObject = null; }
  }
  function frameData(v) {
    var w = v.videoWidth, h = v.videoHeight, cw = Math.round(w * 0.9), ch = Math.round(h * 0.5), k = Math.min(1, 1280 / cw);
    var c = document.createElement('canvas'); c.width = Math.round(cw * k); c.height = Math.round(ch * k);
    var ctx = c.getContext('2d'); ctx.drawImage(v, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, c.width, c.height);
    return ctx.getImageData(0, 0, c.width, c.height);
  }
  function openCam() {
    if (!window.ZXingWASM || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('相機掃描元件載入失敗，請重新整理', true); return; }
    camOpen = true; camLast = '';
    $('cam').classList.add('show');
    stopCam();
    var gen = camGen;
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, advanced: [{ focusMode: 'continuous' }] } }).then(function (stream) {
      if (!camOpen || gen !== camGen) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      var v = $('camVideo'); v.srcObject = stream;
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      loop();
    }).catch(function (err) {
      if (gen !== camGen) return;
      closeCam(); say('無法開啟相機：' + (err && err.message ? err.message : err), true);
    });
    function loop() {
      if (!camOpen || gen !== camGen) return;
      var v = $('camVideo');
      if (v.readyState < 2 || !v.videoWidth) { camTimer = setTimeout(loop, 150); return; }
      var data;
      try { data = frameData(v); } catch (e) { camTimer = setTimeout(loop, 300); return; }
      ZXingWASM.readBarcodesFromImageData(data, ZXOPT).then(function (r) {
        if (!camOpen || gen !== camGen) return;
        var t = r && r.length && r[0].text ? String(r[0].text).trim() : '';
        if (t) onCam(t);
        camTimer = setTimeout(loop, 120);
      }).catch(function () { if (camOpen && gen === camGen) camTimer = setTimeout(loop, 300); });
    }
  }
  function onCam(t) {
    var now = Date.now();
    if (t === camLast && now - camLastAt < 2500) { camLastAt = now; return; }
    camLast = t; camLastAt = now;
    if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
    var r = idx ? SB.resolve(idx, t) : { ok: false, msg: '清冊還在讀取，請稍候' };
    if (r.ok) { addItem(r.item); $('camHint').textContent = '已加入：' + r.item.name + '（' + r.item.code + '）'; }
    else { say(r.msg, true); $('camHint').textContent = r.msg; }
  }
  function closeCam() { camOpen = false; stopCam(); $('cam').classList.remove('show'); refocus(); }
  $('btnCam').addEventListener('click', openCam);
  $('btnCamClose').addEventListener('click', closeCam);

  function useCatalog(rows, fresh) {
    idx = SB.buildIndex(rows);
    var n = SB.allSpecials(idx).length;
    $('status').textContent = '特價品 ' + n + ' 項' + (fresh ? '' : '（更新中）');
    var changed = false;
    list.forEach(function (it) {
      var hit = idx.byCode[String(it.code).toUpperCase()];
      if (hit && hit.name !== it.name) { it.name = hit.name; changed = true; }
    });
    if (changed) { saveList(); render(); }
  }

  loadList();
  render();
  try { var cached = JSON.parse(localStorage.getItem(CAT_KEY) || 'null'); if (Array.isArray(cached) && cached.length) useCatalog(cached, false); } catch (e) {}
  google.script.run
    .withSuccessHandler(function (rows) {
      try { localStorage.setItem(CAT_KEY, JSON.stringify(rows)); } catch (e) {}
      useCatalog(rows, true);
    })
    .withFailureHandler(function (err) {
      $('status').textContent = idx ? '離線中，使用上次的清冊' : '清冊讀取失敗';
      say((err && err.message) || '清冊讀取失敗', true);
    })
    .webSpecialCatalog();
  refocus();
})();
</script>
</body>
</html>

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

{
  "rows": [
    ["FLE064-15", "甜橙 15g", "", "3700884002622"],
    ["FLE064S-15", "甜橙 15g(特)", "", ""],
    ["FLE064-30", "甜橙 30g", "10640030", ""],
    ["FLE010-15", "佛手柑 15g", "", "3700884001984"],
    ["", "空列", "", ""],
    ["ABCS-50", "一般油 50mL", "", "111"],
    ["FLK118S-15", "好享受 15g(特)", "", ""]
  ],
  "msgAbcs": "清冊沒有這個特價品號（ABCSS-50）",
  "nameS": "甜橙 15g(特)",
  "kw": "甜橙",
  "msgNoSpecial": "清冊沒有這個特價品號（FLE064S-30）",
  "msgUnknown": "清冊找不到這個條碼或代號"
}

var dir = WScript.ScriptFullName.replace(/[^\\\/]+$/, '');
function readUtf8(p) {
  var s = new ActiveXObject('ADODB.Stream');
  s.Type = 2; s.Charset = 'utf-8'; s.Open(); s.LoadFromFile(p);
  var t = s.ReadText(); s.Close(); return t;
}
var window = {};
eval(readUtf8(dir + 'logic.js'));
var SB = window.SB;
var fails = 0, n = 0;
function eq(label, got, want) {
  n++;
  if (got !== want) { fails++; WScript.Echo('FAIL ' + label + ' got=[' + got + '] want=[' + want + ']'); }
}
var T = eval('(' + readUtf8(dir + 'test_data.json') + ')');

eq('special basic', SB.specialOf('FLE064-15'), 'FLE064S-15');
eq('special 1000', SB.specialOf('FLH002-1000'), 'FLH002S-1000');
eq('special nodash', SB.specialOf('ALOE150'), '');
eq('special already', SB.specialOf('FLE064S-15'), 'FLE064S-15');
eq('special hyphen in base', SB.specialOf('EL-NB01'), 'ELS-NB01');

var idx = SB.buildIndex(T.rows);
var r;
r = SB.resolve(idx, ' 3700884002622\r');
eq('intl ok', r.ok, true); eq('intl code', r.item && r.item.code, 'FLE064S-15'); eq('intl name', r.item && r.item.name, T.nameS);
r = SB.resolve(idx, '10640030');
eq('local barcode no special', r.ok, false); eq('msg nospecial', r.msg, T.msgNoSpecial);
r = SB.resolve(idx, '3700884001984');
eq('fle010 none', r.ok, false);
r = SB.resolve(idx, 'FLE064S-15');
eq('direct special', r.item && r.item.code, 'FLE064S-15');
r = SB.resolve(idx, 'fle064-15');
eq('lowercase code', r.item && r.item.code, 'FLE064S-15');
r = SB.resolve(idx, '999');
eq('unknown', r.ok, false); eq('unknown msg', r.msg, T.msgUnknown);
r = SB.resolve(idx, '   ');
eq('blank', r.ok, false);

eq('search kw', SB.search(idx, T.kw).length, 1);
eq('search code', SB.search(idx, 'fle064').length, 1);
eq('search empty', SB.search(idx, '').length, 0);
r = SB.resolve(idx, '111');
eq('regular ending S not special', r.ok, false); eq('regular ending S msg', r.msg, T.msgAbcs);
r = SB.resolve(idx, 'ABCS-50');
eq('regular ending S by code', r.ok, false);
r = SB.resolve(idx, 'FLK118S-15');
eq('special without regular row', r.item && r.item.code, 'FLK118S-15');
eq('all specials', SB.allSpecials(idx).length, 2);
eq('all specials code', SB.allSpecials(idx)[0].code, 'FLE064S-15');

WScript.Echo(fails ? (fails + ' of ' + n + ' FAILED') : ('ALL PASS ' + n));
WScript.Quit(fails ? 1 : 0);
