# Assets du quartier des affaires (CC0)

## Déjà en place (téléchargé)

- `tex/<jeu>/color.jpg`, `normal.jpg`, `rough.jpg` — textures PBR 1K, domaine public
  (ambientCG) : `paving`, `asphalt`, `brick`, `stucco`, `concrete`, `wood`, `metal`, `grass`.
- `hdri/sunset_1k.hdr` — ciel HDRI de coucher de soleil (Poly Haven, CC0), utilisé pour
  l'éclairage d'environnement et les reflets.

Aucun crédit n'est obligatoire (CC0), mais les sources sont : ambientcg.com et polyhaven.com.

## À déposer dans ce dossier (`public/assets/models/`)

Les palmiers et manguiers sont chargés automatiquement s'ils existent ; sinon le jeu
garde ses modèles procéduraux (aucune erreur si les fichiers sont absents).

| Fichier | Contenu attendu | Source CC0 conseillée |
| --- | --- | --- |
| `palm.glb` | palmier, échelle ~1 unité = 1 m | Quaternius — Nature / Ultimate Tropical Pack |
| `mango.glb` | manguier feuillu | Quaternius — Nature Pack |

Emplacements prévus mais non branchés (les voitures et les passants restent instanciés
pour la fluidité sur téléphone) :

| Fichier | Contenu attendu |
| --- | --- |
| `car_taxi.glb` | taxi jaune low-poly |
| `car_minibus.glb` | minibus |
| `car_suv.glb` | 4x4 |
| `car_sedan.glb` | berline |
| `pedestrian.glb` | personnage riggé avec une animation de marche |
| `bench.glb`, `bin.glb` | mobilier urbain |

## Format

- GLB (glTF binaire), unités en mètres, axe Y vers le haut, origine au sol.
- Textures embarquées dans le GLB, 512 px maximum.
- Poids conseillé : moins de 2 Mo par fichier.
