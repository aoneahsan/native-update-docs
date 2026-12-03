---
sidebar_position: 3
title: Guia da plataforma web
description: Como o Native Update se comporta no navegador e como um aplicativo web publicado recebe uma nova versão.
keywords: [native-update web, capacitor web, atualização service worker, PWA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Guia da plataforma web

No navegador, o plugin usa a implementação web em vez da ponte de Android ou iOS. O código compartilhado do aplicativo continua disponível, mas a atualização segue um caminho diferente da OTA nativa.

## Verificações de atualização

Na web, `getLatest()` consulta o registro atual do service worker para saber se há um worker aguardando. `checkForUpdate()` informa esse resultado no formato habitual. `sync()` solicita uma atualização do registro e, se houver um worker aguardando, envia `SKIP_WAITING` e retorna `UPDATE_AVAILABLE`. Ele não baixa nem descompacta um ZIP nativo.

A publicação web fornece os novos arquivos do navegador. Um worker de PWA sem cache pode assumir o controle das abas abertas quando a nova versão está pronta; o aplicativo deve buscar os dados atuais novamente, sem forçar uma recarga. Registre esse worker na inicialização do aplicativo. Não consulte atualizações com `setInterval` nem conte com `sync()` para instalar um pacote nativo no navegador.

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // O service worker assume o controle; busque os dados atualizados.
}
```

## Outros métodos no navegador

`current()`, `list()`, `set()` e `delete()` mantêm um inventário local de pacotes para compatibilidade do SDK. Esse inventário não substitui os arquivos web publicados. `notifyAppReady()` marca o pacote simulado atual como saudável. `reload()` recarrega a página quando o aplicativo chama o método explicitamente.

`getAppUpdateInfo()` não informa uma atualização do binário da loja na web. `performImmediateUpdate()`, `startFlexibleUpdate()` e `completeFlexibleUpdate()` não estão disponíveis. `requestReview()` não mostra uma janela nativa da loja; o resultado informa `shown: false` e `displayed: false`. Use um link próprio se precisar de uma página de avaliação na web.

`configure({ config })` aceita a configuração do plugin. O endereço do servidor de atualização, quando usado, deve ser HTTPS. Chaves sensíveis não ficam guardadas entre sessões do navegador; forneça-as a cada inicialização. `getSecurityInfo()` informa as configurações de segurança, não a impressão digital da chave.

## Teste o caminho correto

Para a web, gere e sirva o resultado real do build; depois confira o service worker e a resposta de rede de uma nova publicação. Para baixar pacotes, verificar assinaturas, ativar versões e reverter após falhas de inicialização em Android ou iOS, teste um build nativo. O comando local `server start` do CLI serve metadados para inspeção; não é um backend de atualização v5 para dispositivos.

Veja [Métodos de Live Update](/reference/sdk/live-update/methods) e [Visão geral de Background Update](/reference/sdk/background-update/overview) para os contratos de cada plataforma.

## Manutenção

A [equipe Native Update](/about) mantém o `native-update` e esta página.
