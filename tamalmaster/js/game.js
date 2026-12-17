(() => {
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const stage = $('#stage'), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Escenario ---------- */
function fit() {
  const W = innerWidth, H = innerHeight, cabe = Math.min(W / 1600, H / 900), cl = document.body.classList;
  let btn = Math.min(150, Math.max(84, H * 0.31));
  let s = cabe;
  // En celular, durante la partida, la cámara se acerca: recorta un poco de mesa y deja lugar a los botones.
  if (cl.contains('tactil') && cl.contains('jugando')) s = Math.max(cabe, Math.min(H / 810, (W - 2 * btn - 24) / 1600));
  const alto = Math.min(900, H / s), centro = alto / 2 + (900 - alto) * 0.15, margen = (W - 1600 * s) / 2;
  stage.style.transform = `scale(${s}) translate(-50%,${-centro}px)`;
  // Sin margen suficiente, botones más pequeños en las esquinas para no tapar la olla ni al perro.
  const lado = margen >= btn;
  if (!lado) btn = Math.min(btn, Math.max(78, H * 0.24, margen - 12));
  const t = $('#touch').style;
  t.setProperty('--btn', btn + 'px'); t.setProperty('--m', margen + 'px');
  t.setProperty('--y', (lado ? H * 0.71 : H - btn / 2 - 14) + 'px');
}
addEventListener('resize', fit); fit();
const touchMode = () => { document.body.classList.add('tactil'); fit(); };
if (matchMedia('(pointer: coarse)').matches) touchMode();
addEventListener('touchstart', touchMode, { once: true, passive: true });

/* ---------- Actores: pose + resorte de estirar y encoger ---------- */
function actor(sel, x, y, pose) {
  const el = $(sel), imgs = {};
  el.querySelectorAll('img').forEach((i) => (imgs[i.dataset.pose] = i));
  const a = { el, x, y, tx: x, ty: y, sq: 0, v: 0, rot: 0, pose: null,
    set(p) { if (p === a.pose) return; if (a.pose) imgs[a.pose].classList.remove('on'); imgs[p].classList.add('on'); a.pose = p; },
    punch(s, v = 0) { a.sq = s; a.v = v; },
    step(dt, extra = 0) {
      a.v += (-260 * a.sq - 17 * a.v) * dt; a.sq += a.v * dt;
      const k = 1 - Math.exp(-11 * dt); a.x = lerp(a.x, a.tx, k); a.y = lerp(a.y, a.ty, k);
      const s = a.sq + extra;
      el.style.transform = `translate(${a.x}px,${a.y}px) rotate(${a.rot}deg) scale(${1 - s * 0.6},${1 + s})`;
    } };
  a.set(pose); return a;
}
const abuela = actor('#abuela', 40, 900, 'espera');
const perro = actor('#perro', 1300, 900, 'espera');
const manos = actor('#manos', 800, 960, 'hoja');
const ABUELA_JUEGO = 310, MANO = { x: 872, y: 405 }, HOJA = { x: 1080, y: 650 }, BOCA = { x: 1366, y: 612 }, OLLA = { x: 150, y: 580 };

const masaEl = $('#masa'), brillo = $('#brillo'), tamalito = $('#tamalito'), olla = $('#olla');
const masa = { on: false, x: 0, y: 0, rot: 0, s: 1, vx: 0, vy: 0 };
function drawMasa() {
  masaEl.style.visibility = brillo.style.visibility = masa.on ? 'visible' : 'hidden';
  if (!masa.on) return;
  const sp = Math.hypot(masa.vx, masa.vy), st = clamp(sp / 5200, 0, 0.32), d = Math.atan2(masa.vy, masa.vx) * 57.3;
  masaEl.style.transform = `translate(${masa.x - 125}px,${masa.y - 76}px) rotate(${d}deg) scale(${masa.s * (1 + st)},${masa.s * (1 - st * 0.7)}) rotate(${masa.rot - d}deg)`;
  brillo.style.transform = `translate(${masa.x - 220}px,${masa.y - 220}px)`;
}
function moveMasa(x, y, dt) { if (dt > 0) { masa.vx = (x - masa.x) / dt; masa.vy = (y - masa.y) / dt; } masa.x = x; masa.y = y; }

/* ---------- Partículas ---------- */
const fx = $('#fx').getContext('2d'); let parts = [], dirty = false;
function burst(x, y, n, cols, pow = 520, g = 1300) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, p = pow * (0.35 + Math.random() * 0.65);
    parts.push({ x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - pow * 0.45, g, l: 0.5 + Math.random() * 0.4, t: 0, c: cols[i % cols.length], s: 8 + Math.random() * 14, r: a, w: (Math.random() - 0.5) * 14 });
  }
}
const HOJAS = ['#5d8a2f', '#8fb548', '#f2b632', '#f8e3b0'], MIGAS = ['#f0c64a', '#f6dc83', '#c5301d', '#9a6a4a'];
function drawParts(dt) {
  if (!parts.length && !dirty) return;
  fx.clearRect(0, 0, 1600, 900); dirty = parts.length > 0;
  parts = parts.filter((p) => (p.t += dt) < p.l);
  for (const p of parts) {
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt;
    fx.save(); fx.translate(p.x, p.y); fx.rotate(p.r); fx.globalAlpha = Math.min(1, (p.l - p.t) * 5); fx.fillStyle = p.c;
    fx.beginPath(); fx.ellipse(0, 0, p.s, p.s * 0.45, 0, 0, 7); fx.fill(); fx.restore();
  }
}

