---
sidebar_position: 2
title: Live Update — méthodes
description: "Référence des 20 méthodes Live Update de native-update, avec signatures, paramètres, résultats, erreurs et exemples."
keywords: [méthodes native-update, API live update, native-update sync, native-update download, native-update applyUpdate]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — méthodes

Toutes les méthodes publiques de Live Update, regroupées par usage. Leurs signatures proviennent de `src/definitions.ts` dans le dépôt du plugin et suivent le paquet npm `native-update`.

Toutes renvoient `Promise<T>`. Examinez un rejet avant d’en lire le code d’erreur : les erreurs du pont natif peuvent différer de celles du Web. Voir [Sécurité — codes d’erreur](../security/error-codes.md). Les exemples supposent :

```typescript
import { NativeUpdate } from 'native-update';
```

---

## Synchroniser et vérifier

### `sync(options?)`

```typescript
sync(options?: SyncOptions): Promise<SyncResult>
```

Recherche un bundle plus récent sur le canal configuré. Sur Android et iOS, `sync()` renvoie le résultat sans télécharger ni appliquer le bundle. Sur le Web, l’implémentation cherche une mise à jour du service worker en attente. Pour un parcours OTA cohérent entre les plateformes, utilisez `checkForUpdate()`, puis `downloadUpdate()`, et enfin `applyUpdate()` au moment où la personne s’attend à un rechargement.

