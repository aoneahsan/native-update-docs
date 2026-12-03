---
sidebar_position: 2
title: React Native
description: "Mises à jour OTA signées des bundles JavaScript avec retour arrière, mise à jour Google Play intégrée et demande d’avis pour React Native 0.80 ou une version ultérieure."
keywords: [OTA React Native, alternative CodePush React Native, mise à jour bundle Hermes, native-update-react-native]
last_update:
  date: 2026-11-20
  author: Native Update team
---

# React Native

`native-update-react-native` met à jour le bundle JavaScript d’une application React Native par voie OTA, avec le même compte, la même licence et le même tableau de bord que le plugin Capacitor.

| Élément | Valeur |
|---|---|
| Paquet | `native-update-react-native` |
| Version | 1.2.0 |
| React Native | 0.80 ou version ultérieure, nouvelle architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | Pas encore : le paquet ne se lie que sur Android |

## Installation

```bash
yarn add native-update-react-native
```

Le SDK démarre dans la couche native, avant React. Il peut ainsi revenir au bundle précédent même si le nouveau empêche React de se lancer. Configurez l’hôte React pour charger le bundle OTA actif :

```kotlin
// android/app/src/main/java/.../MainApplication.kt
class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages,
      jsBundleFilePath = NativeUpdateReactNative.bundleFile(), // null = bundle intégré dans l’APK
    )
  }

  override fun onCreate() {
    NativeUpdateReactNative.init(
      this,
      NativeUpdateConfig.Builder(
        "https://nativeupdatebe.aoneahsan.com/api",
        BuildConfig.NU_API_KEY,    // clé nu_app_ de l’application
        BuildConfig.NU_PUBLIC_KEY, // vérifie chaque bundle
      ).build(),
    )
    super.onCreate()
    loadReactNative(this)
  }
}
```

## Utilisation depuis JavaScript

```ts
import * as NativeUpdate from 'native-update-react-native';

// À chaque démarrage, une fois l’application affichée et fonctionnelle :
await NativeUpdate.notifyAppReady();

const result = await NativeUpdate.checkForUpdate();
if (result.type === 'available') {
  await NativeUpdate.download(result.info); // pris en compte au prochain démarrage à froid
}
```

Pour appliquer immédiatement la mise à jour, appelez `download(info, 'now')`, puis `restart()` ; l’application redémarre avec le nouveau bundle. Ne faites cela que si la personne s’attend au redémarrage.

## Publier un bundle

Construisez le bundle comme pour une version publiée, compilez-le en bytecode Hermes et déployez le dossier :

```bash
npx react-native bundle --platform android --dev false --entry-file index.js \
  --bundle-output out/index.android.bundle --assets-dest out
node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -O -emit-binary \
  -out out/index.android.bundle.hbc out/index.android.bundle
mv out/index.android.bundle.hbc out/index.android.bundle
npx native-update deploy ./out --app com.example.app --version 1.0.1 --min-native 1.0.0 --wait
```

Réglez `--min-native` sur la version de l’application avec laquelle le bundle a été construit. Un bundle JavaScript ne peut appeler que les modules natifs présents dans son binaire : toute version ajoutant ou modifiant du code natif doit passer par la boutique.

## Garanties

- **Intégrité :** un bundle n’est exécuté qu’après concordance de son SHA-256 et validation de sa signature RSA-SHA256. Les deux contrôles sont répétés à chaque démarrage à froid, avant le chargement de React.
- **Retour arrière :** si un nouveau bundle n’atteint pas `notifyAppReady()` en deux démarrages à froid, le précédent est restauré. Le bundle défaillant n’est plus proposé à cet appareil.
- **Nouveau binaire :** une mise à jour en boutique retire les bundles construits pour l’ancien binaire.
- **Sécurité du contenu :** le serveur ne propose à une application React Native que des bundles JavaScript, jamais un jeu de ressources natives.
- **Téléchargements différentiels (1.2.0 ou version ultérieure) :** si le serveur conserve la version exécutée par l’appareil, il livre un petit correctif `NUDELTA/1` et reconstruit le nouveau bundle à partir de l’actuel. Les mêmes contrôles que pour un téléchargement complet s’appliquent. Tout problème entraîne le téléchargement du bundle complet.

## Mise à jour Google Play et demande d’avis

```ts
await NativeUpdate.startPlayImmediateUpdate(); // parcours immédiat uniquement
if (NativeUpdate.shouldAskForReview({ successes, lastAskedMs, nowMs: Date.now() })) {
  await NativeUpdate.requestPlayReview();
}
```
