---
sidebar_position: 2
title: Cœur — configuration (PluginInitConfig)
description: "Référence champ par champ de PluginInitConfig, l’objet transmis à NativeUpdate.initialize() au démarrage."
keywords: [PluginInitConfig, NativeUpdate.initialize, configuration native-update, configuration Capacitor, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Cœur — configuration (`PluginInitConfig`)

`PluginInitConfig` est l’objet de configuration à plat passé à [`NativeUpdate.initialize()`](./lifecycle.md#initialize). Ses champs couvrent le serveur, la sécurité, Live Update, les mises à jour de l’application et les avis. Les champs TypeScript sont facultatifs, mais un parcours hébergé fonctionnel exige `appId`, `serverUrl`, `apiKey` et une clé publique de signature `publicKey`.

```typescript
import type { PluginInitConfig } from 'native-update';
```

Les configurations propres à chaque fonctionnalité (`LiveUpdateConfig`, `AppUpdateConfig`, `AppReviewConfig`, `BackgroundUpdateConfig`, `SecurityConfig`) ont leurs pages de référence. `initialize()` accepte les champs à plat ; `configure()` peut convertir un `UpdateConfig` distinct avant l’initialisation.

Depuis la version 5.0.1, sur Android, le plugin lit aussi `plugins.NativeUpdate` dans `capacitor.config.ts`. Un bloc natif complet initialise le plugin avant l’exécution du JavaScript. Les valeurs transmises à `initialize()` prennent le dessus champ par champ. Ce bloc est intégré à l’application : limitez la clé API à son package Android et à son certificat de signature dans le tableau de bord. Sur le web, transmettez la configuration à `initialize()`.

---

## Serveur et connexion

### `appId`

| | |
|---|---|
| Type | `string` |
| Obligatoire | **oui** |
| Valeur par défaut | — |

UUID attribué par le backend Native Update à cette application. Il délimite les bundles que l’appareil peut télécharger. Il est distinct de l’identifiant du paquet natif dans `capacitor.config.ts`.

### `serverUrl`

| | |
|---|---|
| Type | `string` |
| Obligatoire | oui en production |
| Valeur par défaut | — |

Origine HTTPS du serveur de mises à jour. HTTP est refusé au démarrage.

### `baseUrl`

| | |
|---|---|
| Type | `string` |
| Obligatoire | non |
| Valeur par défaut | reprend `serverUrl` |

Ancien alias de l’URL du serveur. Utilisez `serverUrl` avec le SDK actuel. Les URL de téléchargement viennent de la réponse du serveur et sont vérifiées contre `allowedHosts` si cette liste est configurée.

### `apiKey`

| | |
|---|---|
| Type | `string` |
| Obligatoire | oui pour le service hébergé, ou pour un serveur personnel qui impose des clés |
| Valeur par défaut | — |

Clé API liée à l’application, émise par le tableau de bord Native Update ou par votre propre serveur. Elle est envoyée dans l’en-tête `X-API-Key` de chaque requête backend.

:::warning Clé non conservée séparément
Le plugin ne garde **pas** la clé API dans ses propres préférences. Fournissez-la à chaque démarrage web, ou placez-la dans le bloc `plugins.NativeUpdate` de la configuration Capacitor Android. C’est un identifiant côté client : appliquez les restrictions de l’application dans le tableau de bord.
:::

### `allowedHosts`

| | |
|---|---|
| Type | `string[]` |
| Obligatoire | non |
| Valeur par défaut | `[]` (tous les hôtes HTTPS acceptés) |

Liste des hôtes autorisés pour les bundles et correctifs delta. Si elle n’est pas vide, chaque URL de téléchargement est contrôlée ; un hôte absent provoque `INSECURE_URL`. La configuration du serveur est verrouillée après l’initialisation, et `setUpdateUrl()` est obsolète et sans effet.

---

## Comportement de Live Update

Ces champs à plat configurent Live Update dans `initialize()`. La forme [`LiveUpdateConfig`](../live-update/config.md) distincte peut être passée à `configure({ liveUpdate: ... })` avant l’initialisation.

### `channel`

| | |
|---|---|
| Type | `string` |
| Obligatoire | non |
| Valeur par défaut | `'production'` par convention côté serveur |

Canal de publication suivi par l’appareil.

### `autoCheck`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Option de compatibilité. Le `sync()` natif ne programme pas de contrôles répétés. Appelez `checkForUpdate()` au démarrage ou à la reprise pour obtenir un résultat au premier plan.

### `autoUpdate`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Ancienne option conservée dans le type. Sur Android et iOS, `sync()` renvoie le résultat d’un contrôle sans télécharger. Utilisez `downloadUpdate()` et `applyUpdate()` pour installer sur toutes les plateformes.

### `updateStrategy`

| | |
|---|---|
| Type | `UpdateStrategy` |
| Obligatoire | non |
| Valeur par défaut | `'background'` |

Option de compatibilité. Le `sync()` natif vérifie seulement la disponibilité ; l’application télécharge et applique explicitement le bundle choisi.

### `requireSignature`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `true` |

Les mises à jour signées sont la règle. Pour les désactiver en développement, il faut aussi `allowUnsignedDevelopmentUpdates: true`. Les binaires natifs de production ignorent cette dérogation. Voir [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature).

### `checksumAlgorithm`

| | |
|---|---|
| Type | `ChecksumAlgorithm` |
| Obligatoire | non |
| Valeur par défaut | `'SHA-256'` |

Voir [`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm).

### `publicKey`

| | |
|---|---|
| Type | `string` (PEM) |
| Obligatoire | si `requireSignature: true` |
| Valeur par défaut | — |

Clé publique utilisée pour vérifier les signatures des bundles.

### `checkInterval`

| | |
|---|---|
| Type | `number` (**millisecondes**) |
| Obligatoire | non |
| Valeur par défaut | `86400000` (24 h dans la configuration partagée) |

:::warning Programmation des contrôles
`PluginInitConfig.checkInterval` et `LiveUpdateConfig.checkInterval` sont exprimés en millisecondes, mais aucun des deux ne programme de contrôle Live Update natif. `BackgroundUpdateConfig.checkInterval` appartient à un planificateur distinct. Appelez `checkForUpdate()` au démarrage ou à la reprise pour un contrôle prévisible au premier plan.
:::

---

## Réglages de téléchargement

### `maxBundleSize`

| | |
|---|---|
| Type | `number` (octets) |
| Obligatoire | non |
| Valeur par défaut | `100 * 1024 * 1024` (100 Mo) |

Limite stricte de taille du bundle. Au-delà, `SIZE_LIMIT_EXCEEDED` est renvoyé, quelles que soient les limites de la plateforme.

### `maxUncompressedBundleSize`

| | |
|---|---|
| Type | `number` (octets) |
| Obligatoire | non |
| Valeur par défaut | `500 * 1024 * 1024` (500 Mo) |

Limite la taille totale extraite du ZIP pour empêcher l’expansion d’archives très compressées.

### `enableDeltaUpdates`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `true` |

Accepte les correctifs `NUDELTA/1` vérifiés, avec repli automatique vers le bundle complet signé.

### `downloadTimeout`

| | |
|---|---|
| Type | `number` (millisecondes) |
| Obligatoire | non |
| Valeur par défaut | `30_000` (30 s) |

Délai maximal pour chaque requête de téléchargement.

### `retryAttempts`

| | |
|---|---|
| Type | `number` |
| Obligatoire | non |
| Valeur par défaut | `3` |

Nombre de nouvelles tentatives après un échec de téléchargement.

### `retryDelay`

| | |
|---|---|
| Type | `number` (millisecondes) |
| Obligatoire | non |
| Valeur par défaut | `1_000` (1 s) |

Délai entre les tentatives.

### `cacheExpiration`

| | |
|---|---|
| Type | `number` (millisecondes) |
| Obligatoire | non |
| Valeur par défaut | `86_400_000` (24 h) |

Durée de conservation des bundles téléchargés mais non appliqués avant leur nettoyage.

---

## Sécurité et validation

### `enableSignatureValidation`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `true` |

Ancien interrupteur général de la validation des signatures. Préférez `requireSignature` ci-dessus ; ce champ demeure pour compatibilité.

### `security`

| | |
|---|---|
| Type | [`SecurityConfig`](../security/overview.md) |
| Obligatoire | non |
| Valeur par défaut | `{ enforceHttps: true, validateInputs: true }` |

Configuration de sécurité imbriquée. Voir [Sécurité — vue d’ensemble](../security/overview.md).

---

## Injection du système de fichiers et des préférences

### `filesystem`

| | |
|---|---|
| Type | `typeof Filesystem` de `@capacitor/filesystem` |
| Obligatoire | non ; détecté automatiquement |
| Valeur par défaut | importé à la demande |

Permet d’injecter une implémentation de `@capacitor/filesystem`, notamment un faux système de fichiers dans les tests. La plupart des applications laissent ce champ indéfini.

### `preferences`

| | |
|---|---|
| Type | `typeof Preferences` de `@capacitor/preferences` |
| Obligatoire | non ; détecté automatiquement |
| Valeur par défaut | importé à la demande |

Équivalent de `filesystem` pour `@capacitor/preferences`, utilisé pour conserver l’état du plugin.

---

## Mise à jour native et avis

### `appStoreId`

| | |
|---|---|
| Type | `string` |
| Obligatoire | oui pour App Update et App Review sur iOS |
| Valeur par défaut | — |

Identifiant numérique du binaire sur l’App Store. Voir [`AppUpdateConfig.appStoreId`](../app-update/config.md).

### `packageName`

| | |
|---|---|
| Type | `string` |
| Obligatoire | oui pour les parcours Android liés au Play Store |
| Valeur par défaut | aucune valeur utilisable déductible de l’UUID `appId` ; définissez-la explicitement |

Nom du paquet Android au format Java, distinct de l’UUID `appId`. Voir [`AppUpdateConfig.packageName`](../app-update/config.md).

### `webReviewUrl`

| | |
|---|---|
| Type | `string` |
| Obligatoire | conseillé pour couvrir plusieurs plateformes |
| Valeur par défaut | — |

URL d’avis de repli pour les plateformes dépourvues d’API native d’avis intégré. Voir [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl).

---

## Journalisation

### `enableLogging`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Avec `true`, le SDK émet des diagnostics structurés dans le journal configuré. Associez cette option à `SecurityConfig.logSecurityEvents` pour les événements de sécurité.

```typescript
enableLogging: import.meta.env.DEV
```

---

## Configuration conseillée en production

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identité
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Serveur
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live Update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Téléchargement
  maxBundleSize: 50 * 1024 * 1024,                   // 50 Mo
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 jours

  // Sécurité
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Chaque valeur : sha256/<empreinte SPKI en Base64>
      }],
    },
    logSecurityEvents: true,
  },

  // Avis : URL de repli
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Journalisation
  enableLogging: false,
});
```

---

<div className="nu-author-card">
Référence de configuration vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>3 décembre 2026</strong>. Documentation de l’équipe Native Update.
</div>
