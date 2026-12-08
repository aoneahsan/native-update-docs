---
sidebar_position: 6
title: Live Update — configuração
description: Referência campo a campo de LiveUpdateConfig, com tipos, valores padrão e recomendações para produção.
keywords: [LiveUpdateConfig, native-update configuração, native-update opções, native-update canal, native-update publicKey]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — configuração

`LiveUpdateConfig` é a parte de Live Update de `UpdateConfig`, aceita por `NativeUpdate.configure({ liveUpdate: ... })` antes da inicialização. Já `NativeUpdate.initialize()` recebe os campos planos de `PluginInitConfig`. Para atualizar pelo serviço hospedado em produção, você precisa do ID do aplicativo, da URL HTTPS do servidor, da chave de API do aplicativo e da chave pública de assinatura.

```typescript
import type { LiveUpdateConfig } from 'native-update';
```

---

## Tipo completo

```typescript
interface LiveUpdateConfig {
  appId: string;
  serverUrl?: string;
  apiKey?: string; // since v3.1.3
  channel?: string;
  autoUpdate?: boolean;
  updateStrategy?: UpdateStrategy;
  publicKey?: string;
  requireSignature?: boolean;
  checksumAlgorithm?: ChecksumAlgorithm;
  checkInterval?: number;
  allowEmulator?: boolean;
  mandatoryInstallMode?: InstallMode;
  optionalInstallMode?: InstallMode;
  maxBundleSize?: number;
  maxUncompressedBundleSize?: number;
  allowedHosts?: string[];
  allowUnsignedDevelopmentUpdates?: boolean;
  enableDeltaUpdates?: boolean;
}
```

---

## Referência dos campos

### `appId`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | **sim** |
| Padrão | — |

UUID atribuído ao aplicativo pelo backend Native Update. Ele identifica quais bundles o dispositivo pode baixar e é diferente do ID do pacote nativo em `capacitor.config.ts`.

```typescript
appId: '550e8400-e29b-41d4-a716-446655440000'
```

---

### `serverUrl`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | **sim ao usar Live Update** |
| Padrão | — |

URL HTTPS do servidor de atualizações. **HTTP sem TLS é recusado** na inicialização, inclusive em desenvolvimento. A barra final é opcional. O plugin acrescenta `/v1/updates/check`; para o backend hospedado, use:

```typescript
serverUrl: 'https://nativeupdatebe.aoneahsan.com/api'
```

---

### `apiKey`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | **sim para o backend hospedado**; sem ela, a verificação é ignorada ou rejeitada |
| Desde | v3.1.3; antes, só era aceita em `initialize({ apiKey })` |
| Padrão | — |

Chave de API do aplicativo, enviada no cabeçalho `X-API-Key` em toda verificação, na Web e no nativo desde v3.1.3. Crie, copie, alterne ou exclua chaves em **Apps → seu aplicativo → API Keys** no painel. São permitidas até três chaves ativas por aplicativo, e essas ações têm limite de frequência.

```typescript
apiKey: 'nu_app_…'
```

---

### `channel`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | não |
| Padrão | `'production'` por convenção do servidor; o SDK não impõe uma lista |