/* ---------- Pantallas ---------- */
let screen = 'loading', since = 0;
// Con mando o flechas siempre hay un botón resaltado (clase guia). Al mover el mouse o tocar, se quita.
const guia = (on) => document.body.classList.toggle('guia', on);
function marcar() { if (document.body.classList.contains('guia')) $(`#s-${screen} [data-primary]`)?.focus({ preventScroll: true }); }
['mousemove', 'pointerdown'].forEach((t) => addEventListener(t, (e) => { if (t !== 'mousemove' || e.movementX || e.movementY) guia(false); }, { passive: true }));
// Clase propia en vez de :focus, que el navegador apaga si la ventana no está activa.
let sel = null;
function resaltar() { const a = document.activeElement; if (a !== sel) { sel?.classList.remove('sel'); a?.classList.add('sel'); sel = a; } }
// El vecino más cercano en la dirección pedida; si no hay, sigue el orden de la pantalla.
function vecino(list, act, b) {
  const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
  const [x, y, m] = c(act), h = b === 'left' || b === 'right', s = b === 'up' || b === 'left' ? -1 : 1; let mejor, min = Infinity;
  for (const e of list) {
    const [u, v, n] = c(e), d = s * (h ? u - x : v - y), lado = Math.abs(h ? v - y : u - x), fuera = h ? 0 : Math.max(0, lado - m - n), peso = d + fuera * 2 + lado * 0.3;
    if (e !== act && d > 4 && (!h || lado < 12) && peso < min) { min = peso; mejor = e; }
  }
  return mejor || list[(list.indexOf(act) + s + list.length) % list.length];
}
function go(s) {
  screen = s; since = performance.now(); stage.dataset.screen = s;
  document.body.classList.toggle('jugando', s === 'play' || s === 'cuenta'); fit();
  document.activeElement?.blur?.();
  const enJuego = s === 'play' || s === 'cuenta';
  abuela.tx = enJuego || s === 'como' ? ABUELA_JUEGO : 40; abuela.ty = 90;
  perro.ty = 483; manos.ty = enJuego ? 480 : 960;
  if (s !== 'final') marcar(); // en el final se enfoca el nombre un segundo después
  ambientar(s);
}
let musicaT;
function ambientar(s) {
  clearTimeout(musicaT);
  if (s === 'cuenta') Sound.musica(null);
  else if (s === 'play') Sound.musica('juego', () => CONFIG.duracion - G.resta);
  else if (s === 'final') musicaT = setTimeout(() => Sound.musica('menu'), Math.max(2400, Sound.dura(rangoDe(G.hechos).id) * 1000)); // deja sonar el remate del resultado
  else Sound.musica('menu');
}
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function replay(el, c) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
function aviso(m) { const a = $('#aviso'); a.textContent = m; replay(a, 'on'); }

