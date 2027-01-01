---
title: Guide d’intégration pour les agents de développement
description: "Référence pratique pour intégrer native-update à un projet Capacitor avec un agent de développement."
sidebar_position: 9
mdx:
  format: md
---

Cette référence aide les agents de développement (Claude Code, Cursor, Copilot et autres) à intégrer native-update dans un projet Capacitor.

## Installation

```bash
yarn add native-update
```

## Principes

Native Update couvre cinq domaines :

1. **Live Updates (OTA)** — publier des changements JavaScript, HTML et CSS sans passer par une nouvelle version du store ;
2. **App Updates** — gérer les mises à jour du binaire par Google Play ou l’App Store ;
3. **App Reviews** — demander un avis dans l’application ;
4. **Background Update** — programmer des contrôles natifs de disponibilité et, éventuellement, des notifications ;
5. **Update Floor** — fixer la version la plus ancienne que chaque plateforme accepte encore ; en dessous, l’application se met à jour seule, affiche ensuite un avis et, en mode blocage, un plein écran de blocage.

## Démarrage rapide

### Configuration initiale

```typescript
import { NativeUpdate } from 'native-update';

// Configuration imbriquée : une section par fonctionnalité.
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000',
    // URL de base du backend ; le plugin ajoute /v1/updates/check.
    serverUrl: 'https://api.nativeupdate.com/api',
    // Envoyée dans X-API-Key pour chaque contrôle ; créée dans le tableau de bord.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
    autoUpdate: false, // sync() natif vérifie seulement la disponibilité.
  },
});
```

L’`appId` hébergé est l’UUID attribué par le backend, distinct de l’identifiant de paquet Capacitor.

### Live Updates (OTA)

```typescript
import { NativeUpdate } from 'native-update';

// Confirmer le bundle après un premier affichage réussi.
await NativeUpdate.notifyAppReady();

// sync() natif vérifie seulement ; utiliser le parcours explicite.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Récupère le manifeste signé ; un correctif NUDELTA/1 compatible est
  // utilisé s’il existe, avec repli vérifié vers le bundle complet.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### Mises à jour du store

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

Sur Android, inscrivez l’écouteur avant de lancer le téléchargement. À l’événement `appUpdateReady`, proposez un redémarrage et appelez `completeFlexibleUpdate()` seulement si la personne l’accepte. Sur iOS, ouvrez la fiche App Store.

### Avis sur l’application

```typescript
import { NativeUpdate } from 'native-update';

