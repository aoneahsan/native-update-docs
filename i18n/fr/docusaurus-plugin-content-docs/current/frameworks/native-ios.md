---
sidebar_position: 1.5
title: iOS natif (Swift)
description: Mises à jour de ressources signées à distance, avec retour arrière et version minimale, pour les apps iOS natives en Swift et SwiftUI, avec le paquet Swift NativeUpdateSDK.
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS natif (Swift)

`NativeUpdateSDK` apporte Native Update à une app iOS écrite en Swift ou SwiftUI. Elle utilise le même compte, la même licence et le même tableau de bord que le plugin Capacitor.

**Ce qu’il met à jour :** un *bundle de ressources*, un ZIP de fichiers lus par votre app (images, configuration JSON, textes), jamais du code. La règle 2.5.2 de l’App Store interdit à une app native de télécharger du code, et le serveur ne propose jamais de bundle de code à une app iOS. Pour un changement de code, publiez une version sur l’App Store ; la version minimale y amène vos utilisateurs.

| Paquet | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| Version | 1.4.0, depuis l’étiquette `v5.2.0` du dépôt |
| iOS | 16.0, Swift 5.9 |
| Dépendances | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9. CryptoKit, Security et URLSession sont fournis par le système. |

## Installation

Dans Xcode, choisissez **File → Add Package Dependencies**, saisissez `https://github.com/aoneahsan/native-update` et ajoutez la bibliothèque `NativeUpdateSDK` à la cible de votre app. Dans un `Package.swift` :

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

Le paquet fournit son propre manifeste de confidentialité (`UserDefaults`, motif `CA92.1`), que le rapport de confidentialité de l’app reprend.

## Démarrage

Initialisez-le une fois au lancement, avant qu’un écran ne lise un fichier mis à jour. Il y lance les contrôles du démarrage à froid : intégrité, retour arrière, nouveau binaire.

```swift
import NativeUpdateSDK

@main
struct MyApp: App {
    init() {
        let config = try! NativeUpdateConfig.Builder(
            serverUrl: "https://nativeupdatebe.aoneahsan.com/api",
            apiKey: Secrets.nativeUpdateKey,         // the app's nu_app_ key
            publicKey: Secrets.nativeUpdatePublicKey // verifies every bundle
        ).build()
        try? NativeUpdate.initialize(config)
    }
    var body: some Scene { WindowGroup { ContentView() } }
}
```

Dès que le premier écran s’affiche et fonctionne, à chaque démarrage :

```swift
NativeUpdate.notifyAppReady()
```

## Lire les fichiers mis à jour

`file()` renvoie la copie mise à jour du bundle actif, ou `nil` si le bundle ne la contient pas. Revenez alors à la copie intégrée à l’app :

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## Vérifier et télécharger

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` bascule immédiatement. La valeur par défaut, `.nextStart`, ne modifie jamais les fichiers sous un écran déjà affiché.

## Publier un bundle

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` indique que le ZIP contient des fichiers. Il n’est jamais proposé à une app Capacitor ou React Native, et ce paquet ne reçoit jamais de bundle web.

## Garanties

- **Intégrité :** un bundle n’est utilisé qu’une fois son SHA-256 confirmé et sa signature RSA-SHA256 vérifiée avec votre clé publique. Les deux sont revérifiés à chaque démarrage à froid. Les signatures ne peuvent être désactivées que dans un build de débogage.
- **Sécurité :** la décompression refuse toute entrée qui sort de son dossier et tout ce qui dépasse les limites de taille (100 Mo téléchargés, 300 Mo décompressés par défaut).
- **Retour arrière :** un nouveau bundle qui n’atteint pas `notifyAppReady()` en deux démarrages à froid est annulé, et ce bundle n’est plus jamais proposé à cet appareil.
- **Nouveau binaire :** une mise à jour depuis l’App Store retire les bundles faits pour le build précédent.
- **Disque :** les bundles sont stockés dans Application Support, exclus des sauvegardes. Après un démarrage sain, seuls le bundle actif, sa cible de retour arrière et un téléchargement en attente sont conservés.
- **Téléchargements différentiels :** si le serveur conserve encore la version de l’appareil, celui-ci télécharge un petit correctif `NUDELTA/1`, reconstruit le nouveau bundle à partir de l’actuel et le vérifie comme un téléchargement complet. Au moindre problème, il télécharge le bundle complet.

## Version minimale

`UpdateFloor.check(.coldStart)` au lancement et `UpdateFloor.check(.resume)` au retour dans l’app lisent la version la plus basse que vous acceptez sur iOS. En dessous, l’app tente d’abord sa propre mise à jour de ressources, affiche ensuite votre avis pendant quelques démarrages, puis signale l’appareil ; en mode blocage, elle bloque. Votre app dessine l’avis et l’écran de blocage ; `UpdateFloor.updateNow()` ouvre la page App Store.

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

Réglez la version minimale dans le tableau de bord ou avec `npx native-update floor set <app> --platform ios --min-version 2.0.0`.

## App d’exemple

`sdk/ios/Example`, dans le dépôt, est une app SwiftUI construite sur ce paquet : le bundle actif, la vérification, le téléchargement pour le prochain démarrage ou immédiat, et l’avis et le blocage de la version minimale.

## Codes d’erreur

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`, dans `NativeUpdateError.code`. Les messages ne contiennent jamais de chemins de fichiers ni de clés.
