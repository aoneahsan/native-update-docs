---
sidebar_position: 1
title: Android natif (Kotlin et Java)
description: "Mises à jour OTA signées des ressources, mises à jour intégrées Google Play et demandes d’avis dans une application Android Kotlin ou Java avec com.aoneahsan:native-update-android."
keywords: [OTA Android natif, ressources Kotlin, mise à jour intégrée Android, avis Play Kotlin, native-update-android]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Android natif (Kotlin et Java)

`com.aoneahsan:native-update-android` apporte Native Update aux applications Android écrites en Kotlin ou Java. Cette bibliothèque utilise le même compte, la même licence et le même tableau de bord que le plugin Capacitor.

**Ce qu’elle met à jour :** un *bundle de ressources*, c’est-à-dire un ZIP de fichiers que votre application lit (images, configuration JSON, textes), jamais du code. Google Play ne permet pas à une application native de télécharger du code et le serveur ne lui propose pas de bundle de code. Pour modifier le code, publiez une version dans le store ; l’aide à la mise à jour Play de la bibliothèque permet d’y orienter les personnes.

| Élément | Valeur |
|---|---|
| Package | `com.aoneahsan:native-update-android` |
| Version | 1.3.0 |
| Android | minSdk 26, compilation API 36, Java 21 |
| Dépendances | kotlinx-coroutines, androidx.activity, Play app-update et review. Aucune bibliothèque HTTP. |

## Installation

La bibliothèque est distribuée sur GitHub Packages, qui exige un jeton GitHub même pour lire un package. Créez un jeton limité à `read:packages` et gardez-le hors du dépôt, dans `~/.gradle/gradle.properties` ou dans une variable d’environnement.

```kotlin
// settings.gradle.kts
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("https://maven.pkg.github.com/aoneahsan/native-update")
            credentials {
                username = providers.gradleProperty("gpr.user").orNull ?: System.getenv("GITHUB_ACTOR")
                password = providers.gradleProperty("gpr.key").orNull ?: System.getenv("GITHUB_TOKEN")
            }
        }
    }
}

// app/build.gradle.kts
dependencies {
    implementation("com.aoneahsan:native-update-android:1.3.0")
}
```

## Démarrage

Appelez `init` dans `Application.onCreate`, avant qu’un écran lise un fichier susceptible d’être mis à jour. La bibliothèque y exécute les contrôles de démarrage à froid : intégrité, retour à la version précédente et nouveau binaire.

```kotlin
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        NativeUpdate.init(
            this,
            NativeUpdateConfig.Builder(
                serverUrl = "https://nativeupdatebe.aoneahsan.com/api",
                apiKey = BuildConfig.NATIVE_UPDATE_KEY,          // clé nu_app_ de l’application
                publicKey = BuildConfig.NATIVE_UPDATE_PUBLIC_KEY, // vérifie chaque bundle
            ).build(),
        )
    }
}
```

Lorsque le premier écran est affiché et fonctionne, confirmez à chaque démarrage :

```kotlin
NativeUpdate.notifyAppReady()
```

## Lire les fichiers mis à jour

Reprenez dans le bundle les chemins des ressources de l’APK : `config/flags.json` dans le ZIP remplace `assets/config/flags.json`. `file()` renvoie la copie mise à jour, ou `null` si le bundle actif ne la contient pas.

```kotlin
val flags = NativeUpdate.file("config/flags.json")?.readText()
    ?: assets.open("config/flags.json").bufferedReader().readText()
```

## Vérifier et télécharger

```kotlin
lifecycleScope.launch {
    when (val result = NativeUpdate.checkForUpdate()) {
        is UpdateCheckResult.Available -> NativeUpdate.download(result.info) // utilisé au prochain démarrage à froid
        is UpdateCheckResult.NativeUpdateRequired -> Unit // demander une mise à jour du store
        else -> Unit
    }
}
```

`download(info, Activation.NOW)` bascule immédiatement. Le réglage par défaut, `NEXT_START`, ne modifie pas les fichiers sous un écran déjà affiché. Depuis Java, chaque appel est `@JvmStatic` ; utilisez `checkForUpdateAsync` et `downloadAsync`, dont les callbacks s’exécutent sur le thread principal.

## Publier un bundle

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` indique que le ZIP contient des fichiers. Une application Capacitor ou React Native ne reçoit jamais ce type de bundle, et cette bibliothèque ne reçoit jamais un bundle web.

## Version minimale {#update-floor}

Définissez dans Native Update une version minimale pour l’application. Un appareil qui exécute une version plus ancienne essaie de se mettre à jour seul, prévient ensuite la personne qui l’utilise et, en mode blocage, s’arrête sur un plein écran de blocage. L’application lit la version minimale une fois le premier écran d’un démarrage à froid dessiné, puis à chaque retour. Rien ne tourne sur une minuterie.

```kotlin
// After the first frame of a cold start. In onResume, pass FloorTrigger.RESUME.
lifecycleScope.launch {
    val floor = UpdateFloor.check(this@MainActivity, FloorTrigger.COLD_START)
    when (floor.verdict) {
        FloorVerdict.NOTICE -> if (!floor.noticeDismissed) showUpdateNotice(floor.startsLeft)
        FloorVerdict.BLOCK -> showUpdateBlock()
        FloorVerdict.WAIT, FloorVerdict.ALLOW -> Unit
    }
}

