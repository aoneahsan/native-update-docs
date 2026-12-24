---
slug: native-update-5-2-3
title: Native Update 5.2.3
description: "Notas da versão Native Update 5.2.3, com as da 5.2.0 à 5.2.2: atualizações no iOS refeitas, Swift Package Manager, um bundle por plataforma e projetos de exemplo."
date: 2026-12-22
mdx:
  format: md
---

Native Update 5.2.0 foi publicado no npm em 18 de dezembro de 2026, e a 5.2.3 veio em 22 de dezembro. Se você usa uma 5.2 anterior, instale a 5.2.3: ela reúne todas as correções abaixo. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

## [5.2.3] - 2026-12-22

### Adicionado

- **Projetos de exemplo prontos para rodar.** Um aplicativo Capacitor e o servidor Express que entrega as atualizações dele estão públicos em [native-update-examples](https://github.com/aoneahsan/native-update-examples). O link do repositório no npm agora leva até lá.
- A seção de licença do README diz o que o plano gratuito cobre: todos os recursos, 30 aplicativos e 5.000 usuários ativos por mês.

### Alterado

- Compilado com Rollup 5. Os pontos de entrada e a API do pacote são os mesmos da 5.2.2.

## [5.2.2] - 2026-12-22

### Corrigido

- **Web: `checkForUpdate()` não gera mais um erro na primeira visita.** Um navegador que ainda não tem nada instalado recebe uma resposta em vez de um erro.
- **Uma URL de download que o plugin recusa é informada como recusada,** com seu próprio código de erro, e não como falha de rede.
- **O Swift Package Manager volta a instalar o plugin.** Nas versões 5.2.0 e 5.2.1, o `Package.swift` apontava para a pasta do nosso aplicativo de exemplo; agora ele aponta de novo para o plugin.

### Adicionado

- **[`native-update deploy --platform android|ios|all`](/reference/cli/deploy).** Um único aplicativo do Native Update agora pode ter um bundle separado para cada plataforma, o que os bundles Hermes do React Native exigem. O padrão continua sendo `all`.

### Segurança

- O serviço por trás do plugin recebeu uma série de correções em 2026-12-20: endereços de webhook IPv6 tunelados são recusados, excluir a conta e baixar keystores exigem um login recente, e outra conta não consegue mais descobrir quais IDs de aplicativo existem. Não é preciso mudar nada no seu aplicativo.

## [5.2.1] - 2026-12-19

### Corrigido

- **iOS: as consultas em segundo plano funcionam depois que o iOS reinicia o aplicativo.** As configurações, a URL do servidor e a chave ficam guardadas no dispositivo, então uma consulta não precisa mais que o código web rode antes. Adicione `NativeUpdateBackgroundTask.register()` ao seu AppDelegate.
- **iOS e Android: uma versão que foi revertida não é oferecida de novo àquele dispositivo.** Um build corrigido é oferecido normalmente.
- **iOS: o modo em segundo plano é `fetch`.** Os guias anteriores citavam um modo que a Apple não tem. Confira o seu `Info.plist`.

## [5.2.0] - 2026-12-18

### Adicionado

- **As atualizações ao vivo no iOS foram refeitas e comprovadas** no simulador do iPhone 17 (iOS 26). Elas seguem as mesmas regras do Android. Um bundle assinado é aplicado e sobrevive a uma inicialização a frio, e o bundle ativo é servido antes de a primeira página carregar, então os arquivos embutidos nunca piscam na tela. Duas inicializações a frio sem confirmação causam a reversão, uma falha de integridade reverte na hora, um novo build da App Store aposenta os bundles anteriores, e `notifyAppReady()` remove tudo, menos o bundle ativo e o destino da reversão. Os bundles passam para o Application Support, fora do backup; os da versão 5.1.0 e anteriores são migrados na primeira inicialização.
- **[Swift Package Manager](/platforms/ios).** O pacote traz um `Package.swift`, que o `npx cap add ios` usa no Capacitor 9. O CocoaPods (`NativeUpdate.podspec`) continua funcionando.
- **Manifesto de privacidade.** O plugin para iOS declara o uso de UserDefaults e de carimbos de data e hora de arquivos (`PrivacyInfo.xcprivacy`), como exige o App Store Connect.
- **SDK nativo para iOS.** O `NativeUpdateSDK` 1.4.0, um pacote Swift publicado em um repositório público próprio ([aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)), leva atualizações assinadas de recursos, patches delta e a versão mínima a aplicativos nativos em Swift (`sdk/ios/README.md`). O React Native (`native-update-react-native` 1.4.0) agora funciona no iOS com o mesmo núcleo Swift.

### Alterado

- No iOS, `configure()` com as mesmas configurações depois de aplicar uma atualização é resolvido em vez de recusado, como no Android, então o código de inicialização do novo bundle roda. Uma configuração diferente continua sendo recusada até `reset()`.
- No iOS, `requestReview()` usa `AppStore.requestReview(in:)` e responde `shown`/`displayed` e `allowed`/`canRequest`, as mesmas chaves do Android.
- No iOS, `getAppUpdateInfo()` responde `updateAvailable: false` quando o aplicativo não está listado na loja do país do dispositivo, em vez de falhar. `openAppStore()` aceita apenas um id numérico da App Store e abre `apps.apple.com` diretamente.
- As consultas em segundo plano do iOS só são registradas quando o `Info.plist` do aplicativo permite o id da tarefa, então uma entrada ausente não derruba mais o aplicativo na abertura.

### Corrigido

- Os erros do iOS agora chegam ao JavaScript com `code` e `message` corretos. Antes, os dois estavam trocados nas chamadas de atualização da App Store.
- No iOS, `getLatest()` é rejeitado com `NETWORK_ERROR` quando não é possível acessar o servidor, como no Android (ISSUE-14).
