# Assets 3D du quartier des affaires

Le dossier réellement servi par le jeu est **`public/game-assets/`** (et non `public/assets/`).
Le chargeur est `src/tower/assets.js` : tout ce qui suit est lu au démarrage du quartier.

## En place aujourd'hui (vérifié sur disque)

| Fichier | État |
| --- | --- |
| `tex/<jeu>/color.jpg`, `normal.jpg`, `rough.jpg` pour `paving`, `asphalt`, `brick`, `stucco`, `concrete`, `wood`, `metal`, `grass` (24 fichiers, 1K) | **présents et chargés** |
| `hdri/sunset_1k.hdr` (1,6 Mo, Poly Haven, CC0) | **présent** — utilisé comme ciel visible, éclairage d'ambiance et reflets |

Aucun crédit obligatoire (CC0). Sources : ambientcg.com et polyhaven.com.

## Manquants (à déposer ici)

Le jeu ne les remplace pas par des formes simples : il garde son décor procédural
jusqu'à ce que le fichier soit présent.

| Fichier attendu | Contenu | Source CC0 |
| --- | --- | --- |
| `pedestrian.glb` | personnage humain **riggé et animé** (attente, marche, course, parole) | Quaternius — https://quaternius.com/packs/ultimatedanimatedcharacter.html |
| `palm.glb` | palmier, 1 unité = 1 m, origine au sol | Kenney Nature Kit — https://kenney.nl/assets/nature-kit |
| `mango.glb` | manguier feuillu | Kenney Nature Kit — https://kenney.nl/assets/nature-kit |
| `car_taxi.glb`, `car_sedan.glb`, `car_suv.glb`, `car_minibus.glb` | véhicules low-poly | Kenney Car Kit — https://kenney.nl/assets/car-kit |
| `bench.glb`, `bin.glb` | mobilier urbain | Kenney City Kit — https://kenney.nl/assets/city-kit-roads |
| `sunset_clouds_2k.hdr` (optionnel) | HDRI de coucher de soleil avec nuages, remplace `sunset_1k.hdr` | Poly Haven — https://polyhaven.com/hdris/skies |

## Format

- GLB (glTF binaire), mètres, axe Y vers le haut, origine au sol, face avant vers +Z.
- Animations nommées `idle`, `walk`, `run`, `talk` (reconnues par mot-clé).
- Matériaux nommés `skin`, `hair`, `shirt`, `pants` : les couleurs choisies à la création
  du personnage sont appliquées dessus automatiquement.
- Textures embarquées, 512 px maximum, moins de 2 Mo par fichier.
