---
sidebar_position: 1
title: App Update — Présentation
description: "L’API App Update de native-update réunit les mises à jour intégrées de Google Play et la vérification de version sur l’App Store iOS."
keywords: [native-update app update, mises à jour intégrées Capacitor, Google Play, vérification App Store iOS, openAppStore]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Présentation

**L’API App Update de `native-update` réunit les mises à jour intégrées de Google Play et la vérification de version de l’App Store iOS.** Android peut lancer une mise à jour Play dans l’application. Sur iOS, l’installation passe par l’App Store. Une correction qui modifie du code natif exige un nouveau binaire publié dans le store ; Live Update ne peut pas la livrer.

Cette page présente le fonctionnement général. Pour la référence complète, consultez :

- les [méthodes](./methods.md) et leurs cinq signatures TypeScript ;
- les [types](./types.md) `AppUpdateInfo` et `OpenAppStoreOptions` ;
- les [événements](./events.md) du cycle de mise à jour ;
- la [configuration](./config.md) de `AppUpdateConfig`.

## Quand utiliser App Update ?

| Besoin | App Update convient ? | Remarques |
|---|---|---|
| Proposer une correction urgente du code natif | ✅ Oui | Appelez `performImmediateUpdate()` si Android autorise `immediateUpdateAllowed` ; dirigez les personnes sur iOS vers l’App Store. |
| Télécharger une mise à jour non urgente en arrière-plan | ✅ Oui, sur Android | Utilisez `startFlexibleUpdate()`. |
| Ouvrir la page de l’application dans le store | ✅ Oui, sur toutes les plateformes | Utilisez `openAppStore()`. |
| Mettre à jour seulement JavaScript ou les ressources web | ❌ Non | Utilisez [Live Update](../live-update/overview.md). |
| Distribuer vous-même le fichier de mise à jour du binaire | ❌ Non | App Update lance les parcours gérés par les stores. |

## Comportement selon la plateforme

| Méthode | Android (Play Core) | iOS (App Store) | Web |
|---|---|---|---|
| `getAppUpdateInfo()` | Renvoie la version disponible, sa priorité et les parcours Play autorisés. | Vérifie la version App Store du bundle ID. | N’annonce pas de mise à jour de binaire depuis un store. |
| `performImmediateUpdate()` | Demande le parcours immédiat de Play. | Ouvre l’App Store ; iOS n’a pas d’installation intégrée équivalente. | Aucune installation native depuis un store. |
| `startFlexibleUpdate()` | Lance le parcours flexible de Play : téléchargement en arrière-plan, puis invitation au premier plan. | **Non pris en charge** ; erreur `PLATFORM_NOT_SUPPORTED`. | **Non pris en charge.** |
| `completeFlexibleUpdate()` | Demande à Play de terminer une mise à jour flexible téléchargée. | **Non pris en charge.** | **Non pris en charge.** |
| `openAppStore()` | Ouvre le lien Play de l’application installée. | Ouvre le lien App Store correspondant à son identifiant. | Ouvre la page web du store dans un nouvel onglet. |

Pour une correction native urgente, le parcours peut être :

```typescript
const info = await NativeUpdate.getAppUpdateInfo();
if (!info.updateAvailable) return;

if (info.immediateUpdateAllowed && Capacitor.getPlatform() === 'android') {
  await NativeUpdate.performImmediateUpdate();
} else {
  // iOS, web ou appareil Android sans mise à jour intégrée disponible
  await NativeUpdate.openAppStore();
}
```

## Priorité des mises à jour sur Android

Google Play attribue une priorité de 0 à 5 à chaque version. Plus elle est haute, plus la publication est urgente. Android la renvoie dans `AppUpdateInfo.updatePriority`. Sur iOS, la valeur peut être 5 lorsque la configuration `minimumVersion` dépasse la version installée. **Votre application** décide de l’interface et d’un éventuel blocage d’accès.