/* ---------- Partida ---------- */
const T = CONFIG.tiempos, G = { activo: false };
const nivelDe = (n) => CONFIG.niveles.filter((l) => n >= l.desde).length - 1;

function secuencia(n) {
  let s;
  do { s = Array.from({ length: n }, () => (Math.random() < 0.5 ? 'A' : 'B')).join(''); }
  while (s === G.ultima || /^(A+|B+)$/.test(s) || /AAAA|BBBB/.test(s));
  return (G.ultima = s);
}
function cuenta() {
  if (screen === 'cuenta') return;
  go('cuenta'); resetEscena();
  const pasos = ['3', '2', '1', '¡Ya!']; let i = 0;
  const tick = () => {
    if (screen !== 'cuenta') { $('#cuenta').innerHTML = ''; return; }
    if (i === pasos.length) { $('#cuenta').innerHTML = ''; return empezar(); }
    Sound.play(i === 3 ? 'ya' : 'cuenta'); $('#cuenta').innerHTML = `<span>${pasos[i++]}</span>`; abuela.punch(-0.03);
    setTimeout(tick, i === pasos.length ? 550 : 800);
  };
  setTimeout(tick, 350);
}
function resetEscena() {
  masa.on = false; G.vueloTamal = null; tamalito.style.visibility = 'hidden'; G.activo = false;
  abuela.set('espera'); perro.set('espera'); manos.set('hoja'); manosT = perroT = null; masaA = null;
  $('#secuencia').innerHTML = ''; $('#hud-tiempo').classList.remove('apuro');
}
let manosT = null, perroT = null, masaA = null;
function empezar() {
  Object.assign(G, { activo: true, resta: CONFIG.duracion, hechos: 0, fallos: 0, puntos: 0, nivel: 0, ultima: '' });
  $('#n-tamales').textContent = '0'; go('play'); lanzar();
}
function fase(f) { G.fase = f; G.ft = 0; }
function lanzar() {
  const n = CONFIG.niveles[G.nivel]; G.seq = secuencia(n.botones); G.i = 0; G.vuelo = n.vuelo; G.vt = 0;
  fase('prepara'); abuela.set('prepara'); abuela.punch(-0.06);
  pintarSec();
}
function pintarSec() {
  const c = $('#secuencia'); c.className = 'n' + G.seq.length;
  c.innerHTML = [...G.seq].map((b, i) => `<b class="${i < G.i ? 'ok' : i === G.i ? 'now' : ''}">${Input.label(b)}</b>`).join('');
}
function presionar(b) {
  if (!G.activo || !['prepara', 'smear', 'vuelo'].includes(G.fase)) return;
  if (b !== G.seq[G.i]) { $('#secuencia').children[G.i].classList.add('mal'); return fallo(); }
  Sound.play(b); G.i++; pintarSec(); manos.punch(0.025);
  if (G.i === G.seq.length) acierto();
}
function acierto() {
  G.hechos++;
  G.puntos += G.seq.length * 10 + Math.round((1 - clamp(G.vt / G.vuelo, 0, 1)) * G.seq.length * 10);
  if (!masa.on) { masa.x = MANO.x; masa.y = MANO.y; masa.s = 0.8; }
  masaA = { tipo: 'atrapa', t: 0, d: 0.12, x: masa.x, y: masa.y, s: masa.s }; masa.on = true;
  manosT = 0; abuela.set('orgullosa'); abuela.punch(0.05);
  $('#n-tamales').textContent = G.hechos; replay($('#hud-tamales'), 'golpe');
  $('#secuencia').classList.add('fin');
  const n = nivelDe(G.hechos);
  if (n > G.nivel) { G.nivel = n; setTimeout(() => Sound.play('nivel'), 420); aviso(`¡${CONFIG.niveles[n].botones} botones!`); }
  fase('acierto');
}
function fallo() {
  G.fallos++; Sound.play('error');
  if (!masa.on) { masa.x = MANO.x; masa.y = MANO.y; masa.s = 0.8; masa.on = true; }
  masaA = { tipo: 'cae', t: 0, d: 0.46, x: masa.x, y: masa.y, s: masa.s };
  abuela.set('decepcionada'); abuela.punch(-0.07); manos.punch(-0.06);
  $('#secuencia').classList.add('fin'); fase('fallo');
}
function terminar() {
  Sound.play('fin'); fase('fin'); masa.on = false; masaA = null; aviso('¡Tiempo!'); $('#secuencia').innerHTML = '';
  $('#hud-tiempo').classList.remove('apuro'); abuela.set('espera');
}

