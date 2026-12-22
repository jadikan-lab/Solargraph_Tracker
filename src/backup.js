// Sauvegarde complète dans un fichier : fiches, photos et listes de Réglages.
import { mergeEntries } from './previewDrive'

const LAST_KEY = 'solargraph_backup_last_at'
const LISTS = ['solar_box_types', 'solar_holes', 'solar_papers']
const PHOTO_FIELDS = ['initialPhotoDataURL', 'secondaryPhotoDataURL', 'finalPhotoDataURL']

const readList = (key) => {
  try {
    const list = JSON.parse(localStorage.getItem(key) || 'null')
    return Array.isArray(list) ? list : []
  } catch { return [] }
}

export function lastBackupAt() {
  try { return Number(localStorage.getItem(LAST_KEY)) || 0 } catch { return 0 }
}

export function countPhotos(entries) {
  return entries.reduce((n, e) => n + (Array.isArray(e.photos) ? e.photos.filter(Boolean).length : 0) + (e.finalPhotoDataURL ? 1 : 0), 0)
}

export function buildBackup(entries, now = new Date()) {
  const lists = Object.fromEntries(LISTS.map((k) => [k, readList(k)]))
  const head = JSON.stringify({ app: 'solargraph-tracker', version: 1, exportedAt: now.toISOString(), lists })
  // Fiche par fiche : avec beaucoup de photos, un seul grand texte peut dépasser la mémoire du téléphone.
  const parts = [head.slice(0, -1), ',"entries":[']
  entries.forEach((e, i) => parts.push(i ? ',\n' : '\n', JSON.stringify(e)))
  parts.push('\n]}\n')
  const pad = (n) => String(n).padStart(2, '0')
  const name = `solargraph_sauvegarde_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}h${pad(now.getMinutes())}.json`
  return new File(parts, name, { type: 'application/json' })
}

// iPhone : feuille de partage (« Enregistrer dans Fichiers », AirDrop…). Ailleurs : téléchargement.
export async function saveBackup(file) {
  let shared = false
  if (window.matchMedia?.('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      shared = true
    } catch (error) {
      if (error.name === 'AbortError') return false
    }
  }
  if (!shared) {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
  try { localStorage.setItem(LAST_KEY, String(Date.now())) } catch { /* sans gravité */ }
  return true
}

const isPhoto = (v) => typeof v === 'string' && /^data:image\/(jpeg|png|webp|gif|heic|heif|avif);base64,/i.test(v)
const time = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null)

// Un fichier abîmé ou étranger ne doit ni bloquer l'appli ni y glisser autre chose que des photos.
function cleanEntry(raw) {
  if (!raw || typeof raw !== 'object' || !['string', 'number'].includes(typeof raw.id) || raw.id === '') return null
  const e = { ...raw, id: String(raw.id) }
  for (const k of ['name', 'notes', 'boxType', 'paperType', 'orientation', 'retrievalNote']) {
    if (e[k] != null && typeof e[k] !== 'string') e[k] = typeof e[k] === 'object' ? '' : String(e[k])
  }
  if (e.holeDiameter_mm != null && typeof e.holeDiameter_mm === 'object') e.holeDiameter_mm = null
  e.photos = Array.isArray(e.photos) ? e.photos.filter(isPhoto) : []
  for (const k of PHOTO_FIELDS) if (e[k] != null && !isPhoto(e[k])) e[k] = null
  const { lat, lng, accuracy } = e.location || {}
  e.location = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng, accuracy: Number.isFinite(accuracy) ? accuracy : null } : null
  e.createdAt = time(e.createdAt) || time(e.updatedAt) || Date.now()
  e.updatedAt = time(e.updatedAt) || e.createdAt
  e.retrievalDate = time(e.retrievalDate)
  e.deletedAt = time(e.deletedAt)
  return e
}

// Accepte aussi l'export JSON de l'ancienne interface (une simple liste de fiches).
export function parseBackup(text) {
  let data
  try { data = JSON.parse(text) } catch { throw new Error('ce fichier est illisible ou incomplet') }
  const raw = Array.isArray(data) ? data : data?.entries
  if (!Array.isArray(raw)) throw new Error('ce fichier n\'est pas une sauvegarde Solargraph')
  const entries = raw.map(cleanEntry).filter(Boolean)
  if (raw.length && !entries.length) throw new Error('ce fichier n\'est pas une sauvegarde Solargraph')
  return { entries, skipped: raw.length - entries.length, lists: Array.isArray(data) ? {} : data.lists || {} }
}

// Ajoute sans effacer : pour une fiche présente des deux côtés, la plus récente gagne.
export function mergeBackup(local, entries) {
  const before = new Map(local.map((e) => [e.id, e]))
  const merged = mergeEntries(local, entries)
  const added = merged.filter((e) => !before.has(e.id)).length
  const updated = merged.filter((e) => before.has(e.id) && before.get(e.id) !== e).length
  return { merged, added, updated }
}

export function mergeLists(lists) {
  for (const key of LISTS) {
    if (!Array.isArray(lists?.[key])) continue
    const mine = readList(key)
    const missing = lists[key].filter((v) => typeof v === 'string' && v.trim() && !mine.includes(v))
    if (missing.length) localStorage.setItem(key, JSON.stringify([...mine, ...new Set(missing)]))
  }
  window.dispatchEvent(new Event('storage'))
}
