---
sidebar_position: 3
title: Live Update — Types
description: "Référence TypeScript de Live Update : BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, CheckForUpdateResult et validation."
keywords: [types native-update, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — Types

Cette page détaille les interfaces TypeScript utilisées par Live Update : propriétés, types et caractère obligatoire. Tous ces types sont exportés à la racine du package :

```typescript
import type {
  BundleInfo,
  SyncOptions,
  SyncResult,
  DownloadOptions,
  DeleteOptions,
  LatestVersion,
  CheckForUpdateResult,
  DownloadUpdateOptions,
  ValidateOptions,
  ValidationResult,
} from 'native-update';
```

---

## `SyncOptions`

Argument facultatif de [`sync()`](./methods.md#syncoptions). `channel` sélectionne le canal de cette vérification. `updateMode` est accepté pour compatibilité, mais ne fait installer aucun bundle par `sync()` sur Android ou iOS.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `channel` | `string` | non | Remplace le canal configuré pour cette vérification seulement. |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | non | Remplace la stratégie configurée pour cette vérification seulement. |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

## `SyncResult`

Résultat de [`sync()`](./methods.md#syncoptions). `status` est le signal principal.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | oui | `UP_TO_DATE`, `UPDATE_AVAILABLE`, `UPDATE_INSTALLED` ou `ERROR`. |
| `version` | `string` | non | Version du nouveau bundle, si disponible. |
| `description` | `string` | non | Notes de version fournies par le serveur. |
| `mandatory` | `boolean` | non | `true` si le serveur marque la mise à jour obligatoire. |
| `error` | `UpdateError` | non | Renseigné seulement si `status === ERROR`. |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// Sur Android et iOS : { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

## `DownloadOptions`

Argument obligatoire de [`download()`](./methods.md#downloadoptions), pour choisir directement le bundle à récupérer, notamment depuis un CDN externe.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `url` | `string` | oui | URL HTTPS du bundle ; HTTP est refusé. |
| `version` | `string` | oui | Version SemVer du bundle. |
| `checksum` | `string` | oui | Empreinte hexadécimale calculée avec `checksumAlgorithm`. |
| `signature` | `string` | si `requireSignature: true` | Signature base64 des octets du bundle. |
| `maxRetries` | `number` | non | Nombre de nouvelles tentatives pour cet appel. |
| `timeout` | `number` | non | Délai maximal en millisecondes. |

## `DownloadUpdateOptions`

Argument facultatif de [`downloadUpdate()`](./methods.md#downloadupdateoptions). Sans argument, la méthode choisit la dernière version du canal configuré.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `version` | `string` | non | Version précise à télécharger. |
| `url` | `string` | non | Remplace l’URL renvoyée par le serveur. |
| `checksum` | `string` | sous condition | Exigé si `url` est remplacée. |
| `signature` | `string` | sous condition | Exigé si `url` est remplacée et `requireSignature: true`. |
| `onProgress` | `(event: DownloadProgressEvent) => void` | non | Callback de progression propre à cet appel, avec les données de `downloadProgress`. |

## `BundleInfo`

Objet principal décrivant un bundle. Il est renvoyé par `download()`, `downloadUpdate()`, `current()` et `list()`, puis transmis à `set()`.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `bundleId` | `string` | oui | Identifiant stable. Le bundle fourni avec le binaire porte `bundleId: 'default'`. |
| `version` | `string` | oui | Version SemVer. |
| `path` | `string` | oui | Chemin du dossier de bundle extrait sur l’appareil. |
| `downloadTime` | `number` | oui | Date de fin de téléchargement en millisecondes Unix. |
| `size` | `number` | oui | Taille du bundle en octets. |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | oui | `PENDING`, `DOWNLOADING`, `READY`, `ACTIVE` ou `FAILED`. |
| `checksum` | `string` | oui | Somme de contrôle vérifiée du bundle. |
| `signature` | `string` | non | Présente si le bundle est signé. |
| `verified` | `boolean` | oui | `true` si la somme et, lorsque exigée, la signature ont été validées. |
| `metadata` | `Record<string, unknown>` | non | Métadonnées libres du backend, telles que notes, auteur ou numéro de build. |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

## `DeleteOptions`

Argument de [`delete()`](./methods.md#deleteoptions). Renseignez au moins un champ ; un objet vide n’a aucun effet.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `bundleId` | `string` | non | Supprime ce bundle. |
| `keepVersions` | `number` | non | Conserve les N bundles les plus récents et supprime les autres. |
| `olderThan` | `number` | non | Supprime les bundles téléchargés avant cette date en millisecondes Unix. |

## `LatestVersion`

Résultat de [`getLatest()`](./methods.md#getlatest). En général, les champs autres que `available` ne sont présents que si une mise à jour existe.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `available` | `boolean` | oui | Le serveur possède une version plus récente sur ce canal. |
| `version` | `string` | non | Version SemVer la plus récente. |
| `url` | `string` | non | URL de téléchargement du bundle. |
| `mandatory` | `boolean` | non | Mise à jour marquée obligatoire. |
| `notes` | `string` | non | Notes fournies par le backend. |
| `size` | `number` | non | Taille en octets. |
| `checksum` | `string` | non | Somme attendue pour `downloadUpdate()`. |
| `signature` | `string` | non | Signature RSA-SHA256 du bundle. |
| `signatureAlgorithm` | `'RSA-SHA256'` | non | Algorithme de signature transmis. |
| `delta` | `DeltaUpdateInfo` | non | Métadonnées d’un correctif compatible. |
| `held` | `boolean` | non | Depuis 4.2.0, indique que le service hébergé suspend la distribution d’une version plus récente après dépassement des limites du compte et du délai de grâce. `available` reste `false`. |
| `heldMessage` | `string` | non | Depuis 4.2.0, raison envoyée avec `held`, que l’application peut afficher. |

## `CheckForUpdateResult`

Résultat de [`checkForUpdate()`](./methods.md#checkforupdate). Il ajoute `currentVersion` pour afficher « X → Y » sans autre appel.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `available` | `boolean` | oui | Une version plus récente est disponible. |
| `latestVersion` | `string` | non | Version SemVer fournie par le serveur. |
| `currentVersion` | `string` | oui | Version active sur l’appareil. |
| `url` | `string` | non | URL du bundle. |
| `mandatory` | `boolean` | non | Mise à jour obligatoire selon le serveur. |
| `notes` | `string` | non | Notes de version. |
| `size` | `number` | non | Taille en octets. |
| `checksum` | `string` | non | Somme attendue. |
| `signature` | `string` | non | Signature attendue si le bundle est signé. |
| `signatureAlgorithm` | `'RSA-SHA256'` | non | Algorithme de signature transmis. |
| `delta` | `DeltaUpdateInfo` | non | Métadonnées du correctif : version source, URL, taille et sommes. |
| `held` | `boolean` | non | Depuis 4.2.0, version plus récente disponible mais distribution suspendue par le compte. Rien n’est téléchargé. |
| `heldMessage` | `string` | non | Depuis 4.2.0, raison envoyée avec `held`. |

### `DeltaUpdateInfo`

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | oui | Identifiant du format. |
| `fromVersion` | `string` | oui | Version active à laquelle appliquer le correctif. |
| `patchUrl` | `string` | oui | URL HTTPS signée et temporaire du correctif. |
| `patchSize` | `number` | oui | Taille du correctif en octets. |
| `patchChecksum` | `string` | oui | Somme SHA-256 du correctif. |
| `targetChecksum` | `string` | oui | Somme SHA-256 attendue du ZIP reconstruit. |

## `ValidateOptions`

Argument de [`validateUpdate()`](./methods.md#validateupdateoptions) pour revérifier un bundle avant de l’appliquer.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `bundlePath` | `string` | oui | Chemin du bundle, généralement `BundleInfo.path`. |
| `checksum` | `string` | oui | Somme attendue. |
| `signature` | `string` | non | Signature attendue si `requireSignature: true`. |
| `maxSize` | `number` | non | Taille maximale admise en octets. |

## `ValidationResult`

Résultat de [`validateUpdate()`](./methods.md#validateupdateoptions). `details` aide à distinguer les étapes échouées.

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `isValid` | `boolean` | oui | `true` si tous les contrôles demandés réussissent. |
| `error` | `string` | non | Résumé lisible si `isValid` vaut `false`. |
| `details.checksumValid` | `boolean` | non | Résultat de la somme de contrôle. |
| `details.signatureValid` | `boolean` | non | Résultat de la signature. |
| `details.sizeValid` | `boolean` | non | Résultat de la taille. |
| `details.versionValid` | `boolean` | non | Résultat de la version. |

---

<div className="nu-author-card">
Types vérifiés dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
