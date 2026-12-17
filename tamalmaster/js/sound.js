// Efectos generados en el momento con Web Audio. La música son dos archivos (ver tools/build_music.py).
const Sound = (() => {
  const KEY = 'tamalmaster.mudo';
  let ctx, out, ruido, mudo = false;
  try { mudo = localStorage.getItem(KEY) === '1'; } catch {}

  function listo() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      // En iPhone, sin esto el interruptor de silencio calla todo el juego (Safari 16.4 o más nuevo).
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      ctx = new AC();
      const c = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = 0.8;
      out.connect(c); c.connect(ctx.destination);
      ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running' && !pausado) ctx.resume().catch(() => {});
    sonar(); Object.values(MUESTRAS).forEach(preparar);
    return true;
  }
  /* Música. `pos` dice en qué segundo va la partida, para entrar a tiempo aunque cargue tarde o se active el sonido a media partida. */
  const PISTAS = {
    menu: { url: 'assets/musica-menu.mp3', v: 0.3, loop: [12.102, 54.4508] },
    // El acorde final está en 58.21 s: un poco más lenta, cae justo cuando el reloj llega a 0:00.
    juego: { url: 'assets/musica-juego.mp3', v: 0.26, vel: 58.21 / CONFIG.duracion },
  };
  // Grabaciones por nombre de efecto. Si alguna no ha cargado, suena la versión sintética de FX.
  const MUESTRAS = {
    muerde: { url: 'assets/ladrido.mp3', v: 0.75 },
    cochinada: { url: 'assets/remate-cochinada.mp3', v: 0.7, remate: true },
    'se-la-juega': { url: 'assets/remate-se-la-juega.mp3', v: 0.7, remate: true },
    'buena-cuchara': { url: 'assets/remate-buena-cuchara.mp3', v: 0.7, remate: true },
    'tamal-master': { url: 'assets/remate-tamal-master.mp3', v: 0.7, remate: true },
  };
  let remate = null;
  function tocar(m) {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = m.buffer; g.gain.value = m.v; src.connect(g); g.connect(out); src.start();
    if (m.remate) { cortarRemate(); const yo = (remate = { src, g }); src.onended = () => { if (remate === yo) remate = null; }; }
  }
  function cortarRemate() {
    if (!remate) return;
    const { src, g } = remate, t = ctx.currentTime; remate = null;
    g.gain.setTargetAtTime(0, t, 0.08); src.stop(t + 0.5);
  }
  let pedida = null, pos = null, actual = null, pausado = false;
  function cargar(p) {
    p.datos ||= fetch(p.url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    p.datos.catch(() => { p.datos = null; });
    return p.datos;
  }
  function preparar(p) {
    if (p.buffer || p.ocupada) return;
    p.ocupada = true;
    cargar(p).then((b) => new Promise((ok, no) => ctx.decodeAudioData(b.slice(0), ok, no)))
      .then((b) => { p.buffer = b; p.ocupada = false; sonar(); })
      .catch(() => { setTimeout(() => { p.ocupada = false; }, 5000); });
  }
  function callar(s) {
    if (!actual) return;
    const { src, g } = actual, t = ctx.currentTime; actual = null;
    g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, s / 4); src.stop(t + s * 1.5);
  }
  function sonar() {
    if (!ctx) return;
    if (actual && (mudo || actual.n !== pedida)) callar(mudo ? 0.08 : 0.35);
    if (!pedida || mudo || actual) return;
    const p = PISTAS[pedida];
    if (!p.buffer) return preparar(p);
    const vel = p.vel || 1, de = pos ? pos() * vel : 0;
    if (de >= p.buffer.duration) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    src.buffer = p.buffer; src.playbackRate.value = vel;
    if (p.loop) { src.loop = true; [src.loopStart, src.loopEnd] = p.loop; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p.v, t + (de > 0.2 || p.loop ? 0.4 : 0.01));
    src.connect(g); g.connect(ctx.destination); src.start(t, Math.max(0, de));
    const yo = (actual = { n: pedida, src, g });
    src.onended = () => { if (actual === yo) actual = null; };
  }
  function pausar(si) {
    pausado = si;
    if (ctx) (si ? ctx.suspend() : ctx.resume()).catch(() => {});
  }

  function env(t, v, a, d) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(out);
    return g;
  }
  // Tono con barrido opcional de f a f2.
  function tono(f, o = {}) {
    const { t = 0, d = 0.2, v = 0.3, a = 0.004, f2 = f, tipo = 'sine', filtro = 0, vib = 0 } = o;
    const t0 = ctx.currentTime + t, fin = t0 + a + d, s = ctx.createOscillator();
    s.type = tipo;
    s.frequency.setValueAtTime(f, t0); s.frequency.exponentialRampToValueAtTime(f2, fin);
    if (vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = 6; lg.gain.value = vib;
      l.connect(lg); lg.connect(s.frequency); l.start(t0); l.stop(fin + 0.05);
    }
    let n = s;
    if (filtro) { n = ctx.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = filtro; s.connect(n); }
    n.connect(env(t0, v, a, d)); s.start(t0); s.stop(fin + 0.05);
  }
  function soplo(f, o = {}) {
    const { t = 0, d = 0.2, v = 0.3, a = 0.01, f2 = f, q = 1 } = o;
    const t0 = ctx.currentTime + t, fin = t0 + a + d, s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
    s.buffer = ruido; b.type = 'bandpass'; b.Q.value = q;
    b.frequency.setValueAtTime(f, t0); b.frequency.exponentialRampToValueAtTime(f2, fin);
    s.connect(b); b.connect(env(t0, v, a, d)); s.start(t0, Math.random() * 0.4); s.stop(fin + 0.05);
  }
  function marimba(f, t = 0, v = 0.4) {
    tono(f, { t, v, d: 0.32 });
    tono(f * 4, { t, v: v * 0.28, d: 0.09 });
    soplo(2200, { t, v: v * 0.25, d: 0.018, a: 0.001 });
  }
  function madera(f, v = 0.4) {
    tono(f, { v, d: 0.07, a: 0.001, tipo: 'triangle' });
    tono(f * 2.6, { v: v * 0.4, d: 0.03, a: 0.001 });
  }
  const bronce = (f, t, d, v) => tono(f, { t, d, v, a: 0.025, tipo: 'sawtooth', filtro: 2300 });
  const triste = (f, t, d, o = {}) => tono(f, { t, d, v: 0.34, a: 0.03, tipo: 'sawtooth', filtro: 1050, ...o });

  const FX = {
    A() { marimba(784); },
    B() { marimba(523); },
    menu() { madera(660, 0.3); },
    cuenta() { madera(520, 0.5); },
    ya() { marimba(784, 0, 0.5); marimba(1047, 0.07, 0.5); },
    lanza() { soplo(500, { f2: 2600, d: 0.2, v: 1, a: 0.05, q: 1.2 }); },
    atrapa() { tono(170, { f2: 80, d: 0.12, v: 0.5 }); soplo(3800, { d: 0.13, v: 0.3, q: 0.7 }); },
    amarra() {
      soplo(2400, { f2: 5200, d: 0.07, v: 0.35, q: 3 });
      [784, 988, 1319].forEach((f, i) => marimba(f, 0.02 + i * 0.055, 0.26));
    },
    olla() {
      tono(260, { f2: 900, d: 0.1, v: 0.4 }); tono(420, { t: 0.1, f2: 1150, d: 0.07, v: 0.2 });
      soplo(1400, { d: 0.16, v: 0.16 });
    },
    error() {
      tono(233, { f2: 208, d: 0.16, v: 0.34, tipo: 'sawtooth', filtro: 900 });
      tono(175, { t: 0.17, f2: 110, d: 0.32, v: 0.36, tipo: 'sawtooth', filtro: 800 });
    },
    muerde() {
      soplo(900, { d: 0.06, v: 0.8, q: 0.8, a: 0.002 }); tono(150, { f2: 60, d: 0.1, v: 0.6 });
      [0.28, 0.46, 0.64].forEach((t) => soplo(650, { t, d: 0.05, v: 0.4, q: 1.5 }));
    },
    nivel() { [523, 659, 784, 1047].forEach((f, i) => marimba(f, i * 0.06, 0.3)); },
    tic() { madera(880, 0.34); },
    tac() { madera(700, 0.34); },
    fin() {
      [0, 0.11, 0.22, 0.33].forEach((t) => {
        tono(1568, { t, d: 0.3, v: 0.2, tipo: 'triangle' }); tono(2637, { t, d: 0.22, v: 0.1 });
      });
    },
    cochinada() { triste(311, 0, 0.24); triste(294, 0.3, 0.24); triste(277, 0.6, 0.24); triste(262, 0.9, 0.9, { f2: 233, vib: 9 }); },
    // Dos notas tristes y tres escobazos.
    chambonada() { triste(294, 0, 0.26); triste(220, 0.34, 0.6, { f2: 196, vib: 7 }); [1.05, 1.4, 1.75].forEach((t) => soplo(2600, { t, d: 0.22, v: 0.5, q: 0.7, a: 0.06 })); },
    // Sube, baja y no resuelve: ni fu ni fa.
    'medio-tuanis'() { [440, 523, 440, 523, 466].forEach((f, i) => marimba(f, i * 0.2)); },
    'se-la-juega'() { [523, 659, 587, 659].forEach((f, i) => marimba(f, i * 0.15)); },
    'buena-cuchara'() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => marimba(f, i * 0.12)); },
    'tamal-master'() {
      [[523, 0, 0.1], [523, 0.13, 0.1], [523, 0.26, 0.1], [698, 0.39, 0.35], [1047, 0.78, 0.9]].forEach(([f, t, d]) => {
        bronce(f, t, d, 0.22); bronce(f * 0.75, t, d, 0.14); marimba(f, t, 0.3);
      });
      [1047, 1319, 1568, 2093].forEach((f, i) => marimba(f, 1.05 + i * 0.09, 0.26));
    },
  };

  // El navegador solo permite audio después de un toque o una tecla.
  // En celular el permiso llega al soltar el dedo, por eso también pointerup, touchend y click.
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((e) =>
    addEventListener(e, () => { if (!mudo) listo(); }, { capture: true, passive: true }));

  return {
    play(n) { if (!mudo && FX[n] && listo()) MUESTRAS[n]?.buffer ? tocar(MUESTRAS[n]) : FX[n](); },
    dura: (n) => MUESTRAS[n]?.buffer?.duration || 0,
    // musica('menu'), musica('juego', posicion) o musica(null) para hacer silencio.
    musica(n, p = null) { if (n !== pedida) { cortarRemate(); pedida = n; pos = p; sonar(); } },
    precargar() { [...Object.values(MUESTRAS), ...Object.values(PISTAS)].forEach((p) => cargar(p).catch(() => {})); },
    pausar,
    get mudo() { return mudo; },
    alternar() {
      mudo = !mudo;
      try { localStorage.setItem(KEY, mudo ? '1' : '0'); } catch {}
      if (!mudo) this.play('A'); else { cortarRemate(); sonar(); }
      return mudo;
    },
  };
})();
