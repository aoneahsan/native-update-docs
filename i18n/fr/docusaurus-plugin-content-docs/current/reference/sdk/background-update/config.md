---
sidebar_position: 3
title: Background Update — configuration
description: "Référence champ par champ de BackgroundUpdateConfig et NotificationPreferences pour les contrôles programmés et les notifications."
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — configuration

`BackgroundUpdateConfig` est transmis à [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates). `NotificationPreferences` règle les notifications lorsqu’un contrôle en arrière-plan trouve une mise à jour.

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### Type complet

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### Champs

#### `enabled`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | **oui** |
| Valeur par défaut | — |

Interrupteur principal. Utilisez `false` pour enregistrer la configuration sans activer la tâche, par exemple pour déployer progressivement les contrôles en arrière-plan auprès d’une partie des utilisateurs.

#### `checkInterval`

| | |
|---|---|
| Type | `number` (millisecondes) |
| Obligatoire | **oui** |
| Valeur par défaut | — |

Intervalle souhaité entre deux contrôles. Sur les deux plateformes, le système choisit la cadence réelle.

| Usage | Intervalle |
|---|---|
| Contrôles plus fréquents | `3_600_000` (1 h) |
| La plupart des applications | `21_600_000` (6 h) |
| Contrôles moins fréquents | `86_400_000` (24 h) |

Sur Android, WorkManager relève silencieusement tout intervalle inférieur à 15 minutes ; iOS peut allonger n’importe quel intervalle.

#### `updateTypes`

