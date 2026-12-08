---
sidebar_position: 2
title: Background Update — métodos
description: Referência dos oito métodos da API Background Update do native-update, incluindo agendamento, estado e permissões de notificação.
keywords: [enableBackgroundUpdates, scheduleBackgroundCheck, triggerBackgroundCheck, requestNotificationPermissions, native-update background métodos]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — métodos

Esta página descreve os métodos públicos de Background Update. As assinaturas foram copiadas de `src/definitions.ts` no repositório do plugin.

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';
import type {
  BackgroundUpdateConfig,
  BackgroundUpdateStatus,
  BackgroundCheckResult,
  NotificationPreferences,
  NotificationPermissionStatus,
} from 'native-update';
```

Todos os métodos retornam `Promise<T>`. Trate rejeições e examine sua estrutura antes de ler um código de erro: erros da ponte nativa e da Web podem ser diferentes. Veja [Segurança — códigos de erro](../security/error-codes.md).

---

## `enableBackgroundUpdates(config)` {#enablebackgroundupdates}

```typescript
enableBackgroundUpdates(config: BackgroundUpdateConfig): Promise<void>
```

Registra a tarefa no agendador do sistema operacional. A configuração é persistida; aberturas posteriores do aplicativo não precisam registrá-la novamente. É idempotente: repetir a mesma configuração não faz nada, enquanto uma configuração diferente substitui o agendamento.

**Parâmetros:** veja todos os campos de [`BackgroundUpdateConfig`](./config.md).

A plataforma nativa pode rejeitar valores inválidos. No Android, tarefas periódicas do WorkManager não são exatas e têm intervalo mínimo; esta API não exige `SCHEDULE_EXACT_ALARM` para intervalos curtos solicitados.

```typescript
await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,
  updateTypes: [BackgroundUpdateType.BOTH],
  requireWifi: true,
});
```

:::tip Identificador da tarefa no iOS
O plugin iOS atual registra `com.aoneahsan.nativeupdate.background`. Adicione esse identificador fixo ao `BGTaskSchedulerPermittedIdentifiers` do aplicativo host. O campo `taskIdentifier` da configuração não o substitui.
:::

---

## `disableBackgroundUpdates()` {#disablebackgroundupdates}

```typescript
disableBackgroundUpdates(): Promise<void>
```

Cancela a tarefa registrada. Para retomar, chame `enableBackgroundUpdates(config)` com a configuração completa.

```typescript
await NativeUpdate.disableBackgroundUpdates();
```

Use no controle “pausar atualizações em segundo plano” das configurações do aplicativo ou temporariamente em testes automatizados.

---

## `getBackgroundUpdateStatus()` {#getbackgroundupdatestatus}

```typescript
getBackgroundUpdateStatus(): Promise<BackgroundUpdateStatus>
```

Retorna dados da tarefa registrada: última execução, próxima execução agendada, contagens de sucesso e falha, e último erro. Útil em uma tela de diagnóstico de atualizações em segundo plano.

**Retorna** [`BackgroundUpdateStatus`](#backgroundupdatestatus).

```typescript
const status = await NativeUpdate.getBackgroundUpdateStatus();
console.log(`Background updates: ${status.enabled ? 'on' : 'off'}`);
console.log(`Last check: ${status.lastCheckTime ? new Date(status.lastCheckTime) : 'never'}`);
console.log(`Failures: ${status.failureCount}`);
```

### `BackgroundUpdateStatus` {#backgroundupdatestatus}

| Campo | Tipo | Descrição |
|---|---|---|
| `enabled` | `boolean` | Informa se a tarefa está registrada. |
| `lastCheckTime` | `number?` | Milissegundos Unix da verificação mais recente, qualquer que seja o resultado. |
| `nextCheckTime` | `number?` | Milissegundos Unix da próxima verificação *agendada*; o sistema pode executá-la antes ou depois. |
| `lastUpdateTime` | `number?` | Milissegundos Unix da verificação mais recente que encontrou uma atualização; não significa que um bundle foi aplicado. |
| `currentTaskId` | `string?` | ID atribuído pelo sistema à execução atual; preenchido apenas enquanto ela ocorre. |
| `isRunning` | `boolean` | `true` se uma verificação está em andamento. |
| `checkCount` | `number` | Número acumulado de verificações desde a primeira ativação. |
| `failureCount` | `number` | Número acumulado de verificações que falharam. |
| `lastError` | `UpdateError?` | Falha mais recente, quando houver. |

---

## `scheduleBackgroundCheck(interval)` {#schedulebackgroundcheck}

```typescript
scheduleBackgroundCheck(interval: number): Promise<void>
```

Altera apenas o intervalo de uma tarefa em segundo plano sem reenviar os outros campos. Equivale a chamar `enableBackgroundUpdates()` com a mesma configuração e outro `checkInterval`.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `interval` | `number` | Intervalo solicitado em **milissegundos**; o sistema pode ampliá-lo. |

As implementações nativas agendam a tarefa novamente; não exigem uma ativação anterior.

```typescript
// Switch from "every 6 hours" to "every hour" without changing other config:
await NativeUpdate.scheduleBackgroundCheck(3_600_000);
```

---

## `triggerBackgroundCheck()` {#triggerbackgroundcheck}

```typescript
triggerBackgroundCheck(): Promise<BackgroundCheckResult>
```

Solicita uma verificação imediata de disponibilidade. No Android, enfileira uma tarefa única do WorkManager e retorna antes de ela terminar; consulte os logs da tarefa ou uma notificação posterior. No iOS, aguarda a verificação e retorna seu resultado. Não interprete a resolução da Promise no Android como verificação concluída.

**Retorna** [`BackgroundCheckResult`](#backgroundcheckresult).

**Pode lançar** `NETWORK_ERROR` ou `NOT_CONFIGURED`.

```typescript
await NativeUpdate.triggerBackgroundCheck();
// On Android, this acknowledges the queued worker. Read its later result separately.
```

Se um botão “Verificar agora” precisa do resultado imediato nas duas plataformas, chame `checkForUpdate()` explicitamente.

### `BackgroundCheckResult` {#backgroundcheckresult}

| Campo | Tipo | Descrição |
|---|---|---|
| `success` | `boolean` | `true` quando a verificação terminou sem erro. |
| `updatesFound` | `boolean` | `true` quando algum dos `updateTypes` configurados encontrou atualização. |
| `appUpdate` | `AppUpdateInfo?` | Dados da atualização da loja, se `updateTypes` contém `APP_UPDATE`. |
| `liveUpdate` | `LatestVersion?` | Dados de Live Update, se `updateTypes` contém `LIVE_UPDATE`. |
| `notificationSent` | `boolean` | `true` quando uma notificação do sistema foi enviada nesta verificação. |
| `error` | `UpdateError?` | Falha, quando `success` é `false`. |

---

## `setNotificationPreferences(preferences)` {#setnotificationpreferences}

```typescript
setNotificationPreferences(preferences: NotificationPreferences): Promise<void>
```

Altera as opções de notificação sem reiniciar a tarefa em segundo plano. Use quando a pessoa modificar suas preferências nas configurações do aplicativo.

Veja todos os campos de [`NotificationPreferences`](./config.md#notificationpreferences).

```typescript
await NativeUpdate.setNotificationPreferences({
  title: 'New version available',
  soundEnabled: false,
  priority: NotificationPriority.LOW,
});
```

---

## `getNotificationPermissions()` {#getnotificationpermissions}

```typescript
getNotificationPermissions(): Promise<NotificationPermissionStatus>
```

Retorna o estado atual da permissão de notificação. É uma chamada local e não abre a solicitação ao usuário.

**Retorna** [`NotificationPermissionStatus`](#notificationpermissionstatus).

```typescript
const perms = await NativeUpdate.getNotificationPermissions();
if (!perms.granted && perms.canRequest) {
  await NativeUpdate.requestNotificationPermissions();
}
```

### `NotificationPermissionStatus` {#notificationpermissionstatus}

| Campo | Tipo | Descrição |
|---|---|---|
| `granted` | `boolean` | `true` se a pessoa concedeu a permissão. |
| `canRequest` | `boolean` | `true` se o sistema permite solicitar; `false` após recusa permanente no Android ou ao atingir o limite no iOS. |
| `shouldShowRationale` | `boolean?` | Só Android: `true` se houve recusa sem marcar “Não perguntar novamente”. Explique o motivo antes de solicitar de novo. |

---

## `requestNotificationPermissions()` {#requestnotificationpermissions}

```typescript
requestNotificationPermissions(): Promise<boolean>
```

Solicita permissão de notificação. No Android 13 ou mais recente, abre a solicitação do sistema para `POST_NOTIFICATIONS`. Em versões anteriores, a permissão é concedida na instalação e o método retorna `true` sem solicitar. No iOS, chama `UNUserNotificationCenter.requestAuthorization`.

**Retorna** `true` se a pessoa conceder a permissão; caso contrário, `false`.

```typescript
const granted = await NativeUpdate.requestNotificationPermissions();
if (!granted) {
  // Degrade gracefully — disable notifications in the background config:
  await NativeUpdate.enableBackgroundUpdates({
    ...currentConfig,
    notificationPreferences: undefined,
  });
}
```

:::warning Explique antes de solicitar novamente
As duas lojas penalizam aplicativos que insistem imediatamente após uma recusa. Consulte `shouldShowRationale` por `getNotificationPermissions()` e explique *por que* a permissão é útil antes de chamar este método outra vez.
:::

---

<div className="nu-author-card">
Referência dos métodos conferida com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-05-11</strong>. Documentação da equipe Native Update.
</div>
