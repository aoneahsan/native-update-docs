---
sidebar_position: 1
title: Segurança — Visão geral
description: Recursos de segurança do native-update, incluindo getSecurityInfo, SecurityConfig, fixação de certificados e UpdateErrorCode. Cobre HTTPS, assinatura de pacotes e validação de entradas.
keywords: [native-update security, getSecurityInfo, SecurityConfig, certificate pinning, capacitor security, OTA security]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Segurança — Visão geral

**A API de segurança do `native-update` expõe as configurações de segurança ativas (`getSecurityInfo()`), permite restringir o transporte por fixação de certificados (`CertificatePinning`) e oferece códigos de erro tipados (`UpdateErrorCode`) para distinguir as falhas.** Assinatura e checksum de pacotes também fazem parte da segurança, mas são configurados em [`LiveUpdateConfig`](../live-update/config.md), não no bloco de segurança, pois pertencem ao ciclo de vida dos pacotes.

Esta página apresenta o modelo geral. Consulte também:

- [Códigos de erro](./error-codes.md): catálogo completo de `UpdateErrorCode`, seus significados e respostas
- [Fixação de certificados](./certificate-pinning.md): tipos `CertificatePinning` e `CertificatePin`, com um exemplo de extração dos hashes

## Modelo em três camadas {#security-model-in-three-layers}

Cada camada protege uma parte diferente e pode ser configurada separadamente:

| Camada | Proteção | Configuração |
|---|---|---|
| **Transporte** (HTTPS e fixação de certificados) | Ataques na rede, como interceptação, sequestro de DNS e Wi-Fi malicioso | [`SecurityConfig.enforceHttps`](#enforcehttps), [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **Integridade do pacote** (checksum) | Divergência entre os bytes baixados e o checksum nos metadados de atualização | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **Autenticidade do pacote** (assinatura) | Verificação com a chave de assinatura confiável do aplicativo | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) e `publicKey` |

O checksum detecta divergência em relação aos metadados recebidos do backend; por si só, não prova quem escolheu os bytes. Com a verificação de assinatura ativada, a assinatura válida vincula o pacote à chave privada correspondente à chave pública confiável do aplicativo. Se o servidor gerencia a chave de assinatura, ele faz parte desse limite de confiança.

## Retorno de `getSecurityInfo()` {#what-getsecurityinfo-returns}

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

É uma consulta às configurações de segurança informadas pelo plugin. Para avaliar a integração, confira também a configuração real de inicialização e o resultado de uma verificação no dispositivo: esta resposta, isoladamente, não prova que todo download foi verificado.

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `enforceHttps` | `boolean` | `true` quando URLs HTTP são rejeitadas. |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Configuração de hashes fixados; `enabled: false` quando desativada. |
| `validateInputs` | `boolean` | Informa a configuração de validação; `true` é o padrão atual, mas não garante que todo valor fornecido foi verificado. |
| `secureStorage` | `boolean` | Informa a capacidade nativa de armazenamento seguro. O auxiliar Android criptografa com AES-GCM e uma chave AndroidKeyStore antes de gravar nas preferências privadas; iOS tem um auxiliar Keychain. Nem todo estado do SDK usa esses auxiliares. |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

Passe no campo `security` de `PluginInitConfig`.

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // deprecated — always true from v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps` {#enforcehttps}

| | |
|---|---|
| Tipo | `boolean` |
| Padrão | `true` |

Todas as URLs de servidor, pacote e patch precisam usar HTTPS. `false` é rejeitado; no desenvolvimento, use um endpoint TLS local confiável ou um túnel.

```typescript
security: { enforceHttps: true }
```

### `certificatePinning` {#certificatepinning}

| | |
|---|---|
| Tipo | [`CertificatePinning`](./certificate-pinning.md) |
| Padrão | `{ enabled: false, pins: [] }` |

Com `enabled: true`, o SDK nativo compara hashes `sha256/<base64>` das chaves públicas SPKI na cadeia TLS validada com `pins`. Consulte [Fixação de certificados](./certificate-pinning.md) para extração e rotação.

### `validateInputs` {#validateinputs}

| | |
|---|---|
| Tipo | `boolean` |
| Padrão | `true` |

O gerenciador de segurança nativo valida URLs e caminhos, e o processamento de pacotes verifica entradas do arquivo compactado e limites de tamanho. `getSecurityInfo()` informa `true` para este campo atualmente. Verifique o caminho de dados específico do qual depende, sem tratar a flag como prova de validação de todos os argumentos da ponte.

### `secureStorage` *(obsoleto)* {#securestorage-deprecated}

| | |
|---|---|
| Tipo | `boolean` |
| Padrão | `true` (sempre) |

Obsoleto desde a v2. A configuração não consegue desativar o auxiliar de armazenamento seguro:

- **Android:** o auxiliar cifra os valores com AES-GCM e uma chave AndroidKeyStore e os guarda em `SharedPreferences` privadas.
- **iOS:** o auxiliar usa Keychain; o plugin também guarda estado não secreto dos pacotes em `UserDefaults`.
- **Web:** examine separadamente as configurações e caminhos de armazenamento do aplicativo. A flag nativa não descreve a persistência do navegador.

Definir `false` é ignorado.

### `logSecurityEvents` {#logsecurityevents}

| | |
|---|---|
| Tipo | `boolean` |
| Padrão | `false` |

Quando ativado, o gerenciador nativo pode registrar diagnósticos locais de algumas falhas de validação. A flag não envia telemetria ao seu serviço de monitoramento nem garante um evento para cada falha. Não registre chaves de API ou segredos de pacotes.

---

## Configuração recomendada para produção {#recommended-production-posture}

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // always; explicitly stated for clarity
  logSecurityEvents: false,
};
```

Em `LiveUpdateConfig`:

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse unsigned bundles
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // belt + braces
}
```