// Rápido al salir, flota arriba y cae rápido: el salto se siente vivo aunque dure 3 segundos.
const flota = (t) => t * 0.3 + 0.7 * (0.5 + 4 * (t - 0.5) ** 3);
function vuelo(t) { const u = flota(t); return { x: lerp(MANO.x, HOJA.x, u), y: lerp(MANO.y, HOJA.y, u) - 1180 * u * (1 - u) }; }

function jugar(dt) {
  G.ft += dt;
  if (G.fase === 'fin') { if (G.ft > 1.3) { G.activo = false; final(); } return; }
  G.resta -= dt;
  const s = Math.max(0, Math.ceil(G.resta)), txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if ($('#n-tiempo').textContent !== txt) { $('#n-tiempo').textContent = txt; if (s <= 10 && s > 0) Sound.play(s % 2 ? 'tac' : 'tic'); if (s === 10) $('#hud-tiempo').classList.add('apuro'); }
  if (G.resta <= 0) return terminar();

  if (G.fase === 'prepara' && G.ft >= T.prepara) { Sound.play('lanza'); fase('smear'); abuela.set('smear'); abuela.punch(0.08); }
  else if (G.fase === 'smear' && G.ft >= T.smear) { fase('vuelo'); abuela.set('lanza'); masa.on = true; masa.x = MANO.x; masa.y = MANO.y; masa.rot = -15; }
  else if (G.fase === 'vuelo') {
    G.vt += dt; const t = clamp(G.vt / G.vuelo, 0, 1), p = vuelo(t);
    moveMasa(p.x, p.y, dt); masa.s = lerp(0.8, 1, t); masa.rot = -15 + 360 * flota(t);
    if (G.vt > 0.35) abuela.set('espera');
    if (t >= 1) fallo();
  }
  else if (G.fase === 'acierto' && G.ft >= T.trasAcierto) lanzar();
  else if (G.fase === 'fallo' && G.ft >= T.trasFallo) lanzar();
}

