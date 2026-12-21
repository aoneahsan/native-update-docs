---
sidebar_position: 3
title: Flutter
description: "Mises à jour OTA signées des ressources avec retour arrière, correctifs Dart pour les builds Android distribués hors Play, mises à jour intégrées et avis pour Flutter."
keywords: [OTA Flutter, ressources Flutter, correctif code Dart, mise à jour intégrée Flutter, native_update pub.dev]
last_update:
  date: 2026-12-22
  author: Native Update team
---

# Flutter

[`native_update`](https://pub.dev/packages/native_update) apporte Native Update aux applications Flutter, avec le même compte, la même licence et le même tableau de bord que le plugin Capacitor.

**Ce qu’il met à jour :** un *bundle de ressources*, ZIP de fichiers lus par l’application (images, configuration JSON, textes), quelle que soit la méthode d’installation. Depuis la version 1.1.0, une application distribuée hors Google Play peut aussi recevoir des correctifs de code Dart ([voir plus bas](#dart-code-updates-sideloaded-android-builds)). Une application installée depuis Play n’en demande jamais.

| Élément | Valeur |
|---|---|
| Package | `native_update` |
| Version | 1.2.0 |
| Android | minSdk 26 ; prise en charge complète |
| iOS | 16.0 : mises à jour de ressources, retour arrière, téléchargements différentiels, version minimale et demande d’avis. Les mises à jour du code Dart restent réservées à Android. Flutter sur iOS arrive avec la 1.4.0, qui n’est pas encore sur pub.dev. |

## Installation

```yaml
dependencies:
  native_update: ^1.2.0
```

Réglez le `minSdk` Android de l’application sur 26 ou plus. Le plugin déclare lui-même l’autorisation INTERNET.

## Démarrage

Appelez `init` dans `main()` avant qu’un écran ne lise un fichier mis à jour :

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NativeUpdate.init(const NativeUpdateConfig(
    serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
    apiKey: String.fromEnvironment('NU_API_KEY'),       // clé nu_app_ de l’application
    publicKey: String.fromEnvironment('NU_PUBLIC_KEY'), // vérifie chaque bundle
  ));
  runApp(const MyApp());
}
```

Une fois le premier écran opérationnel, confirmez à chaque démarrage :

```dart
await NativeUpdate.notifyAppReady();
```

## Lire les fichiers mis à jour

```dart
final path = await NativeUpdate.file('config/flags.json');
final flags = path != null
    ? File(path).readAsStringSync()
    : await rootBundle.loadString('assets/config/flags.json');
```

`file()` renvoie la copie mise à jour, ou `null` si le bundle actif ne contient pas ce chemin. Dans ce cas, utilisez la ressource embarquée dans l’application.

## Vérifier et télécharger

```dart
final result = await NativeUpdate.checkForUpdate();
switch (result) {
  case UpdateAvailable(:final info):
    await NativeUpdate.download(info); // utilisé au prochain démarrage à froid
  case NativeUpdateRequired():
    // demander une mise à jour du store
  case UpToDate() || UpdateHeld():
    break;
}
```

`download(info, activation: Activation.now)` applique la mise à jour immédiatement.

## Publier un bundle

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

## Correctifs de code Dart pour Android distribué hors Play {#dart-code-updates-sideloaded-android-builds}

Google Play ne permet pas aux applications de télécharger du code. Cette fonction vise donc les APK que vous distribuez vous-même : téléchargement direct, distribution d’entreprise ou groupe de test. Une application installée depuis Play ne demande ni ne charge de correctif de code, même si l’option est activée. iOS ne les prend pas en charge.

1. Faites hériter `MainActivity` de `NativeUpdateFlutterActivity`, ou de `NativeUpdateFlutterFragmentActivity` lorsqu’une `FlutterFragmentActivity` est nécessaire, comme avec `local_auth`. Cette classe choisit le code Dart avant le démarrage du moteur Flutter, afin qu’un correctif défectueux ne bloque pas le lancement.
2. Placez la configuration dans `android/app/src/main/AndroidManifest.xml`, sous `<application>` :

   ```xml
   <meta-data android:name="com.aoneahsan.native_update.SERVER_URL" android:value="https://nativeupdatebe.aoneahsan.com/api" />
   <meta-data android:name="com.aoneahsan.native_update.API_KEY" android:value="nu_app_..." />
   <meta-data android:name="com.aoneahsan.native_update.PUBLIC_KEY" android:value="MIIC..." />
   <meta-data android:name="com.aoneahsan.native_update.CODE_UPDATES" android:value="true" />
   ```

3. Dans `main()`, appelez `await NativeUpdate.initFromManifest();` à la place de `init(...)`, puis `notifyAppReady()` une fois l’application démarrée.

Pour publier du nouveau code Dart, compilez-en un APK de publication avec la même version de Flutter que celle de l’application installée, puis lancez :

```bash
npx native-update bundle flutter-patch build/app/outputs/flutter-apk/app-release.apk -o patch.zip
npx native-update deploy patch.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.2 --payload-type dart_aot --wait
```

Fonctionnement :

- **Un moteur par correctif.** [`bundle flutter-patch`](../reference/cli/bundle-flutter-patch.md) enregistre la somme SHA-256 du `libflutter.so` de l’APK dans `patch.zip.runtime-keys`. Le serveur ne propose le correctif qu’aux appareils exécutant ce moteur ; les autres reçoivent `RUNTIME_MISMATCH`. Après une mise à jour de Flutter, publiez d’abord un nouvel APK.
- **Programme complet.** Le correctif contient tout le code Dart compilé, pas seulement les différences. Toute installation d’APK le met de côté, même si `versionCode` et `versionName` restent identiques.
- **Mêmes contrôles que pour les ressources.** SHA-256 et RSA-SHA256 sont vérifiés avant le démarrage du moteur. Deux démarrages sans `notifyAppReady()` déclenchent un retour arrière ; cette version n’est plus proposée au même appareil.
- `NativeUpdate.codeUpdatesActive()` indique si le code Dart exécuté provient d’un correctif.

## Version minimale {#update-floor}

La version minimale arrive avec la 1.4.0, qui n’est pas encore sur pub.dev. Le code ci-dessous est destiné à cette version.

Définissez dans Native Update une version minimale pour l’application. Un appareil qui exécute une version plus ancienne essaie de se mettre à jour seul, prévient ensuite la personne qui l’utilise et, en mode blocage, s’arrête sur un plein écran de blocage. Le fonctionnement est identique sur Android et iOS.

```dart
Future<void> checkFloor(UpdateFloorTrigger trigger) async {
  final floor = await NativeUpdate.checkUpdateFloor(trigger);
  if (floor.verdict == UpdateFloorVerdict.block) {
    showUpdateBlock();
  } else if (floor.verdict == UpdateFloorVerdict.notice && !floor.noticeDismissed) {
    showUpdateNotice(floor.startsLeft);
  }
}

// In the root widget's initState: the first frame of a cold start, then every resume. Never on a timer.
WidgetsBinding.instance.addPostFrameCallback((_) => checkFloor(UpdateFloorTrigger.coldStart));
_lifecycle = AppLifecycleListener(onResume: () => checkFloor(UpdateFloorTrigger.resume));

await NativeUpdate.dismissUpdateFloorNotice(); // the notice's close button
await NativeUpdate.updateFloorNow();           // Update Now
```

Sous la version minimale :

1. L’appareil se met d’abord à jour seul : mise à jour immédiate de Play sur Android, puis un bundle signé pour le prochain démarrage. Lors de cette première exécution, le verdict est `wait` pendant 10 minutes au plus (l’attente de première exécution fixée avec la version minimale) : votre application n’affiche encore rien. Rappelez `NativeUpdate.updateFloorStatus()` à `floor.waitUntil` ou au prochain retour dans l’application ; aucune requête n’est envoyée.
2. Chaque démarrage à froid suivant affiche votre avis avec le nombre de démarrages restants. Un retour dans l’application ne compte jamais comme un démarrage.
3. Au troisième de ces démarrages (réglable de 1 à 50), l’appareil envoie à Native Update un rapport d’appareil en retard avec son journal de mise à jour. En mode blocage, votre application affiche le blocage à partir de là ; en mode observation, le mode par défaut, l’avis reste.
4. Un appareil qui atteint la version minimale envoie un signal de rétablissement.

L’avis et le blocage sont les écrans de votre application, avec vos mots : le SDK ne dessine rien. Mettre à jour ouvre le lien de store indiqué avec la version minimale, tout autre lien HTTPS indiqué, ou la fiche de cette application sur Play ou l’App Store. Hors ligne, aucun démarrage n’est compté et aucun rapport n’est envoyé ; l’appareil s’en tient à la dernière version minimale lue. Un rapport contient les versions, le système, le modèle, le type de réseau et le journal de mise à jour, sous un identifiant d’installation aléatoire créé par le SDK, et rien de personnel. `checkUpdateFloor(trigger, storeUpdate: false)` ou `otaUpdate: false` saute cette étape de la mise à jour automatique.

Pour aller plus loin : [Définir une version minimale](/how-to/set-an-update-floor).

## Garanties

- **Intégrité :** le bundle n’est utilisé qu’après correspondance SHA-256 et validation RSA-SHA256. Les deux vérifications sont refaites à chaque démarrage à froid.
- **Extraction sûre :** les entrées qui sortent du dossier (Zip-Slip) et les fichiers trop volumineux sont refusés.
- **Retour arrière :** un bundle non confirmé par `notifyAppReady()` en deux démarrages à froid est retiré et n’est plus proposé à cet appareil.
- **Nouveau binaire :** une installation depuis le store ou hors store retire les bundles prévus pour l’ancien build. Avec les correctifs de code, toute installation d’APK les retire.
- **Téléchargements différentiels (1.2.0+) :** si le serveur conserve la version actuelle de l’appareil, celui-ci télécharge un correctif `NUDELTA/1`, reconstruit le bundle et le vérifie comme un téléchargement complet. En cas de problème, il reprend le bundle complet.

## Mise à jour et avis intégrés de Play

```dart
await NativeUpdate.startPlayImmediateUpdate(); // parcours immédiat seulement
if (NativeUpdate.shouldAskForReview(successes: wins, lastAsked: lastAsked, now: DateTime.now())) {
  await NativeUpdate.requestPlayReview();
}
```

Un build installé hors de Google Play renvoie `PlayUpdateOutcome.notPlayInstall`. Dirigez ces personnes vers votre propre page de téléchargement.
