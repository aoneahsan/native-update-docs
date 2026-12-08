---
sidebar_position: 3
title: Background Update — configuração
description: Referência campo a campo de BackgroundUpdateConfig e NotificationPreferences para verificações agendadas e notificações.
keywords: [BackgroundUpdateConfig, NotificationPreferences, BackgroundUpdateType, NotificationPriority, taskIdentifier, requireWifi]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Background Update — configuração

`BackgroundUpdateConfig` é passado a [`enableBackgroundUpdates()`](./methods.md#enablebackgroundupdates). `NotificationPreferences` controla as notificações quando uma verificação em segundo plano encontra uma atualização disponível.

```typescript
import type {
  BackgroundUpdateConfig,
  NotificationPreferences,
} from 'native-update';
import { BackgroundUpdateType, NotificationPriority } from 'native-update';
```

---

## `BackgroundUpdateConfig`

### Tipo completo

```typescript
interface BackgroundUpdateConfig {
  enabled: boolean;
  checkInterval: number;
  updateTypes: BackgroundUpdateType[];
  autoInstall?: boolean;
  notificationPreferences?: NotificationPreferences;
  respectBatteryOptimization?: boolean;
  allowMeteredConnection?: boolean;
  minimumBatteryLevel?: number;
  requireWifi?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  taskIdentifier?: string;
}
```

### Referência dos campos

#### `enabled`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | **sim** |
| Padrão | — |

Controle principal. Use `false` para registrar a configuração sem ativar a tarefa, por exemplo ao liberar verificações em segundo plano gradualmente para um grupo de usuários.

---

#### `checkInterval`

| | |
|---|---|
| Tipo | `number` em milissegundos |
| Obrigatório | **sim** |
| Padrão | — |

Intervalo solicitado entre verificações. Nas duas plataformas, é apenas uma meta; o sistema operacional decide a frequência real. Valores recomendados:

| Uso | Intervalo |
|---|---|
| Verificações mais frequentes | `3_600_000` (1 hora) |
| Maioria dos aplicativos | `21_600_000` (6 horas) |
| Verificações menos frequentes | `86_400_000` (24 horas) |

No Android, intervalos inferiores a 15 minutos são ampliados silenciosamente até o mínimo do WorkManager. No iOS, o sistema pode ampliar qualquer intervalo.

---

#### `updateTypes`

| | |
|---|---|
| Tipo | [`BackgroundUpdateType[]`](#backgroundupdatetype) |
| Obrigatório | **sim** |
| Padrão | — |

Áreas verificadas pela tarefa em segundo plano. Informe pelo menos um tipo.

---

#### `autoInstall`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

O campo existe na configuração, mas os workers atuais do Android e do iOS só verificam atualizações. Mesmo com `true`, não baixam nem preparam um bundle Live Update. Após receber o resultado, o aplicativo precisa baixar e aplicar o bundle no fluxo em primeiro plano.

Atualizações da loja, inclusive as atualizações dentro do aplicativo no Android, **nunca** são instaladas automaticamente por esse campo: a Play Store exige um aviso em primeiro plano antes da aplicação.

---

#### `notificationPreferences`

| | |
|---|---|
| Tipo | [`NotificationPreferences`](#notificationpreferences) |
| Obrigatório | não |
| Padrão | `undefined`, sem notificações |

Quando definido, o SDK pode mostrar uma notificação do sistema ao encontrar uma atualização. A verificação em segundo plano não baixa nem instala. Veja os [campos abaixo](#notificationpreferences).

---

#### `respectBatteryOptimization`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `true` |

Somente Android. Com `true`, o plugin adiciona a restrição `requiresBatteryNotLow` do WorkManager; com `false`, remove essa restrição. O WorkManager continua decidindo quando executar a tarefa. A API não pede dispensa da otimização de bateria.

---

#### `allowMeteredConnection`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

O campo existe no tipo, mas o worker Android atual escolhe a restrição de rede com `requireWifi`; `allowMeteredConnection` não a substitui. Use `requireWifi: true` para verificações em rede sem cobrança por uso. Com `false`, elas podem usar a rede celular. O worker não baixa bundles.

---

#### `minimumBatteryLevel`

| | |
|---|---|
| Tipo | `number` de 0 a 100 |
| Obrigatório | não |
| Padrão | `20` na configuração nativa |

O valor é aceito, mas os workers atuais do Android e do iOS não comparam a porcentagem da bateria com ele. No Android, `respectBatteryOptimization: true` usa a restrição `requiresBatteryNotLow` do WorkManager.

---

#### `requireWifi`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

Exige uma conexão sem cobrança por uso para a verificação no Android. Corresponde a `NetworkType.UNMETERED`; `false` usa `NetworkType.CONNECTED`. O agendador iOS atual não aplica essa opção. É uma restrição da verificação de disponibilidade, não do download de bundles.

---

#### `maxRetries`

| | |
|---|---|
| Tipo | `number` |
| Obrigatório | não |
| Padrão | `3` |

Aceito pelo tipo, mas não usado pelos agendadores nativos atuais. O WorkManager no Android tem sua própria política fixa de repetição exponencial; o iOS reagenda pelo BGTaskScheduler.

---

#### `retryDelay`

| | |
|---|---|
| Tipo | `number` em milissegundos |
| Obrigatório | não |
| Padrão | `5_000` (5 segundos) na configuração nativa |

Aceito pelo tipo, mas não usado pelos agendadores nativos atuais. Alterá-lo não muda a política fixa do WorkManager nem o horário do BGTaskScheduler.

---

#### `taskIdentifier`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | não |
| Padrão | no iOS, `com.aoneahsan.nativeupdate.background`; no Android, um nome de trabalho fixo |

O campo é aceito, mas não escolhe o nome da tarefa nativa no SDK atual. No iOS, adicione o identificador fixo `com.aoneahsan.nativeupdate.background` a `BGTaskSchedulerPermittedIdentifiers` no `Info.plist` do aplicativo host.

```xml title="ios/App/App/Info.plist"
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.aoneahsan.nativeupdate.background</string>
</array>
```

---

## `BackgroundUpdateType` {#backgroundupdatetype}

| Membro | Valor transmitido | Comportamento |
|---|---|---|
| `APP_UPDATE` | `'app_update'` | A tarefa chama apenas `getAppUpdateInfo()`. |
| `LIVE_UPDATE` | `'live_update'` | A tarefa verifica se existe um Live Update disponível. |
| `BOTH` | `'both'` | Verifica ambos: primeiro a atualização da loja, depois o Live Update. |

Passe um array. `[BackgroundUpdateType.BOTH]` equivale a `[BackgroundUpdateType.APP_UPDATE, BackgroundUpdateType.LIVE_UPDATE]`.

---

## `NotificationPreferences` {#notificationpreferences}

Configura a notificação do sistema enviada após uma verificação em segundo plano. Passe em `BackgroundUpdateConfig.notificationPreferences` ou atualize depois com [`setNotificationPreferences()`](./methods.md#setnotificationpreferences).

### Tipo completo

```typescript
interface NotificationPreferences {
  title?: string;
  description?: string;
  iconName?: string;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  showActions?: boolean;
  actionLabels?: {
    updateNow?: string;
    updateLater?: string;
    dismiss?: string;
  };
  channelId?: string;
  channelName?: string;
  priority?: NotificationPriority;
}
```

### Referência dos campos

| Campo | Tipo | Padrão | Descrição |
|---|---|---|---|
| `title` | `string` | `'Update available'` | Título da notificação; localize pela camada i18n do aplicativo. |
| `description` | `string` | `'A new version is ready.'` | Corpo da notificação. |
| `iconName` | `string` | padrão da plataforma | Só Android: nome de um recurso drawable, como `'ic_notification'`. O iOS usa o ícone do aplicativo. |
| `soundEnabled` | `boolean` | `false` | Reproduz som. O padrão é desligado para não interromper mídia em reprodução. |
| `vibrationEnabled` | `boolean` | `false` | Só Android: ativa a vibração. |
| `showActions` | `boolean` | `true` | Mostra botões de ação “Atualizar agora”, “Depois” e “Dispensar”. |
| `actionLabels` | `object` | rótulos em inglês | Substitui os rótulos; forneça os três para localização completa. |
| `channelId` | `string` | `'native-update'` | ID do canal de notificações Android, criado na primeira notificação. |
| `channelName` | `string` | `'App updates'` | Nome do canal Android mostrado nas configurações do sistema. |
| `priority` | [`NotificationPriority`](#notificationpriority) | `DEFAULT` | Importância do canal Android; o iOS usa o padrão do sistema. |

---

## `NotificationPriority` {#notificationpriority}

| Membro | Valor transmitido | Importância no Android | Comportamento |
|---|---|---|---|
| `MIN` | `'min'` | `IMPORTANCE_MIN` | Silenciosa, sem indicador e oculta na tela bloqueada. |
| `LOW` | `'low'` | `IMPORTANCE_LOW` | Silenciosa, com indicador na área de notificações, sem aviso sobreposto. |
| `DEFAULT` | `'default'` | `IMPORTANCE_DEFAULT` | Som padrão e aviso sobreposto breve. |
| `HIGH` | `'high'` | `IMPORTANCE_HIGH` | Aviso sobreposto, som e vibração. |
| `MAX` | `'max'` | `IMPORTANCE_HIGH` (limitado) | Igual a HIGH: `IMPORTANCE_MAX` foi removido no Android 8 ou posterior. |

O iOS não oferece prioridade por canal; as notificações seguem a configuração geral escolhida pela pessoa no sistema.

---

## Configuração recomendada para produção

```typescript
const backgroundUpdate: BackgroundUpdateConfig = {
  enabled: true,
  checkInterval: 21_600_000,                     // 6h target in milliseconds
  updateTypes: [BackgroundUpdateType.BOTH],
  autoInstall: false,                            // native background workers check only
  respectBatteryOptimization: true,
  requireWifi: true,
  notificationPreferences: {
    title: 'YourApp update available',
    soundEnabled: false,
    showActions: true,
    priority: NotificationPriority.DEFAULT,
  },
};
```

---

<div className="nu-author-card">
Referência de configuração conferida com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-05-11</strong>. Documentação da equipe Native Update.
</div>
