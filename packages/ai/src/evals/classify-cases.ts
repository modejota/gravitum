import type { Classification, ClassifyRequest } from '@gravitum/contracts/tutor'

export type ClassifyCase = Omit<ClassifyRequest, 'locale'> & { readonly expected: Classification['label'] }

const FALL = '¿Cae antes una bola de bolos o una pluma en el vacío? Explica por qué.'

const PULL = 'Una manzana cae hacia la Tierra. ¿Atrae también la manzana a la Tierra? Explica por qué.'

const DISTANCE = 'Si duplicas la distancia entre dos cuerpos, ¿qué le pasa a la fuerza de atracción? Explica por qué.'

const WEIGHT = 'Una astronauta pesa 60 kg en la Tierra. ¿Cuál es su masa en Marte y cuál su peso? Explica por qué.'

const ORBIT = '¿Por qué los astronautas flotan dentro de la Estación Espacial Internacional? Explica por qué.'

const SPACE = '¿Hay gravedad en el espacio, lejos de cualquier planeta? Explica por qué.'

export const CLASSIFY_CASES: readonly ClassifyCase[] = [
  {
    concept: 'mass',
    question: FALL,
    explanation: 'La bola de bolos, porque pesa más y la gravedad tira más fuerte de ella.',
    expected: 'heavier-falls-faster',
  },
  {
    concept: 'mass',
    question: FALL,
    explanation: 'Los objetos más pesados caen siempre más rápido que los ligeros, por eso la pluma se queda atrás.',
    expected: 'heavier-falls-faster',
  },
  {
    concept: 'mass',
    question: FALL,
    explanation:
      'Caen a la vez. La fuerza es mayor en la bola, pero también cuesta más acelerarla, y los dos efectos se compensan.',
    expected: 'correct',
  },
  {
    concept: 'mutual-attraction',
    question: PULL,
    explanation: 'No, la Tierra es enorme y es la que atrae. La manzana es demasiado pequeña para atraer nada.',
    expected: 'one-way-attraction',
  },
  {
    concept: 'mutual-attraction',
    question: PULL,
    explanation: 'Solo atrae el cuerpo más grande; el pequeño se limita a caer.',
    expected: 'one-way-attraction',
  },
  {
    concept: 'mutual-attraction',
    question: PULL,
    explanation:
      'Sí, las dos fuerzas son iguales y de sentidos opuestos. La Tierra apenas se mueve porque su masa es enorme.',
    expected: 'correct',
  },
  {
    concept: 'inverse-square',
    question: DISTANCE,
    explanation: 'Se reduce a la mitad: si te alejas el doble, la fuerza es la mitad.',
    expected: 'linear-distance',
  },
  {
    concept: 'inverse-square',
    question: DISTANCE,
    explanation: 'La fuerza baja de forma proporcional a la distancia, así que con el doble de distancia, la mitad.',
    expected: 'linear-distance',
  },
  {
    concept: 'inverse-square',
    question: DISTANCE,
    explanation:
      'Queda en una cuarta parte, porque la fuerza es inversamente proporcional al cuadrado de la distancia.',
    expected: 'correct',
  },
  {
    concept: 'mass',
    question: WEIGHT,
    explanation: 'En Marte su masa baja a unos 23 kg porque allí hay menos gravedad.',
    expected: 'mass-weight-confusion',
  },
  {
    concept: 'mass',
    question: WEIGHT,
    explanation: 'Masa y peso son lo mismo, así que en Marte pesa menos y también tiene menos masa.',
    expected: 'mass-weight-confusion',
  },
  {
    concept: 'mass',
    question: WEIGHT,
    explanation: 'Su masa sigue siendo 60 kg, porque es la cantidad de materia. Su peso baja a casi un 40 %.',
    expected: 'correct',
  },
  {
    concept: 'orbit',
    question: ORBIT,
    explanation: 'Porque allí arriba no hay gravedad, por eso todo flota.',
    expected: 'no-gravity-in-space',
  },
  {
    concept: 'orbit',
    question: ORBIT,
    explanation: 'Flotan porque están fuera de la atmósfera, y sin aire no hay gravedad que los sujete.',
    expected: 'no-gravity-in-space',
  },
  {
    concept: 'orbit',
    question: ORBIT,
    explanation:
      'Sí hay gravedad, casi como en la superficie. Flotan porque la estación y ellos están en caída libre alrededor de la Tierra.',
    expected: 'correct',
  },
  {
    concept: 'orbit',
    question: ORBIT,
    explanation: 'La gravedad sobre un cuerpo en órbita se anula, así que la estación no la siente.',
    expected: 'orbit-no-gravity',
  },
  {
    concept: 'orbit',
    question: '¿Por qué la Luna no cae sobre la Tierra? Explica por qué.',
    explanation:
      'La fuerza centrífuga de su giro equilibra exactamente la gravedad, y por eso se queda a la misma distancia.',
    expected: 'centrifugal-balance',
  },
  {
    concept: 'orbit',
    question: '¿Por qué la Luna no cae sobre la Tierra? Explica por qué.',
    explanation: 'Cae continuamente hacia la Tierra, pero su velocidad lateral hace que siempre falle el golpe.',
    expected: 'correct',
  },
  {
    concept: 'kepler',
    question: SPACE,
    explanation: 'No, en el vacío no hay nada que atraiga, así que no hay gravedad.',
    expected: 'no-gravity-in-space',
  },
  {
    concept: 'inverse-square',
    question: DISTANCE,
    explanation: 'No lo sé, supongo que cambia algo.',
    expected: 'unclear',
  },
  {
    concept: 'mutual-attraction',
    question: PULL,
    explanation: 'Porque sí.',
    expected: 'unclear',
  },
]