| Priorité | Usage typique | Interface conseillée |
|---|---|---|
| 0 | Aucune urgence | Attendre une prochaine version avant d’inviter à mettre à jour. |
| 1–2 | Améliorations, petites corrections | Bannière discrète que la personne peut fermer. |
| 3 | Corrections importantes | Invitation explicite, avec possibilité de reporter. |
| 4 | Corrections critiques | Demander la mise à jour en utilisant un parcours Play autorisé. |
| 5 | Sécurité ou intégrité des données | Demander le parcours immédiat si Play l’autorise ; appliquez vous-même toute exigence de version dans l’application. |

Réglez la priorité Android lors de la publication Play. iOS ne reçoit pas de priorité Play ; sa recherche App Store peut fournir `clientVersionStalenessDays`, et `minimumVersion` peut conduire le plugin à annoncer une priorité de 5. Aucun de ces champs ne bloque l’application à lui seul.

## Schéma de fonctionnement

```mermaid
sequenceDiagram
    participant App as Application Capacitor
    participant SDK as SDK native-update
    participant Store as Play Store / App Store

    App->>SDK: getAppUpdateInfo()
    SDK->>Store: recherche Play Core / iTunes
    Store-->>SDK: AppUpdateInfo
    SDK-->>App: AppUpdateInfo

    alt Android, parcours immédiat autorisé
        App->>SDK: performImmediateUpdate()
        SDK->>Store: demande le parcours immédiat
        Store-->>App: Play gère l’installation
    else Android, parcours flexible
        App->>SDK: startFlexibleUpdate()
        SDK->>Store: téléchargement en arrière-plan
        SDK-->>App: événements appUpdateProgress
        Store-->>SDK: événement appUpdateReady
        App->>SDK: completeFlexibleUpdate()
    else iOS ou parcours de secours
        App->>SDK: openAppStore()
        SDK->>Store: lien profond
    end
```

## Préparer un parcours App Update

1. **Une destination de store utilisable.** Android peut employer le nom du package installé. iOS exige un identifiant App Store fourni à l’appel, dans `storeUrl.ios` ou dans `AppStoreId` de l’application ; voir la [configuration](./config.md).
2. **Une règle de version minimale si nécessaire.** La priorité Play et `minimumVersion` sur iOS sont des signaux. L’application hôte doit implémenter elle-même tout blocage d’accès.
3. **Un recours à `openAppStore()`.** Les mises à jour immédiates et flexibles sont propres à Android. Sur iOS, l’installation passe par l’App Store ; prévoyez ce parcours dans l’interface.

## Questions fréquentes

### Pourquoi les mises à jour immédiates et flexibles ne fonctionnent-elles pas sur iOS ?

Le plugin y vérifie la version dans l’App Store et ouvre sa page pour l’installation. Il ne peut pas lancer un parcours d’installation binaire intégré équivalent à celui de Play.

### Quelle différence sur Android entre mode immédiat et mode flexible ?

Le mode **immédiat** demande à Play de présenter son parcours au premier plan. Le mode **flexible** laisse Play télécharger pendant l’utilisation de l’application. Après le téléchargement, appelez `completeFlexibleUpdate()` pour demander l’installation. L’application hôte décide quoi faire en cas d’annulation ou d’échec.

### Puis-je détecter la présence de Google Play ?

Sur un appareil sans Play, `getAppUpdateInfo()` renvoie `updateAvailable: false`, `flexibleUpdateAllowed: false` et `immediateUpdateAllowed: false`. Vérifiez toujours ces valeurs avant de lancer un parcours.

### Cela fonctionne-t-il sur tvOS, watchOS ou wearOS ?

Non. Le plugin cible les téléphones et tablettes iOS, iPadOS et Android.

### Comment tester sans publier en production ?

Utilisez un build de test distribué par Play, avec une version plus récente disponible, puis essayez le parcours sur un appareil réel. Testez séparément le lien vers l’App Store iOS. Une réponse de métadonnées simulée ne prouve pas qu’une mise à jour native fonctionne.

### Ces parcours comptent-ils dans la limite des demandes d’avis Apple ?

Non. Les demandes App Update et App Review sont indépendantes. Consultez [App Review — Présentation](../app-review/overview.md).

---

<div className="nu-author-card">
Références de l’équipe Native Update, fondées sur <code>src/definitions.ts</code> du dépôt du plugin. Une incohérence ? <a href="https://nativeupdate.aoneahsan.com/contact">Signalez-la</a>.
</div>
