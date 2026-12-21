(function () {
  var STORE_KEY = 'inv.api.v1';

  function readCfg() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      return v && v.u && v.k ? v : null;
    } catch (e) { return null; }
  }
  function writeCfg(v) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) {}
  }

  var hash = location.hash.replace(/^#/, '');
  if (hash) {
    var p = {};
    hash.split('&').forEach(function (s) {
      var i = s.indexOf('=');
      if (i > 0) { try { p[s.slice(0, i)] = decodeURIComponent(s.slice(i + 1)); } catch (e) {} }
    });
    if (p.api && p.k) writeCfg({ u: p.api, k: p.k });
  }

  var cfg = readCfg();
  if (cfg) {
    var want = 'api=' + encodeURIComponent(cfg.u) + '&k=' + encodeURIComponent(cfg.k);
    if (hash !== want) history.replaceState(null, '', location.pathname + location.search + '#' + want);
  }

  function call(fn, args) {
    if (!cfg) return Promise.reject(new Error('網址不完整，請用管理者給的完整連結開啟'));
    return fetch(cfg.u, { method: 'POST', body: JSON.stringify({ k: cfg.k, fn: fn, a: args }) })
      .then(function (r) {
        if (!r.ok) throw new Error('連線失敗（' + r.status + '）');
        return r.json();
      }, function () {
        throw new Error('連不到盤點系統，請檢查網路');
      })
      .then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.e) || '盤點系統沒有回應');
        return d.r;
      });
  }

  function runner(ok, fail) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (f) { return runner(f, fail); };
        if (name === 'withFailureHandler') return function (f) { return runner(ok, f); };
        return function () {
          var args = Array.prototype.slice.call(arguments);
          call(String(name), args).then(
            function (r) { if (ok) ok(r); },
            function (e) { if (fail) fail(e); }
          );
        };
      }
    });
  }

  window.google = { script: { run: runner(null, null) } };

  if (!cfg) {
    document.addEventListener('DOMContentLoaded', function () {
      var box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px;background:#f7f7f5;font-family:-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;color:#1f2328;text-align:center;';
      box.innerHTML = '<div><p style="margin:0 0 12px;font-size:20px;font-weight:700;">網址不完整</p>'
        + '<p style="margin:0;font-size:15px;line-height:1.7;color:#6b7280;">請用管理者提供的完整盤點連結開啟。</p></div>';
      document.body.appendChild(box);
    });
  }
})();
