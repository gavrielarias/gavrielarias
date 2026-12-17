// Tabla compartida en Firestore (API REST, sin SDK). Sin conexión o sin configurar, usa la tabla local.
// La apiKey web de Firebase es pública por diseño: lo que protege la tabla son las reglas (firebase/firestore.rules).
const FIREBASE = { projectId: 'tamalmaster-gavriel', apiKey: 'AIzaSyAjdK4BUvWwTAX5OxlAqYY-EFmtLmdsihE' };

const Scores = (() => {
  const KEY = 'tamalmaster.v1', MAX = 30;
  let mem = [];
  const orden = (a, b) => b.t - a.t || b.p - a.p || a.d - b.d;
  const local = {
    leer() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return mem; } },
    top() { return this.leer().sort(orden).slice(0, MAX); },
    save(e) {
      mem = [...this.leer(), e].sort(orden).slice(0, MAX);
      try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {}
      return mem.indexOf(e) + 1;
    },
  };

  const enLinea = () => !!(FIREBASE.projectId && FIREBASE.apiKey);
  const docs = () => `projects/${FIREBASE.projectId}/databases/(default)/documents`;
  async function pedir(metodo, body) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 7000);
    try {
      const r = await fetch(`https://firestore.googleapis.com/v1/${docs()}:${metodo}?key=${FIREBASE.apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: c.signal });
      if (!r.ok) throw new Error('Firestore ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  async function topRemoto(limite = MAX) {
    // s = tamales * 10000 + puntos: un solo campo ordena por tamales y desempata por velocidad.
    const r = await pedir('runQuery', { structuredQuery: {
      from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 's' }, direction: 'DESCENDING' }], limit: limite } })
      .catch((e) => { if (limite > 10 && /403/.test(e.message)) return null; throw e; });
    if (!r) return topRemoto(10); // reglas anteriores: solo permiten pedir 10
    return r.filter((x) => x.document).map(({ document: { name, fields: f } }) =>
      ({ id: name.split('/').pop(), n: f.n.stringValue, t: +f.t.integerValue, p: +f.p.integerValue }));
  }
  function nuevoId() {
    const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => L[b % L.length]).join('');
  }

  // Filtro básico: la tabla es pública. Lo que se escape se borra desde la consola de Firebase.
  // Cuida nombres reales como MARICRUZ, MARICARMEN o VERGARA.
  const FEAS = /PUT[AO]|MIERDA|VERGA(?!R)|CULO$|PICHA|PLAYO$|HUEVON|CABRON|PENDEJ|MARICA$|MARICON|ZORRA|NAZI|HITLER|FUCK|SHIT|BITCH|NIGG|CUNT|PORN/;
  const CIFRAS = { 0: 'O', 1: 'I', 3: 'E', 4: 'A' };
  const permitido = (n) => !FEAS.test(n.normalize('NFD').replace(/[0134]/g, (c) => CIFRAS[c]).replace(/[^A-Z]/g, ''));

  return {
    permitido, MAX,
    async top() {
      if (enLinea()) { try { return await topRemoto(); } catch (e) { console.warn(e); } }
      return local.top();
    },
    // puesto es 0 si no entró al top. compartida es false si solo se guardó en este navegador.
    async save(nombre, t, p) {
      const e = { id: nuevoId(), n: nombre, t, p, d: Date.now() };
      if (enLinea()) {
        try {
          await pedir('commit', { writes: [{
            update: { name: `${docs()}/scores/${e.id}`, fields: {
              n: { stringValue: nombre }, t: { integerValue: t }, p: { integerValue: p }, s: { integerValue: t * 10000 + p } } },
            updateTransforms: [{ fieldPath: 'd', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] });
          const lista = await topRemoto();
          return { entry: e, puesto: lista.findIndex((x) => x.id === e.id) + 1, lista, compartida: true };
        } catch (err) { console.warn(err); }
      }
      const puesto = local.save(e);
      return { entry: e, puesto, lista: local.top(), compartida: !enLinea() };
    },
  };
})();
