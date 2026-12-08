---
sidebar_position: 9
title: backend create — Créer un serveur de mises à jour Express auto-hébergé
description: "native-update backend create express crée un petit serveur Express qui répond à la vérification de mise à jour du plugin, signe chaque bundle téléversé et le sert aux appareils derrière votre proxy HTTPS."
keywords: [native-update backend create, serveur OTA auto-hébergé, serveur de mises à jour Capacitor, serveur Express native-update, v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — Créer un serveur de mises à jour Express auto-hébergé

**`native-update backend create express` crée un petit serveur Node.js qui répond à la vérification de mise à jour du plugin (`GET /v1/updates/check`), signe avec votre clé privée chaque bundle que vous téléversez et envoie le ZIP aux appareils.** Il sert une application avec une seule clé d’appareil, conserve les bundles sur disque avec un index JSON et fonctionne derrière votre propre proxy inverse HTTPS. Depuis la version 5.0.4, c’est le même code que `example-apps/node-express` dans le dépôt du paquet ; un test fait échouer la compilation du paquet si les deux divergent.

Comptes, tableau de bord, pourcentages de déploiement, correctifs delta et stockage d’objets n’en font pas partie. Le service hébergé [Native Update](/backend/overview) les propose.

## Syntaxe

```bash
npx native-update backend create express [--output <dir>]

# Alias :
npx native-update backend create-backend express [--output <dir>]
```

## Arguments et options

| Argument ou option | Valeur par défaut | Description |
|---|---|---|
| `<type>` | — | `express`, le seul modèle. |
| `-o, --output <dir>` | `./native-update-backend` | Dossier à créer. S’il existe déjà, la commande s’arrête avec le code de sortie `1` et n’écrase rien. |
| `-h, --help` | — | Affiche l’aide et quitte. |

## Fichiers créés

```
native-update-backend/
├── server.js        # tout le serveur
├── package.json     # express 5, multer 2, cors, dotenv ; npm start
├── .env.example     # chaque réglage lu par le serveur
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # installation, téléversement et vérification
```

## Routes

| Route | Appelée par | Rôle |
|---|---|---|
| `GET /v1/updates/check?channel=production` | le plugin | Exige `X-API-Key` et `X-Device-ID`, lit `X-Current-Version`. Propose le bundle actif le plus récent du canal seulement s’il est plus récent que la version de l’appareil. |
| `GET /v1/bundles/:id/download` | le plugin | Envoie le ZIP du bundle. |
| `POST /api/bundles/upload` | vous, avec `X-Admin-Key` | Reçoit un ZIP de 100 Mo au plus avec une version sémantique, calcule son empreinte SHA-256 et signe les octets exacts en RSA-SHA256. |
| `GET /api/bundles` | vous, avec `X-Admin-Key` | Liste tous les téléversements. |
| `GET /api/health` | votre supervision | Répond `{ "status": "ok" }`. |

Une offre contient `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm` (`RSA-SHA256`), `payloadType` (`web_bundle`), `size`, `mandatory` et `releaseNotes`, les champs décrits dans le [contrat API](/backend/api-contract).

## Installation

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

Renseignez `.env` :

| Réglage | Valeur |
|---|---|
| `PUBLIC_BASE_URL` | L’origine HTTPS de votre proxy, par exemple `https://updates.example.com`. Les URL de téléchargement en sont dérivées. |
| `API_KEY` | Une longue valeur aléatoire. L’application l’envoie dans `X-API-Key`. |
| `ADMIN_KEY` | Une autre longue valeur aléatoire, pour les téléversements et la liste. |
| `SIGNING_PRIVATE_KEY_FILE` | Le fichier `private-….pem` écrit par `keys generate`. |
| `PORT`, `HOST` | L’adresse où le proxy joint le processus : `3000` et `127.0.0.1` par défaut. Ne définissez `HOST=0.0.0.0` que si le proxy tourne dans un autre conteneur. |

Lancez ensuite `npm start`. S’il manque une valeur obligatoire, ou si `PUBLIC_BASE_URL` n’est pas en HTTPS, le serveur s’arrête aussitôt et nomme le problème. Le plugin refuse le HTTP non chiffré, localhost compris ; les appareils passent donc toujours par le proxy.

## Téléverser une version et la vérifier

```bash
npx native-update bundle create ./www --version 1.1.0
# Reprenez le chemin « File: » qu’il affiche, par exemple :
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

La vérification répond `available: true` avec les champs ci-dessus. Un appareil déjà en `1.1.0`, ou une vérification sur un autre canal, reçoit `available: false`.

## Relier l’application

Placez la clé publique correspondante dans l’application et configurez le plugin une fois. `serverUrl` prend la valeur de `PUBLIC_BASE_URL`, et `apiKey` celle de `API_KEY` :

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## Réponses qui ne sont pas une offre

| Statut | Corps | Quand |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | Une vérification sans `X-API-Key`. |
| `401` | `{ "code": "API_KEY_INVALID" }` | Une vérification avec une autre clé. Les clés sont comparées en temps constant. |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | Une vérification sans `X-Device-ID`. |
| `401` | `Invalid or missing X-Admin-Key header` | Un téléversement ou une liste sans la clé d’administration. |
| `400` | le motif, par exemple `Only ZIP bundles are accepted` | Un téléversement qui n’est pas un ZIP unique, ou sans version sémantique. |
| `413` | `Bundle exceeds the 100 MB limit` | Un bundle de plus de 100 Mo. |
| `404` | `Bundle not found` | Un identifiant de bundle inconnu. Un identifiant connu dont le fichier a disparu du disque répond `Not Found`. |

## Avant de vous y fier

- Lancez une seule instance. Deux processus qui écrivent `metadata.json` en même temps peuvent perdre un téléversement.
- Sauvegardez `bundles/` et `metadata.json`. Le `.gitignore` les tient hors de git, avec `.env` et `keys/`.
- La clé privée reste sur le serveur. Quiconque la détient peut signer un bundle que votre application acceptera.
- Tous les appareils partagent la même `API_KEY`, et une URL de téléchargement fonctionne pour quiconque la possède. La page [Serveur de référence Node et Express](/backend/node-express-minimal) liste ce qu’ajoute un déploiement plus large.

## Avant la version 5.0.4

Jusqu’à la version 5.0.3, la commande créait des points de départ Express, Firebase et Vercel qui ne répondaient jamais à la vérification de mise à jour du plugin, et `--with-monitoring` et `--with-admin` ajoutaient des routes renvoyant des chiffres inventés. La version 5.0.4 a remplacé le modèle Express par le serveur fonctionnel décrit ici et retiré le reste :

| Retiré | Comportement actuel |
|---|---|
| `backend create firebase`, `backend create vercel` | S’arrête avec le code de sortie `1` et renvoie vers `backend create express` ou le service hébergé. |
| `--with-monitoring`, `--with-admin` | Affiche un avertissement et ne change rien. |

## Erreurs courantes

| Message | Cause | Solution |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | Le dossier de sortie existe. | Indiquez un autre `--output`. |
| `The firebase template was retired in 5.0.4: …` | Un type retiré (`firebase` ou `vercel`). | Utilisez `express` ou le service hébergé. |
| `Unknown backend type "<type>". The one template is express.` | Tout autre type. | Utilisez `express`. |
| `Could not write the server: <message>` | Une erreur du système de fichiers, par exemple une permission refusée ou un disque plein. | Corrigez la cause et relancez la commande. |

Le code de sortie vaut `1` dans chacun de ces cas et `0` en cas de succès.

## Affichage en cas de succès

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
