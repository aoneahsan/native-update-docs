---
sidebar_position: 1.5
title: iOS nativo (Swift)
description: Atualizações de arquivos assinadas pelo ar, com reversão e versão mínima, para apps iOS nativos em Swift e SwiftUI com o pacote Swift NativeUpdateSDK.
keywords: [native ios ota, swift asset updates, swiftui over the air update, ios minimum version, NativeUpdateSDK]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# iOS nativo (Swift)

`NativeUpdateSDK` leva o Native Update a um app iOS escrito em Swift ou SwiftUI. Ele usa a mesma conta, licença e painel do plugin Capacitor.

**O que ele atualiza:** um *pacote de arquivos*, um ZIP com arquivos que o seu app lê (imagens, configuração JSON, textos), nunca código. A diretriz 2.5.2 da App Store não permite que um app nativo baixe código, e o servidor nunca oferece um pacote de código a um app iOS. Para mudanças de código, publique uma versão na App Store; a versão mínima leva as pessoas até ela.

| Pacote | `NativeUpdateSDK` (Swift Package Manager) |
|---|---|
| Versão | 1.4.0, a partir da tag `v5.2.0` do repositório |
| iOS | 16.0, Swift 5.9 |
| Dependências | [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9. CryptoKit, Security e URLSession já vêm com o sistema. |

## Instalação

No Xcode, escolha **File → Add Package Dependencies**, digite `https://github.com/aoneahsan/native-update` e adicione a biblioteca `NativeUpdateSDK` ao target do app. Em um `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/aoneahsan/native-update", from: "5.2.0"),
],
targets: [
    .target(name: "App", dependencies: [.product(name: "NativeUpdateSDK", package: "native-update")]),
]
```

O pacote traz o próprio manifesto de privacidade (`UserDefaults`, motivo `CA92.1`), então o relatório de privacidade do app já o inclui.

## Inicialização

Inicialize uma vez na abertura, antes que qualquer tela leia um arquivo atualizado. É ali que ele faz as verificações da inicialização a frio: integridade, reversão, binário novo.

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

Quando a primeira tela já estiver aberta e funcionando, a cada inicialização:

```swift
NativeUpdate.notifyAppReady()
```

## Leia os arquivos atualizados

`file()` devolve a cópia atualizada do pacote ativo, ou `nil` quando o pacote não a tem. Nesse caso, use a cópia que vem no app:

```swift
let flags = NativeUpdate.file("config/flags.json")
    ?? Bundle.main.url(forResource: "flags", withExtension: "json")
```

## Verifique e baixe

```swift
Task {
    switch try await NativeUpdate.checkForUpdate() {
    case .available(let info): try await NativeUpdate.download(info) // used from the next cold start
    case .nativeUpdateRequired: break // ask for an App Store update
    default: break
    }
}
```

`download(info, activation: .now)` troca na hora. O padrão, `.nextStart`, nunca muda arquivos por baixo de uma tela que já está aberta.

## Publique um pacote

```bash
npx native-update bundle sign ./bundle.zip --key ./private.pem
npx native-update deploy ./bundle.signed.zip --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --payload-type assets --wait
```

`--payload-type assets` marca o ZIP como arquivos. Ele nunca é oferecido a um app Capacitor ou React Native, e este pacote nunca recebe um pacote web.

## O que o pacote garante

- **Integridade:** um pacote só é usado depois que o SHA-256 confere e a assinatura RSA-SHA256 é verificada com a sua chave pública. As duas são conferidas de novo a cada inicialização a frio. As assinaturas só podem ser desligadas em um build de depuração.
- **Segurança:** a extração recusa qualquer entrada que saia da sua pasta e qualquer coisa acima dos limites de tamanho (100 MB baixados e 300 MB extraídos, por padrão).
- **Reversão:** um pacote novo que não chega a `notifyAppReady()` em duas inicializações a frio é revertido, e esse pacote nunca mais é oferecido àquele dispositivo.
- **Binário novo:** uma atualização pela App Store descarta os pacotes feitos para o build anterior.
- **Disco:** os pacotes ficam em Application Support, fora dos backups. Depois de uma inicialização saudável, só ficam o pacote ativo, o destino da reversão e um download preparado.
- **Downloads delta:** se o servidor ainda guarda a versão do dispositivo, ele baixa um pequeno patch `NUDELTA/1`, reconstrói o pacote novo a partir do atual e o verifica como um download completo. Qualquer problema leva ao download completo.

## Versão mínima

`UpdateFloor.check(.coldStart)` na abertura e `UpdateFloor.check(.resume)` quando o app volta leem a versão mais baixa que você aceita no iOS. Abaixo dela, o app tenta primeiro a própria atualização de arquivos, depois mostra o seu aviso por algumas inicializações e então informa o dispositivo; no modo bloqueio, ele bloqueia. O seu app desenha o aviso e o bloqueio; `UpdateFloor.updateNow()` abre a página da App Store.

```swift
let status = await UpdateFloor.check(.coldStart)
switch status.verdict {
case .notice: showNotice(minimum: status.minVersion, startsLeft: status.startsLeft)
case .block: showBlock(minimum: status.minVersion)
default: break
}
```

Defina a versão mínima no painel ou com `npx native-update floor set <app> --platform ios --min-version 2.0.0`.

## App de exemplo

`sdk/ios/Example`, no repositório, é um app SwiftUI feito com este pacote: o pacote ativo, a verificação, o download para a próxima inicialização ou para agora, e o aviso e o bloqueio da versão mínima.

## Códigos de erro

`NETWORK_ERROR` · `DOWNLOAD_ERROR` · `CHECKSUM_ERROR` · `SIGNATURE_ERROR` · `EXTRACTION_ERROR` · `INSECURE_URL` ·
`VALIDATION_ERROR` · `NOT_INITIALIZED`, em `NativeUpdateError.code`. As mensagens nunca contêm caminhos de arquivos nem chaves.
