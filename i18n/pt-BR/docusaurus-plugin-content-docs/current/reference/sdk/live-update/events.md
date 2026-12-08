---
sidebar_position: 5
title: Live Update — eventos
description: Referência dos eventos downloadProgress e updateStateChanged da API Live Update, com cargas úteis, momento de emissão e limpeza dos listeners.
keywords: [native-update eventos, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — eventos

Dois eventos são emitidos durante o ciclo de vida do Live Update. Inscreva-se com `addListener()`. O handle retornado tem um método `remove()` que deve ser chamado quando o listener não for mais necessário, normalmente ao desmontar o componente ou encerrar o aplicativo.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `downloadProgress`

Emitido enquanto um bundle está sendo baixado. A plataforma determina o momento e a quantidade de eventos; atualize a interface com os valores recebidos sem supor um intervalo fixo.

### Dados do evento

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // bytes received so far
  totalBytes: number;       // total bundle size in bytes
  bundleId: string;         // identifies the bundle being downloaded
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`. |
| `bytesDownloaded` | `number` | Quantidade de bytes recebidos até agora. |
| `totalBytes` | `number` | Tamanho total do bundle em bytes; preenchido quando os cabeçalhos da resposta chegam. |
| `bundleId` | `string` | Identificador estável do bundle em download. Permite acompanhar mais de um download em andamento. |

### Quando é emitido

- A cada atualização de progresso durante o download do bundle por `download()` ou `downloadUpdate()`.
- Um valor de progresso, mesmo 100%, não prova que o bundle foi verificado e está pronto. Aguarde a chamada de download terminar e confira o estado resultante antes de aplicar.

### Exemplo

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

// Later, on cleanup:
await handle.remove();
```

---

## `updateStateChanged`

Emitido sempre que o [`BundleStatus`](./enums.md#bundlestatus) muda. É o sinal mais útil para saber se o novo bundle se tornou ativo.

### Dados do evento

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | Novo estado. |
| `bundleId` | `string` | Identificador do bundle. |
| `version` | `string` | Versão semântica do bundle cujo estado mudou. |

### Sequência típica de estados

```
PENDING → DOWNLOADING → READY → ACTIVE (an illustrative successful path; error, cancellation, and platform differences can change the observed sequence)
```

Falha de verificação ou cancelamento do download aparece como uma transição única para `FAILED`.

### Quando é emitido

| Transição | Causa |
|---|---|
| `→ PENDING` | O servidor retornou uma nova versão; o download não começou. |
| `→ DOWNLOADING` | O download começou após `download()` ou `downloadUpdate()`. |
| `→ READY` | O bundle foi baixado **e** verificado. |
| `→ ACTIVE` | `applyUpdate()` foi chamado, ou um bundle preparado com `set()` se tornou ativo na inicialização escolhida. |
| `→ FAILED` | A verificação falhou, o download foi cancelado ou a reversão automática ocorreu porque `notifyAppReady()` não foi chamado na inicialização anterior. |

### Exemplo — mostrar a opção de reiniciar

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

---

## Limpeza dos listeners

O handle retornado por `addListener()` oferece `remove()`. Chame esse método quando o listener não for mais necessário:

```typescript
await handle.remove();
```

Para remover todos de uma vez, por exemplo no logout ou em testes:

```typescript
await NativeUpdate.removeAllListeners();
```

Isso remove todos os listeners adicionados com `addListener()` para todos os tipos de evento do plugin, não apenas Live Update.

---

## Erros comuns

- **Esquecer `remove()` ao desmontar um componente React.** Cada montagem que registra um listener adiciona outra inscrição. Remova-o na limpeza do `useEffect`.
- **Alterar o estado pelo listener depois da desmontagem.** Verifique se o componente continua montado antes de definir o estado ou use uma ref.
- **Inscrever-se depois de iniciar o download.** Registre os listeners antes de `download()` ou `downloadUpdate()` para não perder o primeiro evento de progresso.

---

<div className="nu-author-card">
Referência dos eventos conferida com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-05-10</strong>. Documentação da equipe Native Update.
</div>
