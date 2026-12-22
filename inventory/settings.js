(function () {
  var ZOOMS = [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5];
  var SNDS = [['beep', '嗶嗶'], ['ding', '叮咚'], ['tick', '滴'], ['soft', '輕快'], ['off', '關閉']];
  var K_ZOOM = 'inv.zoom', K_SND = 'inv.snd';
  function load(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var zoom = Number(load(K_ZOOM, 1)) || 1;
  if (ZOOMS.indexOf(zoom) < 0) zoom = 1;
  var snd = load(K_SND, 'beep');
  if (!SNDS.some(function (s) { return s[0] === snd; })) snd = 'beep';
  var touch = 'ontouchstart' in window;
  var BASE_W = window.screen && window.screen.width ? window.screen.width : 0;

  function vpMeta() {
    var m = document.querySelector('meta[name="viewport"]');
    if (!m) { m = document.createElement('meta'); m.name = 'viewport'; document.head.appendChild(m); }
    return m;
  }
  function applyZoom() {
    var m = vpMeta();
    if (zoom === 1 || !BASE_W) m.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
    else m.setAttribute('content', 'width=' + Math.round(BASE_W / zoom) + ', initial-scale=' + zoom + ', maximum-scale=' + zoom + ', user-scalable=no');
    document.documentElement.style.zoom = touch || zoom === 1 ? '' : String(zoom);
  }

  var audio = null;
  function unlockAudio() { try { if (!audio) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); } if (audio && audio.state === 'suspended') audio.resume(); } catch (e) {} }
  function tone(f, ms, at) {
    if (!audio) return;
    try {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + (at || 0);
      o.frequency.value = f; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + ms / 1000);
    } catch (e) {}
  }
  function sweep(type, f1, f2, ms, vol) {
    if (!audio) return;
    try {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime, s = ms / 1000;
      o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + s * 0.7);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + s);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + s);
    } catch (e) {}
  }
  function beepOk() {
    if (snd === 'off') return;
    if (snd === 'soft') { sweep('sine', 660, 1480, 300, 0.2); return; }
    if (snd === 'ding') { tone(1046, 120); tone(784, 200, 0.13); return; }
    if (snd === 'tick') { tone(1500, 45); return; }
    tone(880, 70); tone(1320, 90, 0.08);
  }
  function beepErr() {
    if (snd === 'off') return;
    if (snd === 'soft') { sweep('triangle', 320, 140, 220, 0.25); return; }
    tone(220, 220); tone(220, 260, 0.28);
  }
  ['touchstart', 'mousedown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, unlockAudio, true); });

  var CSS = '.ivs-m{position:fixed;inset:0;z-index:100;background:rgba(15,23,42,.45);display:none;align-items:flex-start;justify-content:center;padding:4vh 10px;font-family:"Noto Sans TC",system-ui,-apple-system,sans-serif}'
    + '.ivs-m.show{display:flex}'
    + '.ivs-s{width:min(560px,100%);background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,.18)}'
    + '.ivs-h{margin:0;padding:16px 16px 4px;font-size:18px;font-weight:700;color:#1B305C}'
    + '.ivs-l{margin:12px 16px 0;font-size:13px;font-weight:700;color:#334155}'
    + '.ivs-g{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;padding:10px 16px 6px}'
    + '.ivs-g button{font:inherit;min-height:48px;font-size:15px;font-weight:700;color:#1B305C;background:#fff;border:1px solid #E2E8F0;border-radius:10px;cursor:pointer;font-variant-numeric:tabular-nums}'
    + '.ivs-g button.on{background:#1B305C;border-color:#1B305C;color:#fff}'
    + '.ivs-f{display:flex;justify-content:flex-end;padding:12px 16px;margin-top:10px;border-top:1px solid #E2E8F0}'
    + '.ivs-f button{font:inherit;padding:10px 24px;font-size:14px;font-weight:700;color:#fff;background:#1B305C;border:0;border-radius:12px;cursor:pointer}';
  var modal = null;
  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    modal = document.createElement('div');
    modal.className = 'ivs-m';
    modal.innerHTML = '<div class="ivs-s"><h3 class="ivs-h">設定</h3>'
      + '<p class="ivs-l">畫面大小</p><div class="ivs-g" data-g="z">' + ZOOMS.map(function (z) { return '<button type="button" data-z="' + z + '">' + Math.round(z * 100) + '%</button>'; }).join('') + '</div>'
      + '<p class="ivs-l">音效</p><div class="ivs-g" data-g="s">' + SNDS.map(function (s) { return '<button type="button" data-s="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>'
      + '<div class="ivs-f"><button type="button" data-close="1">完成</button></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('[data-close]')) { modal.classList.remove('show'); return; }
      var b = e.target.closest('button[data-z]');
      if (b) { zoom = Number(b.getAttribute('data-z')); save(K_ZOOM, zoom); applyZoom(); mark(); return; }
      b = e.target.closest('button[data-s]');
      if (b) { snd = b.getAttribute('data-s'); save(K_SND, snd); mark(); unlockAudio(); beepOk(); }
    });
  }
  function mark() {
    Array.prototype.forEach.call(modal.querySelectorAll('button[data-z]'), function (b) { b.classList.toggle('on', Number(b.getAttribute('data-z')) === zoom); });
    Array.prototype.forEach.call(modal.querySelectorAll('button[data-s]'), function (b) { b.classList.toggle('on', b.getAttribute('data-s') === snd); });
  }
  function open() { if (!modal) build(); mark(); modal.classList.add('show'); }

  applyZoom();
  window.INVSET = { open: open, beepOk: beepOk, beepErr: beepErr };
})();