const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // L’affichage et l’envoi d’un avis restent soumis à la plateforme.
}
```

### Version minimale (couche 3)

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: observe
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

La version minimale se définit sur le serveur, par application et par plateforme (`npx native-update floor set <app> --platform android --min-version 1.16.0`). Le web reçoit toujours `allow`. En dessous, le plugin lance de lui-même la mise à jour immédiate de Play et une vérification OTA, attend jusqu’à `firstRunWaitMinutes` (10) à la première exécution, puis signale `notice` avec `startsLeft` ; après `graceStarts` (3) démarrages comptés, `mode: 'block'` signale `block`. Pour une fenêtre Tauri ou une extension de navigateur, importez `createUpdateFloor` depuis `native-update/update-floor` (sans import de Capacitor) avec `tauriUpdateStep` / `extensionUpdateStep` ; les extensions comptent `extensionGraceDays` (7) au lieu des démarrages. Format d’échange : `docs/protocol/CLIENT-PROTOCOL.md`, section 6.

**Quoi afficher.** `opensLeft` indique combien de fois l’application s’ouvrira encore avant d’être bloquée. Il vaut `null` en mode observe, qui ne bloque jamais : dites qu’une mise à jour est attendue, sans annoncer de limite. `startsLeft` compte aussi en mode observe, et son dernier démarrage est celui qui bloque. Pour une extension, n’indiquez `daysLeft` que si `mode` vaut `block`.

**Extensions et fenêtres Tauri.** Installez [`native-update-client`](https://www.npmjs.com/package/native-update-client) (`/tauri` ou `/extension`) : il interroge le serveur aux bons moments et vous dit quoi afficher. Pour tout piloter vous-même depuis ce paquet, passez votre propre page en troisième argument : `extensionUpdateNow(browser.runtime, openUrl, listingUrl)` ou `tauriUpdateNow(updater, openUrl, downloadUrl)`. Elle s’ouvre quand le serveur n’a pas de lien vers la boutique ; sans l’un ni l’autre, Update Now n’a rien à ouvrir.

## Référence de l’API

### Méthodes Live Update

| Méthode | Rôle | Résultat |
|---|---|---|
| `sync(options?)` | Vérifier les mises à jour sur Android et iOS ; télécharger et appliquer séparément. | `Promise<SyncResult>` |
| `download(options)` | Télécharger une version précise. | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | Choisir un bundle : `'now'` (défaut) bascule aussitôt ; `'next-start'` (4.4.5+) prépare le prochain démarrage à froid. | `Promise<void>` |
| `reload()` | Recharger l’application avec le bundle courant. | `Promise<void>` |
| `reset()` | Revenir au bundle d’origine. | `Promise<void>` |
| `current()` | Lire les informations du bundle actif. | `Promise<BundleInfo>` |
| `list()` | Énumérer les bundles téléchargés. | `Promise<BundleInfo[]>` |
| `delete(options)` | Supprimer des bundles. | `Promise<void>` |
| `notifyAppReady()` | Confirmer le démarrage stable. | `Promise<void>` |
| `getLatest()` | Consulter la dernière version. | `Promise<LatestVersion>` |
| `setChannel(channel)` | Changer de canal. | `Promise<void>` |
| `setUpdateUrl(url)` | Obsolète et sans effet ; utiliser `reset()` puis réinitialiser. | `Promise<void>` |

### Méthodes App Update

| Méthode | Rôle | Résultat |
|---|---|---|
| `getAppUpdateInfo()` | Lire les informations du store. | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | Lancer une mise à jour immédiate. | `Promise<void>` |
| `startFlexibleUpdate()` | Lancer le téléchargement flexible. | `Promise<void>` |
| `completeFlexibleUpdate()` | Installer la mise à jour téléchargée. | `Promise<void>` |
| `openAppStore(options?)` | Ouvrir la page du store. | `Promise<void>` |

### Méthodes App Review

| Méthode | Rôle | Résultat |
|---|---|---|
| `requestReview()` | Demander un avis intégré. | `Promise<ReviewResult>` |
| `canRequestReview()` | Vérifier l’admissibilité locale. | `Promise<CanRequestReviewResult>` |

### Méthodes de la version minimale

| Méthode | Rôle | Résultat |
|---|---|---|
| `checkUpdateFloor({ trigger })` | Lire la version minimale et décider ; `trigger` vaut `cold-start` ou `resume`. | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | La dernière décision, sans requête. | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | Masquer l’avis jusqu’au prochain démarrage (jamais le blocage). | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | Ouvrir la page du store pour la mise à jour. | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | Oublier l’état enregistré de la version minimale (pour les tests). | `Promise<void>` |

## Options de configuration

`configure()` accepte un `UpdateConfig` imbriqué, avec une section facultative par fonctionnalité :

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // mises à jour OTA
  appUpdate?: AppUpdateConfig;               // mises à jour du store
  appReview?: AppReviewConfig;               // avis intégrés
  backgroundUpdate?: BackgroundUpdateConfig; // contrôles et notifications
  security?: SecurityConfig;                 // HTTPS et épinglage
}

interface LiveUpdateConfig {
  appId: string;                    // UUID de l’application attribué par le backend
  serverUrl?: string;               // URL de base ; contrôles sur /v1/updates/check
  apiKey?: string;                  // X-API-Key ; depuis la v3.1.3
  channel?: string;                 // défaut : production
  autoUpdate?: boolean;             // compatibilité ; sync() natif vérifie seulement
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // clé publique RSA
  requireSignature?: boolean;       // défaut : true
  allowUnsignedDevelopmentUpdates?: boolean; // développement uniquement
  enableDeltaUpdates?: boolean;     // correctifs NUDELTA/1 vérifiés
  maxBundleSize?: number;           // taille compressée ; défaut : 100 Mio
  maxUncompressedBundleSize?: number; // taille extraite ; défaut : 500 Mio
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // défaut : SHA-256
  checkInterval?: number;           // compatibilité ; ne programme aucun contrôle natif
}
```

