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
  rangos: [
    { min: 0,  id: 'cochinada',     titulo: 'COCHINADA',     texto: 'El zaguate comió mejor que toda la familia.',
      reto: (n) => `Armé ${n} ${n === 1 ? 'tamal' : 'tamales'} en Tamal Master y la abuela dijo: COCHINADA. El zaguate quedó feliz. ¿Podés hacerlo peor?` },
    { min: 10, id: 'se-la-juega',   titulo: 'SE LA JUEGA',   texto: 'La abuela te puede llamar ocasionalmente para un par de tareas, pero aún te falta camino.',
      reto: (n) => `Armé ${n} tamales en Tamal Master. Según la abuela, ME LA JUEGO, pero de leyenda nada. ¿Me superás?` },
    { min: 20, id: 'buena-cuchara', titulo: 'BUENA CUCHARA', texto: 'Ya te dejan amarrar. La receta todavía no te la dan.',
      reto: (n) => `Armé ${n} tamales en Tamal Master y la abuela dijo que tengo BUENA CUCHARA. La receta no me la quiso dar. ¿A vos sí?` },
    { min: 30, id: 'tamal-master',  titulo: 'TAMAL MASTER',  texto: 'La abuela te dio la receta. Bueno, casi toda.',
      reto: (n) => `${n} tamales en un minuto. La abuela me dio la receta. Soy TAMAL MASTER. Ni lo intentés.` },
  ],
};
