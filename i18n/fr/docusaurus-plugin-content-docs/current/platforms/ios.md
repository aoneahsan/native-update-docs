---
sidebar_position: 2
title: Guide iOS
description: "Intégrer native-update à une application Capacitor iOS : Info.plist, BGTaskScheduler, modes d’arrière-plan, ATS, confidentialité, avis et règles de l’App Store."
keywords: [native-update iOS, OTA Capacitor, BGTaskScheduler, SKStoreReviewController, Background App Refresh, règles App Store]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# Guide iOS

Sur iOS, `native-update` est un plugin Capacitor écrit en Swift, appelé depuis le SDK par le pont Capacitor. Les tâches en arrière-plan exigent des capacités de l’application hôte ; les liens App Store et les demandes d’avis utilisent les API de la plateforme. Ce guide couvre la configuration hôte et les vérifications sur appareil.

## Version iOS et dépendances

Le `NativeUpdate.podspec` impose `ios.deployment_target = '16.0'`. Le `ios/App/Podfile` de votre application doit viser iOS 16 ou plus. La version 5.2.0 est testée sur le simulateur iOS ; essayez votre application mise à jour sur un appareil avant de la publier.

Le plugin dépend d’un seul package, [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9, qui décompresse les bundles ; SPM et CocoaPods le récupèrent pour vous. Il peut être intégré avec Swift Package Manager ou CocoaPods ; utilisez une seule méthode pour `native-update` dans votre projet.

Avec SPM :

```
File → Add Package Dependencies → sélectionner le package `native-update`
```

Avec CocoaPods :

```bash
cd ios/App
pod install
```

`npx cap sync ios` suit la configuration choisie. Mélanger SPM et CocoaPods pour ce plugin peut provoquer des conflits de chemins d’en-têtes.

## Modifications d’Info.plist

Pour les vérifications en arrière-plan, ajoutez l’identifiant de tâche et le mode de rafraîchissement dans `ios/App/App/Info.plist` de l’application hôte.

### BGTaskSchedulerPermittedIdentifiers

Le plugin utilise `BGTaskScheduler`. iOS n’exécute que les tâches dont l’identifiant est autorisé. Sans entrée correspondante, `BGTaskScheduler.shared.submit()` renvoie `.notPermitted`.

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

La tâche `BGAppRefreshTask` actuelle vérifie la disponibilité ; elle ne télécharge ni n’applique de bundle. iOS décide quand l’exécuter.

Si vous modifiez cet identifiant dans une copie du plugin, mettez à jour à la fois Info.plist et les constantes de `BackgroundUpdatePlugin.swift`. Les chaînes doivent correspondre exactement. Changer l’identifiant laisse les tâches déjà planifiées par d’anciens binaires avec leur ancien nom jusqu’à une nouvelle planification.

### UIBackgroundModes

La tâche actuelle est une `BGAppRefreshTask`, pas une `BGProcessingTask`.

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

Dans **Signing & Capabilities** de Xcode, activez le mode Background fetch / app refresh pour l’application hôte, puis vérifiez `UIBackgroundModes` dans le build.

La capacité **Remote notifications** n’est pas nécessaire : la notification facultative de disponibilité est locale, sans APNs. Demandez l’autorisation de notification avant d’en dépendre.

Enregistrez la tâche en arrière-plan au démarrage de l’application, afin qu’iOS puisse lancer une vérification même lorsqu’il ouvre l’application sans écran :

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity

Le téléchargement utilise `URLSession` et HTTPS. App Transport Security (ATS) est activé par défaut et refuse HTTP simple. Le fichier Info.plist du framework règle explicitement les options `NSAllowsArbitraryLoads*` sur `false`.

`server start` de la CLI est un serveur d’inspection locale, pas un backend v5 pour appareils. Une exception ATS ne le rend pas compatible. Pour tester sur appareil, utilisez le service hébergé ou un serveur HTTPS respectant le [contrat API](/backend/api-contract).

### Texte d’invitation à la mise à jour

`SKStoreReviewController` gère lui-même le texte d’une demande d’avis. iOS ne fournit pas d’invitation système à mettre à jour le binaire équivalente à Play In-App Updates. Si vous voulez inviter la personne avant d’ouvrir l’App Store, créez cette interface dans votre application puis appelez `NativeUpdate.openAppStore()`.

## Manifeste de confidentialité

Apple exige un manifeste qui déclare l’usage de certaines API à justification obligatoire. Depuis la 5.2.0, le plugin fournit son propre `PrivacyInfo.xcprivacy` avec les deux entrées ci-dessous, et Xcode l’ajoute au rapport de confidentialité de l’application. Une application sur une version antérieure les déclare dans son propre manifeste. Voir la [documentation Apple](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files).

Le code iOS utilise notamment :

- `NSPrivacyAccessedAPICategoryUserDefaults` (`UserDefaults`) pour un état non sensible, comme la date de dernière synchronisation. Motif `CA92.1`.
- `NSPrivacyAccessedAPICategoryFileTimestamp` pour les dates de fichiers de bundles pendant l’installation. Motif `C617.1`.

Exemple de `PrivacyInfo.xcprivacy` dans `ios/App/App/` :

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>CA92.1</string></array>
        </dict>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array><string>C617.1</string></array>
        </dict>
    </array>
</dict>
</plist>
```

Examinez aussi les autres SDK de l’application. Validez l’archive finale avec le rapport Xcode et le résultat du téléversement App Store Connect ; la déclaration complète dépend de toutes vos dépendances.

## Limites de SKStoreReviewController

`requestReview()` appelle `AppStore.requestReview(in:)`. Apple documente au plus trois affichages par personne et par application sur une période de 365 jours. iOS applique sa propre limite et peut ignorer une demande supplémentaire sans erreur.

Le plugin ajoute ses limites locales via `AppReviewConfig` :

- `minimumLaunchCount` vaut 3 par défaut : attendre au moins trois démarrages.
- `minimumDaysSinceInstall` vaut 7 : attendre sept jours après le premier lancement.
- `minimumDaysSinceLastPrompt` vaut 90 : attendre 90 jours après la dernière demande du plugin.

iOS ne confirme pas si la fenêtre est apparue. `shown: true` et son alias `displayed: true` indiquent seulement que l’appel natif s’est terminé. Voir la [référence App Review](/reference/sdk/app-review/overview).

## Règles de l’App Store pour le code téléchargé

La [règle App Store Review 2.5.2](https://developer.apple.com/app-store/review/guidelines/) restreint le code téléchargé qui ajoute ou modifie les fonctions d’une application. L’utilisation de `WKWebView` n’autorise pas sans limite tous les contenus OTA. Gardez le binaire soumis fonctionnel, limitez les bundles aux changements permis par la règle actuelle et examinez chaque publication prévue.

Le plugin remplace seulement les ressources web : HTML, CSS, JavaScript, polices et images. Il ne remplace pas les binaires Swift natifs. La CLI `bundle create` peut placer un fichier `.dylib` dans le ZIP fourni, mais iOS ne l’exécutera pas comme code natif installé.

`min_native_version` permet de coordonner le JavaScript qui exige une nouvelle capacité native. Publiez d’abord le binaire, puis le bundle OTA avec la nouvelle version native minimale ; les binaires plus anciens ne le reçoivent pas.

Deux risques à contrôler :

- **Code téléchargé qui change les fonctions.** Livrez les capacités natives et les changements majeurs dans le binaire soumis. N’utilisez pas l’OTA pour transformer une coquille minimale en une autre application.
- **Application soumise incomplète.** Le binaire installé doit être utilisable sans mise à jour. Testez son premier lancement lorsque la vérification OTA est indisponible.

## Clé de signature

La clé **publique** de confiance est fournie à l’initialisation de l’application. Le SDK n’a pas de méthode `setSigningKey()` et ne récupère pas une nouvelle clé de confiance sur le serveur. Gardez la clé **privée** hors de l’application. Pour faire confiance à une nouvelle clé publique, publiez un nouveau binaire ; voir [Changer les clés de signature](/how-to/rotate-signing-keys).

## Tests TestFlight et Xcode

Pour les demandes d’avis, testez l’appel dans un build de développement. Selon la [documentation StoreKit d’Apple](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29), la vue apparaît en mode développement, alors qu’un build distribué par TestFlight ne l’affiche pas. En production, la plateforme peut supprimer l’affichage ; `shown` ne prouve jamais que la personne a vu la fenêtre.

Pour vérifier la signature d’un bundle, utilisez `npx native-update bundle verify` avec la clé publique fournie par l’application. Une mauvaise paire de clés échoue quelle que soit la méthode de distribution du binaire. Le SDK ne lit pas automatiquement un fichier nommé `native-update.config.js` : l’application doit passer la clé à l’initialisation.

Dans Console.app, filtrez les journaux du processus de l’application :

- `native-update` pour les messages du plugin ;
- `BGTaskScheduler` pour la planification ; vérifiez l’identifiant et le mode de fond du fichier Info.plist compilé en cas d’échec ;
- `SKStoreReviewController` pour examiner les demandes, sans supposer que les journaux prouvent un affichage visible.

## Ce que le plugin ne fait pas sur iOS

**Mises à jour déclenchées par push.** Il peut publier une notification locale de disponibilité après une vérification, mais ne reçoit pas les push APNs et ne lance pas de téléchargement OTA à leur réception. Si vous en avez besoin, intégrez APNs dans l’application hôte.

**Installation forcée depuis l’App Store.** iOS n’a pas de parcours d’installation intégré comme Play. `getAppUpdateInfo()` compare le binaire installé à la version App Store ; `performImmediateUpdate()` ouvre l’App Store. L’application hôte décide de l’accès lorsqu’un ancien binaire est installé.

**watchOS, tvOS et visionOS.** Le plugin cible iOS et n’a pas été testé sur ces plateformes.

## Vérification rapide

```bash
yarn build                    # Compiler l’application web
npx cap sync ios              # Synchroniser le projet iOS
npx cap open ios              # Ouvrir Xcode
```

Sur simulateur ou appareil, `NativeUpdate.sync()` renvoie un `SyncResult` avec `status`, par exemple `UP_TO_DATE` ou `UPDATE_AVAILABLE`. Sur iOS natif, il vérifie la disponibilité sans télécharger ni appliquer. Examinez le résultat et les journaux en cas d’échec.

`NativeUpdate.notifyAppReady()` doit se terminer sans erreur après un affichage réussi. Sans confirmation, un nouveau bundle peut rester en attente puis revenir à la version précédente.

Pour le test final des tâches de fond, utilisez un appareil réel. Activez les vérifications, quittez l’application et consultez l’enregistrement de la tâche ainsi que ses résultats. iOS choisit le moment d’exécution. En développement avec Xcode attaché, LLDB peut simuler l’identifiant enregistré :

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

Ce sélecteur privé sert uniquement au débogage d’un build de développement.

## Pour continuer

- [Guide Android](./android.md).
- [Background Update — Présentation](/reference/sdk/background-update/overview) pour la planification.
- [App Review — Présentation](/reference/sdk/app-review/overview) pour le moment conseillé des demandes d’avis.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