| Paramètre | Type | Défaut | Description |
|---|---|---|---|
| `options.channel` | `string` | Canal configuré | Remplace le canal uniquement pour cet appel ; ne persiste pas. |
| `options.updateMode` | [`UpdateMode`](./enums.md#updatemode) | `updateStrategy` configuré | Conservé pour compatibilité ; `sync()` n’applique pas de bundle sur Android ou iOS. |

**Résultat** — [`SyncResult`](./types.md#syncresult). Android et iOS renvoient `UP_TO_DATE`, `UPDATE_AVAILABLE` ou `ERROR`. `UPDATE_AVAILABLE` ne signifie pas qu’une version est installée.

**Erreurs possibles** — généralement `NETWORK_ERROR`, `SERVER_ERROR`, `TIMEOUT_ERROR`. Les échecs de vérification peuvent apparaître dans un `SyncResult` de statut `ERROR` plutôt que sous forme de rejet.

```typescript
const result = await NativeUpdate.sync();

if (result.status === 'UPDATE_AVAILABLE') {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

### `getLatest()`

```typescript
getLatest(): Promise<LatestVersion>
```

Interroge le serveur sur le dernier bundle du canal configuré et renvoie ses métadonnées, **sans téléchargement**.

**Résultat** — [`LatestVersion`](./types.md#latestversion), avec `available`, `version`, `url`, `mandatory`, `notes`, `size`, `checksum`, `signature`, `signatureAlgorithm` et, éventuellement, les données `delta`.

```typescript
const latest = await NativeUpdate.getLatest();
if (latest.available) {
  // Afficher une nouvelle version disponible, puis télécharger si souhaité.
}
```

### `checkForUpdate()`

```typescript
checkForUpdate(): Promise<CheckForUpdateResult>
```

Enveloppe pratique de `getLatest()` qui renvoie aussi la version **actuelle** sur l’appareil. Vous pouvez ainsi afficher « 1.0.3 → 1.0.5 » sans deux appels.

**Résultat** — [`CheckForUpdateResult`](./types.md#checkforupdateresult).

```typescript
const check = await NativeUpdate.checkForUpdate();
if (check.available) {
  console.log(`${check.currentVersion} → ${check.latestVersion}`);
}
```

---

## Télécharger

### `download(options)`

```typescript
download(options: DownloadOptions): Promise<BundleInfo>
```

Téléchargement de bas niveau avec contrôle complet. Fournissez l’URL, la version, la somme de contrôle et, si nécessaire, la signature. Le plugin les vérifie puis stocke le bundle à l’état `READY`. Cette méthode convient à une source externe de bundles (CDN ou protocole personnalisé), sans passer par `getLatest()`.

| Paramètre | Type | Obligatoire | Description |
|---|---|---|---|
| `options.url` | `string` | oui | URL HTTPS du bundle. |
| `options.version` | `string` | oui | Version sémantique identifiant le bundle. |
| `options.checksum` | `string` | oui | Empreinte hexadécimale calculée avec `checksumAlgorithm`. |
| `options.signature` | `string` | si `requireSignature: true` | Signature Base64 des octets signés du bundle. |
| `options.signatureAlgorithm` | `'RSA-SHA256'` | non | Algorithme explicite ; aucune autre valeur n’est acceptée. |
| `options.delta` | `DeltaUpdateInfo` | non | Métadonnées du correctif vérifié ; en cas d’échec, retour automatique à `options.url`. |
| `options.maxRetries` | `number` | non | Nombre de tentatives pour ce téléchargement. |
| `options.timeout` | `number` | non | Délai maximal en millisecondes. |

**Résultat** — [`BundleInfo`](./types.md#bundleinfo) du bundle téléchargé.

**Erreurs** — `NETWORK_ERROR`, `DOWNLOAD_ERROR`, `CHECKSUM_ERROR`, `SIGNATURE_ERROR`, `STORAGE_ERROR`, `SIZE_LIMIT_EXCEEDED`, `INSECURE_URL`.

### `downloadUpdate(options?)`

```typescript
downloadUpdate(options?: DownloadUpdateOptions): Promise<BundleInfo>
```

Téléchargement de haut niveau. Sans argument, la méthode demande la dernière version du canal configuré et la télécharge. Avec des arguments, elle télécharge la version, l’URL et la somme de contrôle indiquées.

| Paramètre | Type | Description |
|---|---|---|
| `options.version` | `string` | Version souhaitée ; « latest » par défaut. |
| `options.url` | `string` | URL de remplacement, rarement nécessaire. |
| `options.checksum` | `string` | Obligatoire si `url` est remplacée. |
| `options.signature` | `string` | Obligatoire si `requireSignature: true`. |
| `options.onProgress` | `(event: DownloadProgressEvent) => void` | Rappel de progression propre à cet appel, équivalent à un écouteur `downloadProgress` limité à ce téléchargement. |

**Résultat** — [`BundleInfo`](./types.md#bundleinfo).

```typescript
const bundle = await NativeUpdate.downloadUpdate({
  onProgress: ({ percent }) => setDownloadPercent(percent),
});
```

### `cancelDownload(bundleId)`

```typescript
cancelDownload(bundleId: string): Promise<void>
```

Annule le téléchargement actif désigné par `bundleId`. Le bundle passe à l’état `FAILED` et les octets partiels sont supprimés.

### `cancelAllDownloads()`

```typescript
cancelAllDownloads(): Promise<void>
```

Annule tous les téléchargements actifs, par exemple lors de la reprise de l’application si vous ne voulez pas continuer sur un réseau facturé au volume.

### `isDownloading(bundleId)`

```typescript
isDownloading(bundleId: string): Promise<boolean>
```

Renvoie `true` si ce bundle est en cours de téléchargement, sans requête réseau.

### `getActiveDownloadCount()`

```typescript
getActiveDownloadCount(): Promise<number>
```

Renvoie le nombre de téléchargements actifs, utile pour éviter d’en lancer un nouveau avant la fin du précédent.

---

## Appliquer et revenir en arrière

### `set(bundle)`

```typescript
set(bundle: SetBundleOptions): Promise<void>
// SetBundleOptions = BundleInfo & { applyOn?: 'now' | 'next-start' }
```

Choisit un bundle téléchargé et vérifié pour l’application.

- `applyOn: 'now'` (par défaut) bascule immédiatement la WebView vers ce bundle et recharge l’activité en cours.
- `applyOn: 'next-start'` (depuis 4.4.5) le prépare sans toucher à la session en cours. Il se charge au prochain démarrage à froid, puis `notifyAppReady()` confirme ce démarrage. Deux démarrages non confirmés provoquent un retour en arrière.

```typescript
const bundle = await NativeUpdate.downloadUpdate();
await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
```

Ce comportement est confirmé sur Android. Sur iOS, `next-start` laisse la session en cours intacte ; le chargement du bundle au démarrage à froid attend encore une vérification sur appareil.

### `reload()`

```typescript
reload(): Promise<void>
```

Recharge la WebView. Après `set()` ou `applyUpdate()`, ce rechargement affiche le nouveau bundle.

### `applyUpdate(bundleId?)`

```typescript
applyUpdate(bundleId?: string): Promise<void>
```

Applique le dernier bundle à l’état `READY` si aucun argument n’est donné, ou celui désigné par `bundleId`. Appelle en interne `set()` puis `reload()` selon la stratégie active.

```typescript
await NativeUpdate.applyUpdate(); // redémarrer avec le dernier bundle READY
```

### `reset()`

```typescript
reset(): Promise<void>
```

Revient au bundle livré dans le binaire App Store ou Play Store. Cette méthode peut servir après un bundle défectueux ; en production, le retour en arrière est normalement déclenché automatiquement lorsque `notifyAppReady()` n’est pas appelé sur le nouveau bundle.

### `notifyAppReady()`

```typescript
notifyAppReady(): Promise<void>
```

**Méthode essentielle.** Appelez-la après le premier affichage utile de l’application, lorsque le routeur est prêt et que l’écran de lancement a disparu. Elle confirme que le bundle a démarré. Deux démarrages à froid non confirmés peuvent rétablir le bundle vérifié précédent.

L’appel est idempotent ; il peut être effectué à chaque lancement.

```typescript
useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

---

## Inspecter

### `current()`

```typescript
current(): Promise<BundleInfo>
```

Renvoie les [informations du bundle](./types.md#bundleinfo) actuellement actif. Le bundle intégré au binaire a `bundleId: 'default'` et une `version` correspondant à sa version Web intégrée.

### `list()`

```typescript
list(): Promise<BundleInfo[]>
```

Renvoie tous les bundles stockés sur l’appareil : actifs, prêts, en cours de téléchargement ou échoués. Utile pour le nettoyage ou un écran de diagnostic.

---

## Configurer

### `setChannel(channel)` {#setchannel}

```typescript
setChannel(channel: string): Promise<void>
```

Change durablement le canal utilisé par `sync()` et `getLatest()`. Valeurs courantes : `production`, `staging`, `beta`. Le prochain `sync()` utilisera le nouveau canal.

```typescript
await NativeUpdate.setChannel('beta');  // l’utilisateur choisit la bêta
```

### `setUpdateUrl(url)` {#setupdateurl}

```typescript
setUpdateUrl(url: string): Promise<void>
```

Méthode obsolète sans effet, conservée pour compatibilité du code source. L’origine des mises à jour est verrouillée après l’initialisation afin qu’une WebView compromise ne puisse pas rediriger les téléchargements. Appelez `reset()`, puis `initialize()` avec le nouveau `serverUrl` HTTPS.

---

## Entretien

### `validateUpdate(options)`

```typescript
validateUpdate(options: ValidateOptions): Promise<ValidationResult>
```

Relance la vérification d’un bundle stocké, par exemple pour détecter une modification sur disque entre téléchargement et application, surtout sur un appareil débridé ou rooté.

| Paramètre | Type | Description |
|---|---|---|
| `options.bundlePath` | `string` | Chemin du bundle à vérifier. |
| `options.checksum` | `string` | Somme de contrôle attendue. |
| `options.signature` | `string` | Signature facultative. |
| `options.maxSize` | `number` | Taille maximale facultative. |

**Résultat** — [`ValidationResult`](./types.md#validationresult), avec le résultat de chaque contrôle (`checksumValid`, `signatureValid`, `sizeValid`, `versionValid`).

### `delete(options)`

```typescript
delete(options: DeleteOptions): Promise<void>
```

Supprime des bundles stockés afin de libérer de l’espace.

| Paramètre | Type | Description |
|---|---|---|
| `options.bundleId` | `string` | Bundle précis à supprimer. |
| `options.keepVersions` | `number` | Nombre de versions récentes à conserver. |
| `options.olderThan` | `number` | Supprimer les bundles antérieurs à cette heure Unix en millisecondes. |

```typescript
// Conserver les trois bundles les plus récents :
await NativeUpdate.delete({ keepVersions: 3 });
```

---

## Codes d’erreur courants

Ces codes viennent de `UpdateErrorCode`. La liste complète figure dans [Énumérations](./enums.md#updateerrorcode).

| Code | Situation | Que faire |
|---|---|---|
| `NETWORK_ERROR` | `serverUrl` inaccessible, pas de connexion ou portail captif | Réessayer avec attente progressive ; continuer sans mise à jour. |
| `SERVER_ERROR` | Réponse 5xx du serveur | Réessayer ; signaler un échec persistant. |
| `TIMEOUT_ERROR` | Délai de téléchargement dépassé | Examiner le serveur et le réseau ; augmenter `timeout` si un gros bundle légitime en a besoin. |
| `CHECKSUM_ERROR` / `VERIFICATION_ERROR` | Somme de contrôle différente | Signer et envoyer de nouveau le bundle avec la CLI ; signaler l’incident. |
| `SIGNATURE_ERROR` | La clé publique ne valide pas la signature | Vérifier que la clé publique de la [configuration](./config.md) correspond à la clé privée utilisée par `bundle sign`. |
| `INSECURE_URL` | URL HTTP de bundle ou de correctif | Utiliser HTTPS. |
| `SIZE_LIMIT_EXCEEDED` | Bundle plus grand que `maxBundleSize` ou que la limite de la plateforme | Réduire le bundle ; la v5 utilise un correctif vérifié plus petit lorsqu’il existe. |
| `STORAGE_ERROR` | Écriture impossible : espace ou autorisations | Libérer de l’espace avec `delete()` et signaler le manque de stockage. |

---

<div className="nu-author-card">
Référence des méthodes de l’équipe Native Update. Signatures vérifiées dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>.
</div>
