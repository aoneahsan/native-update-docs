---
sidebar_position: 5
title: Mise à jour de l’application — configuration
description: "Comment les réglages des mises à jour d’application parviennent aux implémentations Android, iOS et web dans la version 5."
keywords: [AppUpdateConfig, configuration native-update, appStoreId, packageName, mise à jour en application]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Mise à jour de l’application — configuration

`AppUpdateConfig` est la section `appUpdate` de `UpdateConfig`. Transmettez-la à `NativeUpdate.configure()` **avant** tout autre appel au SDK. Les ponts natifs Android et iOS reçoivent cette section. L’implémentation web l’aplatit et ne conserve que `appStoreId` et `packageName`.

```typescript
import { NativeUpdate } from 'native-update';

await NativeUpdate.configure({
  appUpdate: {
    appStoreId: '1234567890',
    packageName: 'com.example.app',
  },
});
```

`NativeUpdate.initialize()` accepte un autre type, `PluginInitConfig`, dont `appStoreId` et `packageName` sont des champs de premier niveau. Il n’accepte pas de section `appUpdate` typée. Sur les plateformes natives, le sous-module App Update ne reçoit sa configuration que par la section transmise à `configure()` : ne présumez pas que les identifiants de premier niveau modifient le comportement des stores. Après l’initialisation, appelez `reset()` avant de reconfigurer le SDK.

## Effet de chaque champ

| Champ | Android | iOS | Web |
|---|---|---|---|
| `appStoreId` | Aucun effet sur la recherche de mises à jour Play. | L’ouverture du store lit `AppStoreId` dans Info.plist ou l’argument explicite `openAppStore({ appId })` ; elle ne lit pas ce champ imbriqué. La recherche de version utilise l’identifiant du bundle installé. | Transmis à l’initialisation aplatie, mais le gestionnaire web actuel ne l’utilise pas pour rechercher une version. |
| `packageName` | L’ouverture du store utilise par défaut le nom du package installé et accepte `openAppStore({ appId })` pour le remplacer. Play vérifie l’application installée. | Aucun effet. | Transmis à l’initialisation aplatie, mais le gestionnaire web actuel ne l’utilise pas pour rechercher une version. |
| `minimumVersion` | Non utilisé par la vérification Play. | Si la version installée est inférieure au seuil, `getAppUpdateInfo()` signale une priorité de 5. Cela ne rend pas disponible une version absente de l’App Store. | Non transmis par `configure()`. |
| `updatePriority` | Play fournit la priorité ; cette valeur n’est pas utilisée. | Non utilisée ; la priorité 5 peut provenir de `minimumVersion`. | Non transmis. |
| `storeUrl.ios` | Non utilisé. | L’ouverture native du store peut extraire l’identifiant App Store de cette URL. | Non transmis. |
| `storeUrl.android` | Non utilisé par l’ouverture native du store. | Non utilisé. | Non transmis. |
| `checkOnAppStart` | Aucune vérification automatique implémentée. | Aucune vérification automatique implémentée. | Non transmis. |
| `allowDowngrade` | Aucun effet sur la vérification Play. | Aucun effet sur la recherche dans l’App Store. | Non transmis. |

Le pont Android conserve la configuration imbriquée, mais Google Play détermine la disponibilité de la mise à jour, les parcours autorisés et la priorité. Le pont iOS interroge le catalogue Apple avec l’identifiant du bundle installé.

## Appliquer votre politique de versions

Appelez `getAppUpdateInfo()` explicitement au démarrage ou à la reprise de l’application. Si une nouvelle version binaire est obligatoire, appliquez cette règle dans votre application et proposez `performImmediateUpdate()` lorsque Play l’autorise, ou `openAppStore({ appId })` avec la bonne destination. Ces champs ne créent pas seuls un blocage des anciennes versions.

Consultez les [méthodes App Update](./methods.md) et la [comparaison des stratégies](../../../concepts/update-strategies-compared.md).

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
