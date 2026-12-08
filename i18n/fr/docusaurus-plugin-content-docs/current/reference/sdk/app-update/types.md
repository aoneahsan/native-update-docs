---
sidebar_position: 3
title: Mise à jour de l’application — types
description: "Référence TypeScript d’AppUpdateInfo et OpenAppStoreOptions, avec le sens des champs et des exemples."
keywords: [AppUpdateInfo, OpenAppStoreOptions, types native-update, mise à jour en application]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Mise à jour de l’application — types

Deux interfaces TypeScript décrivent les données principales d’App Update. Elles sont exportées depuis la racine du package :

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

## `AppUpdateInfo` {#appupdateinfo}

Résultat de [`getAppUpdateInfo()`](./methods.md#getappupdateinfo). La plupart des champs sont facultatifs, car les API de Google Play et d’Apple ne les renseignent pas dans toutes les situations.

| Champ | Type | Obligatoire | Signification |
|---|---|---|---|
| `updateAvailable` | `boolean` | oui | `true` lorsqu’une version binaire plus récente est disponible dans le store. |
| `currentVersion` | `string` | oui | Version binaire installée, telle que la rapporte la plateforme. |
| `availableVersion` | `string` | non | Sur Android, **code de version** Play converti en chaîne ; sur iOS, numéro de version App Store s’il est disponible. |
| `updatePriority` | `number` | non | Priorité Play de 0 à 5 sur Android. iOS peut renvoyer 5 si la version installée est inférieure au `minimumVersion` imbriqué ; sinon ce champ est absent. Voir la [configuration](./config.md). |
| `immediateUpdateAllowed` | `boolean` | non | Sur Android, indique si `performImmediateUpdate()` est autorisé. Vaut `false` sur iOS et le web. |
| `flexibleUpdateAllowed` | `boolean` | non | Sur Android, indique si `startFlexibleUpdate()` est autorisé. Vaut `false` sur iOS et le web. |
| `clientVersionStalenessDays` | `number` | non | Nombre de jours depuis que la version installée était la plus récente. |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | non | État d’une mise à jour flexible en cours. |
| `bytesDownloaded` | `number` | non | Nombre d’octets déjà téléchargés pour une mise à jour flexible. |
| `totalBytesToDownload` | `number` | non | Taille totale à télécharger pour cette mise à jour. |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### Choisir le parcours

Voici une façon de décider quelle interface présenter :

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

## `OpenAppStoreOptions`

Argument facultatif de [`openAppStore()`](./methods.md#openappstore). Utilisez-le pour choisir explicitement la page à ouvrir, par exemple celle d’une autre application. Les valeurs par défaut et la configuration diffèrent selon les plateformes ; voir la [configuration](./config.md).

| Champ | Type | Obligatoire | Signification |
|---|---|---|---|
| `appId` | `string` | non | ID numérique App Store sur iOS, par exemple `'1234567890'` ; nom de package Java sur Android, par exemple `'com.example.app'`. |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

Si Android et iOS utilisent des identifiants différents, passez le bon `appId` selon la plateforme. Android peut l’omettre pour ouvrir la page Play de l’application installée. iOS peut également utiliser `AppStoreId` dans Info.plist ou extraire l’ID d’un `storeUrl.ios` configuré.

<div className="nu-author-card">
Définitions vérifiées dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
