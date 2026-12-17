// Teclado, táctil y mando. Emite solo pulsaciones nuevas: 'A', 'B', 'otro' (botón equivocado), 'up', 'down', 'left', 'right'.
const Input = (() => {
  let cb = () => {}, onPad = () => {}, prev = {}, ps = false;
  const emit = (b, src) => cb(b, src);

  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase(), campo = e.target.tagName === 'INPUT';
    if (campo && k !== 'arrowup' && k !== 'arrowdown') return;
    if (k === 'a' || k === 'b') { e.preventDefault(); glyphs(false); emit(k.toUpperCase(), 'key'); }
    else if (k === 'escape') emit('esc', 'key');
    else if (/^arrow/.test(k) && !document.body.classList.contains('jugando')) { e.preventDefault(); emit(k.slice(5), 'key'); }
    else if (k.length === 1) { if (document.body.classList.contains('jugando')) { e.preventDefault(); emit('otro', 'key'); } else if (k === 'f') toggleFull(); }
  });

  document.querySelectorAll('#touch button').forEach((b) => {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); glyphs(false); b.classList.add('on'); emit(b.dataset.b, 'touch');
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => b.addEventListener(n, () => b.classList.remove('on')));
  });
  addEventListener('contextmenu', (e) => { if (e.target.closest('#touch')) e.preventDefault(); });

  // En PlayStation los botones son ✕ y ○: se muestran esos símbolos en vez de A y B.
  function glyphs(isPs) {
    if (isPs === ps && glyphs.done) return;
    ps = isPs; glyphs.done = true;
    document.querySelectorAll('.ka').forEach((e) => (e.textContent = label('A')));
    document.querySelectorAll('.kb').forEach((e) => (e.textContent = label('B')));
  }
  const label = (b) => (ps ? (b === 'A' ? '✕' : '◯') : b);

  function map(g) {
    const sony = /054c|dualshock|dualsense|playstation|wireless controller/i.test(g.id);
    const p = (i) => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    const std = g.mapping === 'standard';
    return { sony, s: {
      A: p(std || !sony ? 0 : 1), B: p(std || !sony ? 1 : 2),
      otro: std ? p(2) || p(3) : sony ? p(0) || p(3) : p(2) || p(3),
      up: (std && p(12)) || ay < -0.6, down: (std && p(13)) || ay > 0.6,
      left: (std && p(14)) || ax < -0.6, right: (std && p(15)) || ax > 0.6 } };
  }
  function poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let any = false;
    for (const g of pads) {
      if (!g || !g.connected) continue;
      any = true;
      const { sony, s } = map(g), was = prev[g.index] || {};
      for (const k in s) if (s[k] && !was[k]) { glyphs(sony); emit(k, 'pad'); }
      prev[g.index] = s;
    }
    onPad(any);
  }
  function toggleFull() {
    const d = document;
    if (d.fullscreenElement) d.exitFullscreen(); else d.documentElement.requestFullscreen?.().catch(() => {});
  }
  return { on: (f) => (cb = f), onPad: (f) => (onPad = f), poll, label, toggleFull };
})();
