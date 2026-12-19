---
sidebar_position: 2
title: Guia da plataforma iOS
description: "Configure o native-update em um aplicativo Capacitor para iOS: Info.plist, BGTaskScheduler, modos de segundo plano, ATS, avaliações, Keychain, diretrizes da App Store e manifesto de privacidade."
keywords: [native-update ios, capacitor ios ota, bgtaskscheduler permitted identifiers, skstorereviewcontroller throttling, ios background app refresh native update, app store review guidelines ota]
last_update:
  date: 2026-12-18
  author: Native Update team
---

# Guia da plataforma iOS

No iOS, o `native-update` é um plugin Capacitor escrito em Swift. O SDK chega ao sistema pela ponte Capacitor. Tarefas em segundo plano exigem capacidades no aplicativo anfitrião; redirecionamentos para a App Store e pedidos de avaliação usam APIs da plataforma. Este guia cobre a configuração e as verificações no dispositivo.

O trabalho segue cinco áreas na ordem de integração: versão mínima do iOS e Capacitor, entradas de `Info.plist` (BGTaskScheduler, modos de segundo plano e ATS), manifesto de privacidade, diretrizes da App Store e depuração com TestFlight/Xcode.

## Versão mínima e dependências {#deployment-target-and-dependencies}

`NativeUpdate.podspec` exige `ios.deployment_target = '16.0'`. O `ios/App/Podfile` do aplicativo deve usar essa versão ou uma superior. A versão 5.2.0 foi testada no simulador de iOS; teste o aplicativo atualizado em um dispositivo antes de publicá-lo.

