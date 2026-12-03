---
sidebar_position: 4
title: Background Update — Eventos
description: Eventos emitidos quando uma verificação agendada termina ou uma notificação de atualização é exibida ou usada.
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, eventos de atualização em segundo plano do native-update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update — Eventos

Os workers nativos em segundo plano verificam a disponibilidade de atualizações. Eles não baixam, preparam nem aplicam pacotes do Live Update. Estes eventos são observações do código nativo; um listener JavaScript só está disponível enquanto a WebView e a ponte do app estão em execução. Um worker pode funcionar com o app fechado. Portanto, **não use um listener como único registro do resultado em segundo plano**. Verifique novamente quando o app abrir.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

O tipo inclui os estados `checking`, `downloading` e `installing`, mas os workers atuais do Android e do iOS emitem apenas o estado final `completed` ou `failed`. Eles enviam `percent: 100` com esse evento; isso não representa o progresso de um download.

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

Inscreva-se enquanto o app estiver em execução se precisar de diagnósticos:

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Remove this listener when its owner is disposed.
await handle.remove();
```

O worker pode ser executado sem uma WebView montada. Um listener registrado em uma execução anterior não é recriado dentro de um app fechado. Para obter um resultado imediato em primeiro plano, use `checkForUpdate()`; para trabalho agendado, use a notificação nativa e confira o estado quando o app voltar ao primeiro plano.

## `backgroundUpdateNotification`

O gerenciador nativo de notificações emite `shown` ao publicar uma notificação de atualização disponível. Uma ação na notificação pode emitir `tapped` ou `dismissed` quando a ponte do app está ativa. O evento não significa que um pacote foi baixado.

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

Nessa tela, verifique a disponibilidade novamente e execute o fluxo explícito de download e aplicação em primeiro plano. `applyUpdate()` exige um pacote baixado e selecionado; chamá-lo sem um pacote após uma verificação em segundo plano não é um fluxo de instalação válido. O sistema operacional pode entregar uma notificação sem entregar um evento a uma WebView fechada. Portanto, trate a abertura e a retomada do app independentemente desse listener.

<div className="nu-author-card">
Os formatos dos eventos estão definidos em <code>src/definitions.ts</code>; o comportamento nativo foi conferido nos workers de Android e iOS em <strong>2026-12-02</strong>.
</div>
