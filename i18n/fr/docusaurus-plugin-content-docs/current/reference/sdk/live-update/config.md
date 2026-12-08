---
sidebar_position: 6
title: Live Update — configuration
description: "Référence champ par champ de LiveUpdateConfig : types, valeurs par défaut et réglages conseillés en production."
keywords: [LiveUpdateConfig, configuration native-update, options native-update, canal native-update, native-update publicKey]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — configuration

`LiveUpdateConfig` est la partie Live Update de `UpdateConfig`, acceptée par `NativeUpdate.configure({ liveUpdate: ... })` avant l’initialisation. `NativeUpdate.initialize()` accepte plutôt les champs à plat de `PluginInitConfig`. Un parcours hébergé en production a besoin de l’identifiant d’application, de l’URL HTTPS du serveur, d’une clé API d’application et de la clé publique de signature.

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

---

## Type complet

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // depuis la v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

---

## Champs

### `appId`

| | |
|---|---|
| Type | `string` |
| Obligatoire | **oui** |
| Valeur par défaut | — |

UUID attribué à l’application par le backend Native Update. Il identifie l’application dont l’appareil peut télécharger les bundles. Il est distinct de l’identifiant natif dans `capacitor.config.ts`.

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

### `serverUrl`

| | |
|---|---|
| Type | `string` |
| Obligatoire | **oui pour Live Update** |
| Valeur par défaut | — |

Origine HTTPS du serveur de mises à jour. **HTTP est refusé** au démarrage, même en développement. Le slash final est facultatif. Le plugin ajoute lui-même `/v1/updates/check` ; pour le backend hébergé :

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

### `apiKey`

| | |
|---|---|
| Type | `string` |
| Obligatoire | **oui pour le backend hébergé** ; sans elle, les contrôles sont ignorés ou refusés |
| Depuis | v3.1.3 ; auparavant, seul `initialize({ apiKey })` l’acceptait |
| Valeur par défaut | — |

Clé API d’application envoyée dans l’en-tête `X-API-Key` de chaque contrôle, sur le Web et en natif depuis la v3.1.3. Créez, copiez, renouvelez ou supprimez les clés dans **Apps → votre application → API Keys**. Trois clés actives au maximum par application ; les opérations sont limitées en fréquence.

```typescript
apiKey: 'nu_app_…'
```

### `channel`

| | |
|---|---|
| Type | `string` |
| Obligatoire | non |
| Valeur par défaut | `'production'` par convention du serveur ; le SDK n’impose pas une liste |