O plugin depende de um único pacote, o [ZIPFoundation](https://github.com/weichsel/ZIPFoundation) 0.9, que descompacta os pacotes; o SPM e o CocoaPods o baixam para você. Swift Package Manager (`File → Add Package Dependencies` no Xcode 15+) e CocoaPods funcionam. Capacitor 9 prefere SPM, mas o plugin aceita ambos. Para SPM:

```
File → Add Package Dependencies → choose the `native-update` package
```

Para CocoaPods:

```bash
cd ios/App
pod install
```

`npx cap sync ios` executa o gerenciador configurado. Misturar SPM e CocoaPods pode funcionar para os pacotes principais do Capacitor, mas causa conflitos de busca de cabeçalhos com `native-update`. Escolha um deles.

## Entradas de Info.plist {#info-plist-additions}

Se ativar verificações em segundo plano, adicione o identificador da tarefa e o modo de atualização ao `ios/App/App/Info.plist` do aplicativo. O iOS lê as capacidades desse arquivo anfitrião.

### BGTaskSchedulerPermittedIdentifiers {#bgtaskschedulerpermittedidentifiers}

As atualizações em segundo plano usam `BGTaskScheduler` (iOS 13+). O iOS só executa tarefas com identificador nessa lista. Sem a entrada, `BGTaskScheduler.shared.submit()` retorna `.notPermitted`, e as consultas não são executadas.

```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

Os identificadores permitem registrar tarefas em segundo plano. O fluxo atual com `BGAppRefreshTask` apenas verifica disponibilidade; não baixa nem aplica pacotes Live Update. O iOS decide quando executar a tarefa.

Se alterar os identificadores num fork, atualize essa chave **e** as constantes de `BackgroundUpdatePlugin.swift` com as mesmas strings. Caso contrário, o iOS rejeita o registro. A troca deixa tarefas já agendadas sem vínculo até a próxima inicialização do aplicativo.

### UIBackgroundModes {#uibackgroundmodes}

O recurso atual usa `BGAppRefreshTask` e exige o modo de atualização em segundo plano. Ele não registra `BGProcessingTask`.

```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
</array>
```

No painel **Signing & Capabilities** do Xcode, ative a capacidade de busca/atualização em segundo plano do aplicativo. Confira `UIBackgroundModes` no binário compilado.

“Remote notifications” não é necessário. O aviso opcional de atualização disponível é uma notificação local após a consulta; não usa APNs. Peça permissão para notificações locais antes de depender dele.

Registre a tarefa em segundo plano quando o aplicativo iniciar, para que o iOS possa fazer uma consulta mesmo ao abrir o aplicativo sem tela:

```swift
import NativeUpdatePlugin

func application(_ application: UIApplication,
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    NativeUpdateBackgroundTask.register()
    return true
}
```

### NSAppTransportSecurity {#nsapptransportsecurity}

O download usa URLSession sobre HTTPS. App Transport Security (ATS) da Apple vem ativo e rejeita HTTP simples. O `Info.plist` do framework do plugin define explicitamente todas as opções `NSAllowsArbitraryLoads*` como `false`, mesmo que o aplicativo permita tráfego arbitrário por engano.

`server start` da CLI serve para inspeção local, não como backend v5 para dispositivos. Uma exceção ATS não o torna compatível. Em testes no dispositivo, use o serviço hospedado ou um backend HTTPS que implemente o [contrato da API](/backend/api-contract).

### Texto opcional para convidar à atualização {#update-prompt-copy-optional}

Para avaliações, o plugin usa `SKStoreReviewController`, e o sistema cuida do texto. O iOS não oferece uma API de convite à atualização equivalente à do Google Play. Se quiser explicar antes de abrir a App Store, apresente o convite na interface React/Vue/etc. do aplicativo e chame `NativeUpdate.openAppStore()` após a confirmação.

## Manifesto de privacidade (iOS 17.4+) {#privacy-manifest-ios-174}

A Apple exige um manifesto de privacidade para APIs que precisam de uma justificativa declarada. Desde a 5.2.0, o plugin traz o próprio `PrivacyInfo.xcprivacy` com as duas entradas abaixo, e o Xcode o inclui no relatório de privacidade do aplicativo. Um aplicativo em uma versão anterior as declara no próprio manifesto. Veja a [documentação da Apple](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files).

O código iOS usa duas categorias relevantes para este exemplo:

`NSPrivacyAccessedAPICategoryUserDefaults` (`UserDefaults`): o plugin guarda estado não sensível, como a data da última sincronização. Motivo `CA92.1` (acesso a informações do próprio aplicativo).

`NSPrivacyAccessedAPICategoryFileTimestamp` (datas de arquivos): o plugin consulta a data de alteração dos arquivos durante a instalação. Motivo `C617.1` (dentro do contêiner do aplicativo ou grupo).

Adicione `PrivacyInfo.xcprivacy` do aplicativo em `ios/App/App/`:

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

Revise o aplicativo e todos os SDKs incluídos para encontrar outras APIs que exigem justificativa. Valide o arquivo final pelo relatório de privacidade do Xcode e pelo resultado do envio ao App Store Connect; as demais dependências podem exigir declarações adicionais.

## Limites do SKStoreReviewController {#skstorereviewcontroller-throttling}

`requestReview()` chama `AppStore.requestReview(in:)`. A Apple documenta o limite de três convites por pessoa, por aplicativo, em 365 dias. O próprio iOS o aplica: chamadas adicionais podem terminar sem mostrar nada.

O plugin acrescenta limites configuráveis em `AppReviewConfig`:

`minimumLaunchCount` (padrão 3): só pede avaliação após esse número de inicializações.

`minimumDaysSinceInstall` (padrão 7): espera esse número de dias após o primeiro uso.

`minimumDaysSinceLastPrompt` (padrão 90): não solicita outro convite dentro desse período. Isso não garante que o sistema mostrará o painel.

O iOS não informa se o convite apareceu. Uma chamada concluída retorna `shown: true` e o alias de compatibilidade `displayed: true`, mas nenhum dos dois comprova que a interface foi mostrada. Trate como tentativa, sem garantia.

Veja a [referência de avaliações](/reference/sdk/app-review/overview) para as opções e o padrão de chamada.

## Diretrizes de avaliação da App Store {#app-store-review-guideline-compliance}

A [diretriz 2.5.2 da App Store](https://developer.apple.com/app-store/review/guidelines/) restringe código baixado que introduz ou altera recursos e funcionalidades. Usar `WKWebView` não aprova automaticamente todo pacote OTA. Mantenha o binário enviado funcional e confira cada versão planejada contra a diretriz atual antes da publicação.

Observe estes dois limites:

O plugin substitui apenas arquivos web — HTML, CSS, JS, fontes e imagens —, não binários Swift nativos. O isolamento do iOS impede executar binários arbitrários do armazenamento do aplicativo. A CLI `bundle create` compactará uma `.dylib` ou código nativo se você apontar para eles, mas a instalação falhará quando o iOS recusar seu carregamento.

Use `min_native_version` para coordenar JavaScript que depende de código nativo novo. Publique primeiro o binário na App Store; depois de uma adoção suficiente, publique o pacote OTA com `min_native_version` igual à versão nova. Binários antigos ignoram o pacote automaticamente.

Verifique também dois riscos no aplicativo:

**Código baixado muda a funcionalidade.** Envie capacidades nativas e novos recursos relevantes no binário submetido. Não transforme uma camada mínima aprovada em outro aplicativo por OTA.

**Aplicativo submetido incompleto.** O binário instalado deve funcionar antes de qualquer atualização. Teste a primeira inicialização sem acesso ao serviço de atualização.

## Uso do Keychain {#keychain-usage}

A chave **pública** de assinatura é fornecida na inicialização. Não existe `setSigningKey()`, e o SDK não baixa uma chave substituta do servidor. Uma nova instalação recebe a chave pública do binário. Mantenha a chave **privada** fora do aplicativo. Para trocar a chave pública confiável, distribua um novo binário; veja [Rotação de chaves](/how-to/rotate-signing-keys).

## TestFlight e depuração no Xcode {#testflight-and-xcode-debugging}

A API de avaliação e a verificação de assinatura merecem atenção nos testes de iOS:

Para avaliações, teste a chamada numa compilação de desenvolvimento. A [documentação StoreKit](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview%28%29) diz que a interface aparece em desenvolvimento, mas não em compilações distribuídas por TestFlight. Em produção, o sistema pode suprimir a solicitação; `shown` não prova exibição.

Para assinaturas, execute `npx native-update bundle verify` com a chave pública configurada no aplicativo. Chaves incompatíveis falham independentemente da distribuição do binário. O SDK não lê `native-update.config.js` pelo nome; o aplicativo precisa passar a chave na inicialização.

Filtros úteis no Console.app, selecionando o processo do aplicativo:

`native-update`: prefixo dos registros do plugin; filtre para ver apenas sua saída.

`BGTaskScheduler`: registros do agendamento. Se as verificações não ocorrerem, examine erros de registro e envio, depois confirme o identificador e o modo de segundo plano no Info.plist compilado.

`SKStoreReviewController`: ajuda a examinar solicitações, mas os registros não comprovam que uma pessoa viu o painel.

## O que o plugin não faz no iOS {#what-the-plugin-does-not-do-on-ios}

**Atualizações iniciadas por push.** O plugin pode mostrar notificações locais de disponibilidade depois de uma consulta em segundo plano no Android e iOS. Não recebe APNs nem usa push para iniciar downloads OTA. Se precisar disso, implemente no aplicativo.

**Atualização forçada pela App Store.** O iOS não oferece instalação de binário dentro do aplicativo como a Play Store. `getAppUpdateInfo()` compara a versão instalada com o catálogo da App Store; `performImmediateUpdate()` abre a loja. O aplicativo decide se bloqueia o acesso em versões antigas.

**watchOS, tvOS e visionOS.** O plugin compila apenas para iOS. O suporte do Capacitor a extensões watchOS é limitado, e o plugin não foi testado nessas plataformas. Registre uma solicitação se precisar.

## Verificação básica no iOS {#smoke-testing-on-ios}

```bash
yarn build                    # Build your web app
npx cap sync ios              # Sync into ios/
npx cap open ios              # Open in Xcode
```

Execute em simulador ou dispositivo e confira:

`NativeUpdate.sync()` na inicialização retorna um `SyncResult` com `status`, como `UP_TO_DATE` ou `UPDATE_AVAILABLE`. No iOS, apenas consulta disponibilidade; não baixa nem aplica. Examine o resultado e os registros se houver falha.

`NativeUpdate.notifyAppReady()` termina sem erro após a interface aparecer. Omitir a chamada deixa o SDK aguardando confirmação, assim como no Android.

Para a verificação final das tarefas, use um dispositivo real. Ative as consultas em segundo plano, saia do aplicativo e examine o registro da tarefa e seus resultados. O iOS determina o horário. Somente para depuração, Xcode pode simular a execução pelo LLDB:

```
e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.aoneahsan.nativeupdate.background"]
```

(Use esse seletor privado apenas em uma compilação de desenvolvimento conectada ao Xcode.)

## Próximos passos {#next-steps}

- Leia o [guia da plataforma Android](./android.md).
- Consulte a [visão geral das atualizações em segundo plano](/reference/sdk/background-update/overview) para o agendamento nas duas plataformas.
- Consulte a [referência de avaliações](/reference/sdk/app-review/overview) para o padrão recomendado de chamadas conforme os limites da Apple.

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