function animar(dt, now) {
  if (masaA) {
    const a = masaA; a.t += dt; const t = clamp(a.t / a.d, 0, 1);
    if (a.tipo === 'atrapa') {
      moveMasa(lerp(a.x, HOJA.x, t * t), lerp(a.y, HOJA.y, t * t), dt); masa.s = lerp(a.s, 0.95, t);
      if (t >= 1) { masa.on = false; masaA = null; }
    } else {
      moveMasa(lerp(a.x, BOCA.x, t), lerp(a.y, BOCA.y, t * t) - 260 * t * (1 - t), dt); masa.rot += 640 * dt; masa.s = lerp(a.s, 0.6, t);
      if (a.d - a.t < 0.15 && perroT === null) { perroT = 0; setTimeout(() => Sound.play('muerde'), 130); perro.set('mordisco'); perro.punch(0.1); }
      if (t >= 1) { masa.on = false; masaA = null; burst(BOCA.x, BOCA.y, 16, MIGAS, 420); }
    }
  }
  if (manosT !== null) {
    const a = manosT; manosT += dt; const b = manosT, en = (x) => a < x && b >= x;
    if (en(0.12)) { Sound.play('atrapa'); manos.set('doblando'); manos.punch(-0.1); }
    if (en(0.25)) { Sound.play('amarra'); manos.set('tamal'); manos.punch(0.1); burst(HOJA.x, HOJA.y, 14, HOJAS); }
    if (b >= 0.5) { manosT = null; manos.set('hoja'); manos.punch(0.05); G.vueloTamal = 0; }
  }
  if (G.vueloTamal != null) {
    const t = (G.vueloTamal += dt) / 0.5;
    if (t >= 1) { G.vueloTamal = null; tamalito.style.visibility = 'hidden'; Sound.play('olla'); burst(OLLA.x, OLLA.y, 8, ['#fff', '#cfe0ea'], 320); ollaSq = 0.12; }
    else { tamalito.style.visibility = 'visible'; tamalito.style.transform = `translate(${lerp(HOJA.x, OLLA.x, t) - 75}px,${lerp(HOJA.y, OLLA.y, t) - 300 * t * (1 - t) - 42}px) rotate(${-500 * t}deg) scale(${lerp(1, 0.7, t)})`; }
  }
  if (perroT !== null) {
    const a = perroT; perroT += dt;
    if (a < 0.2 && perroT >= 0.2) { perro.set('come'); perro.punch(-0.1); }
    if (perroT > 1.15) { perroT = null; perro.set('espera'); }
  }
  ollaSq *= Math.exp(-9 * dt);
  olla.style.transform = `rotate(${calm ? 0 : Math.sin(now * 23) * 0.5}deg) scale(${1 + ollaSq * 0.6},${1 - ollaSq})`;

  const chew = perro.pose === 'come' ? Math.sin(now * 24) * 0.022 : Math.sin(now * 7) * 0.009;
  const mira = masa.on && perro.pose === 'espera' ? clamp((masa.x - 1080) / 60, -4, 4) : 0;
  perro.rot = lerp(perro.rot, mira, 1 - Math.exp(-8 * dt));
  abuela.rot = abuela.pose === 'decepcionada' && !calm ? Math.sin(now * 5) * 0.7 : 0;
  abuela.step(dt, Math.sin(now * 2.6) * 0.006); perro.step(dt, chew); manos.step(dt, Math.sin(now * 2) * 0.006);
  drawMasa(); drawParts(dt);
}
// Con el teléfono en vertical la partida queda en pausa.
const vertical = matchMedia('(orientation: portrait) and (max-width: 800px)');
const pausa = () => Sound.pausar(document.hidden || (vertical.matches && G.activo));
document.addEventListener('visibilitychange', pausa); vertical.addEventListener('change', pausa);
let ollaSq = 0, last = performance.now();
function frame(ms) {
  const dt = Math.min(0.1, (ms - last) / 1000); last = ms;
  Input.poll(); resaltar();
  if (dt > 0 && !vertical.matches) { if (G.activo) jugar(dt); if (screen !== 'final') animar(dt, ms / 1000); else drawParts(dt); }
  requestAnimationFrame(frame);
}

