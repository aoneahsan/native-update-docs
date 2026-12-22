---
sidebar_position: 1
title: Background Update — Visão geral
description: A API Background Update agenda verificações de disponibilidade com o app Capacitor em segundo plano ou fechado e pode avisar quando encontra uma atualização.
keywords: [background update native-update, atualizações em segundo plano capacitor, WorkManager, BGTaskScheduler, atualização silenciosa, capacitor background fetch]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — Visão geral

**A API Background Update do `native-update` verifica a disponibilidade de atualizações com o app Capacitor em segundo plano ou fechado, usando `WorkManager` no Android e `BGTaskScheduler` no iOS, com notificações opcionais.** Ela reúne [Live Update](../live-update/overview.md) e [App Update](../app-update/overview.md) em um trabalho agendado sujeito às restrições de rede, bateria e sistema operacional.

Esta página apresenta o funcionamento. Consulte as outras para a referência completa:

- [Métodos](./methods.md) — os oito métodos e suas assinaturas TypeScript.
- [Configuração](./config.md) — campos de `BackgroundUpdateConfig` e `NotificationPreferences`.
- [Eventos](./events.md) — `backgroundUpdateProgress`, `backgroundUpdateNotification`.

## Quando usar Background Update

| Você quer… | Background Update serve? | Observações |
|---|---|---|
| Verificar atualizações em horários agendados mesmo com o app fechado | ✅ Sim | WorkManager e BGTaskScheduler fazem o agendamento pelo sistema. |
| Verificar por Wi-Fi antes da abertura do app | Somente Android | Defina `requireWifi: true` no Android; o iOS não impõe essa configuração. Baixe e aplique em primeiro plano. |
| Avisar o usuário com uma notificação nativa quando houver atualização | ✅ Sim | Configure `notificationPreferences`; solicite `POST_NOTIFICATIONS` no Android 13+. |
| Verificar a cada 30 segundos | ❌ Não | Ambos os sistemas combinam tarefas em segundo plano. O intervalo efetivo mínimo é cerca de 15 minutos no Android e pode chegar a horas no iOS; o sistema decide. |
| Garantir que a atualização chegue até uma hora específica | ❌ Não | O agendamento oferece a melhor tentativa possível. Use [`checkForUpdate()`](../live-update/methods.md#checkforupdate) na abertura como alternativa. |

## Comportamento por plataforma

| Aspecto | Android | iOS | Web |
|---|---|---|---|
| Recurso subjacente | `WorkManager` (`PeriodicWorkRequest`) | `BGTaskScheduler` (`BGAppRefreshTask`) | O plugin web exportado não tem agendador; `scheduleBackgroundCheck()` rejeita |
| Intervalo efetivo mínimo | 15 minutos | O sistema decide; não há frequência garantida | Verificações agendadas não suportadas |
| Exigência de Wi-Fi | `NetworkType.UNMETERED` com `requireWifi: true` | O agendador atual não aplica `requireWifi` | Não consegue detectar de forma confiável se a conexão é tarifada |
| Restrição de bateria | Condição `requiresBatteryNotLow` | O sistema escolhe janelas oportunas | Não aplicável |
| Resiste a parada forçada do app | Não; Android interrompe os trabalhos até o app ser reaberto | Não; iOS pausa tarefas após encerramento forçado | Não |
| Permissão de notificação | `POST_NOTIFICATIONS` necessária no Android 13+ | Permissão de notificação do iOS necessária | Notificações agendadas não suportadas |

Os números são intervalos aproximados, não garantias. Ambos os sistemas reduzem tarefas em segundo plano quando o dispositivo está sob restrições. Trate `checkInterval` como pedido, não promessa.

## O que uma verificação em segundo plano faz

Quando o sistema executa a tarefa agendada, o SDK segue esta sequência:

```mermaid
flowchart TD
    A[O sistema dispara a tarefa agendada] --> B{Rede disponível?}
    B -- Não --> Z[Pula e agenda de novo]
    B -- Sim --> C{Bateria suficiente?}
    C -- Não --> Z
    C -- Sim --> D[Procura atualizações<br/>conforme updateTypes]
    D --> E{Há atualização?}
    E -- Não --> F[Atualiza lastCheckTime e sai]
    E -- Sim --> G[Emite o resultado<br/>e a notificação, se configurada]
    G --> H[O aplicativo decide quando baixar<br/>e aplicar em primeiro plano]
```

Efeitos das restrições do sistema:

- **`requireWifi`** corresponde a `NetworkType.UNMETERED` no Android. O agendador iOS atual não aplica essa configuração.
- **`minimumBatteryLevel`** é aceito na configuração, mas os workers nativos atuais não o aplicam.
- **`respectBatteryOptimization`** controla a condição `requiresBatteryNotLow` do WorkManager no Android. Definir `false` remove essa condição; a API não solicita permissão para ignorar a otimização de bateria.

## O que todo fluxo de Background Update precisa

1. **Chamar `enableBackgroundUpdates()` na abertura do app.** O SDK persiste a configuração; você só precisa fazer isso uma vez por `appId`.
2. **Expectativas realistas de intervalo.** `checkInterval` é medido em milissegundos. Mesmo com `checkInterval: 900_000` (15 min), Android pode executar depois; iOS pode levar horas.
3. **Verificação em primeiro plano como alternativa.** Chame [`checkForUpdate()`](../live-update/methods.md#checkforupdate) ao abrir ou retomar o app e, quando adequado, baixe e aplique explicitamente. Isso atende usuários cujas verificações em segundo plano não ocorreram recentemente.
4. **Tratar a permissão de notificações.** Chame [`requestNotificationPermissions()`](./methods.md#requestnotificationpermissions) antes de depender de notificações nativas e continue funcionando caso a permissão seja negada.

## Exemplo de configuração

```typescript
import { NativeUpdate, BackgroundUpdateType, NotificationPriority } from 'native-update';

await NativeUpdate.requestNotificationPermissions();

await NativeUpdate.enableBackgroundUpdates({
  enabled: true,
  checkInterval: 21_600_000,                   // request 6h in ms; OS decides actual cadence
  updateTypes: [BackgroundUpdateType.LIVE_UPDATE, BackgroundUpdateType.APP_UPDATE],
  autoInstall: false,
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'Update available',
    description: 'A new version of YourApp is ready to install.',
    soundEnabled: false,
    priority: NotificationPriority.DEFAULT,
    showActions: true,
    actionLabels: { updateNow: 'Restart now', updateLater: 'Later', dismiss: 'Dismiss' },
  },
});
```

## Perguntas frequentes

### Com que frequência a tarefa em segundo plano é executada?

Nenhuma plataforma garante um intervalo fixo. O Android pode atrasar o WorkManager por Doze, estado da bateria, restrições de rede e uso do app. O iOS escolhe janelas oportunas do BGTaskScheduler e pode ignorar execuções. Trate `checkInterval` como solicitação de agendamento e verifique novamente quando o app abrir.

### Posso executar uma verificação em segundo plano imediatamente?

Chame [`triggerBackgroundCheck()`](./methods.md#triggerbackgroundcheck) para solicitá-la. No Android, o método coloca um trabalho avulso no WorkManager e retorna antes de conhecer o resultado. No iOS, a chamada aguarda a verificação. Para um botão “Verificar atualizações” em primeiro plano que precise de resultado imediato nas duas plataformas, chame [`checkForUpdate()`](../live-update/methods.md#checkforupdate) diretamente.

### Preciso de permissão de notificação?

Somente se você configurar `notificationPreferences` e quiser notificações nativas. A verificação funciona sem essa permissão. No Android 13+, solicite `POST_NOTIFICATIONS` em execução; em versões Android anteriores, ela é concedida na instalação. No iOS, sempre é solicitada durante o uso.

### As atualizações em segundo plano consomem muita bateria?

Ambos os sistemas limitam tarefas em segundo plano. Android pode exigir uma conexão não tarifada com `requireWifi` e usa uma condição de bateria suficiente por padrão. Os workers nativos atuais apenas verificam disponibilidade; não baixam pacotes em segundo plano.

### O que acontece se o usuário forçar o encerramento do app?

No iOS, o encerramento forçado pausa o agendamento até o app ser aberto novamente. A ação **Force stop** do Android também impede trabalhos agendados do WorkManager até a próxima abertura. Remover o app da lista de recentes é outra ação e não necessariamente para o WorkManager.

### Posso fazer outro trabalho nessa tarefa em segundo plano?

Não por esta API. A tarefa do plugin tem um único propósito: verificar os tipos de atualização em `updateTypes`. Para outras tarefas, use um plugin de segundo plano do Capacitor (`@capacitor/background-task`, `@capacitor-community/background-fetch` ou equivalente) e chame a verificação de atualização dentro dele.

---

<div className="nu-author-card">
Páginas de referência da equipe Native Update. Fonte de verdade: <code>src/definitions.ts</code> no repositório do plugin. Encontrou uma divergência? <a href="https://nativeupdate.aoneahsan.com/contact">Avise-nos</a>.
</div>
