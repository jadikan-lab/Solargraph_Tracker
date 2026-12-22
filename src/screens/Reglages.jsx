import React from 'react'
import { ScreenTitle, StatusHero, Card, Chip, Btn, IconPlus, IconEdit } from '../ui.jsx'
import { DEFAULT_BOX_TYPES, DEFAULT_HOLES } from '../boxes.js'

const DEFAULT_PAPERS = ['Fomaspeed 311', 'RA4 Fujichristal', 'Ilford RC', 'Ilford FB', 'random']

function readList(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null')
    return Array.isArray(parsed) && parsed.length ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeList(key, values) {
  try {
    localStorage.setItem(key, JSON.stringify(values))
  } catch {
    // Ignore localStorage write errors.
  }
}

function ListEditor({ title, items, placeholder, onChange }) {
  const [draft, setDraft] = React.useState('')

  const addItem = () => {
    const next = draft.trim()
    if (!next || items.includes(next)) return
    onChange([...items, next])
    setDraft('')
  }

  const removeAt = (index) => onChange(items.filter((_, i) => i !== index))

  return (
    <Card flat>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px 8px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 }}>{title}</div>
        <button onClick={addItem} style={{ width: 30, height: 30, borderRadius: 999, border: '1px solid var(--papier-edge)', background: 'var(--papier-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IconPlus size={14}/></button>
      </div>
      <div style={{ padding: '0 14px 10px', display: 'flex', gap: 8 }}>
        <input className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder}
               onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addItem() } }}/>
        <Btn kind="paper" size="sm" onClick={addItem}>Ajouter</Btn>
      </div>
      <div style={{ padding: '0 14px 14px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {items.map((it, i) => <Chip key={i} icon={<IconEdit size={11}/>} onRemove={() => removeAt(i)}>{it}</Chip>)}
      </div>
    </Card>
  )
}

function syncSubline(driveState) {
  if (!driveState?.authenticated) return 'Compte non connecté · aucune synchro active'
  if (driveState.syncing) return 'Synchronisation en cours…'
  if (driveState.lastSyncAt) return `Dernière sync ${new Date(driveState.lastSyncAt).toLocaleString('fr-FR')}`
  return 'Connecté · pas encore synchronisé'
}

