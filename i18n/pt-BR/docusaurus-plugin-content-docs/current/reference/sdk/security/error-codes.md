---
sidebar_position: 2
title: Segurança — Códigos de erro
description: Catálogo de UpdateErrorCode do native-update, com os códigos emitidos pelo SDK e os valores de compatibilidade reservados na versão 5.x.
keywords: [UpdateErrorCode, native-update error codes, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR, capacitor update errors]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Segurança — Códigos de erro

`UpdateErrorCode` lista as categorias de erro nomeadas do SDK. Seis valores permanecem por compatibilidade, mas o SDK 5.x não os emite; eles estão identificados abaixo. Alguns métodos retornam `UpdateError` dentro do resultado; outros rejeitam a promessa. Rejeições da ponte nativa e erros web nem sempre têm o mesmo formato em JavaScript. Examine uma rejeição desconhecida antes de acessar `code`.

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

Capture-os como qualquer outra rejeição de promessa:

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

---

## Erros de rede {#network-errors}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | Falha de DNS, falta de internet, portal cativo ou falha no handshake TLS. | Tente novamente com espera exponencial. Não bloqueie o aplicativo; trate a consulta como indisponível. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | Servidor de atualização respondeu 5xx. | Tente novamente e alerte o monitoramento se os erros persistirem. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Requisição ou download ultrapassou o tempo limite. | Verifique o tempo de resposta e a rede; ajuste `downloadTimeout` se um pacote grande precisar. |

---

## Erros de download {#download-errors}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Falha genérica: TLS interrompido, conexão encerrada antes do fim ou tamanho incompatível. | Tente novamente; se persistir, examine os registros de conexão do servidor. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | Não é possível gravar no espaço privado do aplicativo. | Use `delete()` para liberar pacotes antigos e informe a falta de espaço à pessoa. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | Pacote maior que o limite configurado ou nativo. | Reduza o pacote; aumente `maxBundleSize` somente após conferir o tamanho real e os limites dos dispositivos. |

---

## Erros de segurança {#security-errors}

Esses erros merecem alertas: podem indicar configuração incorreta ou tentativa de adulteração.

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Falha de verificação sem etapa específica identificada. | Examine `error.details`. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | Checksum calculado diferente do esperado. | O pacote mudou depois de assinado. Assine e envie novamente; investigue caches e proxies intermediários. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | Chave pública não validou a assinatura dos bytes do pacote. | Confirme que a chave pública da inicialização corresponde à chave privada usada em `bundle sign`. |
| `INSECURE_URL` | `'INSECURE_URL'` | URL HTTP em vez de HTTPS no download. | Use HTTPS. O App Transport Security do iOS também bloquearia HTTP simples. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | Certificado TLS reprovado na fixação ou na validação da cadeia. | Renove e atualize os hashes fixados. Consulte [Fixação de certificados](./certificate-pinning.md). |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | Entrada do ZIP sai do diretório de instalação, como `../../etc/passwd`. | Trate como potencial ataque e alerte o monitoramento. O pacote é rejeitado antes da gravação. |

---

## Erros de instalação {#installation-errors}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Não foi possível colocar o pacote no destino, por concorrência no sistema de arquivos ou falha na renomeação atômica. | Tente novamente; se persistir, registre um problema com `error.details`. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Falhou a reversão para o pacote anterior. | Caso raro: geralmente requer reinstalar o binário pela App Store ou Play Store. Oriente a pessoa a reinstalar. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | Versão declarada no pacote difere da resposta do servidor. | Confira o servidor e o fluxo de assinatura em CI. |

---

## Erros de permissão {#permission-errors}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | Reservado; o SDK 5.x não emite este código. | Examine diretamente o erro da plataforma. |

---

## Erros de atualização do aplicativo {#app-update-errors-app-store-play-store-flows}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | `completeFlexibleUpdate()` foi chamado antes de a Play Store confirmar o download, ou foi solicitado um bundle que não está disponível. | Aguarde `appUpdateReady` ou verifique primeiro se existe um bundle OTA mais recente. |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | Reservado; o SDK 5.x não emite este código. | Consulte `info.installStatus`. |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | Reservado; o SDK 5.x não emite este código. | Trate diretamente o resultado de cancelamento da Play Store. |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | Método exclusivo de Android chamado no iOS/web ou em dispositivo Huawei sem GMS. | Diferencie a plataforma com `Capacitor.getPlatform()` e consulte os recursos em `getAppUpdateInfo()`. |

---

## Erros de avaliação do aplicativo {#app-review-errors}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | Reservado; o SDK 5.x não emite este código. | Consulte `canRequestReview()` e o motivo informado. |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | Reservado; o SDK 5.x não emite este código. | Confira o resultado da solicitação de avaliação; a Play Store não informa uma contagem de cota. |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | Reservado; o SDK 5.x não emite este código. | Consulte `canRequestReview()` e o motivo informado. |

---

## Erros de configuração {#configuration-errors}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | Campo obrigatório ausente ou valor fora dos limites. | Leia `error.message` para identificar o campo. |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Método chamado antes de `initialize()` terminar. | Aguarde `initialize()` antes de qualquer outra chamada; use `isInitialized()` para defesa adicional. |

---

## Erro não classificado {#catch-all}

| Código | Valor transmitido | Quando ocorre | Ação recomendada |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | Falha não classificada pelo SDK. | Trate como defeito: registre `error.details` e abra um problema. |

---

## Classes de erro para uso avançado {#mapping-to-error-classes-power-users}

O plugin também exporta classes concretas para verificações com `instanceof`:

```typescript
import {
  NativeUpdateError,        // base class
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias for the base class kept for backwards compat
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature / checksum / path-traversal — alert
  } else if (e instanceof DownloadError) {
    // network — retry
  }
}
```

Essas classes são úteis na camada web. Uma rejeição vinda da ponte nativa pode ter outro formato de objeto JavaScript; confira sua estrutura e registre a falha original antes de decidir pelo código.

---

<div className="nu-author-card">
Catálogo conferido com <code>src/definitions.ts</code> do repositório do plugin em <strong>2026-12-03</strong>. Documentado pela equipe do Native Update.
</div>
