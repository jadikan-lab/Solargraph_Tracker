# État : Solargraph Tracker
Mis à jour le 2026-12-22. Déplacé de `~/Documents/PlatformIO/Projects` le même jour.

## Où on en est
Appli web pour téléphone : sténopés avec photo, position, carte, synchro Google Drive. Un envoi sur `main` la publie :
https://jadikan-lab.github.io/Solargraph_Tracker/
Nouvelle interface et mode hors ligne publiés le 2026-12-22.
- `index.html` + `src/` (React) : la nouvelle interface, ouverte par défaut. `preview.html` y renvoie.
- `quick.html` : l'ancienne, gardée en secours (lien en bas des Réglages). Mêmes fiches.
- Mode hors ligne : `service-worker.js` (modèle rempli par `vite.config.js` à la construction). Appli, polices et cartes déjà vues sont gardées ; une nouvelle version s'installe à l'ouverture suivante.
- Corbeille : on peut restaurer une fiche depuis les Réglages.
- Types de boîtes : la 5x7 can et les modèles de `Fusion 360/Stenope`, mêmes noms que les dossiers de STL (`src/boxes.js`). Publié le 2026-12-22.
- Sauvegarde complète (`src/backup.js`) : un fichier avec fiches, photos et listes, relisible sans rien écraser ; relit aussi l'export JSON de l'ancienne. Publié le 2026-12-22.

## Lancer
- `npm run dev` : développement, sans mode hors ligne.
- `npm run build:pages`, puis `npm run preview` : comme en ligne, avec le mode hors ligne.

## À savoir
- Première ouverture avec du réseau obligatoire, ensuite ça marche sans.
- Connexion Google à refaire à chaque ouverture (comme avant). Sans elle, les fiches restent sur le téléphone.
- iPhone : l'appli ajoutée à l'écran d'accueil a son propre stockage, séparé de Safari. Synchroniser Drive avant.
- Seulement dans l'ancienne : tri, photos ajoutées à une fiche existante, orientation libre en degrés, export KML, suppression définitive.
- **Limite mesurée** : toutes les fiches sont dans un seul bloc, et Chrome (Android, Mac) refuse au-delà de 127 Mo. À la taille maximale des photos, environ 70 fiches à 2 photos. Safari accepte au moins 300 Mo. Photos 1 et 2 enregistrées deux fois (`photos` et `initialPhotoDataURL` / `secondaryPhotoDataURL`).
- L'ancienne efface les fiches en corbeille depuis plus de 14 jours, et perd les orientations SO/O/NO si on y modifie la fiche.
- Ne pas utiliser « Nettoyer Drive » de l'ancienne après un export fait par la nouvelle : elle ne reconnaît pas ses dossiers.

## Prochaine étape
Essayer sur le téléphone (mode avion), enregistrer chaque fiche à part pour lever la limite de 127 Mo, reprendre ce qui manque et retirer `quick.html`.
