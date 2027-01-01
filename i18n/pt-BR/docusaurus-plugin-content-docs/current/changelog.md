---
title: Histórico de alterações
description: Histórico de versões do plugin native-update.
sidebar_position: 10
mdx:
  format: md
---


Todas as alterações relevantes deste projeto são documentadas neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), e o projeto adota o [Versionamento Semântico](https://semver.org/spec/v2.0.0.html).

As entradas marcadas como “rascunho de desenvolvimento” nunca foram publicadas no npm. As datas dos lançamentos publicados seguem o registro do npm, inclusive as datas corrigidas das versões 1.0.6, 1.0.7 e 1.4.0.

## [Não publicado]

- Aplicativos de desktop e extensões de navegador têm o próprio pacote, [`native-update-client`](https://www.npmjs.com/package/native-update-client) (primeira versão: 1.0.0, 2026-12-31). `native-update/update-floor` continua igual.

## [5.3.0] - 2026-12-31

### Adicionado

- **`opensLeft` no estado da versão mínima:** quantas vezes o aplicativo ainda abre antes de ser bloqueado, pronto para exibir. É `null` no modo observe, que nunca bloqueia, e nas extensões. `startsLeft` não mudou; a última inicialização dele é a que bloqueia, por isso os aplicativos que o exibiam prometiam uma abertura a mais.
- **`extensionUpdateNow` e `tauriUpdateNow` aceitam a sua própria página da loja ou de download** como terceiro argumento. Ela abre quando o servidor não tem um link da loja.
- **`native-update floor check-policy [folder]`** verifica se a tag Content-Security-Policy do aplicativo compilado deixa a consulta da versão mínima chegar ao servidor.

### Corrigido

- Em uma extensão, Update Now não fazia nada quando o servidor não tinha um link da loja, e o modo block podia deixar as pessoas sem saída. Passe a página da sua extensão como terceiro argumento.

## [5.2.5] - 2026-12-25

### Alterado

- **O Native Update tem domínio próprio.** O painel fica em `nativeupdate.com`, a documentação em `docs.nativeupdate.com` e a API em `https://api.nativeupdate.com/api`. A CLI usa o novo endereço da API por padrão.
- Os aplicativos que as pessoas já têm não precisam de nada: o endereço antigo da API, `nativeupdatebe.aoneahsan.com`, ainda responde a todas as chamadas. Coloque o novo em `serverUrl` na sua próxima versão.
- Quando a CLI aponta para o endereço antigo, ela escreve no stderr uma linha com o novo. A saída no stdout é a mesma.

## [5.2.4] - 2026-12-22

### Alterado

- Apenas interno: os maiores arquivos de código foram divididos em arquivos menores. A API pública, os eventos, os códigos de erro e o comportamento nativo não mudam.
- Android: AndroidX Core 1.20.0, WorkManager 2.12.0, OkHttp 5.5.1 e Gson 2.15.0. Seu app não precisa de uma versão nova do SDK nem do Gradle.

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

- **`native-update deploy --platform android|ios|all`.** Um único aplicativo do Native Update agora pode ter um bundle separado para cada plataforma, o que os bundles Hermes do React Native exigem. O padrão continua sendo `all`.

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
- **Swift Package Manager.** O pacote traz um `Package.swift`, que o `npx cap add ios` usa no Capacitor 9. O CocoaPods (`NativeUpdate.podspec`) continua funcionando.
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

## [5.1.0] - 2026-12-14

### Adicionado

- A versão mínima (camada 3 do fluxo de atualização): a versão mais antiga que cada plataforma de um aplicativo ainda aceita, definida no servidor por aplicativo e plataforma (Android, iOS, desktop, extensão). `checkUpdateFloor({ trigger })` a lê depois da primeira exibição em cada inicialização a frio e ao voltar ao aplicativo, somente on-line e nunca com um temporizador. Abaixo da versão mínima, o plugin executa a atualização imediata do Play no aplicativo (Android) e uma consulta e aplicação OTA pelo caminho verificado de sempre, espera até 10 minutos na primeira execução e depois informa um `notice` com as inicializações restantes. Quando a atualização se torna obrigatória, o modo `observe` mantém o aviso e o modo `block` informa `block`, que o aplicativo mostra em tela cheia com uma única ação, “Atualizar agora”. Um aplicativo web sempre recebe `allow`.
- `getUpdateFloorStatus()`, `dismissUpdateFloorNotice()`, `updateFloorNow()`, `resetUpdateFloor()` e o evento `updateFloorChanged`. `updateFloorNow()` abre a página do aplicativo na loja (o app do Play ou da App Store quando o link é deles).
- Quando a atualização se torna obrigatória, o dispositivo envia um único relatório de dispositivo travado: as últimas 50 tentativas de se atualizar, com códigos de resultado e tempos, plugin, sistema operacional e modelo do dispositivo, tipo de rede, versões instalada e mínima, e um id de instalação aleatório. Depois de se atualizar, ele envia um único sinal de recuperação. Nenhum dos dois leva dados pessoais.
- `native-update/update-floor`: o mesmo cliente sem o Capacitor, para uma janela do Tauri ou uma extensão de navegador, com `extensionUpdateNow`, `extensionUpdateStep`, `tauriUpdateNow` e `tauriUpdateStep` (extensões contam dias, 7 por padrão, em vez de inicializações). A função pura `decideFloor()` é exportada para outros ambientes.
- `native-update floor get <app>` e `native-update floor set <app> --platform <platform>` leem e alteram a versão mínima de um aplicativo pela API de gerenciamento. As configurações omitidas mantêm o valor; uma nova versão mínima recebe o código de versão sugerido.
- A versão mínima precisa da versão do backend que serve `/v1/update-floor`. Com um servidor mais antigo, toda consulta responde `allow`, então nada muda em um aplicativo até que uma versão mínima seja definida.

### Obsoleto

- O native-update 4.x (Capacitor 8) recebe correções de segurança somente até 14 de fevereiro de 2027. Depois disso, não haverá novas versões; use o native-update 5 com o Capacitor 9.

## [5.0.4] - 2026-12-08

### Alterado

- `native-update jobs status --wait` e `deploy --wait` escutam o trabalho em vez de consultá-lo com um temporizador. A resposta do serviço hospedado sobre o trabalho traz um bloco `live` (Supabase Realtime, o canal da própria conta); a CLI entra nele pelo WebSocket nativo do Node, lê o trabalho de novo ao entrar e a cada sinal, e para no limite de dez minutos, como antes. Quando o servidor não envia esse bloco, ou quando a máquina não alcança o socket, a CLI faz leituras espaçadas que começam em 2 s e dobram até 30 s.
- Os links do README e do guia de integração com IA para a documentação terminam em barra, o endereço que o site de documentação serve, então nenhum deles passa por um redirecionamento.
- `native-update monitor` lê uma única vez o `/api/stats` de um servidor próprio e encerra; ele não relê mais a cada cinco segundos. Um servidor sem essa rota recebe uma mensagem que aponta para o painel.
- O servidor de referência em `example-apps/node-express` escuta em `127.0.0.1`, a menos que `HOST` diga outra coisa (antes ele escutava em todas as interfaces enquanto o log dizia loopback), compara as chaves em tempo constante e responde 401 `MISSING_API_KEY` para chave ausente, 401 `API_KEY_INVALID` para uma chave diferente e 400 `MISSING_DEVICE_ID` quando falta o `X-Device-ID`. As ofertas de atualização trazem `payloadType: web_bundle`. Um envio recusado ou um corpo malformado recebe status e mensagem próprios em vez de um `Invalid upload` genérico, e um arquivo de bundle ausente no disco responde 404.

### Corrigido

- `native-update backend create express` gera um servidor que inicia e responde à consulta de atualização do plugin. Até a 5.0.3, o `server.js` gerado importava arquivos que o comando nunca gravava, então `node server.js` parava com `ERR_MODULE_NOT_FOUND`, e as rotas devolviam dados inventados. Agora o comando grava o servidor de referência de `example-apps/node-express` com o `package.json`, o `.env.example`, o `.gitignore` e o README dele; `yarn test` falha quando as duas cópias diferem (ISSUE-33).

### Removido

- `backend create firebase` e `backend create vercel`: nenhum dos dois modelos respondia à consulta de atualização do plugin. Agora os dois param com o código de saída 1 e indicam `backend create express` ou o serviço hospedado. `--with-monitoring` e `--with-admin` exibem um aviso e não mudam nada; eles adicionavam rotas que devolviam números inventados.

- `dist/esm/web.js` e o arquivo de tipos dele: uma cópia sem uso da implementação web, que nada importava. A implementação web registrada não muda.

## [5.0.3] - 2026-12-03

### Corrigido

- No Android, `nativeUpdateNotificationsEnabled=false` permite compilar OTA em primeiro plano, atualizações pela loja e avaliações sem o código de notificações nem suas permissões no manifesto. As chamadas de atualização em segundo plano informam que o suporte a notificações precisa estar ativo. A configuração padrão continua incluindo notificações em segundo plano.

## [5.0.2] - 2026-12-03

### Corrigido

- A CLI usa um gravador ZIP em fluxo para criar pacotes, publicar diretórios e gerar patches do Flutter; a cadeia de dependências vulnerável do `archiver` foi removida. Os arquivos preservam diretórios vazios e nomes Unicode e rejeitam links simbólicos.

## [5.0.1] - 2026-12-03

### Corrigido

- No Android, o plugin lê `plugins.NativeUpdate` da configuração do Capacitor incluída no app. Uma chamada posterior de `initialize()` substitui os campos correspondentes. Se a configuração nativa estiver incompleta, o plugin aguarda a chamada JavaScript.
- Atualizações flexíveis da Play Store emitem `appUpdateReady` após o download e só instalam quando o app chama `completeFlexibleUpdate()` depois da decisão da pessoa. Essa chamada confirma que a Play Store baixou a atualização e informa falhas.
- A referência distingue os códigos de erro emitidos de seis valores reservados para compatibilidade. Licença, histórico do pacote e exemplos foram alinhados ao código distribuído.

## [5.0.0] - 2026-12-01

### Alterado

- Exige dependências pares do Capacitor 9 e compila com os plugins oficiais atuais. A API pública JavaScript, o formato OTA assinado, o protocolo da CLI e o contrato do servidor permanecem iguais.
- Atualiza o plugin Android para AGP 9.4.1, Gradle 9.8.2, compile SDK 37 e min SDK 26. O AGP fornece Kotlin; AndroidX Core passa a usar `androidx.core:core` 1.19.1. As regras R8 para consumidores continuam incluídas.
- Define iOS 16 como alvo mínimo do plugin e restringe a dependência Capacitor do CocoaPods à versão principal 9.
- Publica o mesmo plugin como `native-update-capacitor` na versão 5.0.0. Veja `docs/MIGRATION.md` para as etapas no app que o utiliza.

## [4.4.7] - 2026-12-04

### Corrigido

- As dependências peer dos plugins do Capacitor 8 agora permanecem na linha 8.x. Uma instalação limpa da CLI 4.4.x pelo npm não escolhe mais plugins do Capacitor 9 nem falha antes de o comando iniciar (ISSUE-31).

## [4.4.6] - 2026-11-21

### Alterado

- O README agora tem uma tabela “Available on” com os locais onde o Native Update está disponível (npm, site, painel e documentação), com link para a página de obtenção. Os links do guia de integração com IA foram alinhados. Não houve alteração de código; `SDK_VERSION` acompanha o pacote na versão 4.4.6.

## [4.4.5] - 2026-11-20

### Adicionado
- `set()` aceita `applyOn: 'next-start'`: o pacote é preparado e carrega na próxima inicialização a frio, sem interromper uma tarefa em andamento com um recarregamento. `notifyAppReady()` no mesmo processo não confirma mais um pacote preparado que ainda não foi executado; sua primeira abertura faz isso, e duas aberturas sem confirmação ainda provocam a reversão. O padrão continua `'now'`. Comprovado no Android (Growthify, 2026-11-20: preparado na primeira abertura sem recarregar; executado e confirmado a partir da segunda).
- No iOS, `next-start` deixa a WebView atual intacta. A restauração de um pacote aplicado em uma inicialização a frio no iOS ainda precisa ser comprovada em um Mac.

## [4.4.4] - 2026-11-20

### Corrigido

- **`deploy --ota-tag` e `ota-tag` leem o `versionName` correto** (ISSUE-20). A CLI usava o primeiro `versionName "…"` encontrado em `android/app/build.gradle`; um comentário (ClearHire: `versionName "1.12.0"` em uma nota histórica) ou uma string de mensagem de erro podia definir incorretamente `--min-native` e a versão da tag. Agora ela lê apenas uma instrução `versionName` no início de uma linha, fora de comentários, segue `versionName appVersionName` até `appVersionName = "3.30.0"` e aceita somente `x.y.z` simples.

## [4.4.3] - 2026-11-20

### Alterado

- **O Android registra a reconstrução incremental:** `NativeUpdate: Built <bundle> from a <n>-byte patch` quando a atualização chega como patch `NUDELTA/1`, não como download completo. Comprovado em um telefone com o servidor ativo (patches de 33 KB e 77 KB para um pacote de 326 KB). A ausência da linha indica que foi usado o download completo.
- O exemplo React Capacitor agora chama `notifyAppReady()` depois de `configure()`; sem isso, todos os pacotes eram revertidos após duas aberturas.

## [4.4.2] - 2026-11-20

### Alterado

- **`deploy --ota-tag` e `ota-tag` escolhem a versão da tag automaticamente.** Quando a versão de `package.json` não é maior que o `versionName` nativo (de `android/app/build.gradle` ou `--native-version`), a tag usa o próximo patch desse `versionName`: um app cuja versão web (1.1.11) evolui separadamente do binário (1.3.0) publica `1.3.1-nu1`, versão que seu próximo lançamento pela loja deverá usar. A versão 4.4.1 recusava essa situação. Um `--version` explícito ainda é recusado quando não é maior que a versão nativa.

### Servidor (marcador `2026.11.20.3`)

- Envios aceitam uma tag OTA (`1.16.1-nu2`, até 50 caracteres); antes desse marcador, envios da versão 4.4.1 com `--ota-tag` recebiam 422. A versão principal do canal é escolhida por `version_compare`, portanto uma versão da loja permanece acima de suas próprias tags. O formulário de envio do painel também aceita tags.

## [4.4.1] - 2026-11-20

Tags de versão OTA. Uma correção web agora pode ser publicada pelo ar como `<version>-nu<N>` (por exemplo, `1.16.1-nu2`), permitindo ao app mostrar que a build atual veio por OTA e ainda precisa de uma versão pela loja.

### Adicionado

- **CLI `deploy --ota-tag nu`** publica como `<package.json version>-nu<N>`. N conta as builds OTA existentes nesse canal e versão e volta a 1 quando a versão muda. `--min-native` agora usa por padrão o `versionName` de `android/app/build.gradle`, impedindo que um pacote chegue a um binário antigo sem os plugins chamados pelo código web. Uma versão que não seja maior que esse `versionName` é recusada com orientação para elevar o patch: dispositivos em `1.16.0` nunca recebem `1.16.0-nu1`, pois a tag é ordenada abaixo da própria versão.
- **CLI `deploy --dry-run`** mostra versão, canal e versão nativa mínima, sem enviar nada.
- **CLI `ota-tag`** mostra somente a próxima tag, para scripts que assinam o pacote localmente e precisam usar a mesma versão em `bundle create`.
- **`compareVersions`** é exportado: a regra única de ordenação de versões do plugin, disponível a apps que fazem suas próprias comparações.

### Corrigido

- **Uma só ordenação de versões em todos os lugares** (`src/core/version-order.ts`, Android `VersionOrder.kt`). O JavaScript comparava tags de pré-lançamento como texto; assim, `1.16.1-nu10` vinha antes de `1.16.1-nu9` e `checkForUpdate()` podia informar que a décima build OTA não era uma atualização. Vários auxiliares dividiam `1.16.1-nu1` nos pontos e interpretavam `1-nu1` como 0. O Android ignorava a tag por completo; após uma inicialização a frio, um pacote `-nu2` baixado e aguardando troca podia ser removido por parecer “não mais recente” que o `-nu1` em execução. O `version_compare` do servidor PHP já ordenava corretamente e não foi alterado.

## [4.4.0] - 2026-11-20

Atualizações de código Dart para apps Flutter. O plugin Capacitor não mudou; esta versão inclui a CLI e o protocolo para o SDK Flutter 1.1.0 (`native_update` no pub.dev).

### Adicionado

- **CLI `bundle flutter-patch <release.apk>`** transforma um APK de lançamento em um patch de código Dart (`lib/<abi>/libapp.so`) e grava ao lado a identificação do engine compatível (`.runtime-keys`: SHA-256 do `libflutter.so` desse APK).
- **CLI `deploy --payload-type dart_aot`** envia o patch. `--runtime-keys` substitui a lista de engines; por padrão, a CLI lê o arquivo `.runtime-keys` ao lado.

### Servidor (marcador `2026.11.20.1`)

- Builds podem ter o tipo `dart_aot`. Elas são oferecidas apenas a apps Flutter que solicitam atualizações de código e executam um dos engines compatíveis da build. Outro engine recebe `RUNTIME_MISMATCH`, e nenhum outro SDK recebe esse conteúdo.

### Comprovado em um telefone (servidor ativo)

- O patch carrega na próxima inicialização a frio; se não confirmar a abertura após duas tentativas, é revertido e não volta a ser oferecido (`ROLLED_BACK`). Uma chave de engine incorreta ou assinatura falsificada é recusada. Instalar um APK novo, mesmo mantendo os campos de versão, retira o patch.

## [4.3.0] - 2026-11-19

O protocolo de atualização passa a identificar qual SDK fez a solicitação. É a base para os SDKs nativos de Android, Flutter e React Native que compartilham esta licença e backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Adicionado

- **Toda verificação de atualização envia `X-Client-Sdk: capacitor` e `X-Sdk-Version`** (web, Android e iOS). O servidor os usa para oferecer somente builds que o plugin pode executar.
- **`payloadType` na resposta de verificação** (campo do servidor; apps Capacitor recebem apenas `web_bundle`).
- **CLI `deploy --payload-type <web_bundle|assets>`** (padrão `web_bundle`) e o campo correspondente `payload_type` no envio pela API de gerenciamento (OpenAPI 1.2.0).

### Servidor

- Builds têm um `payload_type`. Uma build `assets` nunca é oferecida a clientes Capacitor ou React Native; um pacote web nunca é oferecido aos SDKs nativos de Android, Flutter ou iOS (`PAYLOAD_NOT_SUPPORTED`). Um cliente anterior à introdução do cabeçalho é tratado como Capacitor, mantendo a entrega de pacotes web aos apps existentes.
- O registro do dispositivo guarda o SDK que fez a comunicação e sua versão.

## [4.2.4] - 2026-11-19

Correções nativas de Android, identificadas e comprovadas em um telefone físico. Como alteram código nativo, os apps precisam de uma nova build (pela loja ou instalação lateral); um pacote OTA não pode levá-las.

### Corrigido

- **OTA no Android não iniciava com `configure({ config })` simples sem `maxBundleSize`.** Campos opcionais eram lidos por getters de `org.json` que lançavam erro quando faltava uma chave; a configuração falhava e OTA ficava desativado. Todos os campos opcionais agora são lidos com segurança para valores nulos (ISSUE-14).
- **Falha na verificação aparecia como “sem atualização”.** A verificação nativa agora registra o motivo da falha e `checkForUpdate()` rejeita com `NETWORK_ERROR`, como na web.
- **`applyUpdate()` não encontrava o pacote baixado no Android.** `list()` retornava os pacotes como string; voltou a retornar um array, permitindo aplicar o pacote sem baixá-lo duas vezes (ISSUE-15).
- **O `configure()` do próprio pacote aplicado era recusado por bloqueio.** Repetir uma configuração idêntica agora funciona; alterá-la continua recusado até `reset()` (ISSUE-16).
- **O pacote aplicado se perdia a cada inicialização a frio.** Seu caminho agora é armazenado onde o Capacitor pode restaurá-lo; um pacote registrado para um binário nativo anterior é aposentado após uma atualização pela loja (ISSUE-17).
- **Pacotes antigos permaneciam no dispositivo para sempre.** Após uma abertura saudável, ficam apenas o pacote ativo, o alvo de reversão e um download preparado mais recente. `delete({ keepVersions })` nunca remove o pacote ativo nem o de reversão (ISSUE-18).
- **Resultados de avaliação no app agora incluem os nomes tipados** `displayed` e `canRequest` no Android e iOS; `shown` e `allowed` permanecem por mais uma versão secundária (ISSUE-11).

## [4.2.3] - 2026-11-16

### Alterado

- A CLI de publicação usa `commander` 15. Comandos e opções não mudaram.
- Os pacotes foram recompilados com Rollup 4.68 em Node 26.13.1 LTS, com dependências nas versões estáveis mais recentes. Sem mudanças na API; o pacote e sua CLI ainda exigem Node 24.16 ou mais recente.

## [4.2.2] - 2026-11-04

### Corrigido

- **“Capacitor plugin "App" already registered” em todos os apps.** As builds incluíam `@capacitor/app` (e `@capacitor/device`) no próprio bundle, registrando o plugin uma segunda vez ao lado da cópia do app. Agora todos os pacotes `@capacitor/*` são externos, e `@capacitor/app` e `@capacitor/device` são dependências pares opcionais. Sem mudança na API.

### Alterado

- `ora` 10 na CLI (exige Node 22, abaixo do mínimo já exigido por este pacote). Dependências nas versões estáveis mais recentes.

## [4.2.1] - 2026-10-30

### Corrigido

- **Builds de lançamento Android com R8.** O plugin agora entrega suas regras R8 a todo app que o usa (`consumerProguardFiles`), dispensando regras próprias em uma build com `minifyEnabled true`. Antes, um app sem Google Play services no classpath parava com `Missing class com.google.android.gms.common.annotation.NoNullnessRewrite` (referência da biblioteca de avaliações do Play Core). Remova qualquer `-dontwarn` acrescentado pelo app para isso. Sem mudança na API.

## [4.2.0] - 2026-10-26

### Adicionado

- **Suspensão de cobrança na verificação de atualização.** `checkForUpdate()` e `getLatest()` agora retornam `held: true`, a `version`/`latestVersion` suspensa e um `heldMessage` quando o serviço hospedado tem uma versão mais recente, mas pausou a entrega porque a conta do desenvolvedor ultrapassou os limites do plano por mais tempo que o período de tolerância. `available` continua `false`, portanto nada é baixado; o app pode mostrar `heldMessage` aos usuários. Funciona na web, Android e iOS. Servidores que não enviam esse campo não são afetados.

## [4.1.2] - 2026-10-26

### Alterado

- **Licença.** A partir desta versão, o pacote é publicado sob a Native Update License (veja `LICENSE`): é gratuito para instalar e usar nos apps que você cria, com uma conta Native Update ou com seu próprio servidor que implemente o contrato de atualização documentado; não pode ser redistribuído isoladamente. Versões anteriores à 4.1.2 mantêm a licença MIT com que foram publicadas. Native Update é um serviço hospedado, não um projeto de código aberto.
- O README e o guia de integração com IA deixam de descrever um backend Laravel pronto para hospedagem própria; as opções suportadas são o serviço hospedado ou seu próprio servidor compatível com o contrato. Sem mudanças no código ou na API.

## [4.1.1] - 2026-10-21

### Alterado

- Atualizadas as dependências compatíveis do Capacitor 8, CLI, build, lint e testes sem alterar a API pública do plugin. TypeScript permanece na linha 6.0 usada pelos projetos.
- Atualizadas as dependências Chalk e Express da CLI incluída. Os pontos de entrada ESM e CommonJS do pacote e a ajuda da CLI instalada foram verificados a partir do tarball candidato.

## [4.1.0] - 2026-09-05

### Corrigido

- **Agora é possível enviar um pacote assinado localmente (ISSUE-08).** `builds.signature` existia, o modelo o expunha e `/v1/updates/check` já o entregava, mas a validação de envio não aceitava assinaturas e nenhum caminho de armazenamento gravava uma recebida. Assim, `native-update bundle sign` gerava um `.sig` separado que não podia chegar ao servidor. Todas as builds ficavam com `signature: null`, e um app com `requireSignature: true` rejeitava o download **no dispositivo**, o que parecia “nenhuma atualização chegou”. `POST /apps/{app}/builds` agora aceita `signature` opcional tanto no painel quanto na API pública, armazena-a e a entrega na verificação.

### Adicionado

- `native-update deploy --signature <file>` e **detecção automática do `.sig` ao lado** gerado por `bundle sign`: o fluxo documentado de assinatura local funciona de ponta a ponta sem exigir que se aprenda uma nova opção.
- `bundle sign` registra `bundleSha256` em seu `.sig`, e `deploy` **recusa** enviar uma assinatura cujo checksum não corresponda ao pacote enviado. O servidor não consegue detectar essa divergência, pois não tem a chave pública para comparar. Sem essa proteção, um `.sig` antigo publicaria uma versão rejeitada por todos os dispositivos.

### Observações

- Uma assinatura fornecida pelo cliente **tem precedência sobre a assinatura do servidor** e nunca é substituída silenciosamente. Assinar o pacote do cliente com a chave do servidor poderia produzir uma versão que falha no dispositivo enquanto todas as verificações do servidor parecem normais.
- O servidor deliberadamente **não** verifica uma assinatura fornecida pelo cliente: ele não possui essa chave pública. A verificação ocorre no dispositivo, com a chave incorporada ao binário, e rejeita a atualização em caso de falha.

## [4.0.2] - 2026-08-06

### Corrigido

- As verificações deixam de oferecer um pacote ativo cuja versão semântica seja igual ou anterior à versão atual do dispositivo. O auxiliar TypeScript público aplica a mesma regra como proteção adicional.
- `current()` informa o `versionName` do binário Android enquanto os recursos web originais estão ativos, impedindo que uma build recém-instalada pela loja seja confundida com a versão `1.0.0` e sofra downgrade.

### Implantação do backend necessária

- Implante a proteção contra downgrade na verificação e confirme que `/api/version` retorna `2026.08.06.2`.

## [4.0.1] - 2026-08-05

### Corrigido

- Removido o estado de instalação aninhado do Yarn do tarball publicado; os metadados normalizados de `bin` e do repositório foram explicitados. O código em execução não mudou desde a 4.0.0.

## [4.0.0] - 2026-08-05

### Adicionado

- **Entrega incremental real.** O backend canônico gera patches determinísticos `NUDELTA/1` de cópia e dados literais a partir das três builds ativas compatíveis mais recentes, armazena apenas patches menores que 85% do arquivo de destino completo e os anuncia na resposta de verificação existente. Web, Android e iOS validam checksum do patch, checksum de origem, limites das operações, tamanho de destino e checksum final; qualquer falha recorre ao pacote completo assinado.
- Na época, foram ativadas verificações por GitHub Actions para plugin, site, backend Laravel, Android, iOS, CLI, exemplos, auditorias de dependências, inspeção do artefato publicado e política de ausência de mapas de código-fonte.
- Testes TypeScript específicos para patches incrementais e testes Laravel de reconstrução e download assinado; a suíte do backend passou a ter 426 testes aprovados (1.253 asserções), além de 83 testes do plugin Android.

### Alterado

- Passa a exigir Capacitor 8, Node.js 24.16+, Java 21, Android API 26+, Android compile/target SDK 36, Gradle 8.14.5 e dependências compatíveis atuais em todas as unidades do monorepo.
- Padroniza o protocolo e todos os verificadores em `RSA-SHA256` (RSASSA-PKCS1-v1_5 com SHA-256), igual ao assinador do backend. Foram removidas alegações incorretas de alternativas RSA-PSS/ECDSA.
- A configuração fica imutável após a inicialização. `setUpdateUrl()` continua obsoleto e sem efeito; para alterar configurações bloqueadas, é necessário chamar `reset()` e depois `initialize()` ou `configure()` novamente.
- Configurações sensíveis do Android passam a usar uma chave AES-256-GCM não exportável do Android Keystore em vez de EncryptedSharedPreferences, que está obsoleto. Entradas do Keychain no iOS ficam restritas ao dispositivo.
- Endpoints que revelam segredos recuperáveis de API e tokens de acesso aceitam somente POST, têm limite de requisições e auditoria, e retornam cabeçalhos no-store. A substituição de keystore valida a estrutura ZIP e envia o novo objeto privado antes de excluir o antigo.

### Corrigido

- Divergências no formato de argumentos e retornos da ponte nativa, métodos ausentes na ponte iOS, inicializações resolvidas duas vezes, auxiliares de segundo plano que não funcionavam, respostas simuladas de workers, rastreamento do cancelamento de downloads, exclusão de ZIPs assinados durante a abertura e verificações inconsistentes de HTTPS, host e caminho.
- Mudanças no plano de assinatura do PayPal agora chamam a operação de revisão compatível com o fornecedor.
- Exemplos publicados e trechos de divulgação agora usam o nome real do pacote, a configuração v4, campos do manifesto assinado, um auxiliar de download compatível com patches incrementais e APIs do Capacitor 8.

### Implantação do backend necessária

- Aplique `2026_08_05_000001_create_delta_patches_table.php`, reconstrua os caches do Laravel, reinicie PHP-FPM quando necessário para OPcache e confirme que `/api/version` retorna `2026.08.05.1`.

## [3.4.2] - 2026-07-25

### Corrigido

- 🔴 **Builds de lançamento Android falhavam em todos os apps consumidores.** `android/build.gradle` chamava `getDefaultProguardFile('proguard-android.txt')`, arquivo rejeitado pelo Android Gradle Plugin atual porque inclui `-dontoptimize`. A chamada é avaliada durante a **configuração**, então `./gradlew :app:processReleaseManifest` e `bundleRelease` falhavam ao avaliar `:native-update`, **mesmo com `minifyEnabled false`**. Agora usa `proguard-android-optimize.txt`, como os demais plugins Capacitor. Apps com um `patch:` local do Yarn para isso podem removê-lo.

### Alterado

- **README reescrito conforme o padrão do pacote** e renomeado de `Readme.md` para `README.md`. O arquivo anterior tinha 24 seções sem âncoras nos títulos, não tinha sumário, incluía um bloco interno de auditoria `## Current State` e usava links relativos (`./LICENSE`, `./CONTRIBUTING.md`, `./docs/deployment/…`) que falham quando o npm exibe o README fora do repositório. Foram acrescentadas seções de limitações, histórico e palavras-chave; todos os links agora são absolutos e foram verificados.
- Acrescentado `funding`; `description` foi encurtado para acompanhar a promessa em uma linha do README.
- **`.npmignore` removido.** Ele coexistia com a lista permitida em `files`, que tem precedência silenciosa, e incluía `CHANGELOG.md`, que `files` envia explicitamente. Foi comprovado que não tinha efeito: o empacotamento com e sem ele gerou listas idênticas de 136 arquivos.

## [3.4.1] - 2026-07-25

### Corrigido

- 🔴 **`require('native-update')` retornava um objeto vazio.** Todos os consumidores CommonJS recebiam `{}` sem erro, enquanto consumidores ESM recebiam as 28 exportações. `package.json` declara `"type": "module"`, fazendo o Node tratar **todo arquivo `.js` como ESM**, mas o artefato CommonJS era gerado como `dist/plugin.cjs.js`. Essa extensão `.js` fazia um arquivo CommonJS real (`exports.X = …`) ser carregado como módulo ES, sem exportações nomeadas. O artefato agora é `dist/plugin.cjs`, cuja extensão impõe CommonJS independentemente de `type`; `main` e `exports["."].require` foram alinhados. Com os mesmos bytes e extensões distintas na mesma pasta: `.cjs` → 28 exportações, `.cjs.js` → 0. `dist/plugin.esm.js` continua ESM.
- **`repository` apontava para o site de documentação**, não para um repositório Git. Assim, `npm repo` e o link Repository do registro não levavam ao código-fonte. Agora usa `git+https://github.com/aoneahsan/native-update.git` com `"type": "git"` explícito.
- **`cli/CLAUDE.md` e `cli/AGENTS.md` estavam incluídos no tarball.** São instruções internas para agentes, sem função no pacote publicado; a entrada `"cli/"` de `files` os incluía. Foram excluídos com `!**/CLAUDE.md` e `!**/AGENTS.md`. O tarball passou de 138 para 136 arquivos, mantendo todos os artefatos reais.

O comportamento em execução para consumidores ESM não mudou.

## [3.4.0] - 2026-07-23

### Adicionado
- **Ciclo completo do app pela API pública de gerenciamento.** Além de builds, `/api/public/v1` passa a criar, editar e excluir **apps**; gerenciar suas **chaves de API** (listar, criar, girar, revelar, restringir, revogar, depreciar e excluir; o segredo é exibido somente na criação, rotação ou revelação); gerenciar a **chave de assinatura** (mostrar chave pública e impressão digital, criar e girar; a chave privada nunca sai do servidor); e guardar um **backup privado do keystore** (enviar e baixar `.zip` de até 10 MB, com visibilidade privada e transmissão apenas pela API, nunca por URL pública). CI e agentes podem provisionar e gerenciar um app de ponta a ponta sem o painel. Especificação legível por máquina: <https://docs.nativeupdate.com/openapi/public-api.json> (agora v1.1.0), com espelho Markdown sem frontmatter em `/raw/*.md`, indexado por `/raw/manifest.json`.
- **Escopo de token `all_apps`.** Um token de acesso pode abranger **todos os apps que você possui**, existentes e futuros, em vez de uma lista fixa. Criar um app com um token restrito a apps específicos vincula automaticamente o novo app a ele. `GET /token` informa `all_apps`.
- **Mais duas permissões de exclusão opcionais.** Além de `builds.delete`, pode-se conceder `apps.delete` e `keys.delete` (ambas desativadas por padrão). Excluir um app ou chave sem a permissão correspondente retorna `403 TOKEN_PERMISSION_DENIED`. Tokens de acesso continuam **exclusivos do painel**; a API não permite criar, girar ou excluir um token.
- **Controles de build:** campo `mandatory` no envio e na edição; proteção `BUILD_NOT_READY` para impedir ativar uma build antes de seu trabalho de envio terminar; pausa e retomada da distribuição por `enabled`, além do percentual (0 interrompe).
- **Novos comandos da CLI** para toda a superfície: `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate` e `apps keystore upload|info|download|delete`. Autenticação por `NATIVE_UPDATE_TOKEN`, como em `deploy`.

### Backend
- Exige implantação: novos controllers e rotas da API pública para CRUD de apps, gerenciamento de chaves de API, chaves de assinatura e backup de keystore; migrações para backup e campo `all_apps` do token; nova execução do seeder de permissões para `apps.delete` e `keys.delete`. 423 testes PHPUnit passaram.

## [3.3.1] - 2026-07-16

### Alterado
- O README passou a documentar a API pública de gerenciamento e os comandos `deploy` e de controle de versões incluídos na 3.3.0. Como usuários de CI e agentes chegam pelo npm, a página inicial do pacote precisava apresentar o recurso.

### Corrigido
- No painel, o formulário de token de acesso renderizava `<Badge>` (elemento de bloco) dentro de `<p>`. Os navegadores fechavam o parágrafo automaticamente e geravam um DOM inválido. O problema foi identificado ao executar a página; typecheck, lint e build não o detectaram.

## [3.3.0] - 2026-07-16

### Adicionado
- **API pública de gerenciamento para apps e versões por HTTP.** O que o painel fazia (listar apps, enviar pacotes, publicar, promover entre canais, ajustar distribuição e excluir) passa a estar disponível em `https://api.nativeupdate.com/api/public/v1` para CI, scripts e agentes. Especificação: <https://docs.nativeupdate.com/openapi/public-api.json>.
- **Tokens de acesso:** nova credencial de usuário (`nu_pat_…`) criada em **Access Tokens** no painel:
  - **Escopo por app.** Marque os apps que o token pode gerenciar; ele não alcança outros. Recursos fora do escopo respondem 404, nunca 403, impedindo a descoberta de apps de outras pessoas.
  - **Permissões separadas.** Todo token tem `manage` implícito (ler, enviar, publicar, promover e distribuir). **`builds.delete` é opcional e desativado por padrão**: um token do CI vazado pode publicar, mas não apagar o histórico.
  - **Recuperável.** Copie o token no painel a qualquer momento ou gire-o; o segredo antigo deixa de funcionar imediatamente, como acontece com as chaves de API do app.
  - Diferente das chaves de API do app (`nu_app_…`), que autenticam o plugin no app. Não são intercambiáveis; a API pública deliberadamente não envia cabeçalhos CORS. Um token de acesso não tem restrição de origem e deve ficar nos segredos do CI, nunca em um navegador.
- **Envios em fila com trabalho consultável.** `POST /apps/{app}/builds` responde **202** com `{job_id, status_url}`: aceito, não publicado. Dispositivos recebem somente builds `active`, então a versão fica invisível até `GET /jobs/{jobId}` retornar `completed`. Em caso de falha, o trabalho informa `error`, a build não entra em produção e o proprietário recebe um e-mail.
- **Novos comandos da CLI**, sem novas dependências:
  - `native-update deploy <webDirOrZip> --app <app> [--wait]` compacta uma pasta quando necessário, envia-a e, com `--wait`, aguarda a publicação. Se falhar, encerra com código diferente de zero, falhando também o pipeline.
  - `native-update token info` · `apps list` · `builds list|promote|rollout|status|delete` · `jobs status`.
  - Autenticação por `NATIVE_UPDATE_TOKEN` (preferível: `--token` aparece no histórico do shell e nos logs do CI); `NATIVE_UPDATE_SERVER` para backends próprios.

### Alterado
- A lógica de envio de pacotes (proteções contra versão duplicada ou inferior, armazenamento síncrono e em fila, promoção sem cópia) foi movida para um `BuildUploadService` compartilhado, evitando diferenças entre painel e API pública. O comportamento do painel não mudou.

### Backend
- Exige implantação: duas migrações (`access_tokens` e `access_token_app`, `api_jobs`) e nova execução de `RolesPermissionsSeeder` para a permissão `access-tokens.manage`.

## [3.2.0] - 2026-07-14

### Adicionado
- **Restrições por cliente para chaves de API: inclua chaves `nu_app_…` diretamente no app, sem precisar de proxy próprio.** No painel (Apps → API Keys → Restrictions), agora você pode limitar cada chave aos seus clientes:
  - **Web:** origens permitidas (exata, como `https://app.example.com`, ou curinga `https://*.example.com`), verificadas pelo cabeçalho `Origin` do navegador. A API pública de atualizações (`/v1/updates/check`, análises e download assinado) pode ser chamada diretamente do navegador (CORS permissivo nessa API; a restrição real é a verificação por chave, não CORS).
  - **Android:** apps permitidos por nome do pacote e SHA-256/SHA-1 do certificado de assinatura.
  - **iOS:** apps permitidos por identificador do bundle.

  Uma chave **sem** restrições continua funcionando de qualquer origem (compatível com versões anteriores). Uma chave restrita usada por um cliente não permitido recebe `403 API_KEY_RESTRICTED`; a resposta não revela a lista permitida.
- **`LiveUpdate.getAppIdentity()`** retorna a identidade do cliente do app (Android: applicationId e SHA-256/SHA-1 do certificado; iOS: ID do bundle; web: `{ platform: 'web' }`). Use-a se você fizer sua **própria** consulta de atualização e acrescente os cabeçalhos `X-Android-*` / `X-Ios-*`. A consulta nativa do plugin os acrescenta automaticamente.

### Observações
- Restrições de Android/iOS exigem um app compilado com **native-update ≥ 3.2.0**. Builds anteriores não enviam cabeçalhos de identidade e são bloqueadas por essas restrições. Restrições web funcionam com qualquer versão.
- Os cabeçalhos de identidade nativa são **informados pelo cliente**, como nas restrições de chaves de API do Google: dificultam reutilização casual entre sites e abuso de cota, mas não impedem um invasor determinado de reproduzi-los manualmente. Somente a verificação de `Origin` na web é imposta pelo navegador.

## [3.1.5] - 2026-07-14

### Alterado
- O link `repository` do npm passou a apontar para o site público de documentação (`https://docs.nativeupdate.com`) em vez do repositório de código privado, que retornava 404 ao público na página do npm. Versão apenas de metadados, sem alterações de código, API ou execução.

## [3.1.4] - 2026-07-14

### Corrigido
- **CLI `bundle create --version <v>` agora funciona.** A opção longa `--version` era capturada por `-V, --version` do comando raiz (por padrão, commander reconhece opções do programa em qualquer ponto da linha). Assim, `native-update bundle create ./dist --version 1.2.0` mostrava a versão da CLI e encerrava sem criar o pacote. O programa e os comandos intermediários agora usam `enablePositionalOptions()`, enviando opções após o subcomando ao comando correto. `-v` curto e `native-update --version` na raiz não mudaram.
- **CLI `bundle create` não falha mais ao importar `archiver`.** `archiver` v8 é ESM e tem apenas exportações nomeadas, sem exportação padrão; `import archiver from 'archiver'` lançava erro ao carregar. A CLI passou para a API v8 (`import { ZipArchive }` e `new ZipArchive({ zlib: { level: 9 } })`); o fluxo `.pipe()`/`.directory()`/`.finalize()` não mudou.

## [3.1.3] - 2026-07-14

### Corrigido
- **[CRÍTICO] Verificações nativas em Android e iOS passam a usar o contrato de rede real.** As duas camadas chamavam o caminho desativado `{serverUrl}/check` sem cabeçalhos de autenticação. No dispositivo, `sync()`, `getLatest()` e verificações em segundo plano diziam silenciosamente “atualizado” para sempre no backend hospedado. Agora chamam `GET {serverUrl}/v1/updates/check?channel=…` com `X-API-Key`, `X-Device-ID` (UUID estável por instalação, criado e persistido), `X-Current-Version` (versão do pacote ativo; antes o Android fixava “1.0.0”), `X-Platform` e `X-App-Version` (versão do binário), e leem os campos da resposta v3 (`version`/`downloadUrl`/`checksum`/`signature`/`size`/`mandatory`/`releaseNotes`).
- **`initialize(PluginInitConfig)` simples também configura as camadas NATIVAS.** `configure`/`initialize` nativos só aceitavam o formato encapsulado `{ config: {...} }` e recusavam o formato simples, impedindo que serverUrl/apiKey chegassem ao Android/iOS. Ambos os formatos, além de `UpdateConfig` aninhado, agora são aceitos e normalizados.
- **`configure({ liveUpdate })` finalmente aceita a chave de API:** novo campo `LiveUpdateConfig.apiKey`, encaminhado ao gerenciador de configuração e às camadas nativas.
- **`getLatest()` implementado na web:** era um stub fixo `{available:false}` e agora usa a implementação compartilhada de `/v1/updates/check`.
- **`@capacitor/filesystem` e `@capacitor/preferences` declarados como `peerDependencies`:** a implementação web os importa diretamente, mas antes eram apenas `devDependencies`; consumidores recebiam falhas de resolução de módulo em execução, sem aviso na instalação.
- **Mensagem útil para chaves antigas:** `INVALID_API_KEY_FORMAT` agora orienta a emitir uma chave `nu_app_…` no painel.

### Adicionado
- **Gerenciamento das chaves de API pelo painel** (backend e página de detalhes): criar (até três chaves ativas por app), girar (substitui o segredo; o anterior deixa de funcionar imediatamente), excluir e revelar para cópia a qualquer momento. As chaves passam a ser guardadas criptografadas junto ao hash de consulta; chaves emitidas antes desta versão só podem ser giradas, não reveladas. Há limites por app com trilha de auditoria no banco: uma criação por hora, uma rotação por hora por chave e limites por ação de 10 em 30 dias e 20 em 180 dias, com resposta 429 indicando quando tentar novamente. A ConfigPage agora gera trechos para copiar com o ID real do bundle do app, a chave de API e a URL canônica do backend.

### Alterado
- **Regra canônica de `serverUrl` documentada em todos os lugares:** `https://api.nativeupdate.com/api`; o plugin acrescenta `/v1/updates/check`. Foram corrigidos exemplos incorretos com `…/api/updates` no conteúdo de IA do site e o domínio antigo `api.nativeupdate.com` em MIGRATION.md.
- **Exemplo node-express implementa o contrato real** (autenticação X-API-Key, nomes corretos dos campos, checksums SHA-256 no envio e comparação de versões semânticas); antes seguia um formato fictício legado.
- **Documentação canônica transferida para [docs.nativeupdate.com](https://docs.nativeupdate.com)** (Docusaurus no GitHub Pages, na época publicado por CI a cada push). README e links do pacote passaram a apontar para lá; URLs `nativeupdate.com/docs/*` redirecionam com 301 para a página correspondente, preservando links já publicados.
- **Tarball npm reduzido.** `files[]` passou a enviar apenas a documentação selecionada (`docs/CHANGELOG.md`, `docs/MIGRATION.md`, `docs/server-requirements.md`, `docs/KNOWN_LIMITATIONS.md`), não a árvore `docs/` inteira: de 321 para 134 arquivos, sem material interno de planejamento no npm.
- **Documentação consolidada e corrigida.** Guias duplicados no repositório (início rápido, recursos, api/, getting-started/, guides/ e exemplos) foram removidos em favor do site de documentação. Os arquivos mantidos passaram a refletir a API real: `configure` aninhado, `SyncResult.status`, `canRequestReview().canRequest`, nomes reais dos eventos, contrato de rede `/v1/updates/check` e domínio correto do backend.

- **Exemplo react-capacitor:** `capacitor.config.ts` perdeu chaves de configuração sem efeito e o bloco antigo `analytics: { provider: 'firebase' }` (Firebase foi removido do SDK na v3.0.0).

## [3.1.2] - 2026-07-14

### Corrigido
- **README do npm atualizado e sem contradições.** Foram retiradas alegações incorretas sobre “yarn workspace / workspace:*” e “três exemplos incluindo backend Firebase” (há dois apps de exemplo; um usa o protocolo `portal:` do Yarn). A seção antiga “What You Need to Build” foi substituída por “What Ships in This Package”; `startImmediateUpdate` passou a `performImmediateUpdate`; o exemplo de atualização passou a usar o fluxo real `SyncResult.status` + `getLatest()`; os requisitos foram corrigidos para Capacitor 8.x e o domínio do backend para `api.nativeupdate.com`.
- **AI-INTEGRATION-GUIDE.md passou a refletir a API real:** `UpdateConfig` aninhado em `configure()`, enum `SyncResult.status`, `download({url, version, checksum})`, `canRequestReview().canRequest`, nomes reais de eventos e contrato `/v1/updates/check` (antes um fictício `GET /api/check`); foram removidos o comando inexistente `bundle upload` e a instrução Gradle antiga de `play:core` (o plugin já inclui Play App Update e Play Review).
- **Visualizador de documentação do site deixou de renderizar a estrutura SPA como Markdown.** As regras de hospedagem respondiam `200 text/html` para arquivos ausentes; agora o visualizador rejeita respostas HTML e tenta o arquivo correto. Assim, `/docs/AI-INTEGRATION-GUIDE` renderiza e “View Raw Markdown” aponta para uma URL `.md` existente.

### Alterado
- **Fonte única para a versão: `package.json` da raiz.** A CLI já o lia; o site passou a incluir o valor em `__APP_VERSION__`, JSON-LD `softwareVersion`, `humans.txt` e `llms-full.txt` durante a build (marcadores {{PKG_VERSION}}), e `cli/package.json` deixou de ter um campo de versão próprio. Nenhum arquivo fixa a versão manualmente.
- **Cópias de `package-docs` do site sincronizadas com a raiz a cada build** (`yarn sync:package-docs`, apenas atualização; novos documentos internos não são publicados), eliminando divergências entre cópias antigas (a pública ainda tinha conteúdo da época da v2.0.0).

## [3.1.1] - 2026-07-13

### Corrigido
- **Verificações de atualização passam a compartilhar UMA implementação do contrato de rede.** O novo `src/core/update-check.ts` implementa `/v1/updates/check`; `plugin.ts`, o gerenciador de versões e a alternativa ativa do agendador em segundo plano usam esse módulo. Os dois últimos chamavam caminhos inexistentes no backend (`/check`, `/updates/latest`), portanto suas verificações remotas nunca funcionavam com o serviço hospedado.

### Alterado
- **Caminhos de versão da loja documentados como pontos de extensão.** Os endpoints `/app-version` usados pelo módulo nativo de atualização pela loja passaram a ser descritos explicitamente (JSDoc e documentação) como extensões para backends próprios, não rotas do serviço hospedado. Sem alterações na API pública.

## [3.1.0] - 2026-07-02

### Adicionado
- **Mapa `exports` em package.json.** Exportações condicionais modernas (`types`/`import`/`require`) com passagem por curingas `./dist/*` e `./cli/*`, preservando imports internos existentes. Campos legados `main`/`module`/`types`/`unpkg` mantidos.
- **`website/.env.production`.** Builds de produção sempre incluem a URL do backend de produção; o `.env` de desenvolvimento pode apontar para localhost.
- **Índice composto `builds(app_id, channel, status, created_at)`.** Cobre a ordenação da busca de atualizações e remove uma ordenação de arquivos da consulta mais frequente.

### Alterado
- **Caminho mais usado da verificação (backend).** As duas gravações por requisição no banco (atividade do dispositivo e evento de análise) passam a ocorrer após a resposta (`dispatch(...)->afterResponse()`). A busca da build mais recente fica em cache por 45 s, invalidado por eventos do modelo. A seleção da distribuição continua individual por dispositivo e sem cache.
- **`analytics:cleanup` também remove `analytics_events`** em lotes de 5.000 linhas. Antes limpava apenas atividade de dispositivos e a tabela de eventos crescia sem limite.
- **`validateUpdate()` na web reutiliza os bytes baixados.** Validar logo após `download()` não baixa o pacote outra vez para calcular o hash.
- **Motor de animação da página inicial carrega sob demanda** (LazyMotion): cerca de 44 KB de framer-motion saem do caminho crítico da primeira renderização.
- **Configuração do Firebase Hosting consolidada** na raiz do repositório, com cache imutável de longa duração para recursos com hash e revalidação para HTML.
- CORS `supports_credentials` foi desativado (autenticação por bearer token não precisa de CORS com credenciais).

### Removido
- Nove chaves de ambiente sem uso em `website/.env` (da época do Firebase), dez linhas de depuração comentadas em `src/web.ts` e dois arquivos de teste de modelos de framework.

### Corrigido
- Divergências na documentação: o backend usa Laravel 13, não 11; a suíte usa PHPUnit, não Pest; o domínio canônico do backend é `api.nativeupdate.com`.

## [3.0.1] - 2026-05-11

### Adicionado
- **Site de documentação.** Um site público Docusaurus foi lançado junto ao site de divulgação, com 58 páginas: referência do SDK (23), da CLI (9), configuração do backend (5), guias de plataforma (3), tutoriais (2), guias práticos (6), conceitos (6), primeiros passos (2), páginas introdutórias e sobre o produto. Cobertura completa de Diátaxis. Fica no repositório irmão `native-update-docs/`; na época, foi implantado no Firebase Hosting em `docs.nativeupdate.com`. Arquivos de descoberta (`robots.txt` com mais de 30 bots de IA permitidos, `llms.txt`, `llms-full.txt`, `humans.txt`, `.well-known/security.txt`, `sitemap-index.json`, `sitemap.xml`) e três blocos JSON-LD por página (WebSite, SoftwareApplication, Organization) para facilitar citações em buscas com IA.
- **`docs/security/PRE-LAUNCH-PENTEST-CHECKLIST.md`.** Lista de segurança com dez seções para inspeção própria, cobrindo dependências, autenticação, autorização, CORS/CSRF, integridade dos pacotes, segurança de arquivos, dados, operações, integração móvel, nove caminhos de ataque específicos e uma conferência final.
- **`docs/PERFORMANCE.md` e `tools/bench/`.** Estrutura de microbenchmarks Vitest para os pontos críticos de checksum SHA-256 e assinatura RSA-SHA256, com metas de calibração e processo de investigação de regressões.
- **Na época, fluxo de CI para pacotes de exemplo.** `.github/workflows/example-bundle.yml` compilava, assinava e anexava um pacote OTA de `example-apps/react-capacitor` a cada GitHub Release; também rodava semanalmente para detectar divergências.
- **Cards de recursos do app de exemplo.** `example-apps/react-capacitor/src/App.tsx` passou a demonstrar App Update (`getAppUpdateInfo` + `openAppStore`), App Review (`canRequestReview` + `requestReview`) e Background Update (controle com `allowMeteredConnection` + `nextCheckTime`), além do fluxo Live Update, com uma seção por recurso.

### Corrigido
- **`website/src/pages/ExamplesPage.tsx`.** Removido o terceiro card de exemplo, que anunciava a pasta `example-apps/firebase-backend`, excluída na v3.0.0. O link do GitHub retornava 404, e a descrição (“manifestos Firestore”) contrariava a própria arquitetura v3 do site.

### Documentação
- **`docs/project-audit/MARKETING-WEBSITE-FINDINGS-2026-05-11.md`**, produzido na nona rodada da auditoria de prontidão para produção. Registra três ações posteriores (espelho MDX desatualizado, ausência da seção Capturas/Demonstração na HomePage e excesso de tamanho da DocsPage) e sete superfícies confirmadas como saudáveis.
- **`docs/MARKETING_WEBSITE_TRACKER.md`** marcado como SUPERSEDED, com encaminhamento para o novo arquivo de resultados.
- **`example-apps/react-capacitor/README.md`** documenta a escolha entre React 18 e 19 (o plugin independe da versão do React; o exemplo fixa React 18 para atender mais leitores).

### Concluído
- **Auditoria de prontidão para produção (dez rodadas)**, iniciada em 2026-05-08 e concluída em 2026-05-11. Registro principal: `docs/tracking/production-readiness-audit-tracker.json`. O processo entrou em intervalo de sete dias; a próxima execução permitida era em 2026-05-18.

## 3.0.0 — rascunho de desenvolvimento (não publicado) — 2026-05-04

### Removido (INCOMPATÍVEL)
- **Backend Firestore.** `backendType: 'firestore'` e o campo `firestore: { … }` foram removidos. O plugin passa a se comunicar por HTTP com um único backend (o serviço hospedado Native Update / implementação Laravel de referência em `backend/`). Apps que usavam Firestore precisam mudar para `serverUrl` + `apiKey`; veja [MIGRATION.md](https://unpkg.com/native-update/docs/MIGRATION.md).
- **Módulo `src/firestore/`.** Foram removidos `FirestoreClient`, `ManifestReader`, `firestore.rules`, `firestore.indexes.json`, tipos de esquema e a exportação pública `FirestoreConfig`.
- **`example-apps/firebase-backend/`.** O exemplo independente com Firebase Cloud Functions foi removido; `example-apps/node-express/` é a implementação HTTP de referência do contrato `/v1/updates/check`.

### Alterado
- Tipos de distribuição, informações do dispositivo e verificação de atualização foram movidos para `src/types/rollout.ts` e reexportados na raiz do pacote. `FirestoreTimestamp` foi substituído por `RolloutTimestamp` (`number | string | Date`) com o auxiliar `toEpochMs()`.
- O serviço de autenticação do site deixou de espelhar perfis no Firestore. O middleware Laravel `ValidateFirebaseToken` já atualizava o registro do usuário a partir de declarações de token verificadas em toda requisição autenticada; o espelho no cliente era redundante.

## [2.0.0] - 2026-04-18

### Nativo (Android e iOS)
- **Nova verificação do pacote ao iniciar.** Em toda inicialização a frio, o plugin recalcula o hash do pacote OTA ativo e o compara ao checksum guardado na instalação. Se o app configurou uma chave pública e o pacote tem assinatura, ela também é verificada novamente. Divergências provocam reversão imediata ao pacote anterior conhecido como funcional e emitem `updateStateChanged` com `status: 'ROLLBACK'`. Fecha uma brecha de alteração no disco em dispositivos com root ou jailbreak.
- **Reversão automática em ciclo de falhas.** Ativar um pacote marca-o como aguardando verificação. Cada inicialização a frio antes de `notifyAppReady()` aumenta um contador; após duas falhas, o plugin volta automaticamente ao pacote anterior. Isso detecta pacotes que derrubam o app antes que ele possa confirmar a abertura.
- Metadados do pacote passam a guardar a assinatura junto ao checksum, permitindo a nova verificação sem manifesto ou novo download.
- **Proteção contra zip-slip e zip-bomb no iOS.** A extração examina cada entrada antes de gravá-la: recusa links simbólicos, caminhos absolutos e caminhos fora da pasta de destino, e limita o tamanho descompactado total a 500 MB. Um pacote malicioso não pode mais sobrescrever arquivos fora do sandbox nem esgotar o armazenamento. (Na época, o Android ainda não extraía pacotes dentro do plugin; quando esse recurso for incluído, a mesma validação será necessária.)
- **Armazenamento seguro sempre ativo.** O Android guarda segredos somente em `EncryptedSharedPreferences` (apoiado no Keystore) e o iOS somente no Keychain. A opção `secureStorage: false` foi removida e, se passada, é ignorada. Na web, a configuração de `initialize()` é sanitizada antes da gravação em `localStorage`: são removidos `apiKey`, `publicKey` na raiz e em `liveUpdate`, e `security.publicKey`, impedindo que um script comprometido ou cache antigo revele a credencial. Apps precisam passar apiKey/publicKey em cada `initialize()`.
- **Tentativas em segundo plano no Android são limitadas e espaçadas.** Os três locais de agendamento (periódico, avulso e ação de notificação) passam `setBackoffCriteria(EXPONENTIAL, 30s)`. O worker limita a cinco tentativas por execução, impedindo que um servidor persistentemente indisponível consuma bateria em um ciclo rápido. Uma execução falha dura cerca de 15 minutos antes do próximo agendamento.
- **Diagnósticos de tarefas em segundo plano no iOS.** Erros de `BGTaskScheduler.submit` são classificados (`.notPermitted`, `.tooManyPendingTaskRequests`, `.unavailable`) e registrados com orientações. `.notPermitted` quase sempre indica ausência do identificador de agendamento no `Info.plist` do app; antes era uma falha silenciosa. Uma solicitação pendente anterior também é cancelada antes do novo agendamento para evitar o caso “já agendado” visto em algumas versões do iOS. O app deve declarar `BGTaskSchedulerPermittedIdentifiers` com `com.aoneahsan.nativeupdate.background` no próprio Info.plist; o plist do framework não é transferido ao bundle do app.

### Segurança (INCOMPATÍVEL)
- **Verificação de assinatura rejeita a atualização quando falha.** Se o app configura `publicKey`, `requireSignature` ou `enableSignatureValidation`, a falta de assinatura agora lança erro. Antes, remover o campo de assinatura do manifesto contornava todas as verificações de integridade.
- **Verificação de checksum rejeita a atualização quando falha.** `verifyChecksum(data, '')` agora lança erro. Todo manifesto de pacote OTA deve incluir um checksum SHA-256; sua ausência é tratada como adulteração.
- **A exigência de versões crescentes persiste entre reinstalações.** O plugin guarda em Preferences a maior versão já aplicada por canal e recusa pacotes anteriores, mesmo se o estado do pacote ativo tiver sido apagado. Fecha um caminho de ataque por downgrade.
- **`setUpdateUrl()` fica obsoleto e sem efeito na execução.** A URL do servidor é definida em `initialize()`. Alterá-la em execução abria um caminho de XSS: uma WebView comprometida poderia apontar atualizações para um servidor hostil. Chame `initialize()` novamente para mudar de servidor.
- **`allowDowngrade` removido de `UpdateOptions`.** Downgrades pertencem a procedimentos de depuração e recuperação, não a uma opção de produção.
- **`enableEncryption`, `encryptionKey` e `encryptionSalt` removidos da API pública.** A criptografia de pacotes só existia no caminho web e nunca foi implementada no Android ou iOS; a opção prometia uma proteção inexistente. Na época, a orientação era assinar pacotes (RSA-PSS/ECDSA) e usar HTTPS; a verificação de integridade do plugin era a proteção correta.

### Backend (native-update/backend)
- A comparação de checksum da chave de API usa `hash_equals` (seguro contra análise de tempo), fechando um vazamento de tempo de resposta byte a byte em tentativas de força bruta contra sufixos curtos.
- O download verifica `build->app_id === authenticated app->id` como proteção adicional à URL assinada.
- Identificadores de dispositivo recebem hash HMAC-SHA256 (chave `APP_KEY`) por um mutator Eloquent antes de entrar em `analytics_events` e `device_activities`. Acesso casual ao banco não permite associar a linha a um dispositivo específico.
- O envio rejeita versões iguais ou inferiores à versão principal do canal, salvo em um fluxo explícito de reversão. Evita downgrades acidentais ou maliciosos em canais ativos.
- Endpoint `GET /api/health` sem autenticação para verificações de disponibilidade da Hostinger.
- `/api/v1/*` recebe `throttle:600,15` por rota, além do limite por chave no middleware.
- Padrões de produção mais restritivos em `.env.example`: `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, `LOG_CHANNEL=daily`, `DB_CONNECTION=mysql`.
- **URLs assinadas de pacotes incluem checksum e app_id no conteúdo assinado**, e `BundleController::download` confere ambos com o registro `Build` antes de transmitir. Reutilizar uma URL cuja build foi arquivada retorna 403 em vez de entregar o pacote antigo.
- **Validade das URLs assinadas ampliada de cinco para 30 minutos e tornada configurável** por `NATIVE_UPDATE_DOWNLOAD_TTL_MIN`. Cinco minutos frequentemente expiravam durante downloads móveis lentos.
- **Downloads de pacotes passam pelo Laravel**, sem redirecionar para a URL do armazenamento; um comentário registra essa regra. Autenticação, limites e auditoria ficam em um só ponto.
- **Decifração da chave de assinatura é memorizada por requisição** em `SigningKey::getPrivateKey()`. `rotate()` e `revoke()` limpam o cache, evitando chaves antigas em workers de longa duração.

### Otimização
- **Correção na retomada de download.** `resumeDownload()` registra se o servidor realmente retornou HTTP 206 (conteúdo parcial) e decide se deve acrescentar o prefixo parcial ou descartá-lo. Antes, um servidor que voltava a HTTP 200 (resposta completa) gerava silenciosamente um pacote corrompido ao gravar o prefixo duas vezes, problema latente em CDNs que não respeitam Range.
- **Espera exponencial com variação aleatória nas novas tentativas.** `downloadWithRetry` acrescenta variação de ±25% a cada intervalo, evitando que muitos clientes tentem novamente ao mesmo tempo após uma falha comum (interrupção da CDN ou reinício do servidor) e sobrecarreguem o servidor em recuperação.
- **Limpeza automática por padrão.** Após aplicar um pacote, o plugin mantém os três últimos (ativo e dois recentes) e exclui os demais. Apps que quiserem manter todos os pacotes precisam passar `cleanupOldBundles: false` explicitamente.

### Pagamentos (INCOMPATÍVEL)
- **Stripe e Cashier removidos; PayPal (`srmklive/paypal`) assume.** O novo `SubscriptionController` oferece `subscribe → activate → cancel / resume / changePlan` com o fluxo de URL de aprovação do PayPal. O endpoint de webhook mudou de `/api/webhooks/stripe` para `/api/webhooks/paypal`, com `PayPalWebhookController` verificando transmissões pela API `verifyWebHook` do PayPal.
- A migração `2026_04_18_000001_add_paypal_provider_to_subscriptions` acrescenta colunas independentes do fornecedor (`provider`, `provider_subscription_id`, `provider_status`, `provider_plan_id`) em `subscriptions`, `subscription_items` e `users`. Colunas legadas `stripe_*` permanecem anuláveis por uma versão para facilitar reversão.
- `.env.example` substitui `STRIPE_*` por `PAYPAL_MODE`, `PAYPAL_LIVE_CLIENT_ID / SECRET / APP_ID`, `PAYPAL_PLAN_PRO`, `PAYPAL_PLAN_ENTERPRISE` e `PAYPAL_WEBHOOK_ID`.
- O modelo `User` deixa de usar o trait `Billable` do Cashier e recebe o auxiliar `activeSubscription()` para o novo esquema.

### Migração
- Apps que dependiam de `allowDowngrade: true` em `UpdateOptions` não conseguem aplicar pacotes antigos. Remova a opção e trate a reversão como fluxo separado.
- Apps que passam `enableEncryption`, `encryptionKey` ou `encryptionSalt` a `initialize()` ou `configure()` têm esses campos ignorados silenciosamente. Use assinatura e checksum para integridade.
- Apps que chamam `setUpdateUrl()` em execução recebem um aviso de obsolescência, e a chamada não tem efeito. Passe `serverUrl` a `initialize()`.

## [1.4.9] - 2026-03-11

### Adicionado
- Leitura de manifestos no Firestore por `backendType: 'firestore'`.
- Consulta segura de manifestos em `apiKeys/{apiKey}/manifests/{channel}`.
- Guia de implementação de backend sem custo com `website + Firestore + Google Drive`.

### Alterado
- Fluxo de publicação do painel alinhado ao envio de recursos ao Google Drive e manifestos ao Firestore.
- Configuração e documentação do painel passaram a recomendar Firestore em vez do antigo caminho `/api/updates`.
- Tipos de configuração do pacote passaram a expor a configuração Firestore para apps de produção.

### Corrigido
- Publicação de manifestos grava o formato completo nos caminhos seguro e de compatibilidade do Firestore.
- Envios de recursos ao Google Drive preservam os nomes corretos dos pacotes ZIP e manifestos gerados.

## [1.4.5] - 2026-02-25

### Alterado
- Todas as dependências atualizadas para as versões mais recentes.
- Suíte de verificação aprovada (81 testes, nenhum aviso de lint).
- Build Gradle do Android verificada (`assembleDebug` aprovado).
- Builds do site e do Firebase Functions verificadas.
- Estado de prontidão para publicação confirmado.

### Manutenção
- Atualizações de pacotes: Capacitor 8.x, TypeScript 5.9.3, Vitest 4.0.18, ESLint 9.39.2.
- Versão mínima do Node.js: 24.13.0.

## [1.0.7] - 2025-08-15

### Corrigido
- **Problemas críticos de build Android:**
  - Dependências da biblioteca Google Play App Update passaram a usar a versão explícita 2.1.0 em vez de variável.
  - Problemas ao resolver `kotlinVersion` foram corrigidos com versão definida no plugin Gradle.
  - Dependências do Google Play Services passaram a usar versões explícitas para evitar erros de resolução.
  - Adicionado `variables.gradle` para melhorar o gerenciamento de variáveis.
  - Os usuários não precisam de intervenção manual.

### Alterado
- Versão do pacote atualizada para 1.0.7.
- Versões de dependências críticas definidas diretamente em `build.gradle` do Android para evitar erros de resolução.

## [1.0.6] - 2025-08-15

### Corrigido
- **Problemas de build Android:**
  - Versão da biblioteca Google Play App Update corrigida da inexistente 18.2.0 para 2.1.0.
  - `MissingPropertyException` de `kotlinVersion` corrigida com definição no bloco `buildscript ext`.
  - Dependência ausente da biblioteca padrão de Kotlin adicionada.
  - Estrutura de `build.gradle` reorganizada para definir o escopo correto das variáveis.

### Correções na documentação
- Referências dos métodos da API alinhadas às definições TypeScript.
- Assinaturas e parâmetros dos métodos corrigidos em toda a documentação.
- Nomes de eventos alinhados aos quatro definidos (`downloadProgress`, `updateStateChanged`, `backgroundUpdateProgress`, `backgroundUpdateNotification`).
- Referências a métodos inexistentes removidas.
- Links quebrados da documentação corrigidos.

### Configuração Android
- kotlinVersion: 1.9.22 (versão estável).
- playAppUpdateVersion: 2.1.0 (versão correta do Google Play).
- playReviewVersion: 2.0.1.
- Todas as dependências passam a usar as variáveis de versão adequadas.

## [1.4.0] - 2026-01-19

### Adicionado

- Implementação TypeScript completa com tipagem estrita.
- Arquitetura central do plugin com design modular.
- Sistema abrangente de tratamento de erros.
- Estrutura de validação de segurança.
- Sistema de gerenciamento de pacotes.
- Gerenciador de downloads com novas tentativas.
- Recursos de gerenciamento de versões.
- Gerenciador de configuração.
- Sistema de logs com vários níveis.
- Gerenciamento de cache.
- Suporte a atualizações em segundo plano.
- Sistema de inicialização do plugin.

### Alterado

- Migração de uma arquitetura baseada em classes para uma funcional.
- Definições de tipos e interfaces aprimoradas.
- Segurança reforçada com validação de entradas.
- Mensagens e códigos de erro melhorados.

### Corrigido

- Dependências circulares removidas.
- Problemas de compilação TypeScript corrigidos.
- Arquivos de teste excluídos corretamente no tsconfig.
- Chamadas `console.log` substituídas por Logger.

## 0.0.2 — rascunho de desenvolvimento (não publicado)

### Adicionado

- Documentação abrangente de todos os recursos.
- Ferramentas de assinatura de pacotes e segurança.
- Pipeline CI/CD com GitHub Actions.
- Exemplo de implementação de servidor de atualizações.
- Modo estrito do TypeScript.
- Suporte à configuração plana do ESLint v9.

### Corrigido

- Vulnerabilidades de segurança no processo de atualização.
- Erros de compilação TypeScript.
- Proteção contra travessia de caminhos.

### Segurança

- HTTPS obrigatório em todos os downloads de atualização.
- Verificação de assinatura RSA adicionada.
- Validação de checksum implementada.
- Suporte à pinagem de certificado adicionado.

## 0.0.1 — rascunho de desenvolvimento (não publicado)

### Adicionado

- Lançamento inicial do plugin Capacitor Native Update.
- Recursos de atualização Live/OTA:
  - Download e gerenciamento de pacotes.
  - Estratégias imediata, em segundo plano e manual.
  - Suporte a atualizações incrementais.
  - Reversão automática de atualizações com falha.
  - Canais de atualização (production, staging, development).
  - Criptografia de ponta a ponta e verificação de assinatura.
  - Verificações de integridade com checksums SHA-256/512.
- Recursos de atualização do app nativo:
  - Consulta de versões nas lojas.
  - Fluxos de atualização imediata e flexível no Android.
  - Abertura direta da loja.
  - Comparação de versões e prioridade da atualização.
- Recursos de avaliação do app:
  - Convites de avaliação no app por APIs nativas.
  - Solicitação em momentos definidos por condições configuráveis.
  - Limite de requisições para respeitar as cotas da plataforma.
- Recursos de segurança:
  - HTTPS obrigatório por padrão.
  - Suporte à pinagem de certificado.
  - Verificação de assinatura com chave pública.
  - Validação e sanitização de entradas.
  - Armazenamento seguro nos keystores das plataformas.
- Suporte às plataformas:
  - Implementação iOS em Swift.
  - Implementação Android em Kotlin.
  - Implementação alternativa para web.
- Definições TypeScript abrangentes.
- App de exemplo que demonstra todos os recursos.
- Documentação extensa:
  - Referência da API.
  - Orientações de segurança.
  - Guia de migração.
  - Visão geral dos recursos.

### Segurança

- HTTPS obrigatório por padrão em todas as operações de atualização.
- Validação de checksum obrigatória em todos os downloads de pacotes.
- Proteção contra travessia de caminhos implementada.
- Armazenamento seguro adicionado para configurações sensíveis.

### Problemas conhecidos

- A configuração do ESLint precisa ser atualizada para compatibilidade com a v9.
- A pinagem de certificado exige configuração manual dos certificados.
- Atualizações incrementais exigem implementação no servidor.
