---
sidebar_position: 4
title: Live Update — enumerações
description: Referência das enumerações da API Live Update do native-update, seus valores transmitidos e seu comportamento.
keywords: [native-update, enumerações, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm, UpdateErrorCode]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — enumerações

Esta página reúne as enumerações usadas pela API Live Update e o valor transmitido, isto é, a string que o SDK envia e armazena. As enumerações continuam disponíveis em tempo de execução após a compilação do TypeScript:

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

O tipo de configuração mantém estes valores de estratégia, mas `sync()` no Android e no iOS apenas verifica se há atualizações. Esses valores não baixam nem aplicam automaticamente um bundle nativo. Depois de baixar explicitamente, escolha quando instalar com `applyUpdate()` ou `set({ ...bundle, applyOn: 'next-start' })`.

| Membro | Valor transmitido | Comportamento |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Valor aceito na configuração; não faz o `sync()` nativo instalar o bundle. |
| `BACKGROUND` | `'background'` | Valor aceito na configuração; sozinho, não aplica um bundle nativo ao retomar o aplicativo. |
| `MANUAL` | `'manual'` | Valor aceito na configuração; o aplicativo nativo ainda precisa chamar download e aplicação explicitamente. |

---

## `UpdateMode`

Usado por [`SyncOptions.updateMode`](./types.md#syncoptions) por compatibilidade. Nenhum desses valores faz o `sync()` do Android ou do iOS aplicar um bundle.

| Membro | Valor transmitido | Comportamento |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Não faz o `sync()` nativo aplicar o bundle; chame `applyUpdate()` depois do download. |
| `ON_NEXT_RESTART` | `'on_next_restart'` | O `sync()` nativo não prepara a instalação; chame `set({ ...bundle, applyOn: 'next-start' })`. |
| `ON_NEXT_RESUME` | `'on_next_resume'` | Não agenda a aplicação nativa; implemente um tratamento para a retomada do aplicativo se precisar disso. |

---

## `ChecksumAlgorithm`

Algoritmo de hash usado para verificar a integridade do bundle. Configure em [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) e mantenha o valor consistente com os metadados do bundle. A assinatura é uma verificação separada de RSA-SHA256 sobre os bytes brutos do ZIP.

| Membro | Valor transmitido | Observações |
|---|---|---|
| `SHA256` | `'SHA-256'` | Padrão. Hash de aproximadamente 32 bytes, rápido em todos os dispositivos. É suficiente para detectar corrupção acidental e a maioria das adulterações. |
| `SHA512` | `'SHA-512'` | Hash de aproximadamente 64 bytes. A verificação é um pouco mais lenta em dispositivos antigos; escolha se sua revisão de segurança preferir SHA-512 em todo o fluxo. |

---

## `SyncStatus`

Retornado em [`SyncResult.status`](./types.md#syncresult). Use esse valor para decidir o próximo passo no tratamento da sincronização.

| Membro | Valor transmitido | Significado |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | O servidor informa que não há bundle mais novo no canal. |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | Há uma atualização. No Android e no iOS, `sync()` retorna esse valor sem baixar o bundle. |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | Uma plataforma que oferece esse fluxo baixou e aplicou um novo bundle; o `sync()` do Android e do iOS não retorna esse estado. |
| `ERROR` | `'ERROR'` | A sincronização falhou; `result.error` contém o `UpdateError` tipado. |

---

## `BundleStatus`

Estado do bundle no dispositivo. Disponível em [`BundleInfo.status`](./types.md#bundleinfo) e emitido nos eventos [`updateStateChanged`](./events.md#updatestatechanged).

| Membro | Valor transmitido | Significado |
|---|---|---|
| `PENDING` | `'PENDING'` | O servidor anunciou o bundle, mas o download não começou. |
| `DOWNLOADING` | `'DOWNLOADING'` | Os bytes estão sendo recebidos. |
| `READY` | `'READY'` | O bundle foi baixado e verificado. O aplicativo decide quando aplicá-lo. |
| `ACTIVE` | `'ACTIVE'` | A WebView está executando esse bundle. Apenas um bundle pode estar `ACTIVE` por vez. |
| `FAILED` | `'FAILED'` | A verificação falhou, o download foi cancelado ou o bundle foi revertido. |

---

## `UpdateErrorCode` (subconjunto de Live Update) {#updateerrorcode}

`UpdateErrorCode` é compartilhado pelo plugin inteiro. Abaixo estão os códigos mais relevantes para Live Update; o catálogo completo está na [referência de códigos de erro](../security/error-codes.md).

### Rede

| Código | Valor transmitido | Quando ocorre |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | Falha de DNS, ausência de internet ou portal cativo. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | O servidor retornou um erro 5xx. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | O tempo limite padrão foi excedido; ajuste `DownloadOptions.timeout`. |

### Download

| Código | Valor transmitido | Quando ocorre |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Falha genérica de download, como TLS ou conexão encerrada antes do fim. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | Não foi possível gravar no espaço do aplicativo, por falta de espaço ou permissão. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | O bundle excede `maxBundleSize` ou o limite da plataforma. |

### Segurança

| Código | Valor transmitido | Quando ocorre |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Falha genérica de verificação que abrange os dois erros seguintes. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | O checksum calculado difere do esperado. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | A chave pública não validou a assinatura RSA-SHA256 dos bytes brutos do ZIP. |
| `INSECURE_URL` | `'INSECURE_URL'` | Uma URL HTTP, em vez de HTTPS, foi passada a um método de download. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | O certificado TLS falhou na validação da cadeia ou do pin. |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | O ZIP contém uma entrada que resolve fora da pasta de instalação, como `../../etc/passwd`. |

### Instalação

| Código | Valor transmitido | Quando ocorre |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Não foi possível colocar o bundle no destino. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | A volta ao bundle anterior falhou; é raro e geralmente exige reinstalação para recuperar. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | A versão declarada pelo bundle difere da versão retornada pelo servidor. |

### Configuração

| Código | Valor transmitido | Quando ocorre |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | Falta um campo obrigatório em [`LiveUpdateConfig`](./config.md). |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Um método foi chamado antes de `initialize()` terminar. |

---

<div className="nu-author-card">
Valores das enumerações conferidos com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-05-10</strong>. Documentação da equipe Native Update.
</div>