/* ---------- Resultado ---------- */
let R = null;
const rangoDe = (n) => [...CONFIG.rangos].reverse().find((x) => n >= x.min);
function final() {
  const r = rangoDe(G.hechos);
  R = { n: G.hechos, p: G.puntos, r, guardado: false };
  $('#s-final').className = 'screen ' + r.id;
  $('#final-bg').src = `assets/final-${r.id}.webp`;
  $('#final-titulo').textContent = r.titulo; $('#final-texto').textContent = r.textos[r.i = r.i === undefined ? Math.floor(Math.random() * r.textos.length) : (r.i + 1) % r.textos.length];
  $('#final-u').textContent = (R.n === 1 ? 'tamal' : 'tamales') + ' en un minuto';
  $('#f-nombre').hidden = false; $('#i-nombre').value = Datos.nombre();
  go('final'); Sound.play(r.id);
  let k = 0; const el = $('#final-n'); el.textContent = '0';
  const up = () => { if (k < R.n) { el.textContent = ++k; setTimeout(up, 650 / R.n); } }; setTimeout(up, 300);
  if (r.id === 'tamal-master') for (let i = 0; i < 6; i++) setTimeout(() => screen === 'final' && burst(200 + Math.random() * 600, 200, 26, HOJAS, 800, 700), 300 + i * 350);
  // Espera antes de enfocar: evita que las últimas pulsaciones caigan en el nombre.
  setTimeout(() => { if (screen === 'final' && !document.body.classList.contains('tactil')) $('#i-nombre').select(); }, 1000);
}
const Datos = {
  nombre() { try { return localStorage.getItem('tamalmaster.nombre') || ''; } catch { return ''; } },
  recordar(n) { try { localStorage.setItem('tamalmaster.nombre', n); } catch {} },
};
async function guardar() {
  if (!R || R.guardado) return;
  const n = $('#i-nombre').value.trim().toUpperCase().slice(0, 12);
  if (!n) { toast('Poné tu nombre para guardar'); $('#i-nombre').focus(); return; }
  if (!Scores.permitido(n)) { toast('La abuela no deja decir eso en la mesa'); $('#i-nombre').select(); return; }
  const mia = R; R.guardado = true; Datos.recordar(n); R.nombre = n;
  $('#b-guardar').textContent = 'Guardando…';
  const { entry, puesto, lista, compartida } = await Scores.save(n, R.n, R.p);
  $('#b-guardar').textContent = 'Guardar';
  if (screen !== 'final' || R !== mia) return;
  $('#f-nombre').hidden = true; mostrarTabla(lista, entry);
  toast(!compartida ? 'Sin conexión: se guardó solo en este navegador' : puesto ? `¡Quedaste en el puesto ${puesto}!` : `Esta vez no entraste en los ${Scores.MAX} mejores`);
}
async function tabla() {
  mostrarTabla(null); const top = await Scores.top();
  if (screen === 'tabla') mostrarTabla(top);
}
function mostrarTabla(top, yo) {
  const l = $('#lista'); l.innerHTML = '';
  if (screen !== 'tabla') go('tabla');
  if (!top) { l.innerHTML = '<li class="vacio">Contando tamales…</li>'; return; }
  if (!top.length) l.innerHTML = '<li class="vacio">Nadie ha armado tamales todavía.</li>';
  top.forEach((e, i) => {
    const li = document.createElement('li'), a = document.createElement('i'), b = document.createElement('span'), c = document.createElement('span');
    a.textContent = i + 1; b.textContent = e.n; c.textContent = `${e.t} ${e.t === 1 ? 'tamal' : 'tamales'}`; const g = document.createElement('b'), r = rangoDe(e.t);
    g.className = 'tag tag-' + r.id; g.textContent = r.titulo; li.append(a, b, g, c);
    if (yo && e.id && e.id === yo.id) li.className = 'yo'; l.append(li);
  });
  const mia = l.querySelector('.yo'); l.scrollTop = mia ? mia.offsetTop - 275 : 0; rollo();
}
// Scroll de la tabla: el tamal corre por el mecate. Solo aparece si hay más filas de las que caben.
const recorrido = () => { const l = $('#lista'); return l.scrollHeight - l.clientHeight; };
function rollo() {
  const l = $('#lista'), m = $('#mecate'), max = recorrido(), p = $('#perilla'); m.hidden = max < 2;
  l.style.setProperty('--a', Math.min(46, l.scrollTop) + 'px'); l.style.setProperty('--b', clamp(max - l.scrollTop, 0, 46) + 'px');
  if (!m.hidden) { const k = clamp(l.scrollTop / max, 0, 1); p.style.transform = `translateY(${k * (m.clientHeight - p.offsetHeight)}px) rotate(${k * 360}deg)`; }
}
$('#lista').addEventListener('scroll', rollo, { passive: true });
{
  const m = $('#mecate'), p = $('#perilla'), mover = (e) => {
    const r = m.getBoundingClientRect(), h = r.height * p.offsetHeight / m.clientHeight;
    $('#lista').scrollTop = clamp((e.clientY - r.top - h / 2) / (r.height - h), 0, 1) * recorrido();
  };
  m.addEventListener('pointerdown', (e) => { e.preventDefault(); m.setPointerCapture(e.pointerId); m.classList.add('on'); mover(e); });
  m.addEventListener('pointermove', (e) => { if (m.classList.contains('on')) mover(e); });
  ['pointerup', 'pointercancel'].forEach((t) => m.addEventListener(t, () => m.classList.remove('on')));
}
async function retar() {
  const n = R.nombre || $('#i-nombre').value.trim().toUpperCase(), u = new URL(location.href.split(/[?#]/)[0]);
  u.searchParams.set('reto', R.n); if (n) u.searchParams.set('de', n);
  const text = R.r.reto(R.n);
  if (navigator.share && document.body.classList.contains('tactil')) { try { await navigator.share({ title: 'Tamal Master', text, url: u.href }); } catch {} return; }
  try { await navigator.clipboard.writeText(`${text} ${u.href}`); toast('Reto copiado. Pegalo donde más duela.'); }
  catch { toast('No se pudo copiar el reto'); }
}
function reto() {
  const q = new URLSearchParams(location.search), n = parseInt(q.get('reto'), 10); if (!(n > 0 && n < 100)) return;
  const de = (q.get('de') || '').slice(0, 12), el = $('#reto');
  el.textContent = `Superá ${n === 1 ? 'el tamal' : `los ${n} tamales`}${de ? ' de ' + de : ''}`; el.hidden = false;
}

/* ---------- Navegación ---------- */
const click = (id, f) => $(id).addEventListener('click', f);
click('#b-start', () => go('como')); click('#b-jugar', cuenta); click('#b-otra', cuenta); click('#b-otra2', cuenta);
click('#b-tabla0', () => tabla()); click('#b-tabla', () => tabla()); click('#b-inicio', inicio);
click('#b-creditos', () => go('creditos')); click('#b-creador', () => go('creditos')); click('#b-cerrar', inicio); click('#b-full', Input.toggleFull); click('#b-retar', retar);
$('#f-nombre').addEventListener('submit', (e) => { e.preventDefault(); guardar(); });
const pintarMudo = () => { $('#b-mudo').classList.toggle('mudo', Sound.mudo); $('#b-mudo').setAttribute('aria-label', Sound.mudo ? 'Activar sonido' : 'Silenciar'); };
click('#b-mudo', (e) => { Sound.alternar(); pintarMudo(); e.currentTarget.blur(); }); pintarMudo();
$$('.screen button').forEach((b) => b.addEventListener('click', () => Sound.play('menu')));
function inicio() { resetEscena(); go('splash'); }

function nombreConMando(b) {
  const L = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', i = $('#i-nombre'); let v = i.value.toUpperCase();
  if (b === 'A') return guardar();
  if (b === 'B') return $('#b-otra').focus();
  if (b === 'left') v = v.slice(0, -1);
  else if (b === 'right') v = (v + 'A').slice(0, 12);
  else if (!v) v = 'A';
  else { const c = L.indexOf(v.slice(-1)); v = v.slice(0, -1) + L[(c + (b === 'up' ? 1 : -1) + L.length) % L.length]; }
  i.value = v; i.setSelectionRange(v.length, v.length);
}
Input.on((b, src) => {
  if (b === 'esc') { if (screen !== 'splash' && screen !== 'loading') inicio(); return; }
  if (screen === 'play') { if (b === 'A' || b === 'B' || b === 'otro') presionar(b); return; }
  if (b === 'otro' || screen === 'loading' || screen === 'cuenta' || performance.now() - since < (screen === 'final' ? 1000 : 250)) return;
  const sec = $('#s-' + screen), act = document.activeElement, dir = b !== 'A' && b !== 'B';
  if (src === 'pad' || dir) guia(true);
  if (src === 'pad' && act.id === 'i-nombre') return nombreConMando(b);
  const list = [...sec.querySelectorAll('button,a,input')].filter((e) => e.offsetParent);
  if (b === 'A') return (sec.contains(act) ? act : sec.querySelector('[data-primary]')).click();
  if (b === 'B') return screen === 'como' || screen === 'tabla' || screen === 'creditos' ? inicio() : undefined;
  if (screen === 'tabla' && (b === 'up' || b === 'down') && recorrido() > 1) return $('#lista').scrollBy({ top: b === 'up' ? -183 : 183, behavior: calm ? 'auto' : 'smooth' });
  if (!list.includes(act)) return marcar();
  vecino(list, act, b).focus({ preventScroll: true }); Sound.play('menu');
});
let conMando = false;
Input.onPad((on) => { $('#mando').hidden = !on; document.body.classList.toggle('con-mando', on); if (on && !conMando) { guia(true); if (screen !== 'final') marcar(); } conMando = on; });

/* ---------- Inicio ---------- */
window.TM = { G, presionar };
reto();
const lista = (i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }));
Promise.race([Promise.all($$('#stage img[src]').map(lista)), new Promise((r) => setTimeout(r, 8000))]).then(() => {
  Sound.precargar(); go('splash'); requestAnimationFrame((t) => { last = t; frame(t); });
  // Las pantallas finales se cargan después, sin atrasar el inicio.
  CONFIG.rangos.forEach((r) => { new Image().src = `assets/final-${r.id}.webp`; });
});
})();