Consultez tous les champs dans `src/definitions.ts` ou le [guide de configuration](https://docs.nativeupdate.com/reference/sdk/core/config/).

## Écouteurs d’événements

Événements disponibles ; les types des données figurent dans `src/definitions.ts`.

| Événement | Déclenchement |
|---|---|
| `downloadProgress` | Progression du téléchargement OTA (`percent`, `bytesDownloaded`, `totalBytes`, `bundleId`). |
| `updateStateChanged` | Changement d’état d’un bundle OTA. |
| `backgroundUpdateProgress` | Avancement d’un contrôle en arrière-plan. |
| `backgroundUpdateNotification` | Notification de mise à jour affichée ou activée. |
| `appUpdateStateChanged` / `appUpdateProgress` | État ou progression d’une mise à jour native. |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | Cycle de vie d’une mise à jour du store. |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | Interaction avec une notification de mise à jour. |
| `updateFloorChanged` | Nouvelle décision sur la version minimale (`UpdateFloorStatus` : `verdict`, `opensLeft`, `startsLeft`, `daysLeft`, `noticeDismissed`, …). |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Plus tard : await progressListener.remove() ou await NativeUpdate.removeAllListeners().
```

## Canaux de publication

| Canal | Usage courant |
|---|---|
| `development` | Binaires internes et bundles d’essai. |
| `staging` | Validation avant publication. |
| `production` | Utilisateurs réels. |

Les noms de canal ne déterminent ni cadence automatique de contrôle ni politique d’installation. L’application choisit quand appeler `checkForUpdate()`, `downloadUpdate()` et `applyUpdate()`.

## Exigences du backend

Le parcours le plus simple utilise le [backend hébergé](https://nativeupdate.com) : enregistrez l’application dans le tableau de bord, envoyez les bundles, puis récupérez `serverUrl` et la clé API. Un serveur personnel doit respecter le [contrat serveur](https://docs.nativeupdate.com/backend/overview/).

### GET {serverUrl}/v1/updates/check?channel={channel}

Le plugin envoie `X-API-Key`, `X-Device-ID`, `X-Current-Version`, `X-Platform` et, si connue, `X-App-Version`. Les binaires natifs envoient aussi les en-têtes d’identité client `X-Android-Package`, `X-Android-Cert-Sha256`/`-Sha1` et `X-Ios-Bundle-Id`. Voir les restrictions plus bas.

La réponse est `200` avec `available: false` s’il n’y a pas de mise à jour, ou `200` avec :

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

`downloadUrl` doit être une URL HTTPS qui renvoie le ZIP du bundle.

La version minimale ajoute trois routes pour les appareils, avec la même clé : `GET /v1/update-floor?platform=`, qui répond `{"floor": {...}}` ou `{"floor": null}`, ainsi que `POST /v1/update-floor/reports` et `/v1/update-floor/recovered`. Un serveur qui ne les a pas laisse chaque application sur `allow`. Formats : `docs/protocol/CLIENT-PROTOCOL.md`, section 6.

## Restreindre la clé API aux clients prévus

La clé `nu_app_…` est conçue pour être intégrée à l’application ; un backend personnel n’est pas nécessaire simplement pour la masquer. Dans **Apps → API Keys → Restrictions**, limitez chaque clé aux clients autorisés :

- **Web** — origines autorisées, exactes (`https://app.example.com`) ou avec joker (`https://*.example.com`). Le navigateur contrôle l’en-tête `Origin` et le serveur applique cette restriction par clé. Un client hors navigateur peut toutefois falsifier cet en-tête ; la restriction ne prouve pas l’identité de tout appelant. L’API `/v1/*` autorise CORS, qui n’est pas le contrôle d’accès.
- **Android** — nom de paquet et empreinte SHA-256/SHA-1 du certificat de signature ; ajoutez la clé d’envoi et le certificat Play App Signing.
- **iOS** — identifiant du bundle.

Sans restriction, une clé fonctionne de partout. Un client qui ne satisfait pas les restrictions reçoit `403` avec `API_KEY_RESTRICTED`.

Le plugin transmet automatiquement les en-têtes natifs. Pour une requête personnalisée, récupérez l’identité et joignez-la :

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

Les restrictions Android et iOS exigent **native-update 3.2.0 ou plus récent** ; les anciens binaires n’envoient pas l’identité et seront refusés. Les en-têtes natifs sont **déclarés par le client** : ils limitent la réutilisation ordinaire et les abus de quota, mais un adversaire déterminé peut les reproduire. La restriction `Origin` est imposée par le navigateur dans son contexte, sans authentifier un client hors navigateur.

## Outils CLI

```bash
# Créer un bundle à partir du build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Signer un bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Vérifier un bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Générer des clés de signature
npx native-update keys generate --type rsa --size 4096
```

Envoyez le bundle par le tableau de bord, l’API publique de gestion ou la commande `deploy` ci-dessous.

## API publique de gestion (jetons d’accès)

Toutes les opérations du tableau de bord — créer des applications, gérer les clés API et de signature, sauvegarder un keystore, envoyer ou publier un bundle, promouvoir une version et ajuster son déploiement — sont aussi accessibles par HTTP. Cette API permet d’automatiser le cycle de vie d’une application depuis CI ou un agent.

**Deux familles de jetons, qui ne sont pas interchangeables :**

| Jeton | Préfixe | Usage | Emplacement autorisé |
|---|---|---|---|
| Clé API d’application | `nu_app_…` | Plugin dans l’application (`/api/v1/updates/check`). | Intégrée à l’application, avec des restrictions client. |
| **Jeton d’accès** | `nu_pat_…` | **Vous, CI ou un agent** (`/api/public/v1/*`). | **Secret du serveur ou de CI uniquement ; jamais dans un navigateur ou un dépôt.** |

Un jeton d’accès est un secret lié à un utilisateur et sans restriction d’origine. Quiconque le possède peut gérer les applications auxquelles il donne accès. Traitez-le comme un mot de passe.

**Création :** tableau de bord → **Access Tokens** → *New token*. Sélectionnez les applications précises à gérer, ou **All apps** pour toutes vos applications actuelles et futures. N’accordez les permissions de suppression (versions, applications et clés) qu’en cas de besoin. Vous pouvez recopier le jeton depuis cette page.

**Les jetons d’accès se gèrent uniquement dans le tableau de bord.** L’API ne permet pas de créer, renouveler ni supprimer un jeton. Un jeton divulgué ne peut donc ni en créer un autre ni élargir sa portée. `GET /token` renvoie `all_apps` et sa liste d’applications.

### Authentification

```
Authorization: Bearer nu_pat_…
```

URL de base : `https://api.nativeupdate.com/api/public/v1`. Vous pouvez aussi utiliser `X-Access-Token: nu_pat_…` si votre transport réserve l’en-tête `Authorization`.

**Commencez par `GET /token`.** Un agent découvre ainsi son identité et ses droits sans deviner un identifiant d’application :

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### Points de terminaison

`{app}` accepte l’identifiant numérique ou la chaîne `app_id`, un UUID créé par le serveur.

| Méthode | Chemin | Action |
|---|---|---|
| GET | `/token` | Identité du jeton, indicateur `all_apps` et applications autorisées. |
| GET · POST | `/apps` | Énumérer ou **créer une application** ; une création est attachée au jeton limité. |
| GET · PATCH · DELETE | `/apps/{app}` | Détails, modification ou suppression en cascade ; suppression soumise à `apps.delete`. |
| GET · POST | `/apps/{app}/api-keys` | Lister les clés sans exposer leurs secrets ou créer une clé ; `plaintext_key` est renvoyé une fois, trois clés actives au maximum. |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | Détails ou suppression avec `keys.delete`. |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | Nouveau secret ou nouvel affichage ; `PLAINTEXT_UNAVAILABLE` pour certaines anciennes clés. |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | Origines et identités Android/iOS autorisées ; un corps vide retire les restrictions. |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | Désactiver immédiatement ou marquer pour retrait. |
| GET · POST | `/apps/{app}/signing-key` | Clé publique et empreinte, ou création ; `SIGNING_KEY_EXISTS` si elle existe déjà. |
| POST | `/apps/{app}/signing-key/rotate` | Rotation ; `NO_ACTIVE_SIGNING_KEY` s’il n’y a pas de clé active. |
| GET · POST · DELETE | `/apps/{app}/keystore` | Métadonnées, envoi ou remplacement d’un ZIP privé de 10 Mo maximum, ou suppression. |
| GET | `/apps/{app}/keystore/download` | Télécharger le ZIP en flux `application/zip`, sans URL publique. |
| GET | `/apps/{app}/builds` | Versions ; filtres `?channel=` et `?status=`. |
| GET | `/apps/{app}/builds/{build}` | Détails d’une version. |
| POST | `/apps/{app}/builds` | **Envoyer un bundle** ; mis en file, réponse 202, indicateur `mandatory` accepté. |
| PATCH | `/apps/{app}/builds/{build}` | Modifier `status`, `release_notes` ou `mandatory` ; activer une version non prête donne `BUILD_NOT_READY`. |
| POST | `/apps/{app}/builds/{build}/promote` | Copier vers `target_channel`. |
| PATCH | `/apps/{app}/builds/{build}/rollout` | Régler `rollout_percentage` (0 arrête) ou `enabled` (suspend/reprend). |
| DELETE | `/apps/{app}/builds/{build}` | Supprimer, avec la permission `builds.delete`. |
| GET · PUT | `/apps/{app}/update-floor` | La version minimale de chaque plateforme avec ses appareils en retard · régler une plateforme (`platform` et au choix `min_version`, `min_version_code`, `mode`, `first_run_wait_minutes`, `grace_starts`, `extension_grace_days`, `store_url` ; un champ omis est conservé, `null` l’efface). |
| GET | `/jobs/{jobId}` | État d’une tâche mise en file. |

Spécification OpenAPI 3.1 : <https://docs.nativeupdate.com/openapi/public-api.json>.

**Markdown brut pour les agents.** Les pages d’API publique, d’intégration et d’historique sont disponibles sans frontmatter sous `/raw/<name>.md`. Le [manifeste](https://docs.nativeupdate.com/raw/manifest.json) les répertorie ; utilisez-les au lieu d’extraire le HTML rendu.

### Envoi : 202 immédiatement, publication après traitement

La signature et le stockage d’un bundle prennent du temps : chaque envoi est **mis en file**. La réponse contient un identifiant de tâche ; lisez la tâche jusqu’à `completed` ou `failed`. Sa réponse porte un bloc `live` qui indique où le service annonce chaque changement : un client écoute au lieu de relire à intervalle fixe.

```bash
# 1. Envoi → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Lire la tâche : une fois maintenant, puis après chaque signal annoncé par son bloc `live`
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

**Agents : attendez `completed`, ne supposez rien.** Un 202 signifie *accepté*, pas *en ligne*. Tant que la tâche ne renvoie pas `completed`, la version reste `processing` et les appareils ne la voient pas. Avec `failed`, lisez `error` ; la version n’est pas publiée et le propriétaire reçoit un courriel. `live` est un canal Supabase Realtime Broadcast : rejoignez `realtime:<topic>` avec la clé publiable `key`, lisez la tâche une fois après la connexion, puis à chaque `signal` dont `kind` vaut `jobs`. Le message n’est qu’un signal ; la réponse, c’est la lecture de la tâche. `live` vaut `null` pour un jeton d’un autre compte ou un serveur sans signaux : lisez alors à intervalles croissants (2 s, 4 s … 30 s). Le traitement prend habituellement moins d’une minute, et `npx native-update jobs status <id> --wait` fait tout cela pour vous.

### Équivalents CLI

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # éviter --token dans CI : les journaux peuvent le révéler

npx native-update token info

# Applications
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# Clés API
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Clé publique de signature et sauvegarde du keystore
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Versions : deploy crée le ZIP, l’envoie et attend si --wait est présent.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait
npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

### Erreurs

Chaque erreur a la même enveloppe :

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| Statut | Code | Signification |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | Jeton absent, mal formé, inconnu, révoqué ou expiré. |
| 403 | `TOKEN_PERMISSION_DENIED` | Permission de suppression facultative manquante ; voir `details.required_permission`. |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | Élément absent **ou** hors des applications autorisées au jeton ; les réponses sont volontairement identiques. |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Conflit ou condition préalable manquante. |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Opération refusée : incrémenter la version, libérer une place ou fournir un ZIP, selon le code. |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | Limites de fréquence : 120 requêtes/minute, 30 envois/heure et limite par action de clé ; respecter `Retry-After`. |

Un 404 ne signifie pas toujours « supprimé ». L’API masque volontairement les applications hors de la portée du jeton. Si un identifiant connu renvoie 404, vérifiez d’abord la liste de `GET /token`.

## Configuration propre aux plateformes

### Android

Le plugin inclut déjà les bibliothèques Google Play App Update et Play Review dans sa configuration Gradle. N’ajoutez pas l’ancien artefact `com.google.android.play:core`, qui entre en conflit avec elles. Les contrôles en arrière-plan demandent aussi la configuration de l’application hôte indiquée dans le [guide Android](/platforms/android).

### iOS

Les mises à jour et avis utilisent les API natives. Pour les contrôles en arrière-plan, configurez l’application hôte pour `BGTaskScheduler` et `BGAppRefreshTask` selon le [guide iOS](/platforms/ios).

### Web

Sur le Web, `sync()` peut vérifier si une mise à jour du service worker attend. L’application Web peut enregistrer et appliquer l’état d’un bundle, puis recharger ; cela ne remplace pas les fichiers déjà déployés sur l’hébergement. Déployez les nouveaux fichiers Web par votre hôte.

## Bonnes pratiques de sécurité

1. Utilisez toujours HTTPS pour les URL de mise à jour.
2. Gardez la vérification RSA-SHA256 des signatures activée.
3. Vérifiez l’intégrité des bundles avec les sommes de contrôle.
4. Testez les retours en arrière avant la production.
5. Appelez `notifyAppReady()` après un démarrage réussi afin d’éviter un retour en arrière injustifié.

## Parcours courants

### Contrôler à l’ouverture de l’application

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### Demander un avis après une tâche terminée

```typescript
async function handleTaskComplete() {
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## Dépannage

| Problème | Piste |
|---|---|
| La mise à jour ne s’applique pas | Vérifiez la préparation, l’appel à `applyUpdate()` ou le démarrage choisi. Appelez `notifyAppReady()` après un affichage réussi. |
| Retour en arrière au redémarrage | Le nouveau bundle n’a pas été confirmé ; consultez les journaux d’erreur. |
| Échec du téléchargement | Vérifiez le réseau et le format de réponse du serveur. |
| Signature invalide | Vérifiez les clés et signez de nouveau le bundle. |

## Liens

- [Documentation complète](https://docs.nativeupdate.com/)
- [Référence de l’API](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [Premier parcours OTA](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [Référence CLI](https://docs.nativeupdate.com/reference/cli/overview/)
- [Guide de sécurité](https://docs.nativeupdate.com/concepts/security-model/)