## Cobertura das ameaças {#threat-model-coverage-at-a-glance}

| Ameaça | Medida |
|---|---|
| Interceptação do download | HTTPS; fixação opcional de certificados se você puder operar a rotação com segurança. |
| Certificado indevido emitido por autoridade comprometida | A fixação configurada corretamente restringe as chaves TLS aceitas. |
| Servidor comprometido envia pacote malicioso a um canal | Uma assinatura feita fora do servidor pode rejeitá-lo se a chave privada permanecer fora dele; assinatura gerenciada pelo servidor não oferece essa separação. |
| Alteração de bits ou download parcial | Verificação de checksum, sempre ativa. |
| Entrada ZIP sai da pasta de destino | Sanitização sempre ativa; lança `PATH_TRAVERSAL`. |
| Pacote excede o orçamento de disco | Limite `maxBundleSize`; lança `SIZE_LIMIT_EXCEEDED`. |
| URL HTTP inserida na configuração | `enforceHttps` rejeita com `INSECURE_URL`. |
| Chave de assinatura comprometida | Gere nova chave, assine os pacotes novamente e distribua `publicKey` atualizado no próximo binário. |
| Repetição de pacote antigo vulnerável | O servidor deve recusar versões anteriores. O gerenciador web compara a versão ativa e a maior versão aplicada persistida por canal; não existe opção `LiveUpdateConfig.allowDowngrade`. |

## Perguntas frequentes {#frequently-asked-questions}

### Posso desativar temporariamente a assinatura para uma correção urgente?

Não é recomendado. A verificação só protege de forma consistente quando é incondicional. Se o fluxo de assinatura em CI falhar, corrija-o em vez de ignorar a verificação nos dispositivos.

### Como trocar a chave sem interromper versões antigas do aplicativo?

A configuração atual aceita uma chave pública de assinatura OTA. Publique um binário novo com a chave nova e continue assinando os lançamentos dos binários antigos com a chave anterior até que migrem. Veja [Rotação das chaves de assinatura](/how-to/rotate-signing-keys).

### A renovação do certificado quebra o aplicativo?

Só se nenhum hash SPKI configurado corresponder à cadeia validada. O certificado leaf renovado pode preservar a chave; um hash de autoridade intermediária também pode sobreviver à renovação. Inclua pelo menos um hash reserva no binário e planeje a rotação.

### E se o relógio da pessoa estiver muito errado?

Assinatura e checksum não dependem da hora, mas a validação do certificado TLS depende. Se o relógio estiver errado por anos, a conexão HTTPS falhará. O SDK não oculta isso; a pessoa precisa corrigir o relógio.

### Os pacotes são criptografados no dispositivo?

Os arquivos ficam na área privada do aplicativo (armazenamento interno Android ou contêiner iOS), criptografada por padrão nos sistemas modernos (iOS 8+ e Android 7+ com Direct Boot). O SDK não acrescenta outra camada de criptografia: quem consegue ler esses dados já comprometeu o isolamento do sistema operacional.

### Para onde vai a telemetria de `logSecurityEvents`?

Para o logger configurado em `enableLogging`. O SDK não envia dados automaticamente a terceiros. Cabe ao aplicativo encaminhar os registros ao seu monitoramento, como Sentry ou backend próprio.

---

<div className="nu-author-card">
Páginas de referência pela equipe do Native Update. Fonte: <code>src/definitions.ts</code> do repositório do plugin. Encontrou uma divergência? <a href="https://nativeupdate.aoneahsan.com/contact">Avise-nos</a>.
</div>
