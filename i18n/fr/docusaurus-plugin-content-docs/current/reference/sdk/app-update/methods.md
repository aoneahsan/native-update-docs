---
sidebar_position: 2
title: App Update — Méthodes
description: "Référence des cinq méthodes App Update de native-update : getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate et openAppStore."
keywords: [getAppUpdateInfo, performImmediateUpdate, startFlexibleUpdate, completeFlexibleUpdate, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Méthodes

Voici les méthodes publiques de l’interface App Update. Les signatures sont reprises de `src/definitions.ts` dans le dépôt du plugin.

```typescript
import { NativeUpdate } from 'native-update';
```

Toutes renvoient une `Promise<T>` et peuvent lancer une `UpdateError` typée. Les principaux codes sont rassemblés dans les [erreurs courantes](#common-errors).

---

## `getAppUpdateInfo()` {#getappupdateinfo}

```typescript
getAppUpdateInfo(): Promise<AppUpdateInfo>
```

Cette méthode en lecture seule indique si une mise à jour est disponible, quels parcours sont autorisés et, pendant un téléchargement flexible, sa progression gérée par le store.

**Renvoie** [`AppUpdateInfo`](./types#appupdateinfo) : `updateAvailable`, `currentVersion` et des champs facultatifs selon la plateforme. Android renvoie un **code** de version Play dans `availableVersion` ; iOS renvoie une chaîne de version du catalogue Apple.

**Peut lancer** `NETWORK_ERROR` si la recherche n’a pas de connexion, ou `PLATFORM_NOT_SUPPORTED` si la plateforme ne prend pas l’appel en charge, par exemple un appareil Android sans Play Services.

```typescript
const info = await NativeUpdate.getAppUpdateInfo();

if (!info.updateAvailable) return;

console.log(`Update: ${info.currentVersion} → ${info.availableVersion}`);
console.log(`Priority: ${info.updatePriority ?? 'n/a'}`);
console.log(`Stale for ${info.clientVersionStalenessDays ?? 0} days`);
```

Appelez-la au démarrage à froid ou à la reprise lorsque l’application doit prendre une décision de version. Évitez un minuteur d’interrogation.

---

## `performImmediateUpdate()` {#performimmediateupdate}

```typescript
performImmediateUpdate(): Promise<void>
```

Sur Android, demande le parcours immédiat de Google Play si Play l’autorise. Sur iOS, le pont natif ouvre l’App Store. Enregistrez le travail en cours avant un parcours susceptible d’interrompre l’écran.

Sur le web, il ne s’agit pas d’une installation binaire depuis un store. Vérifiez `immediateUpdateAllowed` sur Android et gérez l’indisponibilité éventuelle.

**Adapté aux** correctifs de sécurité, changements incompatibles du contrat serveur et problèmes d’intégrité des données (priorité 5).

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (info.updateAvailable && info.immediateUpdateAllowed && info.updatePriority >= 5) {
  await NativeUpdate.performImmediateUpdate();
}
```

:::warning Enregistrez le travail en cours
Le parcours immédiat peut interrompre l’écran. Conservez les modifications avant de le lancer et gérez une éventuelle annulation au retour.
:::

---

## `startFlexibleUpdate()` {#startflexibleupdate}

```typescript
startFlexibleUpdate(): Promise<void>
```

Lance le **téléchargement en arrière-plan** de Google Play. La personne accepte une invitation Play, puis peut continuer à utiliser l’application pendant le téléchargement. Lorsqu’il se termine, le SDK émet [`appUpdateReady`](./events#appupdateready) ; appelez alors [`completeFlexibleUpdate()`](#completeflexibleupdate).

Abonnez-vous à [`appUpdateProgress`](./events#appupdateprogress) pour afficher la progression.

Sur iOS, le pont natif refuse cette méthode, car l’App Store ne propose pas le parcours flexible de Play. Le web suit un autre fonctionnement ; n’utilisez pas cette méthode pour déployer une version navigateur.

**Adapté aux** améliorations et corrections non urgentes (priorités 1 à 4).

```typescript
await NativeUpdate.startFlexibleUpdate();

const handle = await NativeUpdate.addListener('appUpdateProgress', ({ percent }) => {
  setUpdatePercent(percent);
});

const ready = await NativeUpdate.addListener('appUpdateReady', () => {
  showSnackbar('Update ready — restart to apply', {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `completeFlexibleUpdate()` {#completeflexibleupdate}

```typescript
completeFlexibleUpdate(): Promise<void>
```

Termine une mise à jour flexible : Play installe l’APK téléchargé puis relance l’application. Appelez-la seulement après l’événement [`appUpdateReady`](./events#appupdateready).

**Peut lancer** `PLATFORM_NOT_SUPPORTED` sur iOS ou web, `UPDATE_NOT_AVAILABLE` sans mise à jour flexible prête, ou `INSTALL_ERROR` si l’installation échoue.

```typescript
// Après une action « Redémarrer maintenant » :
await NativeUpdate.completeFlexibleUpdate();
// Le processus se ferme, puis l’application redémarre.
```

---

## `openAppStore(options?)` {#openappstore}

```typescript
openAppStore(options?: OpenAppStoreOptions): Promise<void>
```

Ouvre une page de store sur les plateformes natives. Android utilise par défaut le nom du package installé. Sur iOS, il faut un identifiant App Store fourni par `options.appId`, `storeUrl.ios` ou `AppStoreId` dans Info.plist. Les champs de [configuration](./config) ont des effets propres à chaque plateforme.

| Paramètre | Type | Obligatoire | Description |
|---|---|---|---|
| `options.appId` | `string` | non | Remplace l’identifiant configuré : ID App Store numérique sur iOS, nom de package Java sur Android. |

Sur iOS, l’appel échoue sans identifiant App Store utilisable. Android peut ouvrir la page Play de l’application installée sans identifiant explicite.

```typescript
// ID App Store iOS explicite, ou nom de package Android :
await NativeUpdate.openAppStore({ appId: '1234567890' });
```

iOS ouvre une adresse `itms-apps://`, avec repli vers HTTPS. Android ouvre `market://details?id=<packageName>`, avec repli vers une URL web Play. L’implémentation web utilise l’URL configurée ou l’origine actuelle ; pour le navigateur, privilégiez un lien sortant précis vers votre page dans le store.

---

## Erreurs courantes {#common-errors}

| Code | Situation | Action |
|---|---|---|
| `NETWORK_ERROR` | Recherche sans connexion. | Conservez le dernier `AppUpdateInfo` et réessayez au retour au premier plan. |
| `PLATFORM_NOT_SUPPORTED` | `startFlexibleUpdate` ou `completeFlexibleUpdate` sur iOS. | Vérifiez `Capacitor.getPlatform()` et utilisez `openAppStore()` sur iOS. |
| `UPDATE_NOT_AVAILABLE` | Complétion ou mise à jour immédiate sans mise à jour disponible. | Vérifiez `getAppUpdateInfo()` et, pour le mode flexible, attendez `appUpdateReady`. |
| `UPDATE_IN_PROGRESS` | Un second parcours démarre avant la fin du premier. | Vérifiez `info.installStatus` et attendez `INSTALLED` ou `FAILED`. |
| `UPDATE_CANCELLED` | La personne refuse l’invitation Play. | Respectez son choix pour la session ; affichez au besoin une bannière discrète. |
| `INSTALL_ERROR` | L’installation Play échoue. | Consignez l’erreur, réessayez après un délai ou ouvrez la page du store. |
| `INVALID_CONFIG` | `openAppStore()` sans identifiant utilisable. | Renseignez la [configuration](./config) adaptée à la plateforme. |

La [référence des codes d’erreur](../security/error-codes) contient la liste complète.

---

<div className="nu-author-card">
Référence vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
