---
sidebar_position: 3
title: App Update — Tipos
description: Referência dos tipos TypeScript da API App Update do native-update — AppUpdateInfo e OpenAppStoreOptions, com tabelas de campos e exemplos.
keywords: [AppUpdateInfo, OpenAppStoreOptions, tipos do native-update, tipos de atualização do app]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Update — Tipos

Duas interfaces TypeScript definem a API App Update. Ambas são exportadas pela raiz do pacote:

```typescript
import type { AppUpdateInfo, OpenAppStoreOptions } from 'native-update';
```

---

## `AppUpdateInfo` {#appupdateinfo}

O resultado de [`getAppUpdateInfo()`](./methods.md#getappupdateinfo). A maioria dos campos é opcional porque as APIs subjacentes do Play Core e de consulta ao iTunes só os preenchem em determinadas condições.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `updateAvailable` | `boolean` | sim | `true` se existir uma versão binária mais recente na loja. |
| `currentVersion` | `string` | sim | Versão do binário instalado, conforme informada pela plataforma. |
| `availableVersion` | `string` | não | O Android informa o **código** da versão disponível no Play como string; o iOS informa a string de versão da App Store quando disponível. |
| `updatePriority` | `number` | não | O Android informa a prioridade do Play de 0 a 5. O iOS pode informar 5 quando a versão instalada está abaixo de um `minimumVersion` aninhado; caso contrário, omite o campo. Veja a [configuração](./config.md). |
| `immediateUpdateAllowed` | `boolean` | não | Android: `true` se as regras de prioridade e tempo desde o lançamento permitirem `performImmediateUpdate()`. Sempre `false` no iOS e na web. |
| `flexibleUpdateAllowed` | `boolean` | não | Android: `true` se `startFlexibleUpdate()` for permitido. Sempre `false` no iOS e na web. |
| `clientVersionStalenessDays` | `number` | não | Dias desde que a versão instalada pelo usuário era a mais recente. Útil para uma interface como “seu app está N dias desatualizado”. |
| `installStatus` | [`InstallStatus`](./events.md#installstatus) | não | Preenchido durante uma atualização flexível em andamento. |
| `bytesDownloaded` | `number` | não | Total acumulado de bytes baixados em uma atualização flexível em andamento. |
| `totalBytesToDownload` | `number` | não | Total de bytes de uma atualização flexível em andamento. |

```typescript
const info: AppUpdateInfo = await NativeUpdate.getAppUpdateInfo();
// {
//   updateAvailable: true,
//   currentVersion: '1.2.3',
//   availableVersion: '1.2.4',
//   updatePriority: 4,
//   immediateUpdateAllowed: true,
//   flexibleUpdateAllowed: true,
//   clientVersionStalenessDays: 12,
//   installStatus: undefined,
//   bytesDownloaded: 0,
//   totalBytesToDownload: 0
// }
```

### Matriz de decisão

Como usar `AppUpdateInfo` para escolher a experiência adequada:

```typescript
function chooseFlow(info: AppUpdateInfo, platform: 'ios' | 'android' | 'web') {
  if (!info.updateAvailable) return 'none';
  if (platform !== 'android') return 'open-store';                     // iOS / web fallback
  const priority = info.updatePriority ?? 0;
  if (priority >= 5 && info.immediateUpdateAllowed) return 'immediate';
  if (priority >= 3 && info.flexibleUpdateAllowed) return 'flexible-modal';
  if (priority >= 1 && info.flexibleUpdateAllowed) return 'flexible-banner';
  return 'open-store';
}
```

---

## `OpenAppStoreOptions`

Argumento opcional de [`openAppStore()`](./methods.md#openappstore). Use-o para indicar o destino na loja, por exemplo, ao abrir a página de um app relacionado. Os padrões nativos e a configuração variam por plataforma; veja a [configuração](./config.md).

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `appId` | `string` | não | O iOS espera o ID numérico da App Store (por exemplo, `'1234567890'`). O Android espera o nome do pacote Java (por exemplo, `'com.yourcompany.yourapp'`). |

```typescript
const opts: OpenAppStoreOptions = { appId: '1234567890' };
await NativeUpdate.openAppStore(opts);
```

Se Android e iOS precisarem de IDs diferentes, passe o `appId` apropriado em cada plataforma. No Android, você pode omiti-lo ao abrir a página do app instalado no Play. O iOS também pode usar um valor `AppStoreId` no Info.plist ou extrair o ID de um `storeUrl.ios` configurado.

---

<div className="nu-author-card">
Definições de tipos conferidas em <code>src/definitions.ts</code>, no repositório do plugin, em <strong>2026-05-10</strong>. Documentação da equipe Native Update.
</div>
