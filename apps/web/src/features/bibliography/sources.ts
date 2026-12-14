export type Topic = 'gravitation' | 'three-body' | 'data'

export type Source = {
  readonly authors: readonly string[]
  readonly title: string
  readonly language?: 'la' | 'it' | 'de' | 'fr'
  readonly quoted?: true
  readonly topic: Topic
  readonly url?: string
}

function doi(identifier: string) {
  return `https://doi.org/${identifier}`
}

export const SOURCES = {
  'newton-principia': {
    authors: ['I. Newton'],
    title: 'Philosophiæ Naturalis Principia Mathematica',
    language: 'la',
    topic: 'gravitation',
  },
  'newton-system-of-the-world': {
    authors: ['I. Newton'],
    title: 'A Treatise of the System of the World',
    topic: 'gravitation',
  },
  'feynman-gravitation': {
    authors: ['R. P. Feynman', 'R. B. Leighton', 'M. Sands'],
    title: 'The Feynman Lectures on Physics',
    topic: 'gravitation',
    url: 'https://www.feynmanlectures.caltech.edu/I_07.html',
  },
  'feynman-energy': {
    authors: ['R. P. Feynman', 'R. B. Leighton', 'M. Sands'],
    title: 'The Feynman Lectures on Physics',
    topic: 'gravitation',
    url: 'https://www.feynmanlectures.caltech.edu/I_13.html',
  },
  'galileo-discorsi': {
    authors: ['G. Galilei'],
    title: 'Discorsi e dimostrazioni matematiche intorno a due nuove scienze',
    language: 'it',
    topic: 'gravitation',
  },
  'kepler-astronomia-nova': {
    authors: ['J. Kepler'],
    title: 'Astronomia Nova',
    language: 'la',
    topic: 'gravitation',
  },
  'kepler-harmonices-mundi': {
    authors: ['J. Kepler'],
    title: 'Harmonices Mundi',
    language: 'la',
    topic: 'gravitation',
  },
  'cavendish-1798': {
    authors: ['H. Cavendish'],
    title: 'Experiments to determine the density of the Earth',
    quoted: true,
    topic: 'gravitation',
    url: doi('10.1098/rstl.1798.0022'),
  },
  'stukeley-memoirs': {
    authors: ['W. Stukeley'],
    title: "Memoirs of Sir Isaac Newton's Life",
    topic: 'gravitation',
    url: 'https://www.newtonproject.ox.ac.uk/view/texts/normalized/OTHE00001',
  },
  'galle-1846': {
    authors: ['J. G. Galle'],
    title: "Account of the discovery of Le Verrier's planet at Berlin",
    quoted: true,
    topic: 'gravitation',
  },
  'einstein-1915': {
    authors: ['A. Einstein'],
    title: 'Erklärung der Perihelbewegung des Merkur aus der allgemeinen Relativitätstheorie',
    language: 'de',
    quoted: true,
    topic: 'gravitation',
  },
  'codata-2022': {
    authors: ['P. J. Mohr', 'D. B. Newell', 'B. N. Taylor', 'E. Tiesinga'],
    title: 'CODATA recommended values of the fundamental physical constants: 2022',
    quoted: true,
    topic: 'data',
    url: doi('10.1103/RevModPhys.97.025002'),
  },
  'nasa-planetary-fact-sheet': {
    authors: ['D. R. Williams'],
    title: 'Planetary Fact Sheet',
    topic: 'data',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
  },
  'nasa-hammer-feather': {
    authors: ['D. R. Williams'],
    title: 'The Apollo 15 Hammer-Feather Drop',
    topic: 'data',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html',
  },
  'nasa-lagrange-points': {
    authors: ['NASA Science'],
    title: 'What is a Lagrange Point?',
    topic: 'three-body',
    url: 'https://science.nasa.gov/resource/what-is-a-lagrange-point/',
  },
  'euler-1767': {
    authors: ['L. Euler'],
    title: 'De motu rectilineo trium corporum se mutuo attrahentium',
    language: 'la',
    quoted: true,
    topic: 'three-body',
  },
  'lagrange-1772': {
    authors: ['J.-L. Lagrange'],
    title: 'Essai sur le problème des trois corps',
    language: 'fr',
    quoted: true,
    topic: 'three-body',
  },
  'poincare-1890': {
    authors: ['H. Poincaré'],
    title: 'Sur le problème des trois corps et les équations de la dynamique',
    language: 'fr',
    quoted: true,
    topic: 'three-body',
    url: doi('10.1007/BF02392506'),
  },
  'sundman-1912': {
    authors: ['K. F. Sundman'],
    title: 'Mémoire sur le problème des trois corps',
    language: 'fr',
    quoted: true,
    topic: 'three-body',
    url: doi('10.1007/BF02422379'),
  },
  'yoshida-1990': {
    authors: ['H. Yoshida'],
    title: 'Construction of higher order symplectic integrators',
    quoted: true,
    topic: 'three-body',
    url: doi('10.1016/0375-9601(90)90092-3'),
  },
  'moore-1993': {
    authors: ['C. Moore'],
    title: 'Braids in classical dynamics',
    quoted: true,
    topic: 'three-body',
    url: doi('10.1103/PhysRevLett.70.3675'),
  },
  'chenciner-montgomery-2000': {
    authors: ['A. Chenciner', 'R. Montgomery'],
    title: 'A remarkable periodic solution of the three-body problem in the case of equal masses',
    quoted: true,
    topic: 'three-body',
    url: doi('10.2307/2661357'),
  },
  'suvakov-dmitrasinovic-2013': {
    authors: ['M. Šuvakov', 'V. Dmitrašinović'],
    title: 'Three classes of Newtonian three-body planar periodic orbits',
    quoted: true,
    topic: 'three-body',
    url: doi('10.1103/PhysRevLett.110.114301'),
  },
  'musielak-quarles-2014': {
    authors: ['Z. E. Musielak', 'B. Quarles'],
    title: 'The three-body problem',
    quoted: true,
    topic: 'three-body',
    url: doi('10.1088/0034-4885/77/6/065901'),
  },
  'li-liao-2017': {
    authors: ['X. Li', 'S. Liao'],
    title: 'More than six hundred new families of Newtonian periodic planar collisionless three-body orbits',
    quoted: true,
    topic: 'three-body',
    url: doi('10.1007/s11433-017-9078-5'),
  },
} as const satisfies Record<string, Source>

export type SourceId = keyof typeof SOURCES

export const SOURCE_IDS = Object.keys(SOURCES).filter((id): id is SourceId => id in SOURCES)

export const TOPICS = ['gravitation', 'three-body', 'data'] as const satisfies readonly Topic[]

export function defineSources<const Ids extends readonly SourceId[]>(ids: Ids) {
  return ids
}