export default function Reglages({
  isPreview = false,
  runtime = {},
  driveState = {},
  onConnectDrive,
  onDisconnectDrive,
  onSyncNow,
  onPublishDrive,
  onToggleAutoPublish,
  onCheckIntegrity,
  onExportCsv,
  exportStats = {},
  deletedEntries = [],
  onRestore,
  onBackup,
  onRestoreBackup,
  photosCount = 0,
  backupAt = 0,
}) {
  const backupInput = React.useRef(null)
  const [boxItems, setBoxItems] = React.useState(() => readList('solar_box_types', DEFAULT_BOX_TYPES))
  const [holeItems, setHoleItems] = React.useState(() => readList('solar_holes', DEFAULT_HOLES))
  const [paperItems, setPaperItems] = React.useState(() => readList('solar_papers', DEFAULT_PAPERS))

  React.useEffect(() => {
    const onStorage = () => {
      setBoxItems(readList('solar_box_types', DEFAULT_BOX_TYPES))
      setHoleItems(readList('solar_holes', DEFAULT_HOLES))
      setPaperItems(readList('solar_papers', DEFAULT_PAPERS))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const updateBoxes = (next) => { setBoxItems(next); writeList('solar_box_types', next) }
  const updateHoles = (next) => { setHoleItems(next); writeList('solar_holes', next) }
  const updatePapers = (next) => { setPaperItems(next); writeList('solar_papers', next) }
  const entriesCount = Number(exportStats.entriesCount || 0)
  const archiveCount = Number(exportStats.archiveCount || 0)
  const lastExportAt = Number(exportStats.lastExportAt || 0)
  const lastExportLabel = lastExportAt ? new Date(lastExportAt).toLocaleString('fr-FR') : 'jamais'

  const heroState = !navigator.onLine
    ? 'offline'
    : driveState.syncing
      ? 'syncing'
      : driveState.authenticated
        ? 'ok'
        : 'expired'

  return (
    <div className="screen" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <ScreenTitle sub="listes & sync">Réglages</ScreenTitle>
      {isPreview ? (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Compact account row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                background: driveState.authenticated ? '#22c55e' : '#f59e0b'
              }}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {driveState.authenticated ? (driveState.email || driveState.name || 'Connecté') : 'Google Drive — non connecté'}
                </div>
                {driveState.lastSyncAt && (
                  <div style={{ fontSize: 11.5, color: 'var(--encre-mute)' }}>
                    sync {new Date(driveState.lastSyncAt).toLocaleString('fr-FR')}
                  </div>
                )}
              </div>
              <Btn kind={driveState.authenticated ? 'ghost' : 'primary'} size="sm" onClick={onConnectDrive}>
                {driveState.authenticated ? 'Changer' : 'Se connecter'}
              </Btn>
            </div>
            {driveState.error && (
              <div className="banner-error" style={{ margin: 0 }}><span>{driveState.error}</span></div>
            )}
            {driveState.authenticated && (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <Btn kind="success" size="sm" onClick={onPublishDrive} disabled={driveState.publishing}>
                    {driveState.publishing ? 'Export en cours…' : 'Exporter CSV + Sheet'}
                  </Btn>
                  <Btn kind="ghost" size="sm" onClick={onDisconnectDrive}>Déconnecter</Btn>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ fontSize: 12.5, color: 'var(--encre)' }}>Export auto après chaque modif</div>
                  <input type="checkbox" checked={!!driveState.autoPublishEnabled} onChange={(e) => onToggleAutoPublish?.(e.target.checked)}/>
                </div>
                {driveState.publishFolderLink && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                    <a href={driveState.publishFolderLink} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, color: 'var(--encre)', textDecoration: 'underline' }}>
                      Dossier Drive
                    </a>
                    {driveState.publishSheetLink && (
                      <a href={driveState.publishSheetLink} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, color: 'var(--encre)', textDecoration: 'underline' }}>
                        Google Sheet
                      </a>
                    )}
                    {driveState.lastPublishAt && (
                      <span style={{ fontSize: 12.5, color: 'var(--encre-mute)' }}>
                        publié {new Date(driveState.lastPublishAt).toLocaleString('fr-FR')}
                      </span>
                    )}
                  </div>
                )}
                {(driveState.lastPublishMessage || driveState.integritySummary) && (
                  <div style={{ fontSize: 12, lineHeight: 1.45, color: driveState.lastPublishStatus === 'error' ? 'var(--alerte-deep)' : 'var(--encre-mute)' }}>
                    {driveState.lastPublishMessage || driveState.integritySummary}
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      ) : (
        <StatusHero state={heroState} sub={syncSubline(driveState)} onAction={driveState.authenticated ? onSyncNow : onConnectDrive} actionLabel={driveState.authenticated ? 'Sync now' : 'Choisir le compte'} />
      )}
      <ListEditor title="Boîtes" items={boxItems} placeholder="Ajouter un type de boîte" onChange={updateBoxes}/>
      <ListEditor title="Diamètres" items={holeItems} placeholder="Ajouter un diamètre" onChange={updateHoles}/>
      <ListEditor title="Papiers" items={paperItems} placeholder="Ajouter un type de papier" onChange={updatePapers}/>
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 }}>Sauvegarde complète</div>
            <div style={{ fontSize: 12.5, color: 'var(--encre-mute)', marginTop: 4, lineHeight: 1.45 }}>
              Un seul fichier avec les fiches, les photos et tes listes. Marche sans réseau. Relire une sauvegarde n'efface rien : la version la plus récente de chaque fiche est gardée.
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Chip muted>{photosCount} photo{photosCount > 1 ? 's' : ''}</Chip>
            <Chip muted>dernière : {backupAt ? new Date(backupAt).toLocaleString('fr-FR') : 'jamais'}</Chip>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Btn kind="primary" size="sm" onClick={onBackup}>Sauvegarder</Btn>
            <Btn kind="paper" size="sm" onClick={() => backupInput.current?.click()}>Relire une sauvegarde</Btn>
            <input ref={backupInput} type="file" accept=".json,application/json" aria-label="Fichier de sauvegarde" style={{ display: 'none' }}
                   onChange={(e) => { onRestoreBackup?.(e.target.files[0]); e.target.value = '' }}/>
          </div>
        </div>
      </Card>
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 }}>Export CSV</div>
            <div style={{ fontSize: 12.5, color: 'var(--encre-mute)', marginTop: 4, lineHeight: 1.45 }}>
              Crée deux fichiers: un fichier archive horodaté (historique) et un fichier latest facilement lisible.
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Chip muted>{entriesCount} entrées exportables</Chip>
            <Chip muted>{archiveCount} archive{archiveCount > 1 ? 's' : ''}</Chip>
            <Chip muted>dernier export: {lastExportLabel}</Chip>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Btn kind="primary" size="sm" onClick={onExportCsv}>Exporter CSV</Btn>
            <Chip muted>archive + latest</Chip>
          </div>
        </div>
      </Card>
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15 }}>Corbeille</div>
            <div style={{ fontSize: 12.5, color: 'var(--encre-mute)' }}>
              {deletedEntries.length === 0 ? 'vide' : `${deletedEntries.length} sténopé${deletedEntries.length > 1 ? 's' : ''} à restaurer si besoin`}
            </div>
          </div>
          {deletedEntries.map((entry) => (
            <div key={entry.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ minWidth: 0, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {(entry.name && entry.name.trim()) || 'Sténopé'} · {new Date(entry.createdAt).toLocaleDateString('fr-FR')}
              </div>
              <Btn kind="paper" size="sm" onClick={() => onRestore?.(entry.id)}>Restaurer</Btn>
            </div>
          ))}
        </div>
      </Card>
      <a href="quick.html" style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--encre-mute)', padding: '4px 0 12px' }}>
        Ouvrir l'ancienne interface (mêmes fiches, réseau nécessaire)
      </a>
    </div>
  )
}
