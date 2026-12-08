---
sidebar_position: 2
title: Core — configuração (PluginInitConfig)
description: Referência campo a campo de PluginInitConfig, passado a NativeUpdate.initialize() na abertura do aplicativo.
keywords: [PluginInitConfig, NativeUpdate.initialize, native-update configuração, capacitor update config, apiKey, publicKey]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Core — configuração (`PluginInitConfig`)

`PluginInitConfig` é o objeto plano passado a [`NativeUpdate.initialize()`](./lifecycle.md#initialize). Seus campos abrangem conexão com o servidor, segurança, Live Update, atualização do aplicativo e fallback para avaliação. Os campos são opcionais no TypeScript, mas o fluxo hospedado funcional exige `appId`, `serverUrl`, `apiKey` e a chave pública `publicKey` para assinatura.

```typescript
import type { PluginInitConfig } from 'native-update';
```

As opções específicas de cada área (`LiveUpdateConfig`, `AppUpdateConfig`, `AppReviewConfig`, `BackgroundUpdateConfig`, `SecurityConfig`) estão em suas páginas próprias. `initialize()` aceita `PluginInitConfig` plano; `configure()` converte a estrutura separada `UpdateConfig` antes da inicialização.

A partir da versão 5.0.1, o plugin no Android também lê `plugins.NativeUpdate` de `capacitor.config.ts`. Se o bloco nativo estiver completo, o plugin inicia antes do JavaScript; uma chamada posterior de `initialize()` pode substituir cada campo. Esse bloco é incluído no app compilado. Restrinja a chave de API ao pacote Android e ao certificado de assinatura desse app. Na web, use os valores passados a `initialize()`.

---

## Servidor e conexão

### `appId`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | **sim** |
| Padrão | — |

UUID atribuído ao aplicativo pelo backend Native Update. Identifica quais bundles o dispositivo pode baixar. É diferente do ID do pacote nativo em `capacitor.config.ts`.

### `serverUrl`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | sim em produção |
| Padrão | — |

URL HTTPS do servidor de atualizações. HTTP sem TLS é recusado na inicialização.

### `baseUrl`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | não |
| Padrão | usa `serverUrl` |

Nome antigo para a URL do servidor. Use `serverUrl` no SDK atual. As URLs de download de bundles vêm da resposta de atualização e são conferidas com `allowedHosts` quando configurado.

### `apiKey`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | sim para o serviço hospedado ou seu servidor, se ele exigir chaves |
| Padrão | — |

Chave de API vinculada ao aplicativo, emitida pelo painel Native Update ou pelo seu servidor. É enviada como cabeçalho `X-API-Key` em cada requisição ao backend.

:::warning Não é persistida separadamente
O plugin **não** guarda a chave de API em suas preferências. Passe a chave a cada inicialização na web ou inclua-a no bloco de configuração do Capacitor para Android. Trate-a como uma credencial de cliente e aplique as restrições no painel.
:::

### `allowedHosts`

| | |
|---|---|
| Tipo | `string[]` |
| Obrigatório | não |
| Padrão | `[]`, qualquer host HTTPS |

Lista permitida de hosts para baixar bundles e patches delta. Quando não está vazia, cada URL de download é conferida; divergências lançam `INSECURE_URL`. A configuração do servidor fica bloqueada após a inicialização e `setUpdateUrl()` é obsoleto e não tem efeito.

---

## Comportamento do Live Update

Estes campos planos configuram o Live Update por `initialize()`. A estrutura separada [`LiveUpdateConfig`](../live-update/config.md) pode ser passada a `configure({ liveUpdate: ... })` antes da inicialização.

### `channel`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | não |
| Padrão | `'production'`, por convenção do servidor |

Canal de lançamento acompanhado pelo dispositivo.

### `autoCheck`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

Opção de compatibilidade. O `sync()` nativo não agenda verificações repetidas. Chame `checkForUpdate()` na abertura ou retomada quando precisar do resultado em primeiro plano.

### `autoUpdate`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

Opção antiga mantida na configuração. `sync()` no Android e no iOS retorna o resultado da verificação sem baixar. Para instalar em todas as plataformas, use `downloadUpdate()` e `applyUpdate()`.

### `updateStrategy`

| | |
|---|---|
| Tipo | `UpdateStrategy` |
| Obrigatório | não |
| Padrão | `'background'` |

Opção de compatibilidade. O `sync()` nativo apenas verifica disponibilidade; o aplicativo baixa e aplica explicitamente o bundle escolhido.

### `requireSignature`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `true` |

Atualizações assinadas são o padrão. Desativá-las também exige `allowUnsignedDevelopmentUpdates: true`; builds nativos de produção ignoram essa permissão de desenvolvimento. Veja [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature).

### `checksumAlgorithm`

| | |
|---|---|
| Tipo | `ChecksumAlgorithm` |
| Obrigatório | não |
| Padrão | `'SHA-256'` |

Veja [`ChecksumAlgorithm`](../live-update/enums.md#checksumalgorithm).

### `publicKey`

| | |
|---|---|
| Tipo | `string` em PEM |
| Obrigatório | quando `requireSignature: true` |
| Padrão | — |

Chave pública usada para verificar assinaturas de bundles.

### `checkInterval`

| | |
|---|---|
| Tipo | `number` em **milissegundos** |
| Obrigatório | não |
| Padrão | `86400000`, 24 horas na configuração compartilhada |

:::warning Agendamento de verificações
`PluginInitConfig.checkInterval` e `LiveUpdateConfig.checkInterval` usam milissegundos na configuração compartilhada. Nenhum dos dois agenda verificações nativas de Live Update. `BackgroundUpdateConfig.checkInterval` configura outro agendador; consulte sua referência para o comportamento de cada plataforma. Chame `checkForUpdate()` na abertura ou retomada para uma verificação previsível em primeiro plano.
:::

---

## Ajustes de download

### `maxBundleSize`

| | |
|---|---|
| Tipo | `number` em bytes |
| Obrigatório | não |
| Padrão | `100 * 1024 * 1024` (100 MB) |

Limite rígido do tamanho do bundle. Um arquivo maior lança `SIZE_LIMIT_EXCEEDED`, independentemente dos limites da plataforma.

### `maxUncompressedBundleSize`

| | |
|---|---|
| Tipo | `number` em bytes |
| Obrigatório | não |
| Padrão | `500 * 1024 * 1024` (500 MB) |

Limita o tamanho total extraído do ZIP e evita expansão excessiva de arquivos altamente compactados.

### `enableDeltaUpdates`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `true` |

Aceita patches `NUDELTA/1` verificados e, se falharem, usa automaticamente o bundle completo assinado.

### `downloadTimeout`

| | |
|---|---|
| Tipo | `number` em milissegundos |
| Obrigatório | não |
| Padrão | `30_000` (30 segundos) |

Tempo limite de cada requisição de download.

### `retryAttempts`

| | |
|---|---|
| Tipo | `number` |
| Obrigatório | não |
| Padrão | `3` |

Número de novas tentativas após falhas de download.

### `retryDelay`

| | |
|---|---|
| Tipo | `number` em milissegundos |
| Obrigatório | não |
| Padrão | `1_000` (1 segundo) |

Espera entre tentativas.

### `cacheExpiration`

| | |
|---|---|
| Tipo | `number` em milissegundos |
| Obrigatório | não |
| Padrão | `86_400_000` (24 horas) |

Período pelo qual bundles baixados, mas ainda não aplicados, permanecem no cache do dispositivo antes da limpeza automática.

---

## Segurança e validação

### `enableSignatureValidation`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `true` |

Controle geral da validação de assinaturas. Prefira `requireSignature`, acima, para controlar essa exigência; este campo existe por compatibilidade com versões anteriores.

### `security`

| | |
|---|---|
| Tipo | [`SecurityConfig`](../security/overview.md) |
| Obrigatório | não |
| Padrão | `{ enforceHttps: true, validateInputs: true }` |

Configuração de segurança aninhada. Veja [Segurança — visão geral](../security/overview.md).

---

## Injeção de sistema de arquivos e preferências

### `filesystem`

| | |
|---|---|
| Tipo | `typeof Filesystem` de `@capacitor/filesystem` |
| Obrigatório | não; detectado automaticamente |
| Padrão | importação sob demanda |

Permite fornecer uma instância de `@capacitor/filesystem` para controlar a implementação usada pelo plugin, por exemplo uma implementação simulada em testes. A maioria dos aplicativos deixa o valor `undefined`.

### `preferences`

| | |
|---|---|
| Tipo | `typeof Preferences` de `@capacitor/preferences` |
| Obrigatório | não; detectado automaticamente |
| Padrão | importação sob demanda |

Equivale a `filesystem`, mas para `@capacitor/preferences`, usado para persistir o estado do plugin.

---

## Atualização e avaliação do aplicativo nativo

### `appStoreId`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | para App Update ou App Review no iOS |
| Padrão | — |

ID numérico da versão iOS na App Store. Veja [`AppUpdateConfig.appStoreId`](../app-update/config.md).

### `packageName`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | para App Update ou App Review no Android |
| Padrão | nenhum; informe o nome do pacote Android para usar a loja |

Nome do pacote em formato Java. Veja [`AppUpdateConfig.packageName`](../app-update/config.md).

### `webReviewUrl`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | recomendado para cobertura entre plataformas |
| Padrão | — |

URL alternativa de avaliação para plataformas sem API nativa dentro do aplicativo. Veja [`AppReviewConfig.webReviewUrl`](../app-review/config.md#webreviewurl).

---

## Logs

### `enableLogging`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

Com `true`, o SDK emite logs estruturados de depuração pelo logger configurado. Combine com `SecurityConfig.logSecurityEvents` para eventos de segurança.

```typescript
enableLogging: import.meta.env.DEV
```

---

## Configuração recomendada para produção

```typescript
import {
  NativeUpdate,
  ChecksumAlgorithm,
} from 'native-update';

await NativeUpdate.initialize({
  // Identity
  appId: '550e8400-e29b-41d4-a716-446655440000',
  appStoreId: '1234567890',
  packageName: 'com.yourcompany.yourapp',

  // Server
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  allowedHosts: ['updates.yourdomain.com'],

  // Live update
  autoUpdate: false,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,

  // Download tuning
  maxBundleSize: 50 * 1024 * 1024,                   // 50 MB
  downloadTimeout: 60_000,
  retryAttempts: 3,
  retryDelay: 2_000,
  cacheExpiration: 7 * 24 * 60 * 60 * 1000,          // 7 days

  // Security
  security: {
    enforceHttps: true,
    certificatePinning: {
      enabled: true,
      pins: [{
        hostname: 'updates.yourdomain.com',
        sha256: [
          import.meta.env.VITE_UPDATE_ACTIVE_SPKI_PIN,
          import.meta.env.VITE_UPDATE_BACKUP_SPKI_PIN,
        ], // Each value: sha256/<base64 SPKI hash>
      }],
    },
    logSecurityEvents: true,
  },

  // Review fallback
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',

  // Logging
  enableLogging: false,
});
```

---

<div className="nu-author-card">
Referência da configuração conferida com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-12-03</strong>. Documentação da equipe Native Update.
</div>
