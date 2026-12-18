---
sidebar_position: 1.5
title: iOS nativo (Swift)
description: Actualizaciones firmadas de activos por aire, con reversión y versión mínima, para apps iOS nativas en Swift y SwiftUI con el paquete Swift NativeUpdateSDK.
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS nativo (Swift)

`NativeUpdateSDK` lleva Native Update a una app iOS escrita en Swift o SwiftUI. Usa la misma cuenta, licencia y panel que el plugin de Capacitor.

**Qué actualiza:** un *paquete de activos*, un ZIP con archivos que lee tu app (imágenes, configuración JSON, textos), nunca código. La directriz 2.5.2 de revisión de la App Store no permite que una app nativa descargue código, y el servidor nunca ofrece a una app iOS un paquete de código. Para cambios de código, publica una versión en la App Store; la versión mínima lleva a la gente a ella.

| Paquete | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| Versión | 1.4.0, desde la etiqueta `v5.2.0` del repositorio |
| iOS | 16.0, Swift 5.9 |
| Dependencias | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9. CryptoKit, Security y URLSession vienen con el sistema. |

## Instalar

En Xcode, elige **File → Add Package Dependencies**, escribe `https://github.com/aoneahsan/native-update` y añade la biblioteca `NativeUpdateSDK` al target de tu app. En un `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

El paquete incluye su propio manifiesto de privacidad (`UserDefaults`, motivo `CA92.1`), así que el informe de privacidad de la app lo recoge.

## Iniciarlo

Inicialízalo una vez al arrancar, antes de que cualquier pantalla lea un archivo actualizado. Ahí ejecuta las comprobaciones de arranque en frío: integridad, reversión, binario nuevo.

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

Cuando la primera pantalla ya se muestra y funciona, en cada arranque:

```swift
NativeUpdate.notifyAppReady()
```

## Leer archivos actualizados

`file()` devuelve la copia actualizada del paquete activo, o `nil` cuando el paquete no la tiene. Recurre entonces a la copia incluida en la app:

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## Comprobar y descargar

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` cambia de inmediato. El valor por defecto, `.nextStart`, nunca cambia archivos bajo una pantalla que ya se está mostrando.

## Publicar un paquete

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` marca el ZIP como archivos. A una app de Capacitor o React Native nunca se le ofrece, y a este paquete nunca se le ofrece un paquete web.

## Lo que garantiza

- **Integridad:** un paquete se usa solo cuando su SHA-256 coincide y su firma RSA-SHA256 se verifica con tu clave pública. Ambas se comprueban de nuevo en cada arranque en frío. Las firmas solo pueden desactivarse en una compilación de depuración.
- **Seguridad:** al descomprimir se rechaza cualquier entrada que salga de su carpeta y todo lo que supere los límites de tamaño (100 MB de descarga y 300 MB descomprimidos por defecto).
- **Reversión:** un paquete nuevo que no llega a `notifyAppReady()` en dos arranques en frío se revierte, y ese paquete nunca vuelve a ofrecerse a ese dispositivo.
- **Binario nuevo:** una actualización de la App Store retira los paquetes hechos para la compilación anterior.
- **Disco:** los paquetes viven en Application Support, excluidos de las copias de seguridad. Tras un arranque correcto solo se conservan el paquete activo, su destino de reversión y una descarga preparada.
- **Descargas diferenciales:** si el servidor aún conserva la versión del dispositivo, se descarga un pequeño parche `NUDELTA/1` y se reconstruye el paquete nuevo a partir del actual, que se comprueba igual que una descarga completa. Ante cualquier problema se descarga el completo.

## Versión mínima

`UpdateFloor.check(.coldStart)` al arrancar y `UpdateFloor.check(.resume)` al volver a la app leen la versión más baja que permites en iOS. Por debajo de ella, la app intenta primero su propia actualización de activos, luego muestra tu aviso durante unos arranques y después informa del dispositivo; en modo bloqueo, bloquea. Tu app dibuja el aviso y el bloqueo; `UpdateFloor.updateNow()` abre la página de la App Store.

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

Define la versión mínima en el panel o con `npx native-update floor set <app> --platform ios --min-version 2.0.0`.

## App de ejemplo

`sdk/ios/Example` en el repositorio es una app SwiftUI sobre este paquete: el paquete activo, la comprobación, la descarga para el próximo arranque o para ahora, y el aviso y el bloqueo de la versión mínima.

## Códigos de error

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`, en `NativeUpdateError.code`. Los mensajes nunca contienen rutas de archivos ni claves.
