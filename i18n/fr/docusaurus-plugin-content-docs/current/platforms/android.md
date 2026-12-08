---
sidebar_position: 1
title: Guide Android
description: "Intégrer native-update à une application Capacitor Android : permissions, manifeste, WorkManager, Play Core, R8, signatures et vérifications avant publication."
keywords: [native-update Android, OTA Capacitor, WorkManager, mise à jour Play, règles R8]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Guide Android

Sur Android, `native-update` est un plugin Capacitor écrit en Kotlin. Le SDK JavaScript l’appelle par le pont Capacitor. Certaines fonctions exigent aussi une intégration dans l’application hôte : mises à jour en arrière-plan, mises à jour intégrées de Play et demandes d’avis. Cette page suit l’ordre habituel d’intégration : versions et permissions, manifeste, contraintes WorkManager, Play Core, puis build de publication.

## Versions Capacitor et Android Gradle

Le fichier `android/build.gradle` du plugin définit minSdk 26, compile SDK 37 et AGP 9.4.1. AGP fournit Kotlin. Le plugin utilise Play App Update 2.1.0 et Play Review 2.0.2. L’application hôte choisit son target SDK et doit respecter les exigences actuelles de Play.

La version 5 ne prend en charge que Capacitor 9. Gardez `@capacitor/core`, `@capacitor/android` et `@capacitor/cli` sur la même version majeure ; mélanger des versions majeures peut provoquer des erreurs `Duplicate class`.

## Permissions

Par défaut, la version Android inclut les notifications pour les mises à jour en arrière-plan. Son manifeste ajoute à celui de l’application `INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `POST_NOTIFICATIONS` et `RECEIVE_BOOT_COMPLETED`. À partir d’Android 13, l’affichage d’une notification exige aussi une autorisation accordée pendant l’utilisation de l’application.

Si votre application utilise uniquement les mises à jour OTA au premier plan, les mises à jour de l’application et les demandes d’avis, ajoutez cette ligne au fichier `android/gradle.properties` de l’application :

```properties
nativeUpdateNotificationsEnabled=false
```

Reconstruisez l’application Android après ce changement : une mise à jour OTA ne peut pas modifier le code natif déjà compilé. Le plugin sélectionne alors son implémentation sans notifications et retire les quatre permissions liées à l’arrière-plan de son manifeste fusionné. Vous n’avez plus à les retirer dans le manifeste de l’application avec `tools:node="remove"`. Vérifiez tout de même le manifeste fusionné final, car une autre bibliothèque peut ajouter des permissions.

Dans ce mode, `enableBackgroundUpdates()`, `scheduleBackgroundCheck()`, `triggerBackgroundCheck()` et `setNotificationPreferences()` signalent que les notifications doivent être activées. `getNotificationPermissions()` indique que la fonction est indisponible et `requestNotificationPermissions()` renvoie `false`. Pour rétablir les notifications en arrière-plan, supprimez la propriété ou définissez-la sur `true`, puis reconstruisez l’application.

## Éléments du manifeste pour l’arrière-plan

Si vous activez les tâches de fond, ajoutez ces deux éléments dans `<application>` du manifeste hôte. Le plugin fournit aussi les extraits dans `android/manifest-additions.xml`. Sans eux, les appels peuvent échouer avec `ServiceNotFoundException` et les actions des notifications ne répondent pas.

```xml
<!-- android/app/src/main/AndroidManifest.xml — sous <application> -->

<!-- Service de premier plan WorkManager -->
<service
    android:name="androidx.work.impl.foreground.SystemForegroundService"
    android:foregroundServiceType="dataSync"
    tools:node="merge" />

<!-- Récepteur des actions de notification -->
<receiver
    android:name="com.aoneahsan.nativeupdate.NotificationActionReceiver"
    android:exported="false">
    <intent-filter>
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_NOW" />
        <action android:name="com.aoneahsan.nativeupdate.UPDATE_LATER" />
        <action android:name="com.aoneahsan.nativeupdate.DISMISS" />
    </intent-filter>
