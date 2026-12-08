---
sidebar_position: 4
title: App Update — Événements
description: "Référence des sept événements App Update de native-update, de leurs données et des états d’installation."
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, événements native-update]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Événements

L’interface App Update déclare sept noms d’événement. Android émet des événements de disponibilité et d’installation pendant les parcours Play. Sur iOS, `appUpdateAvailable` est émis lorsqu’une recherche dans l’App Store trouve une version plus récente. Le comportement web dépend de son implémentation de mise à jour ; ces événements ne prouvent pas qu’un déploiement navigateur ou qu’un binaire natif est installé.

Abonnez-vous avec `addListener()` ; le gestionnaire renvoyé possède une méthode `remove()`.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `appUpdateStateChanged`

Émis quand l’état d’installation d’une mise à jour flexible en cours change.

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

| Champ | Type | Description |
|---|---|---|
| `status` | [`InstallStatus`](#installstatus) | Nouvel état de l’installation. |
| `installErrorCode` | `number` | Code brut de Play Core lorsque `status === FAILED`. Consultez la [référence Google](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode). |

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| Membre | Valeur transmise | Signification |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | État initial ; aucun parcours actif. |
| `PENDING` | `'PENDING'` | Invitation acceptée, téléchargement non démarré. |
| `DOWNLOADING` | `'DOWNLOADING'` | Transfert des octets depuis Play. |
| `DOWNLOADED` | `'DOWNLOADED'` | Téléchargement terminé, installation non démarrée. |
| `INSTALLING` | `'INSTALLING'` | Play installe l’APK. |
| `INSTALLED` | `'INSTALLED'` | Installation terminée ; l’application va redémarrer. |
| `FAILED` | `'FAILED'` | Échec du téléchargement ou de l’installation. |
| `CANCELED` | `'CANCELED'` | Annulation pendant le parcours. |

---

## `appUpdateProgress`

Émis plusieurs fois pendant le téléchargement d’une mise à jour flexible.

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

| Champ | Type | Description |
|---|---|---|
| `percent` | `number` | Progression de 0 à 100. |
| `bytesDownloaded` | `number` | Octets déjà reçus. |
| `totalBytes` | `number` | Taille totale de l’APK. |

Play décide du nombre et du rythme des événements. Actualisez votre interface lorsqu’un événement arrive, sans supposer une fréquence fixe.

---

## `appUpdateAvailable`

Émis lorsque `getAppUpdateInfo()` détecte une mise à jour. Un seul écouteur peut ainsi réagir à la disponibilité sans interrogation répétée.

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

| Champ | Type | Description |
|---|---|---|
| `currentVersion` | `string` | Version installée. |
| `availableVersion` | `string` | Nouvelle version disponible. |
| `updatePriority` | `number` | Priorité Play de 0 à 5. |
| `updateSize` | `number` | Facultatif dans le type TypeScript ; actuellement absent des événements natifs de disponibilité Play. |
| `releaseNotes` | `string[]` | Facultatif dans le type TypeScript ; actuellement absent des événements natifs de disponibilité Play. |
| `storeUrl` | `string` | Facultatif dans le type TypeScript ; actuellement absent des événements natifs de disponibilité Play. |

---

## `appUpdateReady`

Émis quand le téléchargement flexible est terminé et que `completeFlexibleUpdate()` peut être appelé.

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

| Champ | Type | Description |
|---|---|---|
| `message` | `string` | Message lisible du SDK. Le message Android actuel est en anglais ; localisez le texte de votre propre interface. |

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `appUpdateFailed`

Émis lorsqu’une mise à jour immédiate ou flexible échoue.

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

| Champ | Type | Description |
|---|---|---|
| `error` | `string` | Résumé lisible de l’échec. |
| `code` | `string` | Code stable de l’énumération `UpdateErrorCode`. |

---

## `appUpdateNotificationClicked`

Émis lorsqu’une personne touche une notification système publiée par le SDK. Cela ne concerne que les [mises à jour en arrière-plan](../background-update/overview.md) avec notifications activées. Le contenu est vide : l’événement lui-même est le signal.

---

## `appUpdateInstallClicked`

Émis lorsqu’une personne touche l’action « Installer » ou « Redémarrer » d’une notification annonçant l’état `appUpdateReady`. Le contenu est vide. En général, l’écouteur appelle directement `NativeUpdate.completeFlexibleUpdate()`.

---

## Nettoyage

```typescript
await handle.remove();
// ou retirer tous les écouteurs du plugin :
await NativeUpdate.removeAllListeners();
```

---

<div className="nu-author-card">
Référence vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
