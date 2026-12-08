---
sidebar_position: 4
title: Atualização do aplicativo — Eventos
description: Referência dos sete eventos de atualização do aplicativo no native-update, com formatos dos dados, momentos de emissão e enumeração InstallStatus.
keywords: [appUpdateStateChanged, appUpdateProgress, appUpdateReady, appUpdateFailed, InstallStatus, native-update events]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Atualização do aplicativo — Eventos

A interface App Update declara sete eventos. O Android emite eventos de disponibilidade e instalação durante os fluxos da Play Store. O iOS emite `appUpdateAvailable` quando sua consulta à App Store encontra uma versão mais nova. O comportamento web depende da implementação; os eventos não provam que uma implantação no navegador ou um binário nativo foi instalado.

Assine eventos com `addListener()`. O objeto retornado tem o método `remove()`.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  AppUpdateStateChangedEvent,
  AppUpdateProgressEvent,
  AppUpdateAvailableEvent,
  AppUpdateReadyEvent,
  AppUpdateFailedEvent,
  AppUpdateNotificationClickedEvent,
  AppUpdateInstallClickedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `appUpdateStateChanged` {#appupdatestatechanged}

Emitido quando muda o estado de instalação de uma atualização flexível em andamento.

```typescript
interface AppUpdateStateChangedEvent {
  status: InstallStatus;
  installErrorCode?: number;
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `status` | [`InstallStatus`](#installstatus) | Novo estado da instalação. |
| `installErrorCode` | `number` | Código bruto do Play Core quando `status === FAILED`. Consulte a [referência do Google](https://developer.android.com/reference/com/google/android/play/core/install/model/InstallErrorCode). |

```typescript
const handle = await NativeUpdate.addListener(
  'appUpdateStateChanged',
  ({ status, installErrorCode }: AppUpdateStateChangedEvent) => {
    if (status === 'FAILED') {
      reportToSentry(`Update install failed (code ${installErrorCode})`);
    }
  },
);
```

### `InstallStatus` {#installstatus}

| Membro | Valor transmitido | Significado |
|---|---|---|
| `UNKNOWN` | `'UNKNOWN'` | Estado inicial; nenhum fluxo ativo. |
| `PENDING` | `'PENDING'` | Pessoa aceitou o convite; download ainda não começou. |
| `DOWNLOADING` | `'DOWNLOADING'` | Dados sendo baixados pela Play Store. |
| `DOWNLOADED` | `'DOWNLOADED'` | Download concluído; instalação ainda não começou. |
| `INSTALLING` | `'INSTALLING'` | Play Store aplicando o APK. |
| `INSTALLED` | `'INSTALLED'` | Concluído; aplicativo será reiniciado. |
| `FAILED` | `'FAILED'` | Falha no download ou instalação. |
| `CANCELED` | `'CANCELED'` | Pessoa cancelou durante o fluxo. |

---

## `appUpdateProgress` {#appupdateprogress}

Emitido repetidamente durante o download de uma atualização flexível.

```typescript
interface AppUpdateProgressEvent {
  percent: number;
  bytesDownloaded: number;
  totalBytes: number;
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `percent` | `number` | De 0 a 100. |
| `bytesDownloaded` | `number` | Bytes recebidos até agora. |
| `totalBytes` | `number` | Tamanho total do APK. |

A Play Store determina quando e quantos eventos emite. Atualize a interface quando receber um; não presuma frequência fixa.

---

## `appUpdateAvailable` {#appupdateavailable}

Emitido quando `getAppUpdateInfo()` encontra uma atualização. Permite reagir à disponibilidade em um único listener, sem consultas periódicas.

```typescript
interface AppUpdateAvailableEvent {
  currentVersion: string;
  availableVersion: string;
  updatePriority: number;
  updateSize?: number;
  releaseNotes?: string[];
  storeUrl?: string;
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `currentVersion` | `string` | Versão instalada. |
| `availableVersion` | `string` | Versão disponível. |
| `updatePriority` | `number` | Prioridade na Play Store, de 0 a 5. |
| `updateSize` | `number` | Campo opcional no tipo TypeScript; eventos nativos de disponibilidade da Play Store não o preenchem atualmente. |
| `releaseNotes` | `string[]` | Campo opcional no tipo; eventos nativos de disponibilidade da Play Store não o preenchem atualmente. |
| `storeUrl` | `string` | Campo opcional no tipo; eventos nativos de disponibilidade da Play Store não o preenchem atualmente. |

---

## `appUpdateReady` {#appupdateready}

Emitido quando o download flexível termina e pode ser concluído com `completeFlexibleUpdate()`.

```typescript
interface AppUpdateReadyEvent {
  message: string;
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `message` | `string` | Mensagem do SDK. A mensagem atual do Android está em inglês; localize o texto da sua interface. |

```typescript
await NativeUpdate.addListener('appUpdateReady', ({ message }: AppUpdateReadyEvent) => {
  showSnackbar(message, {
    action: { label: 'Restart', onClick: () => NativeUpdate.completeFlexibleUpdate() },
  });
});
```

---

## `appUpdateFailed` {#appupdatefailed}

Emitido quando uma atualização imediata ou flexível falha.

```typescript
interface AppUpdateFailedEvent {
  error: string;
  code: string;
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `error` | `string` | Resumo legível da falha. |
| `code` | `string` | Código estável da enumeração `UpdateErrorCode`. |

---

## `appUpdateNotificationClicked` {#appupdatenotificationclicked}

Emitido quando a pessoa toca numa notificação do sistema publicada pelo SDK. Só é relevante se você ativar [Atualizações em segundo plano](../background-update/overview.md) e optar pelas notificações de atualização. O evento não carrega dados: sua emissão é o sinal.

---

## `appUpdateInstallClicked` {#appupdateinstallclicked}

Emitido quando a pessoa toca na ação “Instalar” ou “Reiniciar” de uma notificação de `appUpdateReady`. Não carrega dados. Normalmente, o listener chama `NativeUpdate.completeFlexibleUpdate()`.

---

## Remoção dos listeners {#cleanup}

```typescript
await handle.remove();
// or, to remove every listener across the plugin:
await NativeUpdate.removeAllListeners();
```

---

<div className="nu-author-card">
Eventos conferidos com <code>src/definitions.ts</code> do repositório do plugin em <strong>2026-05-10</strong>. Documentados pela equipe do Native Update.
</div>
