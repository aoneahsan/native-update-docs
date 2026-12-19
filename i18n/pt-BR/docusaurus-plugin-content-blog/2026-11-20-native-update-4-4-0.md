---
slug: native-update-4-4-0
title: Native Update 4.4.0
description: "Notas da versão Native Update 4.4.0: patches de código Dart para aplicativos Flutter pela CLI, oferecidos apenas ao mecanismo para o qual foram compilados."
date: 2026-11-20
mdx:
  format: md
---

Native Update 4.4.0 foi publicado no npm em 20 de novembro de 2026. As versões de correção, até a 4.4.7, estão abaixo. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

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
