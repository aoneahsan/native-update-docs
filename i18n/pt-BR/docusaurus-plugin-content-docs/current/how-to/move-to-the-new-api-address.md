---
sidebar_position: 9
title: "Mudar para o novo endereço da API"
description: "O servidor do Native Update agora fica em api.nativeupdate.com e o endereço antigo continua respondendo. O que mudar no seu app, nos scripts e nos apps de IA, e quando."
keywords: [endereço api native-update, nativeupdatebe, serverUrl, NATIVE_UPDATE_SERVER]
last_update:
  date: 2026-12-24
  author: Native Update team
---

# Mudar para o novo endereço da API

Em 24 de dezembro de 2026 nosso servidor mudou para `https://api.nativeupdate.com`. O endereço anterior, `https://nativeupdatebe.aoneahsan.com`, continua respondendo a todas as requisições, então um app que você publicou no ano passado ainda recebe as atualizações hoje.

Queremos desligar o antigo um dia. Isso só acontece depois de um mês inteiro sem nenhuma chamada, e seu painel avisa se algo seu ainda usa esse endereço.

## O que muda e o que não muda

| Onde se configura | Antes | Agora |
|---|---|---|
| `serverUrl` no seu app | `https://nativeupdatebe.aoneahsan.com/api` | `https://api.nativeupdate.com/api` |
| `allowedHosts`, se você usa | `nativeupdatebe.aoneahsan.com` | `api.nativeupdate.com` |
| `NATIVE_UPDATE_SERVER` ou `--server` | `https://nativeupdatebe.aoneahsan.com` | `https://api.nativeupdate.com` |
| API de gerenciamento | `https://nativeupdatebe.aoneahsan.com/api/public/v1` | `https://api.nativeupdate.com/api/public/v1` |
| Apps de IA (MCP) | `https://nativeupdatebe.aoneahsan.com/mcp` | `https://api.nativeupdate.com/mcp` |

IDs de app, chaves de API, tokens de acesso e chaves de assinatura continuam iguais. Seus webhooks também: nós é que chamamos você, e a assinatura é feita do mesmo jeito.

## Seu app

Troque o `serverUrl`. Se você usa `allowedHosts`, troque na mesma versão, porque os bundles são baixados do endereço que o seu app chama.

```ts
await NativeUpdate.initialize({
  appId: 'your-app-uuid',
  serverUrl: 'https://api.nativeupdate.com/api',
  allowedHosts: ['api.nativeupdate.com'],
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
});
```

Publique na próxima versão da loja ou envie como atualização ao vivo. Nesse caso, deixe a atualização valer na próxima abertura, e não no meio da sessão: a configuração fica travada assim que `initialize()` é executado.

Quem não atualizar continua no endereço antigo, e ele segue funcionando.

## Scripts e a CLI

Se você nunca definiu um servidor, atualize o `native-update` e pronto: o padrão da CLI já é o endereço novo. Se definiu, troque `NATIVE_UPDATE_SERVER` ou `--server`. Enquanto apontar para o antigo, a CLI escreve uma linha no stderr, então a saída que você processa não muda.

## Apps de IA

Remova o Native Update do Claude, do ChatGPT ou do Cursor e adicione de novo com o endereço novo. O passo a passo de cada um está em [Conectar um app de IA](../developers/assistants.md).

## Como sei que deu certo?

Toda resposta do endereço antigo traz um cabeçalho `Deprecation` e um `Link` para o mesmo caminho no novo. O endereço novo não envia nenhum dos dois.