</receiver>
```

`tools:node="merge"` fusionne les attributs du service s’il est déjà déclaré. `android:exported="false"` empêche les applications externes d’appeler le récepteur ; celui-ci traite les actions émises par le plugin.

## Contraintes WorkManager

`enableBackgroundUpdates()` planifie une tâche périodique. Le plugin applique les contraintes suivantes depuis `BackgroundUpdateConfig` :

- `requireWifi` vaut `false` par défaut. Avec `true`, WorkManager utilise `NetworkType.UNMETERED` ; sinon `NetworkType.CONNECTED`, qui peut inclure le réseau mobile payant. La tâche ne fait que vérifier la disponibilité.
- `respectBatteryOptimization` vaut `true` par défaut et active `setRequiresBatteryNotLow(true)`. Le système décide du seuil de batterie.
- `minimumBatteryLevel` et l’exigence de charge ne sont pas appliqués par cette tâche. Ne vous en servez pas comme garanties de distribution.

Doze et App Standby Buckets peuvent retarder les exécutions de plusieurs heures ou jours. WorkManager impose au moins 15 minutes entre deux tâches périodiques ; le plugin impose ce minimum même si `checkInterval` est plus court. Voir la [référence Background Update](/reference/sdk/background-update/overview).

## Mises à jour et avis intégrés de Play

Le plugin apporte Play App Update 2.1.0 et, par défaut, Play Review 2.0.2 ; le build hôte peut remplacer la version. Les mises à jour gérées par Play exigent une installation distribuée par Play. Pour un APK installé autrement, prévoyez un autre parcours.

Google décide si une demande d’avis affiche effectivement la fenêtre ; l’API ne l’indique pas. Un résultat réussi de `requestReview()` signifie seulement que l’appel s’est terminé. Consultez la [référence App Review](/reference/sdk/app-review/overview) pour les limites du plugin.

Pour tester une mise à jour intégrée, distribuez un build de test par Play, rendez disponible une version plus récente et essayez sur appareil. Vous pouvez appeler l’API d’avis en développement, mais un appel réussi ne prouve pas que Play a montré la fenêtre : testez la gestion du résultat sans présumer son affichage.

## Sécurité réseau

Le plugin exige HTTPS pour les points d’accès et les bundles. `server start` de la CLI sert à inspecter localement les bundles ; ce n’est pas un backend v5 pour appareils. Autoriser HTTP dans Android n’ajoute ni le point d’accès v5 manquant ni la prise en charge HTTP du plugin. Pour les essais sur appareil, utilisez le service hébergé ou un serveur HTTPS respectant le [contrat API](/backend/api-contract).

L’[épinglage de certificat](/reference/sdk/security/certificate-pinning) peut ajouter un contrôle de clé publique à HTTPS.

## Règles ProGuard et R8

Le plugin fournit ses règles `android/proguard-rules.pro`, appliquées lorsque l’application hôte active R8. Elles conservent les classes publiques du plugin (`com.aoneahsan.nativeupdate.**`), les classes internes d’OkHttp nécessaires à ALPN, Play Core et AndroidX Security Crypto.

Si votre configuration retire une classe nécessaire, vous pouvez voir :

- `NoClassDefFoundError: com.aoneahsan.nativeupdate.SecurityManager` : vérifiez `getDefaultProguardFile('proguard-android-optimize.txt')` et l’absence d’une règle `-dontkeep` qui neutralise `-keep`.
- `UnsatisfiedLinkError` lié à OkHttp ou Conscrypt : vérifiez les règles de réflexion OkHttp et, si nécessaire, conservez `okhttp3.internal.publicsuffix.PublicSuffixDatabase`.
- `NoSuchMethodError` dans Play Core : vérifiez que la règle `-keep class com.google.android.play.** { *; }` a fusionné.

Exemple de build de publication :

```groovy
// android/app/build.gradle
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'),
                          'proguard-rules.pro'
        }
    }
}
```

## Signatures

La mise à jour intégrée Play exige un binaire signé et distribué par Google Play App Signing. Configurez ce service dans la Play Console lors du premier téléversement AAB en test interne.

La signature OTA du bundle est distincte de celle de l’APK. Quand `requireSignature` est activé, le SDK vérifie la signature RSA-SHA256 des métadonnées avec la clé publique de confiance fournie à l’initialisation. La CLI peut signer avec `bundle sign` ; le backend peut aussi employer sa clé gérée. L’appareil ne lit jamais le fichier `.sig` local. Voir la [référence Sécurité](/reference/sdk/security/overview).

## Points à vérifier avant soumission Play

**Permissions sensibles non déclarées.** Les permissions apportées par le plugin sont courantes, mais d’autres plugins Capacitor peuvent ajouter `CAMERA`, `RECORD_AUDIO` ou `ACCESS_FINE_LOCATION`. Inspectez le manifeste fusionné, par exemple sous `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml`. Les permissions sensibles exigent une explication dans la politique de confidentialité, les déclarations Data Safety et un parcours d’autorisation adapté.

**Notifications.** La tâche de fond vérifie la disponibilité ; elle ne télécharge pas de bundle ni n’affiche une notification permanente de téléchargement. Si vous activez les notifications de disponibilité, déclarez et demandez la permission nécessaire selon votre target Android. Vérifiez le manifeste fusionné et le comportement réel avant soumission.

## Affichage bord à bord et gestes

Android 15 (API 35) impose davantage l’affichage bord à bord. Le plugin utilise les notifications système ; l’interface de l’application hôte doit gérer correctement les `WindowInsets`. Consultez le guide de migration Capacitor 9.

## Vérification rapide sur Android

```bash
yarn build                    # Compiler l’application web
npx cap sync android          # Synchroniser le projet Android
npx cap open android          # Ouvrir Android Studio
```

Sur appareil ou émulateur, `NativeUpdate.sync()` doit renvoyer un `SyncResult` avec `status`, comme `UP_TO_DATE` ou `UPDATE_AVAILABLE`. Il vérifie la disponibilité sans télécharger ni appliquer. Contrôlez le résultat et les journaux de l’appareil en cas d’échec.

`NativeUpdate.notifyAppReady()` après un affichage réussi confirme le bundle actif. Sans confirmation, des démarrages à froid échoués répétés peuvent entraîner un retour arrière.

Pour les vérifications de fond, initialisez le plugin, appelez `NativeUpdate.enableBackgroundUpdates(config)`, puis `NativeUpdate.triggerBackgroundCheck()` pour placer une tâche immédiate dans la file. La promesse confirme la mise en file, pas l’exécution ; vérifiez les journaux de la tâche ou la notification de disponibilité. Observez ensuite la planification périodique sur appareil. Forcer l’arrêt de l’application ne constitue pas un test fiable.

## Pour continuer

- [Guide iOS](./ios.md).
- [Configuration Background Update](/reference/sdk/background-update/config) pour les contraintes complètes.
- Inspectez le manifeste Android fusionné après le premier build.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
