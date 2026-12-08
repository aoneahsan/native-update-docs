---
sidebar_position: 2
title: Background Update — méthodes
description: "Référence des huit méthodes de Background Update dans native-update : activation, état, programmation, vérification et autorisations de notification."
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, méthodes native-update]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — méthodes

Toutes les méthodes publiques de l’interface Background Update. Leurs signatures proviennent de `src/definitions.ts` dans le dépôt du plugin.

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';
import type {
  BackgroundUpdateConfig,
  BackgroundUpdateStatus,
  BackgroundCheckResult,
  NotificationPreferences,
  NotificationPermissionStatus,
} from 'native-update';
```

Chaque méthode renvoie `Promise<T>`. Gérez les rejets et examinez leur forme avant de lire un code d’erreur : les rejets du pont natif et les erreurs Web peuvent différer. Voir [Sécurité — codes d’erreur](../security/error-codes.md).

---

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

Enregistre une tâche auprès du planificateur du système. La configuration persiste ; il n’est pas nécessaire de réactiver la tâche à chaque lancement. Un second appel avec les mêmes paramètres ne change rien ; avec des paramètres différents, il remplace la programmation.

**Paramètres** — tous les champs de [`BackgroundUpdateConfig`](./config.md).

La plateforme native peut refuser une configuration incorrecte. Les tâches périodiques de WorkManager ne s’exécutent pas à heure exacte et imposent un intervalle minimal ; cette API ne demande pas `SCHEDULE_EXACT_ALARM` pour de courts intervalles souhaités.

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip Identifiant de tâche iOS
Le plugin iOS actuel enregistre `com.aoneahsan.nativeupdate.background`. Ajoutez cet identifiant fixe à `BGTaskSchedulerPermittedIdentifiers` dans l’application hôte ; le champ `taskIdentifier` ne le remplace pas.
:::

---

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

Annule la tâche enregistrée. Pour reprendre, appelez `enableBackgroundUpdates(config)` avec une configuration complète.

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

Utilisez cette méthode pour une option de suspension des vérifications en arrière-plan ou temporairement pendant des tests automatisés.

---

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

Renvoie les données de la tâche enregistrée : dernier passage, prochain passage prévu, nombres de succès et d’échecs, dernière erreur éventuelle. Ces données servent à un écran de diagnostic dans les réglages.

**Résultat** — [`BackgroundUpdateStatus`](#backgroundupdatestatus).

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| Champ | Type | Description |
|---|---|---|
| `enabled` | `boolean` | La tâche est actuellement enregistrée. |
| `lastCheckTime` | `number?` | Heure Unix en millisecondes du dernier contrôle, quel que soit son résultat. |
| `nextCheckTime` | `number?` | Heure Unix en millisecondes du prochain contrôle *prévu* ; le système peut l’exécuter plus tôt ou plus tard. |
| `lastUpdateTime` | `number?` | Heure du dernier contrôle ayant trouvé une mise à jour ; cela ne signifie pas qu’un bundle a été appliqué. |
| `currentTaskId` | `string?` | Identifiant de tâche attribué par le système, renseigné seulement pendant l’exécution. |
| `isRunning` | `boolean` | `true` si un contrôle est en cours. |
| `checkCount` | `number` | Nombre cumulé de contrôles depuis la première activation. |
| `failureCount` | `number` | Nombre cumulé de contrôles échoués. |
| `lastError` | `UpdateError?` | Dernier échec, s’il y en a eu un. |

---

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

Modifie uniquement l’intervalle de la tâche, sans fournir à nouveau toute la configuration. Cela revient à rappeler `enableBackgroundUpdates()` avec les mêmes paramètres et un autre `checkInterval`.

| Paramètre | Type | Description |
|---|---|---|
| `interval` | `number` | Intervalle souhaité en **millisecondes** ; le système peut l’allonger. |

Les implémentations natives reprogramment la tâche sans exiger une activation préalable.

```typescript
// Passer de « toutes les 6 heures » à « toutes les heures » :
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

---

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

Demande un contrôle immédiat de disponibilité. Sur Android, cette méthode ajoute une tâche WorkManager ponctuelle et se termine avant le contrôle ; consultez ensuite les journaux du worker ou une notification pour connaître le résultat. Sur iOS, elle attend le contrôle et renvoie son résultat. La promesse Android ne prouve donc pas que le contrôle est terminé.

**Résultat** — [`BackgroundCheckResult`](#backgroundcheckresult).

**Erreurs** — `NETWORK_ERROR`, `NOT_CONFIGURED`.

```typescript
await NativeUpdate.triggerBackgroundCheck();
// Sur Android, cela confirme seulement la mise en file du worker.
```

Pour un bouton « Vérifier maintenant » qui doit donner un résultat immédiat sur les deux plateformes, appelez directement `checkForUpdate()`.

### `BackgroundCheckResult` {#backgroundcheckresult}

| Champ | Type | Description |
|---|---|---|
| `success` | `boolean` | `true` si le contrôle s’est terminé sans erreur. |
| `updatesFound` | `boolean` | `true` si un des `updateTypes` configurés a trouvé une mise à jour. |
| `appUpdate` | `AppUpdateInfo?` | Informations de mise à jour du store si `APP_UPDATE` est inclus. |
| `liveUpdate` | `LatestVersion?` | Informations de mise à jour directe si `LIVE_UPDATE` est inclus. |
| `notificationSent` | `boolean` | `true` si une notification système a été envoyée. |
| `error` | `UpdateError?` | Erreur éventuelle lorsque `success` vaut `false`. |

---

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

Modifie la configuration des notifications sans redémarrer la tâche. Appelez-la lorsque l’utilisateur change ses préférences. Tous les champs sont décrits dans [`NotificationPreferences`](./config.md#notificationpreferences).

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'New version available',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

---

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

Renvoie l’état actuel de l’autorisation de notification, sans afficher de demande.

**Résultat** — [`NotificationPermissionStatus`](#notificationpermissionstatus).

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| Champ | Type | Description |
|---|---|---|
| `granted` | `boolean` | L’utilisateur a autorisé les notifications. |
| `canRequest` | `boolean` | Le système permet une nouvelle demande ; `false` après un refus définitif sur Android ou lorsque la limite est atteinte sur iOS. |
| `shouldShowRationale` | `boolean?` | Android uniquement : l’utilisateur a déjà refusé sans choisir « Ne plus demander ». Expliquez la demande avant de la renouveler. |

---

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

Demande l’autorisation de notification. Sur Android 13 et suivants, le système affiche la demande `POST_NOTIFICATIONS` ; sur les versions précédentes, l’autorisation est accordée à l’installation et la méthode renvoie `true` sans dialogue. Sur iOS, elle appelle `UNUserNotificationCenter.requestAuthorization`.

Renvoie `true` si l’utilisateur accepte, `false` sinon.

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  // Continuer sans notification :
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning Expliquez la demande avant de la renouveler
Les deux stores pénalisent les applications qui redemandent aussitôt après un refus. Consultez `shouldShowRationale` avec `getNotificationPermissions()` et expliquez *pourquoi* l’autorisation est utile avant de refaire la demande.
:::

---

<div className="nu-author-card">
Référence des méthodes vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>11 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