| | |
|---|---|
| Type | [`BackgroundUpdateType[]`](#backgroundupdatetype) |
| Obligatoire | **oui** |
| Valeur par défaut | — |

Fonctionnalités à contrôler en arrière-plan. Le tableau doit contenir au moins une entrée.

#### `autoInstall`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Ce champ existe dans le type, mais les workers Android et iOS actuels ne font que rechercher les mises à jour. Même avec `true`, ils ne téléchargent ni ne préparent un bundle Live Update. Après réception du résultat, l’application doit télécharger et appliquer le bundle au premier plan.

Les mises à jour du store ne sont **jamais** installées automatiquement par ce réglage : Google Play demande une interface au premier plan.

#### `notificationPreferences`

| | |
|---|---|
| Type | [`NotificationPreferences`](#notificationpreferences) |
| Obligatoire | non |
| Valeur par défaut | `undefined` (aucune notification) |

Si ce champ est défini, le SDK peut afficher une notification système lorsqu’une mise à jour est trouvée. Le contrôle en arrière-plan ne télécharge ni n’installe la mise à jour. Voir les [champs ci-dessous](#notificationpreferences).

#### `respectBatteryOptimization`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `true` |

Sur Android uniquement, `true` active la contrainte WorkManager `requiresBatteryNotLow` ; `false` la retire. WorkManager conserve la maîtrise de l’exécution. Cette API ne demande pas d’exemption aux optimisations de batterie.

#### `allowMeteredConnection`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Ce champ existe dans le type, mais le worker Android actuel choisit sa contrainte réseau selon `requireWifi` ; `allowMeteredConnection` ne la remplace pas. Avec `requireWifi: true`, les contrôles demandent une connexion non facturée au volume. Avec `false`, ils peuvent utiliser le réseau mobile. Le worker ne télécharge pas les bundles.

#### `minimumBatteryLevel`

| | |
|---|---|
| Type | `number` (0–100) |
| Obligatoire | non |
| Valeur par défaut | `20` dans la configuration native |

La configuration native accepte cette valeur, mais les workers actuels ne comparent pas le niveau de batterie à ce seuil. Sur Android, `respectBatteryOptimization: true` utilise plutôt la contrainte `requiresBatteryNotLow`.

#### `requireWifi`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Valeur par défaut | `false` |

Sur Android, impose une connexion non facturée au volume pour le contrôle : `true` correspond à `NetworkType.UNMETERED`, `false` à `NetworkType.CONNECTED`. Le planificateur iOS actuel n’applique pas ce réglage. La contrainte porte sur le contrôle de disponibilité, pas sur un téléchargement de bundle.

#### `maxRetries`

| | |
|---|---|
| Type | `number` |
| Obligatoire | non |
| Valeur par défaut | `3` |

Accepté par le type, mais non utilisé par les planificateurs natifs actuels. WorkManager applique sa propre politique fixe de relance exponentielle ; iOS reprogramme selon BGTaskScheduler.

#### `retryDelay`

| | |
|---|---|
| Type | `number` (millisecondes) |
| Obligatoire | non |
| Valeur par défaut | `5_000` (5 s) dans la configuration native |

Accepté par le type, mais non utilisé par les planificateurs natifs actuels. Le modifier ne change ni les relances WorkManager ni la programmation BGTaskScheduler.

#### `taskIdentifier`

| | |
|---|---|
| Type | `string` |
| Obligatoire | non |
| Valeur par défaut | iOS utilise `com.aoneahsan.nativeupdate.background` ; Android utilise son nom de tâche fixe |

Ce champ est accepté, mais ne choisit pas le nom de tâche native dans le SDK actuel. Sur iOS, ajoutez l’identifiant fixe `com.aoneahsan.nativeupdate.background` à `BGTaskSchedulerPermittedIdentifiers` dans l’`Info.plist` de l’application hôte.

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| Membre | Valeur transmise | Comportement |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | La tâche appelle uniquement `getAppUpdateInfo()`. |
| `LIVE_UPDATE` | `'live_update'` | Elle vérifie la disponibilité d’une Live Update. |
| `BOTH` | `'both'` | Elle effectue les deux contrôles : mise à jour de l’application, puis Live Update. |

Passez un tableau. `[BackgroundUpdateType.BOTH]` est l’équivalent de `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]`.

---

## `NotificationPreferences` {#notificationpreferences}

Configure la notification système produite après un contrôle. Passez cet objet dans `BackgroundUpdateConfig.notificationPreferences` ou modifiez-le ensuite avec [`setNotificationPreferences()`](./methods.md#setnotificationpreferences).

### Type complet

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

### Champs

| Champ | Type | Défaut | Description |
|---|---|---|---|
| `title` | `string` | `'Update available'` | Titre. Localisez-le dans votre propre système de traduction. |
| `description` | `string` | `'A new version is ready.'` | Corps de la notification. |
| `iconName` | `string` | Valeur de la plateforme | Android : nom d’une ressource graphique, comme `'ic_notification'`. iOS utilise l’icône de l’application. |
| `soundEnabled` | `boolean` | `false` | Active le son. Désactivé par défaut pour éviter d’interrompre inutilement les médias. |
| `vibrationEnabled` | `boolean` | `false` | Android : active la vibration. |
| `showActions` | `boolean` | `true` | Affiche les actions « Mettre à jour », « Plus tard » et « Ignorer ». |
| `actionLabels` | `object` | Libellés anglais | Remplace les libellés des actions. Fournissez les trois pour une traduction complète. |
| `channelId` | `string` | `'native-update'` | Identifiant du canal Android, créé à la première notification. |
| `channelName` | `string` | `'App updates'` | Nom du canal Android affiché dans les réglages système. |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Importance du canal Android ; iOS suit les réglages du système. |

---

## `NotificationPriority` {#notificationpriority}

| Membre | Valeur transmise | Importance Android | Comportement |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | Silencieuse, sans badge et masquée sur l’écran verrouillé. |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | Silencieuse, badge dans le volet, sans apparition prioritaire. |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | Son standard et brève apparition prioritaire. |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | Apparition prioritaire, son et vibration. |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` (plafond) | Comme `HIGH` sur Android ; `IMPORTANCE_MAX` a disparu depuis Android 8. |

iOS n’expose pas de priorité par canal ; les notifications suivent les réglages généraux choisis par l’utilisateur.

---

## Configuration conseillée en production

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // objectif de 6 h en millisecondes
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // les workers ne font que vérifier
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'YourApp update available',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
Référence de configuration vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>11 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
