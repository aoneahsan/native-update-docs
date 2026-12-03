---
sidebar_position: 1
title: Installation
description: "Installer le plugin Capacitor native-update dans un projet Capacitor 9 : dépendance, synchronisation iOS et Android, puis vérification."
keywords: [installer native-update, plugin Capacitor, configuration Native Update, installation OTA]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Installation

Ce guide installe `native-update` dans un projet Capacitor 9 existant. Si vous n’en avez pas, commencez par les [instructions officielles de Capacitor](https://capacitorjs.com/docs/getting-started). La version 5 demande au minimum Node.js 24.16, Capacitor 9, iOS 16 et Android API 26.

## Pré-requis

| Élément | Minimum | Précision |
|---|---|---|
| Node.js | 24.16.0 | Minimum déclaré par le package et vérifié dans sa CI. |
| Yarn | 4.x recommandé | Ce dépôt utilise Yarn 4.18.1 ; votre application peut conserver son gestionnaire de paquets. |
| Capacitor | `@capacitor/core ^9.0.0` | Dépendance pair du plugin. La version 5 ne prend pas en charge les anciennes versions majeures. |
| Xcode | 15 ou plus | Pour compiler sur iOS, y compris sur Mac Apple Silicon. |
| Android Studio | Hedgehog 2023.1 ou plus récent | Pour compiler sur Android. |
| JDK | 21 | Utilisé par le build Android et la CI. |
| Android | API 26 ou plus | Le plugin compile contre l’API 37 ; l’application hôte choisit son niveau cible. |

## Étape 1 — Ajouter le package

```bash
yarn add native-update
# ou : npm install native-update
# ou : pnpm add native-update
```

L’installation apporte le SDK TypeScript (`dist/esm/`), la CLI (`cli/index.js`), les sources Android (`android/src/main/`) et les sources iOS (`ios/Plugin/`) référencées par `NativeUpdate.podspec`.

## Étape 2 — Synchroniser les projets natifs

```bash
npx cap sync
```

Capacitor enregistre le module Android et fusionne son manifeste avec celui de l’application, ajoute le plugin à `android/app/capacitor.build.gradle`, ajoute le pod à `ios/App/Podfile` et exécute `pod install` si Xcode est présent. Pour une seule plateforme, utilisez `npx cap sync ios` ou `npx cap sync android`.

## Étape 3 — Réglages iOS

Après la synchronisation, ouvrez l’espace de travail iOS :

```bash
cd ios/App && open App.xcworkspace
```

Live Update ne demande normalement aucune modification d’`Info.plist`. En revanche, les vérifications **en arrière-plan** demandent :

- **Background Modes → Background fetch** dans Xcode. À l’exécution, le plugin planifie une `BGAppRefreshTask` avec `BGTaskScheduler` ; il n’utilise pas l’ancien callback `application(_:performFetchWithCompletionHandler:)` ni `BGProcessingTask`.
- Dans Info.plist, un tableau `BGTaskSchedulerPermittedIdentifiers` contenant l’identifiant de tâche du plugin.

Voir le [guide iOS](/platforms/ios) pour ces réglages.

## Étape 4 — Réglages Android

`npx cap sync` enregistre le module. Après compilation, inspectez le manifeste fusionné. Si les notifications en arrière-plan proposent des boutons d’action, vérifiez l’entrée du receiver dans `android/manifest-additions.xml` pour l’application hôte.

Le manifeste du plugin déclare `INTERNET`, `ACCESS_NETWORK_STATE`, `POST_NOTIFICATIONS` sur Android 13 ou plus récent lorsque les notifications sont utilisées, ainsi que `FOREGROUND_SERVICE`. Les tâches actuelles vérifient la disponibilité, sans télécharger de bundles ni lancer de service au premier plan ; rapprochez les déclarations fusionnées du comportement réel de votre application.

Le manifeste fusionné se trouve après compilation sous `android/app/build/intermediates/merged_manifests/*/AndroidManifest.xml`. Le [guide Android](/platforms/android) détaille les autorisations.

## Étape 5 — Vérifier l’installation

Dans le point d’entrée de l’application, ajoutez un appel de vérification :

```typescript
import { NativeUpdate } from 'native-update';

async function verify() {
  // Aucun appel réseau ni action de mise à jour.
  const ready = await NativeUpdate.isInitialized();
  console.log('[native-update] initialized?', ready);
}

verify();
```

Lancez l’application :

```bash
npx cap run ios     # ou : npx cap run android
```

Une installation correcte affiche `[native-update] initialized? false`. La valeur est fausse car `initialize()` n’a pas encore été appelé ; vous le ferez dans le [démarrage rapide](/getting-started/quick-start). Si vous voyez « Plugin not implemented on android/ios », relancez `npx cap sync`, puis nettoyez la compilation native avec `./gradlew clean` sur Android ou **Product → Clean Build Folder** sur iOS.

## Étape 6 — CLI globale facultative

La CLI fonctionne déjà avec `npx native-update <command>`. Si vous voulez une commande installée globalement :

```bash
npm install -g native-update
native-update --help
```

Le [démarrage rapide](/getting-started/quick-start) l’utilise pour générer les clés et créer le premier bundle.

## Problèmes courants

### « Plugin not implemented on android »

Lancez `npx cap sync android`, puis **Build → Clean Project** et **Build → Rebuild Project** dans Android Studio. Si nécessaire, vérifiez dans `android/app/build.gradle` la présence de `implementation project(':native-update')`.

### « Plugin not implemented on ios »

Lancez `cd ios/App && pod install --repo-update`. Sur Apple Silicon, si CocoaPods signale une erreur d’architecture, essayez la commande sous `arch -x86_64`.

### « Cannot find module 'native-update' »

Redémarrez le serveur TypeScript de l’éditeur. Dans VS Code : Cmd+Maj+P, puis **TypeScript: Restart TS Server**. Le package fournit `dist/esm/index.d.ts` par son champ `types`, mais l’éditeur peut conserver un ancien cache.

### Avertissement `peerDependencies`

La version 5 demande `@capacitor/core ^9.0.0`. Si votre projet utilise une version majeure plus ancienne, migrez d’abord le shell natif avec `npx @capacitor/cli@latest migrate`.

### Taille du package

Mesurez la taille de la version installée dans votre propre build de production. Il n’existe pas de variante « lite » distincte.

## Étapes suivantes

- [Démarrage rapide](/getting-started/quick-start) : votre premier parcours OTA.
- [Référence de la CLI](/reference/cli/overview) : clés, bundles et signatures.
- [Choisir un backend](/backend/overview) : service hébergé ou serveur personnel.

<div className="nu-author-card">
Page entretenue par l’équipe Native Update. Une étape manque ou échoue ? <a href="https://nativeupdate.aoneahsan.com/contact">Écrivez-nous</a>.
</div>
