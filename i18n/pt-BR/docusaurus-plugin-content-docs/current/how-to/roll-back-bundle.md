---
sidebar_position: 3
title: Reverter um pacote com defeito
description: Saiba como conter uma versão OTA defeituosa e restaurar um dispositivo afetado, com reversão automática após falhas de inicialização, pausa de distribuição e retorno ao pacote original do app.
keywords: [reversão native-update, reversão ota, reverter pacote capacitor, versão defeituosa native-update, reversão percentual de distribuição]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Como reverter um pacote com defeito

Você publicou a versão 1.4.0 e os dispositivos estão relatando falhas de inicialização. Primeiro, interrompa novas entregas; depois, escolha como restaurar os dispositivos afetados. Essas ações têm efeitos diferentes: alterar a distribuição no servidor não substitui um pacote já em execução no dispositivo.

## Camada 1 — Reversão automática após falha (já ativa)

Se o pacote defeituoso impedir totalmente a abertura do app, o SDK reverterá a atualização sozinho. O mecanismo funciona assim:

`NativeUpdate.notifyAppReady()` é o sinal do app de que “o novo pacote funciona”. O app chama esse método depois de uma renderização bem-sucedida. Se duas inicializações a frio com o novo pacote terminarem sem essa chamada, o SDK considera o pacote defeituoso e restaura o pacote verificado anterior ou o incluído no app. Não há temporizador; uma abertura lenta não é tratada como falha.

Esse comportamento é ativado por padrão. Para conferir se o pacote foi revertido:

```ts
import { NativeUpdate } from 'native-update';

// After the rollback launch, use active.version in your recovery UI.
const active = await NativeUpdate.current();
```

Duas inicializações a frio sem confirmação acionam a reversão na abertura seguinte.

Se o app chama `notifyAppReady()` e só falha mais tarde durante o uso, a reversão automática não entra em ação: o pacote já foi marcado como verificado. Use a Camada 2 ou 3.

## Camada 2 — Pare de entregar o pacote defeituoso

Interromper a entrega impede que novos dispositivos recebam o pacote, mas os que já o usam continuarão com ele até você publicar uma versão corrigida. Faça isso quando o app abre normalmente, mas algo falha depois (um recurso quebrado, uma regressão ou uma queda acentuada de desempenho).

### Opção A — Defina a distribuição como 0%

No painel, abra **Builds** → a versão afetada → **Stop delivery**. Isso define sua distribuição como `0%`. Também é possível mover o controle de distribuição para zero.

O backend deixa de oferecer essa build aos dispositivos que consultam atualizações. Os que já a baixaram ou instalaram não são afetados. Eles precisam de uma redefinição local explícita, de uma reversão automática por falha de inicialização ou de uma versão corrigida mais recente.

Use essa opção para impedir que mais dispositivos recebam a versão enquanto você investiga.

### Opção B — Pause a versão

Na mesma página da versão, escolha **Pause**. A build permanece no histórico com o estado `paused`.

O backend para de oferecer a versão pausada nas próximas verificações. A pausa não cancela downloads em andamento nem remove pacotes já instalados.

Não tente publicar 1.3.9 como atualização para um dispositivo que já está na 1.4.0. O endpoint de atualização recusa versões anteriores. Publique o código corrigido com um número de versão mais recente.

## Camada 3 — Restaure um dispositivo afetado

Use `reset()` para devolver um dispositivo ao pacote incluído no binário instalado pela App Store ou Play Store. Isso ajuda quando a versão é renderizada, mas quebra um fluxo específico ou afeta um grupo de dispositivos:

```ts
import { NativeUpdate } from 'native-update';

async function restoreBundledVersion() {
  await NativeUpdate.reset();
  await NativeUpdate.reload();
}
```

Ofereça a ação em uma tela de recuperação ou em um fluxo de suporte controlado, com uma mensagem clara de que o app será recarregado. Se você precisar de um pacote OTA verificado anterior em vez do pacote do binário, selecione um que já esteja no dispositivo com `list()` e `set()`.

## O que é registrado

As reversões automáticas após falhas de inicialização são comunicadas ao backend hospedado e contadas na versão. Alterar a distribuição ou executar `reset()` localmente são ações distintas; não presuma que elas aumentem esse contador.

O serviço hospedado registra uma reversão por `/api/v1/analytics/install` quando o SDK informa `status: rollback`. Backends próprios podem implementar o mesmo contrato; veja [Contrato da API](/backend/api-contract).

## Depois da reversão

Após interromper novas entregas, corrija o erro no código, aumente o número de versão e publique a correção normalmente:

```bash
# Assume 1.4.0 was bad and you rolled back to 1.3.9.
# Fix the bug, then:
yarn build
npx native-update bundle create ./dist --version 1.4.1 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.1-*.zip --key ./keys/private-*.pem
# Upload 1.4.1 via the dashboard. Devices on 1.3.9 update to 1.4.1.
```

Mantenha a build defeituosa 1.4.0 pausada ou com distribuição de 0% para preservar seu histórico durante a investigação.

## O que a reversão NÃO faz

**Reverter código nativo.** A reversão OTA troca apenas o pacote de JavaScript, CSS e outros recursos. Se a versão 1.4.0 elevou `min_native_version` para um novo binário, voltar ao pacote 1.3.9 não reverte o binário instalado pela loja. Para regressões em código nativo, publique uma nova versão na loja; OTA não resolve.

**Alcançar dispositivos offline.** Um dispositivo sem conexão não recebe a versão corrigida. Alterar a distribuição no servidor também não remove um pacote já em execução.

**Desfazer danos anteriores.** Se a versão 1.4.0 gravou dados incorretos no backend antes de falhar, reverter o pacote não desfaz essas gravações. Combine a reversão OTA com a limpeza de dados necessária ao incidente específico.

## Verificação

Depois de definir a distribuição como 0% ou pausar a versão:

```bash
curl https://your-backend.example.com/api/v1/updates/check \
  -H "X-API-Key: <test-key>" \
  -H "X-Device-ID: rollback-test-device" \
  -H "X-Current-Version: 1.3.9" \
  -H "X-Platform: android"
# → {"available":false,"message":"..."} -- the bad build is no longer served
```

Se um dispositivo com 1.3.9 ainda receber a oferta de 1.4.0, confira o estado atual e o percentual de distribuição dessa versão no painel e consulte novamente a resposta do backend.

## Relacionados

- [Referência do SDK → Live Update → Métodos → reset](/reference/sdk/live-update/methods#reset) — restaura o pacote incluído no app.
- [Definir uma versão mínima](./set-an-update-floor.md)
- [Gerenciar canais de lançamento](./manage-channels.md) — canais permitem interromper a entrega a um grupo sem afetar os demais.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