Canal de lançamento acompanhado pelo dispositivo. Valores comuns: `production`, `staging`, `beta` e `dev`. Para trocar durante a execução, use [`setChannel()`](./methods.md#setchannel).

---

### `autoUpdate`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

Mantido no tipo de configuração por compatibilidade. No Android e no iOS, `sync()` apenas verifica a disponibilidade, independentemente deste valor. Para instalar, chame [`checkForUpdate()`](./methods.md#checkforupdate), [`downloadUpdate()`](./methods.md#downloadupdateoptions) e [`applyUpdate()`](./methods.md#applyupdatebundleid) explicitamente. Deixe `false` e escolha quando o aplicativo baixará os bytes.

---

### `updateStrategy`

| | |
|---|---|
| Tipo | [`UpdateStrategy`](./enums.md#updatestrategy) |
| Obrigatório | não |
| Padrão | `'background'` |

Opção de compatibilidade mantida no tipo. O `sync()` nativo atual apenas verifica a disponibilidade; não aplica o bundle de acordo com essa opção. Escolha o momento do download e chame `applyUpdate()` no fluxo em primeiro plano.

---

### `publicKey`

| | |
|---|---|
| Tipo | `string` no formato PEM |
| Obrigatório | quando `requireSignature: true` |
| Padrão | — |

Chave pública RSA em PEM, gerada por `npx native-update keys generate` com 2048 ou 4096 bits. Inclua apenas a metade **pública** na configuração do aplicativo. A metade **privada** fica no CI ou servidor de assinatura e nunca é distribuída no binário.

---

### `requireSignature`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `true` |

Cada bundle baixado deve ter uma assinatura RSA-SHA256 verificável com `publicKey`. Desativar essa exigência requer `allowUnsignedDevelopmentUpdates: true` explicitamente. Builds nativos de produção ignoram essa permissão de desenvolvimento e continuam exigindo assinaturas.

---

### `checksumAlgorithm`

| | |
|---|---|
| Tipo | [`ChecksumAlgorithm`](./enums.md#checksumalgorithm) |
| Obrigatório | não |
| Padrão | `'SHA-256'` |

Algoritmo de verificação da integridade do bundle. Mantenha-o consistente com o checksum dos metadados. A assinatura RSA-SHA256 é uma verificação separada dos bytes brutos do ZIP.

---

### `checkInterval`

| | |
|---|---|
| Tipo | `number` em milissegundos |
| Obrigatório | não |
| Padrão | `86400000` (24 horas na configuração compartilhada; Live Update nativo não agenda verificações) |

Opção de compatibilidade medida em milissegundos. Não agenda download de Live Update nem verificação por service worker. Chame `checkForUpdate()` em um evento de início ou retomada do aplicativo. A [API Background Update](/reference/sdk/background-update/overview) tem agendamento e configuração próprios.

---

### `allowEmulator`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

Quando `false`, as chamadas de sincronização falham em emuladores e simuladores com `PLATFORM_NOT_SUPPORTED`. Use `true` em fluxos de QA ou CI com emulador; em builds de produção, mantenha `false`.

---

### `mandatoryInstallMode`

| | |
|---|---|
| Tipo | [`InstallMode`](./enums.md#updatemode) |
| Obrigatório | não |
| Padrão | `'immediate'` |

Opção de compatibilidade mantida no tipo. O `sync()` nativo atual não força um recarregamento nem aplica uma atualização obrigatória. O aplicativo precisa impor seu próprio fluxo obrigatório e aplicar explicitamente o bundle baixado.

---

### `optionalInstallMode`

| | |
|---|---|
| Tipo | [`InstallMode`](./enums.md#updatemode) |
| Obrigatório | não |
| Padrão | `'on_next_restart'` |

Opção de compatibilidade mantida no tipo. O `sync()` nativo atual não prepara nem aplica uma atualização opcional. O aplicativo escolhe quando baixar e aplicar.

---

### `maxBundleSize`

| | |
|---|---|
| Tipo | `number` em bytes |
| Obrigatório | não |
| Padrão | 100 MB |

Limite rígido para o tamanho baixado. Bundles maiores são rejeitados antes da instalação.

---

### `maxUncompressedBundleSize`

| | |
|---|---|
| Tipo | `number` em bytes |
| Obrigatório | não |
| Padrão | 500 MB |

Limite do tamanho total extraído do ZIP, independente de `maxBundleSize`. Protege os instaladores nativos contra arquivos altamente compactados que se expandem além do esperado.

---

### `enableDeltaUpdates`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `true` |

Usa patches `NUDELTA/1` verificados quando o backend anuncia um para o bundle atual. Qualquer incompatibilidade ou falha do patch faz o fluxo voltar automaticamente ao ZIP completo assinado.

---

### `allowUnsignedDevelopmentUpdates`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | somente ao definir `requireSignature: false` |
| Padrão | `false` |

Permissão explícita apenas para desenvolvimento. Builds nativos de produção a ignoram. Nunca habilite em uma configuração de produção.

---

### `allowedHosts`

| | |
|---|---|
| Tipo | `string[]` |
| Obrigatório | não |
| Padrão | `[]` (qualquer host HTTPS é aceito) |

Lista permitida de nomes de host para baixar bundles e patches. Quando não está vazia, uma URL cujo host não aparece na lista é rejeitada com `INSECURE_URL`. `setUpdateUrl()` é obsoleto e não tem efeito; para mudar a configuração bloqueada, chame `reset()` e inicialize novamente.

```typescript
allowedHosts: ['updates.yourdomain.com', 'cdn.yourdomain.com']
```

---

## Configuração recomendada para produção

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  maxBundleSize: 100 * 1024 * 1024,
  maxUncompressedBundleSize: 500 * 1024 * 1024,
  enableDeltaUpdates: true,
  allowedHosts: ['updates.yourdomain.com'],
};
```

## Configuração recomendada para desenvolvimento

```typescript
const liveUpdate: LiveUpdateConfig = {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://dev-updates.yourdomain.com',
  channel: 'dev',
  autoUpdate: false,
  requireSignature: false,
  allowUnsignedDevelopmentUpdates: true,
  allowEmulator: true,
};
```

:::warning Somente para desenvolvimento
O modo sem assinatura serve apenas a fluxos de depuração explícitos e é ignorado por builds nativos de produção. Mesmo em desenvolvimento, URLs de Live Update exigem HTTPS; use uma conexão TLS local confiável ou um túnel.
:::

---

<div className="nu-author-card">
Referência de configuração conferida com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-08-05</strong>. Documentação da equipe Native Update.
</div>
