---
sidebar_position: 3
title: Live Update — tipos
description: Referência dos tipos TypeScript da API Live Update do native-update, com os campos de BundleInfo, SyncOptions, SyncResult, DownloadOptions e demais tipos.
keywords: [native-update tipos, BundleInfo, SyncOptions, SyncResult, DownloadOptions, LatestVersion, ValidationResult]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Live Update — tipos

Esta página reúne as interfaces TypeScript usadas pelos métodos de Live Update. As tabelas mostram cada propriedade, seu tipo, se é obrigatória e seu significado. Os exemplos usam estruturas representativas.

Todos os tipos são exportados pela raiz do pacote:

```typescript
import type {
  BundleInfo,
  SyncOptions,
  SyncResult,
  DownloadOptions,
  DeleteOptions,
  LatestVersion,
  CheckForUpdateResult,
  DownloadUpdateOptions,
  ValidateOptions,
  ValidationResult,
} from 'native-update';
```

---

## `SyncOptions`

Argumento opcional de [`sync()`](./methods.md#syncoptions). `channel` seleciona o canal desta verificação. `updateMode` é aceito por compatibilidade, mas não faz `sync()` instalar um bundle no Android ou iOS.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `channel` | `string` | não | Substitui o canal configurado somente nesta sincronização. |
| `updateMode` | [`UpdateMode`](./enums.md#updatemode) | não | Substitui `updateStrategy` somente nesta sincronização. |

```typescript
const opts: SyncOptions = { channel: 'beta', updateMode: UpdateMode.IMMEDIATE };
```

---

## `SyncResult`

Retorno de [`sync()`](./methods.md#syncoptions). O campo `status` é o sinal principal.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `status` | [`SyncStatus`](./enums.md#syncstatus) | sim | Um de `UP_TO_DATE`, `UPDATE_AVAILABLE`, `UPDATE_INSTALLED` ou `ERROR`. |
| `version` | `string` | não | Versão do novo bundle, quando aplicável. |
| `description` | `string` | não | Notas de versão fornecidas pelo servidor. |
| `mandatory` | `boolean` | não | `true` quando o servidor marca a atualização como obrigatória. |
| `error` | `UpdateError` | não | Preenchido apenas quando `status === ERROR`. |

```typescript
const result: SyncResult = await NativeUpdate.sync();
// On Android and iOS: { status: 'UPDATE_AVAILABLE', version: '1.2.4', mandatory: false }
```

---

## `DownloadOptions`

Argumento obrigatório de [`download()`](./methods.md#downloadoptions). Use quando precisar controlar qual bundle será obtido, por exemplo em fluxos de CI ou com um CDN externo.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `url` | `string` | sim | URL HTTPS do arquivo do bundle. HTTP é recusado. |
| `version` | `string` | sim | Versão semântica que identifica o bundle. |
| `checksum` | `string` | sim | Resumo hexadecimal calculado com o `checksumAlgorithm` configurado. |
| `signature` | `string` | se `requireSignature: true` | Assinatura Base64 dos bytes assinados do bundle. |
| `maxRetries` | `number` | não | Substitui o número padrão de tentativas nesta chamada. |
| `timeout` | `number` | não | Substitui o tempo limite padrão em milissegundos. |

---

## `DownloadUpdateOptions`

Argumento opcional de [`downloadUpdate()`](./methods.md#downloadupdateoptions). Sem argumentos, baixa a versão mais recente do canal configurado.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `version` | `string` | não | Versão específica a baixar. |
| `url` | `string` | não | Substitui a URL retornada pelo servidor. |
| `checksum` | `string` | condicional | Obrigatório quando `url` é substituída. |
| `signature` | `string` | condicional | Obrigatória quando `url` é substituída e `requireSignature: true`. |
| `onProgress` | `(event: DownloadProgressEvent) => void` | não | Callback de progresso desta chamada, com os mesmos dados de `downloadProgress`. |

---

## `BundleInfo`

Objeto que descreve o bundle. Retornado por `download()`, `downloadUpdate()`, `current()` e `list()` e passado a `set()`.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `bundleId` | `string` | sim | Identificador estável. O bundle original, incluído no binário, usa `bundleId: 'default'`. |
| `version` | `string` | sim | Versão semântica. |
| `path` | `string` | sim | Caminho da pasta do bundle descompactado no dispositivo. |
| `downloadTime` | `number` | sim | Momento da conclusão do download, em milissegundos Unix. |
| `size` | `number` | sim | Tamanho do bundle em bytes. |
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | sim | `PENDING`, `DOWNLOADING`, `READY`, `ACTIVE` ou `FAILED`. |
| `checksum` | `string` | sim | Checksum verificado do bundle armazenado. |
| `signature` | `string` | não | Presente quando o bundle foi assinado. |
| `verified` | `boolean` | sim | `true` quando o checksum e, se exigida, a assinatura foram verificados. |
| `metadata` | `Record<string, unknown>` | não | Etiquetas livres definidas pelo backend, como notas de versão, autor e número do build. |

```typescript
const current: BundleInfo = await NativeUpdate.current();
// {
//   bundleId: 'b_2026_04_18_a1f',
//   version: '1.2.4',
//   path: '/data/data/com.you.app/bundles/b_2026_04_18_a1f',
//   downloadTime: 1745000000000,
//   size: 4_521_633,
//   status: 'ACTIVE',
//   checksum: '7e1b…',
//   signature: 'MEUC…',
//   verified: true,
//   metadata: { author: 'ci-bot', notes: 'Hotfix payment redirect' }
// }
```

---

## `DeleteOptions`

Argumento de [`delete()`](./methods.md#deleteoptions). Defina pelo menos um campo; um objeto vazio não produz efeito.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `bundleId` | `string` | não | Exclui este bundle específico. |
| `keepVersions` | `number` | não | Mantém os N bundles mais recentes e exclui os demais. |
| `olderThan` | `number` | não | Exclui bundles cujo `downloadTime` é anterior a este valor em milissegundos Unix. |

---

## `LatestVersion`

Retorno de [`getLatest()`](./methods.md#getlatest). Com exceção de `available`, os campos são preenchidos apenas quando existe uma atualização.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `available` | `boolean` | sim | `true` quando o servidor tem uma versão mais nova no canal. |
| `version` | `string` | não | Versão semântica mais recente. |
| `url` | `string` | não | URL de download do bundle. |
| `mandatory` | `boolean` | não | `true` quando o servidor marca a atualização como obrigatória. |
| `notes` | `string` | não | Notas de versão do backend. |
| `size` | `number` | não | Tamanho do bundle em bytes. |
| `checksum` | `string` | não | Checksum esperado para o próximo `downloadUpdate`. |
| `signature` | `string` | não | Assinatura RSA-SHA256 do bundle. |
| `signatureAlgorithm` | `'RSA-SHA256'` | não | Algoritmo de assinatura transmitido. |
| `delta` | `DeltaUpdateInfo` | não | Metadados verificados do patch, quando há um para o bundle atual. |
| `held` | `boolean` | não | Desde 4.2.0. `true` se há uma versão mais nova, mas a entrega foi pausada porque a conta do desenvolvedor excedeu os limites do plano após o prazo de tolerância. `available` permanece `false`. |
| `heldMessage` | `string` | não | Desde 4.2.0. Motivo enviado com `held`, pronto para exibir aos usuários. |

---

## `CheckForUpdateResult`

Retorno de [`checkForUpdate()`](./methods.md#checkforupdate). Inclui `currentVersion` do dispositivo para mostrar um aviso “X → Y” sem outra chamada.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `available` | `boolean` | sim | `true` quando o servidor tem uma versão mais nova. |
| `latestVersion` | `string` | não | Versão semântica fornecida pelo servidor. |
| `currentVersion` | `string` | sim | Versão semântica ativa no dispositivo. |
| `url` | `string` | não | URL do bundle. |
| `mandatory` | `boolean` | não | Indica obrigatoriedade definida pelo servidor. |
| `notes` | `string` | não | Notas de versão. |
| `size` | `number` | não | Tamanho em bytes. |
| `checksum` | `string` | não | Checksum esperado. |
| `signature` | `string` | não | Assinatura esperada, quando presente. |
| `signatureAlgorithm` | `'RSA-SHA256'` | não | Algoritmo de assinatura transmitido. |
| `delta` | `DeltaUpdateInfo` | não | Metadados do patch: versão de origem, URL, tamanho e checksums. |
| `held` | `boolean` | não | Desde 4.2.0. Existe uma versão mais nova em `latestVersion`, mas a entrega está pausada por retenção de cobrança na conta do desenvolvedor; nada é baixado. |
| `heldMessage` | `string` | não | Desde 4.2.0. Motivo enviado com `held`. |

### `DeltaUpdateInfo`

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `format` | `'NUDELTA/1'` | sim | Identificador do formato do patch. |
| `fromVersion` | `string` | sim | Versão ativa à qual o patch se aplica. |
| `patchUrl` | `string` | sim | URL HTTPS assinada e de curta duração para o patch. |
| `patchSize` | `number` | sim | Tamanho do patch em bytes. |
| `patchChecksum` | `string` | sim | Checksum SHA-256 do documento do patch. |
| `targetChecksum` | `string` | sim | Checksum SHA-256 que o ZIP reconstruído deve ter. |

---

## `ValidateOptions`

Argumento de [`validateUpdate()`](./methods.md#validateupdateoptions). Útil para conferir de novo o bundle em disco entre o download e a aplicação.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `bundlePath` | `string` | sim | Caminho do bundle no sistema de arquivos, geralmente `BundleInfo.path`. |
| `checksum` | `string` | sim | Checksum esperado. |
| `signature` | `string` | não | Assinatura esperada quando `requireSignature: true`. |
| `maxSize` | `number` | não | Rejeita o bundle se ele exceder essa quantidade de bytes. |

---

## `ValidationResult`

Retorno de [`validateUpdate()`](./methods.md#validateupdateoptions). Os detalhes por verificação permitem mostrar falhas parciais, como um checksum válido com assinatura inválida por uso de outra chave.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `isValid` | `boolean` | sim | `true` somente se todas as verificações solicitadas passaram. |
| `error` | `string` | não | Resumo legível da falha quando `isValid` é `false`. |
| `details.checksumValid` | `boolean` | não | Resultado individual da verificação. |
| `details.signatureValid` | `boolean` | não | Resultado individual da verificação. |
| `details.sizeValid` | `boolean` | não | Resultado individual da verificação. |
| `details.versionValid` | `boolean` | não | Resultado individual da verificação. |

---

<div className="nu-author-card">
Definições de tipos conferidas com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-05-10</strong>. Documentação da equipe Native Update.
</div>