UpdateFloor.dismissNotice()                                        // the notice's close button
lifecycleScope.launch { UpdateFloor.updateNow(this@MainActivity) } // Update Now
```

Sous la version minimale :

1. L’appareil se met d’abord à jour seul : mise à jour immédiate de Play sur Android, puis un bundle signé pour le prochain démarrage. Lors de cette première exécution, le verdict est `WAIT` pendant 10 minutes au plus (l’attente de première exécution fixée avec la version minimale) : votre application n’affiche encore rien. Rappelez `UpdateFloor.status(context)` à `floor.waitUntil` ou au prochain retour dans l’application ; aucune requête n’est envoyée.
2. Chaque démarrage à froid suivant affiche votre avis avec le nombre de démarrages restants. Un retour dans l’application ne compte jamais comme un démarrage.
3. Au troisième de ces démarrages (réglable de 1 à 50), l’appareil envoie à Native Update un rapport d’appareil en retard avec son journal de mise à jour. En mode blocage, votre application affiche le blocage à partir de là ; en mode observation, le mode par défaut, l’avis reste.
4. Un appareil qui atteint la version minimale envoie un signal de rétablissement.

L’avis et le blocage sont les écrans de votre application, avec vos mots : le SDK ne dessine rien. Mettre à jour ouvre le lien Play indiqué avec la version minimale, tout autre lien HTTPS indiqué, ou la fiche Play de cette application. Hors ligne, aucun démarrage n’est compté et aucun rapport n’est envoyé ; l’appareil s’en tient à la dernière version minimale lue. Un rapport contient les versions, le système, le modèle, le type de réseau et le journal de mise à jour, sous un identifiant d’installation aléatoire créé par le SDK, et rien de personnel.

`UpdateFloorOptions(storeUpdate = false)` ou `UpdateFloorOptions(otaUpdate = false)` saute cette étape de la mise à jour automatique. Java : `UpdateFloor.checkAsync(activity, FloorTrigger.COLD_START, callback)`, ainsi que `statusAsync`, `updateNowAsync` et `resetAsync`.

Pour aller plus loin : [Définir une version minimale](/how-to/set-an-update-floor).

## Garanties

- **Intégrité :** un bundle n’est utilisé qu’après validation de sa somme SHA-256 et de sa signature RSA-SHA256 avec votre clé publique. Les deux contrôles sont répétés à chaque démarrage à froid. La désactivation des signatures n’est possible que dans un build débogable.
- **Sécurité de l’extraction :** les entrées qui sortent du dossier cible (Zip-Slip) et les fichiers dépassant les limites sont refusés. Par défaut, les limites sont de 100 Mo au téléchargement et de 300 Mo après extraction.
- **Retour arrière :** si un nouveau bundle ne reçoit pas `notifyAppReady()` dans les deux démarrages à froid, la bibliothèque revient à la version précédente et ne propose plus ce bundle au même appareil.
- **Nouveau binaire :** une version issue du store ou installée autrement retire les bundles destinés à l’ancienne version native.
- **Espace disque :** après un démarrage réussi, seuls restent le bundle actif, sa cible de retour arrière et un téléchargement préparé.
- **Téléchargements différentiels (à partir de la 1.2.0) :** si le serveur conserve la version actuelle de l’appareil, celui-ci télécharge un correctif `NUDELTA/1`, reconstruit le nouveau bundle et le vérifie comme un téléchargement complet. En cas de problème, il revient au bundle complet.

## Mise à jour et avis intégrés de Play

```kotlin
private val updateLauncher = registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }

lifecycleScope.launch { PlayAppUpdate.startImmediate(this@MainActivity, updateLauncher) }

override fun onResume() {
    super.onResume()
    lifecycleScope.launch { PlayAppUpdate.resumeIfInProgress(this@MainActivity, updateLauncher) }
}

if (PlayReview.shouldAsk(successes, lastAskedMs, System.currentTimeMillis())) {
    lifecycleScope.launch { PlayReview.request(this@MainActivity) }
}
```

Seul le parcours immédiat est proposé : le parcours flexible redémarrerait l’application dès la fin du téléchargement. Un build installé hors de Google Play reçoit `NOT_PLAY_INSTALL` ; orientez ces personnes vers votre page de téléchargement.

## Codes d’erreur

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` · `VALIDATION_ERROR` · `NOT_INITIALIZED`, disponibles dans `NativeUpdateException.code`. Les messages ne contiennent ni chemins de fichiers ni clés.
