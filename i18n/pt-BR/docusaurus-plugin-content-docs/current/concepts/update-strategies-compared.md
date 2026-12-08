---
sidebar_position: 3
title: Escolher quando aplicar uma atualização
description: Compare a instalação imediata e na próxima abertura dos pacotes Native Update e entenda o alcance das verificações em segundo plano.
keywords: [momento da atualização native-update, próxima abertura OTA Capacitor, applyUpdate, downloadUpdate, verificações em segundo plano]
last_update:
  date: 2026-12-02
  author: Equipe Native Update
---

# Escolher quando aplicar uma atualização

Native Update separa consulta, download e aplicação de um pacote. No Android e no iOS, `sync()` consulta versões disponíveis; não baixa nem aplica. Depois que `checkForUpdate()` encontra uma atualização, seu aplicativo escolhe quando instalá-la.

## Dois fluxos de instalação

| Fluxo | Chamadas do SDK após encontrar uma atualização | O que a pessoa vê |
|---|---|---|
| Aplicar agora | `downloadUpdate()` e `applyUpdate(bundle.bundleId)` | A WebView recarrega com o novo pacote. O estado que estava apenas na memória se perde. |
| Aplicar na próxima abertura | `downloadUpdate()` e `set({ ...bundle, applyOn: 'next-start' })` | A sessão atual continua; o novo pacote entra na próxima inicialização completa. |

Para a maioria dos aplicativos, a próxima abertura é a opção mais tranquila. Mostre o progresso do download e explique quando a atualização entrará. Em uma ação “Atualizar agora” iniciada pela pessoa ou diante de uma correção urgente, aplique logo após baixar e verificar o pacote. Salve antes qualquer trabalho que se perderia com o recarregamento.

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Para aplicar o pacote baixado nesta sessão, substitua a chamada `set()` por `await NativeUpdate.applyUpdate(bundle.bundleId)` depois de explicar o que acontecerá.

## O que `updateStrategy` faz

O tipo de configuração contém `updateStrategy`, e exemplos antigos podem sugerir valores como `on-app-resume` ou `manual`. Na implementação atual de `sync()` para Android e iOS, esses valores não formam uma política automática de instalação comum às plataformas. Não dependa de `updateStrategy` para baixar, preparar ou aplicar uma versão. Use as chamadas explícitas acima e teste o momento escolhido no seu aplicativo.

## Verificações em segundo plano

`enableBackgroundUpdates()` agenda consultas dentro dos limites do sistema operacional. Os workers atuais de Android e iOS informam disponibilidade; não baixam previamente um pacote Live Update, mesmo com `autoInstall` configurado. Uma consulta em primeiro plano na abertura ou retomada continua útil, seguida da decisão de baixar e aplicar tomada pelo aplicativo.

## Escolha prática

1. Chame `checkForUpdate()` ao abrir ou retomar o aplicativo.
2. Se houver uma versão, mostre o aviso ou estado de progresso adequado.
3. Baixe com `downloadUpdate()`.
4. Use `set({ ...bundle, applyOn: 'next-start' })` para trocar depois ou `applyUpdate()` quando o recarregamento imediato for esperado.
5. Chame `notifyAppReady()` após a nova versão renderizar corretamente, para que a reversão por falha ao iniciar distinga uma abertura saudável de um travamento.

Leia [Como as atualizações OTA funcionam](./how-ota-updates-work.md), [Métodos do Live Update](/reference/sdk/live-update/methods) e [Visão geral do Background Update](/reference/sdk/background-update/overview) para acompanhar o ciclo completo.

## Manutenção

A [equipe Native Update](/about) mantém `native-update` e esta página.
