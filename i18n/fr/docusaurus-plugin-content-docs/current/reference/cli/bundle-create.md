---
sidebar_position: 4
title: bundle create — Emballer un build web en bundle OTA
description: "native-update bundle create place le dossier web compilé dans un ZIP versionné et crée un fichier JSON de métadonnées avec somme SHA-256, canal et notes de version."
keywords: [native-update bundle create, ZIP bundle OTA, bundle Capacitor, SHA-256 native-update, métadonnées OTA]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle create` — Emballer un build web en bundle OTA

**`native-update bundle create <webDir>` place un dossier web compilé (`./dist` ou `./www`) dans un ZIP versionné et écrit à côté un fichier JSON de métadonnées contenant une somme SHA-256.** C’est la première étape d’une publication : compiler, créer le bundle, signer, puis téléverser.

La commande agit uniquement sur les fichiers locaux, **sans accès réseau**. Le téléversement suit la méthode de votre backend : tableau de bord, stockage ou pipeline CI.

## Syntaxe

```bash
npx native-update bundle create <webDir> [options]

# Alias :
npx native-update bundle create-bundle <webDir> [options]
```

## Argument

| Argument | Obligatoire | Description |
|---|---|---|
| `<webDir>` | Oui | Dossier web compilé. Il doit exister, contenir `index.html` à sa racine et ne pas être la racine du projet (voir le contrôle de sécurité ci-dessous). |

## Options

| Option | Valeur par défaut | Description |
|---|---|---|
| `-o, --output <path>` | `./update-bundles` | Dossier de sortie du ZIP et du JSON. Créé si nécessaire. |
| `-v, --version <version>` | Version du `package.json` le plus proche, ou date au format `YYYY.MM.DD`. | Version du bundle enregistrée dans les métadonnées. Préférez SemVer. |
| `-c, --channel <channel>` | `production` | Canal de publication : `production`, `staging`, `beta`, `canary`, etc. |
| `-m, --metadata <json>` | `{}` | Métadonnées JSON supplémentaires, fusionnées avec `version`, `channel`, `created`, `platform`, `checksum`, `size` et `filename`. |
| `-h, --help` | — | Affiche l’aide et quitte. |

## Exemples

### Créer un bundle du dossier de compilation

```bash
npx native-update bundle create ./www
```

La commande crée `./update-bundles/bundle-<version>-<epoch>.zip` et `./update-bundles/bundle-<version>-<epoch>.json`.

### Choisir la version et le canal staging

```bash
npx native-update bundle create ./dist --version 1.2.0 --channel staging
```

### Ajouter des notes avec `--metadata`

```bash
npx native-update bundle create ./www --metadata '{"releaseNotes":"Corrections de bugs","sha":"abc123"}'
```

Les clés fournies sont fusionnées dans le fichier de métadonnées. La CLI remplace toujours les clés réservées (`version`, `channel`, `created`, `platform`, `checksum`, `size`, `filename`) ; n’ajoutez que vos propres clés.

### Utiliser la version de `package.json` dans la CI

```bash
yarn build
npx native-update bundle create ./dist --channel production
```

Sans `--version`, la CLI lit la version de `package.json`. Si elle n’en trouve pas, elle utilise la date au format `2026.05.11`.

## Contenu du bundle

Le ZIP contient tous les fichiers de `<webDir>` à sa racine : `<webDir>/index.html` devient `index.html` dans l’archive. L’écriture du ZIP utilise le niveau de compression zlib 9.

Le fichier JSON voisin prend la forme suivante, avec vos clés `--metadata` en plus :

```json
{
  "version": "1.2.0",
  "channel": "staging",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip"
}
```

`checksum` est la somme SHA-256 du ZIP encodée en hexadécimal. Le SDK s’en sert pendant le téléchargement pour détecter une modification et éviter de retraiter un bundle déjà enregistré.

## Sécurité : dossiers refusés

`bundle create` refuse un dossier contenant l’une de ces entrées à sa racine, car leur envoi vers un appareil pourrait divulguer du code ou des secrets :

- `node_modules`
- `.git`
- `.env`, `.env.local`, `.env.production`

Si ce contrôle échoue, vous avez probablement fourni la racine du projet. Utilisez `./dist`, `./www` ou le dossier produit par votre compilation. Ce contrôle ne peut pas être désactivé.

## Erreurs courantes

| Erreur | Cause | Solution |
|---|---|---|
| `<webDir> is not a directory` | Le chemin n’existe pas ou désigne un fichier. | Indiquez le dossier de sortie de la compilation. |
| `No index.html found in <webDir>` | Aucun `index.html` à la racine du dossier. | Vérifiez la sortie de votre outil de compilation. |
| `Refusing to bundle: <dir> contains node_modules, .git, .env` | Vous avez fourni la racine du projet. | Utilisez `./dist` ou `./www`, pas `.`. |
| `Invalid JSON in --metadata: <reason>` | La valeur de `--metadata` n’est pas du JSON valide. | Mettez les chaînes entre guillemets doubles et échappez-les si nécessaire dans le shell. |
| `Failed to create bundle: EACCES …` | Accès refusé au dossier source ou de sortie. | Corrigez les permissions ou choisissez un `--output` accessible. |

Le code de sortie vaut `1` en cas d’échec et `0` en cas de succès.

## Affichage en cas de succès

```
🔨 Creating update bundle...
  Version: 1.2.0
  Channel: staging
  Output: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
✅ Bundle created successfully!

Bundle Details:
  File: /abs/path/update-bundles/bundle-1.2.0-1715450096000.zip
  Size: 1.76 MB
  Checksum: 5f3a…b8d1
  Metadata: /abs/path/update-bundles/bundle-1.2.0-1715450096000.json

Next steps:
  1. Sign the bundle:
     npx native-update bundle sign /abs/path/.../bundle-1.2.0-1715450096000.zip --key ./keys/private.pem
  2. Upload to your update server
```

## Remarques

- **SHA-256 calculé en flux.** La CLI lit le ZIP en flux avec `crypto.createHash` de Node ; même un bundle de plus de 100 Mo n’est pas chargé intégralement en mémoire.
- **Format de l’identifiant.** `bundle-<version>-<epoch_ms>` : l’horodatage en millisecondes permet de distinguer deux créations rapprochées d’une même version.
- **Compilations non identiques.** Deux exécutions de `bundle create` sur le même dossier peuvent produire des sommes différentes à cause des horodatages et de l’ordre des entrées. Traitez chaque bundle comme immuable dès sa création.
- **Aucune déduplication.** La CLI ne vérifie pas si cette version a déjà été publiée. Le backend devrait refuser les doublons `version` + `channel` ; le service hébergé le fait.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
