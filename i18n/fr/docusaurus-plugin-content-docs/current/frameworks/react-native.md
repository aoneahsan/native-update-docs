---
sidebar_position: 2
title: React Native
description: "Mises à jour OTA signées des bundles JavaScript avec retour arrière, mise à jour Google Play intégrée et demande d’avis pour React Native 0.80 ou une version ultérieure."
keywords: [OTA React Native, alternative CodePush React Native, mise à jour bundle Hermes, native-update-react-native]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# React Native

`native-update-react-native` met à jour le bundle JavaScript d’une application React Native par voie OTA, avec le même compte, la même licence et le même tableau de bord que le plugin Capacitor.

| Élément | Valeur |
|---|---|
| Paquet | `native-update-react-native` |
| Version | 1.4.0 |
| React Native | 0.80 ou version ultérieure, nouvelle architecture (TurboModule) |
| Android | minSdk 26 |
| iOS | 16.0, via CocoaPods |

## Installation

```bash
yarn add native-update-react-native
```

Le SDK démarre dans la couche native, avant React. Il peut ainsi revenir au bundle précédent même si le nouveau empêche React de se lancer. Configurez l’hôte React pour charger le bundle OTA actif :

```kotlin
// android/app/src/main/java/.../MainApplication.kt
import com.aoneahsan.nativeupdate.android.NativeUpdateConfig
import com.aoneahsan.nativeupdate.reactnative.NativeUpdateReactNative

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

Sur iOS, le paquet demande iOS 16. Le modèle 0.88 démarre à 15.1 : relevez donc `platform :ios, '16.0'` dans le `Podfile` et le Minimum Deployments de la cible de l’app dans Xcode. Démarrez le SDK dans `AppDelegate`, renvoyez le bundle actif depuis `bundleURL()` dans les builds de release, puis lancez `pod install` :

```swift
// ios/<App>/AppDelegate.swift
import native_update_react_native

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: …) -> Bool {
  NativeUpdateReactNative.initialize(
    try! NativeUpdateConfig.Builder(
      serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
      apiKey: Secrets.nuApiKey,      // the app's nu_app_ key
      publicKey: Secrets.nuPublicKey // verifies every bundle
    ).build()
  )
  return true
}

// ios/<App>/SceneDelegate.swift, the React Native factory delegate in the 0.88 template
override func bundleURL() -> URL? {
#if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
  NativeUpdateReactNative.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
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
npx native-update deploy ./out --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --min-native 1.0.0 --wait
```

Réglez `--min-native` sur la version de l’application avec laquelle le bundle a été construit. Un bundle JavaScript ne peut appeler que les modules natifs présents dans son binaire : toute version ajoutant ou modifiant du code natif doit passer par la boutique.

Pour iOS, générez le bundle avec `--platform ios --bundle-output out/main.jsbundle` et compilez-le avec `node_modules/hermes-compiler/hermesc/osx-bin/hermesc`. Un bundle Hermes ne fonctionne que sur la plateforme pour laquelle il a été compilé : déployez donc chacun avec sa plateforme, `--platform android` et `--platform ios`. Un appareil ne se voit proposer que le bundle de sa plateforme, ou un bundle déployé pour toutes. Les apps qui utilisent déjà une app Native Update par plateforme continuent de fonctionner telles quelles.

## Version minimale {#update-floor}

Définissez dans Native Update une version minimale pour l’application. Un appareil qui exécute une version plus ancienne essaie de se mettre à jour seul, prévient ensuite la personne qui l’utilise et, en mode blocage, s’arrête sur un plein écran de blocage.

```ts
import { AppState } from 'react-native';
import * as NativeUpdate from 'native-update-react-native';

async function checkFloor(trigger: NativeUpdate.UpdateFloorTrigger) {
  const floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict === 'block') showUpdateBlock();
  else if (floor.verdict === 'notice' && !floor.noticeDismissed) showUpdateNotice(floor.startsLeft);
}

// In the root component: once the first screen has rendered, then every time the app comes back. Never on a timer.
useEffect(() => {
  void checkFloor('cold-start');
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void checkFloor('resume');
  });
  return () => sub.remove();
}, []);

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

Sous la version minimale :

1. L’appareil se met d’abord à jour seul : mise à jour immédiate de Play sur Android, puis un bundle signé pour le prochain démarrage. Lors de cette première exécution, le verdict est `'wait'` pendant 10 minutes au plus (l’attente de première exécution fixée avec la version minimale) : votre application n’affiche encore rien. Rappelez `NativeUpdate.updateFloorStatus()` à `floor.waitUntil` ou au prochain retour dans l’application ; aucune requête n’est envoyée.
2. Chaque démarrage à froid suivant affiche votre avis avec le nombre de démarrages restants. Un retour dans l’application ne compte jamais comme un démarrage, pas plus que la relance faite par `restart()` (sur iOS, elle recharge React dans le même processus).
3. Au troisième de ces démarrages (réglable de 1 à 50), l’appareil envoie à Native Update un rapport d’appareil en retard avec son journal de mise à jour. En mode blocage, votre application affiche le blocage à partir de là ; en mode observation, le mode par défaut, l’avis reste.
4. Un appareil qui atteint la version minimale envoie un signal de rétablissement.

L’avis et le blocage sont les écrans de votre application, avec vos mots : le SDK ne dessine rien. Mettre à jour ouvre le lien de store indiqué avec la version minimale, tout autre lien HTTPS indiqué, ou la fiche de cette application sur Play ou l’App Store. Hors ligne, aucun démarrage n’est compté et aucun rapport n’est envoyé ; l’appareil s’en tient à la dernière version minimale lue. Un rapport contient les versions, le système, le modèle, le type de réseau et le journal de mise à jour, sous un identifiant d’installation aléatoire créé par le SDK, et rien de personnel. `checkUpdateFloor(trigger, { storeUpdate: false })` ou `{ otaUpdate: false }` saute cette étape de la mise à jour automatique.

Pour aller plus loin : [Définir une version minimale](/how-to/set-an-update-floor).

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
