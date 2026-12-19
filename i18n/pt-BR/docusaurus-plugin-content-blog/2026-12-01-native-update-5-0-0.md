---
slug: native-update-5-0-0
title: Native Update 5.0.0
description: "Notas da versão Native Update 5.0.0: dependências pares do Capacitor 9, AGP 9.4.1 e SDK de compilação 37 no Android, e iOS 16 como mínimo; a API pública não muda."
date: 2026-12-01
mdx:
  format: md
---

Native Update 5.0.0 foi publicado no npm em 1 de dezembro de 2026. As versões de correção, até a 5.0.4, estão abaixo. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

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