Canal de publication suivi par l’appareil. Valeurs courantes : `production`, `staging`, `beta`, `dev`. [`setChannel()`](./methods.md#setchannel) permet de le modifier pendant l’exécution.

### `autoUpdate`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Conservé pour compatibilité. Sur Android et iOS, `sync()` vérifie seulement la disponibilité, quelle que soit cette valeur. Pour installer, appelez explicitement [`checkForUpdate()`](./methods.md#checkforupdate), [`downloadUpdate()`](./methods.md#downloadupdateoptions), puis [`applyUpdate()`](./methods.md#applyupdatebundleid). Laissez `false` et choisissez quand télécharger.

### `updateStrategy`

| | |
|---|---|
| Type | [`UpdateStrategy`](./enums.md#updatestrategy) |
| Obligatoire | non |
| Valeur par défaut | `'background'` |

Réglage de compatibilité. Le `sync()` natif actuel vérifie la disponibilité sans appliquer de bundle selon cette valeur. Décidez du téléchargement et appelez `applyUpdate()` dans le parcours au premier plan.

### `publicKey`

| | |
|---|---|
| Type | `string` (encodage PEM) |
| Obligatoire | si `requireSignature: true` |
| Valeur par défaut | — |

Clé publique RSA en PEM, créée avec `npx native-update keys generate` (2 048 ou 4 096 bits). Placez uniquement la partie **publique** dans l’application ; la partie **privée** reste dans votre environnement de signature et ne doit jamais être livrée dans le binaire.

### `requireSignature`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `true` |

Chaque bundle téléchargé doit porter une signature RSA-SHA256 valide pour `publicKey`. Pour désactiver cette exigence en développement, il faut aussi `allowUnsignedDevelopmentUpdates: true`. Les binaires natifs de production ignorent cette dérogation et exigent toujours une signature.

### `checksumAlgorithm`

| | |
|---|---|
| Type | [`ChecksumAlgorithm`](./enums.md#checksumalgorithm) |
| Obligatoire | non |
| Valeur par défaut | `'SHA-256'` |

Algorithme de contrôle de l’intégrité des bundles. Il doit correspondre à celui des métadonnées. La signature RSA-SHA256 est un contrôle distinct portant sur les octets bruts du ZIP.

### `checkInterval`

| | |
|---|---|
| Type | `number` (millisecondes) |
| Obligatoire | non |
| Valeur par défaut | `86400000` (24 h dans la configuration partagée ; aucun contrôle natif programmé par Live Update) |

Option de compatibilité, en millisecondes. Elle ne programme ni téléchargement Live Update ni contrôle de service worker. Appelez `checkForUpdate()` au démarrage ou à la reprise. L’[API Background Update](/reference/sdk/background-update/overview) possède son propre planificateur.

### `allowEmulator`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Avec `false`, les appels `sync()` sur émulateur ou simulateur échouent avec `PLATFORM_NOT_SUPPORTED`. Utilisez `true` pour les essais QA et CI sur émulateur ; gardez `false` dans les binaires de production.

### `mandatoryInstallMode`

| | |
|---|---|
| Type | [`InstallMode`](./enums.md#updatemode) |
| Obligatoire | non |
| Valeur par défaut | `'immediate'` |

Conservé pour compatibilité. Le `sync()` natif actuel ne force pas un rechargement et n’applique pas les mises à jour obligatoires. L’application doit imposer son propre parcours et appliquer explicitement le bundle téléchargé.

### `optionalInstallMode`

| | |
|---|---|
| Type | [`InstallMode`](./enums.md#updatemode) |
| Obligatoire | non |
| Valeur par défaut | `'on_next_restart'` |

Conservé pour compatibilité. Le `sync()` natif actuel ne prépare ni n’applique les mises à jour facultatives. Choisissez dans l’application quand télécharger et appliquer.

### `maxBundleSize`

| | |
|---|---|
| Type | `number` (octets) |
| Obligatoire | non |
| Valeur par défaut | 100 Mo |

Limite stricte de taille téléchargée. Un bundle plus grand est refusé avant installation.

### `maxUncompressedBundleSize`

| | |
|---|---|
| Type | `number` (octets) |
| Obligatoire | non |
| Valeur par défaut | 500 Mo |

Limite la taille totale extraite du ZIP, indépendamment de `maxBundleSize`, et protège contre les archives très compressées.

### `enableDeltaUpdates`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `true` |

Utilise les correctifs `NUDELTA/1` vérifiés lorsque le backend en propose un pour le bundle actuel. Un écart ou un échec de correctif déclenche le repli automatique vers le ZIP complet signé.

### `allowUnsignedDevelopmentUpdates`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | seulement si `requireSignature: false` |
| Valeur par défaut | `false` |

Dérogation réservée au développement. Les binaires natifs de production l’ignorent. Ne l’activez jamais en production.

### `allowedHosts`

| | |
|---|---|
| Type | `string[]` |
| Obligatoire | non |
| Valeur par défaut | `[]` (tout hôte HTTPS accepté) |

Liste des hôtes autorisés pour télécharger bundles et correctifs. Si elle n’est pas vide, une URL dont l’hôte n’y figure pas est refusée avec `INSECURE_URL`. `setUpdateUrl()` est obsolète et sans effet ; pour modifier la configuration verrouillée, appelez `reset()`, puis `initialize()`.

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

---

## Configuration conseillée en production

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## Configuration conseillée en développement

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning Développement uniquement
Le mode sans signature est réservé aux essais explicites et ignoré par les binaires natifs de production. Les URL Live Update doivent rester en HTTPS pendant le développement : utilisez un point de terminaison TLS local de confiance ou un tunnel.
:::

---

<div className="nu-author-card">
Référence de configuration vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>5 août 2026</strong>. Documentation de l’équipe Native Update.
</div>
