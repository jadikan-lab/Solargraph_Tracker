// Noms repris des dossiers de « Fusion 360/Stenope » : garder les mêmes des deux côtés.
export const DEFAULT_BOX_TYPES = [
  '5x7 can',
  '2.5x3.5in portrait f35',
  '2.5x3.5in paysage f50',
  '2x5in portrait f50',
  '2x5in paysage f70',
  '3x5in portrait f48',
  '3x5in paysage f70',
  '5x3.5in portrait f50',
  '5x3.5in paysage f70',
  '9x12 portrait f50',
  '9x12 paysage f70',
  '9x13 f50',
  '4x5in portrait f60',
  '4x5in paysage f70',
  '10x15 portrait f70',
  '10x15 paysage f85',
  '10x15 Solaro f49',
  '5x5in f70',
  '3.5x7in fenêtre paysage f120',
  '5x7in portrait f70',
  '5x7in paysage f100',
  '5x7in cylindre',
  '7x9.5in paysage f135 3 trous',
  '7x9.5in cylindre',
  '8x10in paysage f150',
  '8x10in cylindre',
  'custom',
]

// Le premier est proposé d'office. Écrire 0.3 et pas 0.30 : c'est la forme enregistrée dans les fiches.
export const DEFAULT_HOLES = ['0.26', '0.25', '0.3', '0.4', '0.5']

const HOLES_KEY = 'solar_holes'
const HOLES_VERSION_KEY = 'solar_holes_version'
const LIST_KEY = 'solar_box_types'
const VERSION_KEY = 'solar_box_types_version'
const REPLACED = ['large (5x3.5)', 'small (2.5x3.5)', 'mini']

// Une seule fois par téléphone : ajoute les modèles à la liste enregistrée, en gardant les boîtes
// créées à la main. Ensuite, une boîte retirée dans Réglages ne revient pas.
export function installBoxTypes() {
  try {
    if (localStorage.getItem(VERSION_KEY) === '1') return
    let saved = null
    try { saved = JSON.parse(localStorage.getItem(LIST_KEY) || 'null') } catch { /* liste illisible */ }
    const mine = Array.isArray(saved) ? saved.filter((b) => !REPLACED.includes(b) && !DEFAULT_BOX_TYPES.includes(b)) : []
    const [can, ...models] = DEFAULT_BOX_TYPES
    localStorage.setItem(LIST_KEY, JSON.stringify([can, ...mine, ...models]))
    localStorage.setItem(VERSION_KEY, '1')
  } catch { /* stockage indisponible : la liste par défaut sert quand même */ }
}

// Même principe : une seule fois, sans changer le trou proposé d'office.
export function installHoles() {
  try {
    if (localStorage.getItem(HOLES_VERSION_KEY) === '1') return
    let saved = null
    try { saved = JSON.parse(localStorage.getItem(HOLES_KEY) || 'null') } catch { /* liste illisible */ }
    const mine = Array.isArray(saved) && saved.length ? saved.map(String) : DEFAULT_HOLES
    const missing = ['0.25', '0.3'].filter((h) => !mine.some((m) => Number(m) === Number(h)))
    localStorage.setItem(HOLES_KEY, JSON.stringify([...mine, ...missing]))
    localStorage.setItem(HOLES_VERSION_KEY, '1')
  } catch { /* stockage indisponible : la liste par défaut sert quand même */ }
}
