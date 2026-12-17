// Todo lo que se ajusta sin tocar la lógica: ritmo, dificultad y textos.
const CONFIG = {
  duracion: 60,
  // desde: tamales hechos para entrar al nivel. vuelo: segundos para completar la secuencia.
  niveles: [
    { desde: 0,  botones: 3, vuelo: 3.5 },
    { desde: 4,  botones: 4, vuelo: 3.5 },
    { desde: 8,  botones: 5, vuelo: 3.5 },
    { desde: 13, botones: 6, vuelo: 3.3 },
    { desde: 19, botones: 7, vuelo: 3.2 },
    { desde: 25, botones: 8, vuelo: 3.2 },
  ],
  tiempos: { prepara: 0.12, smear: 0.05, trasAcierto: 0.45, trasFallo: 1.3 },
  // textos: en cada partida sale uno distinto al anterior.
  rangos: [
    { min: 0,  id: 'cochinada',     titulo: 'COCHINADA',     textos: ['La abuela perdió la fe en su descendencia.', 'Solo el perro pidió repetir.'],
      reto: (n) => `Armé ${n} ${n === 1 ? 'tamal' : 'tamales'} en Tamal Master y la abuela dijo: COCHINADA. El zaguate quedó feliz. ¿Podés hacerlo peor?` },
    { min: 5,  id: 'chambonada',    titulo: 'CHAMBONADA',    textos: ['Mejor póngase a hacer otra cosa.', 'La abuela te mandó a barrer el patio. Queda más lejos de la masa.'],
      reto: (n) => `Armé ${n} tamales en Tamal Master y la abuela dijo: CHAMBONADA. Me mandó a barrer el patio. ¿Te va mejor o te paso la escoba?` },
    { min: 10, id: 'medio-tuanis',  titulo: 'MEDIO TUANIS',  textos: ['Ni fu ni fa. Con bastante Lizano, pasa.', 'La abuela dijo “ahí va”. No era un cumplido.'],
      reto: (n) => `Armé ${n} tamales en Tamal Master. Según la abuela, MEDIO TUANIS. Ni fu ni fa. ¿Vos sí la convencés?` },
    { min: 15, id: 'se-la-juega',   titulo: 'SE LA JUEGA',   textos: ['La abuela te sirvió café después de esta tanda.', 'Ya te deja tocar la masa. La olla, todavía no.'],
      reto: (n) => `Armé ${n} tamales en Tamal Master. Según la abuela, ME LA JUEGO, pero de leyenda nada. ¿Me superás?` },
    { min: 20, id: 'buena-cuchara', titulo: 'BUENA CUCHARA', textos: ['La abuela ya les contó a todas las tías cómo le ayudaste.', 'Te guardó la piña más grande. Que no se enteren los primos.'],
      reto: (n) => `Armé ${n} tamales en Tamal Master y la abuela dijo que tengo BUENA CUCHARA. La receta no me la quiso dar. ¿A vos sí?` },
    { min: 30, id: 'tamal-master',  titulo: 'TAMAL MASTER',  textos: ['La abuela te heredó su delantal centenario. Se lo dio la bisabuela.', 'La abuela te dio la receta. Bueno, casi toda.'],
      reto: (n) => `${n} tamales en un minuto. La abuela me dio la receta. Soy TAMAL MASTER. Ni lo intentés.` },
  ],
};
