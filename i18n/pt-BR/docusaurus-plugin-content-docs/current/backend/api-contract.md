---
sidebar_position: 4
title: Contrato da API
description: Contrato HTTP que um backend native-update precisa cumprir, com endpoints, formatos de requisição e resposta, autenticação, erros e nomes de campos.
keywords: [native-update contrato API, capacitor ota api spec, native-update endpoints HTTP, URL assinada, autenticação de chave API]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Contrato da API

Esta página descreve a verificação de atualizações para dispositivos na versão 5 e as rotas complementares do serviço hospedado. Um backend próprio pode implementar o mesmo contrato de dispositivos, mas o exemplo Express reduzido não inclui os controles do serviço hospedado e sua rota de upload difere da API de gestão hospedada.

O contrato é pequeno, porém preciso. Alterar o nome de um campo quebra a interpretação pelo SDK sem necessariamente produzir um erro útil. Leia a página inteira antes de construir ou auditar um backend.

:::note Esta é a área de dispositivos
São os endpoints chamados pelo **aplicativo**, autenticados com uma chave de API `nu_app_…`.

Gerenciar lançamentos — enviar bundles, publicar, promover e alterar a distribuição pelo CI ou por script — usa outra área no backend hospedado, autenticada com um token `nu_pat_…`. Veja a [API pública de gestão](/public-api/overview). Os dois tipos de token não são intercambiáveis.
:::

## Convenções

Use HTTPS no servidor de atualizações e nos downloads de bundles. O SDK recusa URLs sem HTTPS; o servidor de inspeção local da CLI não é um backend de dispositivos v5.

A URL base é `serverUrl`, passada a `NativeUpdate.initialize()`. Os caminhos de dispositivo abaixo são relativos a ela. Para o serviço hospedado, use `https://nativeupdatebe.aoneahsan.com/api`; o SDK acrescenta `/v1/updates/check`. Um servidor próprio pode usar uma origem sem `/api`, como o exemplo Express.

Respostas bem-sucedidas usam `200 OK` mesmo quando não há atualização. O SDK distingue “sem atualização” de “endpoint com falha” pelo campo `available` do corpo, não pelo status HTTP. Reserve `4xx` e `5xx` para falhas reais.

Use horários ISO 8601 com fuso para campos opcionais de expiração, como `expiresAt`.

## Autenticação

A chave do aplicativo e o token de gestão têm funções diferentes:

| Prefixo do caminho | Autenticação | Uso |
|---|---|---|
| `{serverUrl}/v1/updates/check` | Cabeçalho `X-API-Key: <key>` | Verificação de disponibilidade no dispositivo. |
| `downloadUrl` assinado da resposta | Parâmetros assinados na URL | Download normal do bundle hospedado pelo backend. O objeto FilesHub subjacente é público caso sua URL direta seja divulgada. |
| API de gestão hospedada | Token `nu_pat_…` | Gestão de lançamentos pela CLI; veja a [API pública](/public-api/overview). |

O SDK consulta usando a chave do aplicativo e segue a URL de download retornada. Essa chave não pode enviar nem publicar bundles. A autenticação do painel hospedado fica fora do contrato HTTP do dispositivo.

### Exigências da chave de API {#api-key-requirements}

A chave é uma string opaca enviada pelo SDK como `X-API-Key`. O serviço hospedado impõe estas regras:

Cada chave pertence a um único aplicativo. O middleware procura em `apps.api_keys` pelos 12 primeiros caracteres (`key_prefix`) e verifica o valor completo por bcrypt contra `key_hash`. O `App` resolvido é anexado à requisição; cada handler consulta por `$app->id`, sem confiar em IDs informados pelo cliente.

A chave tem `rate_limit`, por padrão 600 requisições a cada 15 minutos. Ao exceder, retorna `429 Too Many Requests` com `Retry-After`. Como proteção adicional, a rota aplica `throttle:600,15` antes do middleware; uma chave vazada ainda encontra o limite por IP.

A chave pode estar `revoked`, com rejeição imediata, `deprecated`, ainda válida mas com aviso no log, ou expirada por `expires_at`. Revogar é a medida urgente após vazamento; depreciar permite migração gradual durante a troca.

Um backend próprio deve seguir essas regras. Não guarde chaves em texto puro, não distribua a mesma chave em builds `production` e `development` e não permita que a chave de um cliente acesse bundles de outro.

## Endpoint: `GET /api/health`

Verificação leve de disponibilidade. Não exige autenticação. Serve para monitores externos e verificações após deploy.

**Requisição:** apenas a URL.

**Resposta:** `200 OK`

```json
{
  "status": "ok",
  "app": "Native Update",
  "env": "production",
  "time": "2026-05-11T12:34:56.000Z"
}
```

Os quatro campos são opcionais em servidores próprios. O SDK não lê este endpoint; apenas seu monitoramento o usa. Retorne dados úteis para diagnosticar o deploy.

## Endpoint: `GET {serverUrl}/v1/updates/check`

O SDK chama este endpoint em cada `sync()` ou `checkForUpdate()`. É a parte central do contrato.

**Cabeçalhos obrigatórios enviados pelo SDK:**

| Cabeçalho | Obrigatório | Observações |
|---|---|---|
| `X-API-Key` | sim | Identifica o aplicativo. Sem valor válido, retorna `401`. |
| `X-Device-ID` | sim | ID opaco e estável do dispositivo; o SDK calcula um hash do ID da plataforma. Usado para MAU e distribuição. Sem valor, retorna `400 MISSING_DEVICE_ID`. |
| `X-Current-Version` | sim | Versão ativa do bundle. O servidor retorna cedo se `current_version == latest.version`. |
| `X-Platform` | sim | `ios`, `android`, `web` ou `all`; filtra builds pela plataforma. |
| `X-App-Version` | não | Versão do binário na loja, como `1.4.0`; usada pelo limite `minNativeVersion`. |

**Parâmetro de consulta:**

| Parâmetro | Obrigatório | Observações |
|---|---|---|
| `channel` | não | Padrão `production`; o SDK envia `config.channel`. |

**Resposta sem atualização:** `200 OK`

```json
{
  "available": false,
  "message": "No updates available"
}
```

O SDK aceita qualquer texto em `message`; verifica apenas `available`. O servidor responde “sem atualização” quando:

- Não existe build no canal.
- O hash do dispositivo não pertence à porcentagem de distribuição.
- A versão atual já coincide com a mais recente.
- A plataforma do bundle não inclui a do dispositivo.
- `min_native_version` exige um binário mais novo da loja.

**Resposta com entrega suspensa por cobrança, apenas no serviço hospedado:** `200 OK`. Há uma versão mais nova, mas a conta do desenvolvedor excedeu os limites do plano além da tolerância; nenhum bundle é entregue. Desde 4.2.0, o SDK expõe `held` e `heldMessage`; versões anteriores interpretam como “sem atualização”.

```json
{
  "available": false,
  "held": true,
  "code": "BILLING_HOLD",
  "version": "2.0.0",
  "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan."
}
```

Um servidor próprio não precisa enviar essa resposta.

**Resposta com atualização:** `200 OK`

```json
{
  "available": true,
  "version": "1.4.0",
  "bundleId": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "downloadUrl": "https://updates.example.com/v1/bundles/42/download?signature=…&expires=…",
  "checksum": "5f3a…b8d1",
  "signature": "AbCdEf…==",
  "signatureAlgorithm": "RSA-SHA256",
  "size": 1843921,
  "mandatory": false,
  "releaseNotes": "Bug fixes for the cart page.",
  "minNativeVersion": "1.0.0",
  "expiresAt": "2026-08-05T13:04:56.000Z",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.3.0",
    "patchUrl": "https://updates.example.com/v1/delta-patches/7/download?signature=…&expires=…",
    "patchSize": 241391,
    "patchChecksum": "9f40…2c31",
    "targetChecksum": "5f3a…b8d1"
  }
}
```

Significado dos campos:

`version` (string obrigatória): SemVer do bundle. O SDK a usa como `current_version` após instalar, portanto o valor precisa voltar sem alteração.

`bundleId` (string obrigatória): UUID do bundle usado pelos endpoints de analytics. O serviço hospedado gera UUIDv7; qualquer UUID estável por bundle e exclusivo entre bundles serve.

`downloadUrl` (string obrigatória): URL absoluta, **nunca caminho relativo**. O SDK a abre diretamente. O backend hospedado assina esta rota com duração configurável, geralmente 30 minutos; o SDK não renova a URL. Um servidor próprio pode definir outra política de acesso. O objeto FilesHub hospedado continua público se sua URL direta for divulgada.

`checksum` (string obrigatória para verificação): SHA-256 do ZIP do bundle em hexadecimal minúsculo. O SDK calcula o hash do arquivo recebido e recusa aplicá-lo se não coincidir.

`signature` (string exigida por padrão): assinatura RSA-SHA256 dos bytes do bundle, em base64. O SDK verifica com a chave pública compilada no aplicativo. Modo sem assinatura exige permissão explícita de desenvolvimento e continua desativado em builds nativos de produção.

`signatureAlgorithm` (string obrigatória quando `signature` está presente): exatamente `RSA-SHA256`.

`size` (número obrigatório): tamanho em bytes usado no cálculo de progresso do download.

`mandatory` (booleano opcional): metadado da política de atualização do aplicativo host. `sync()` nativo só verifica; o aplicativo decide quando baixar e aplicar. Padrão `false`.

`releaseNotes` (string opcional): texto livre que o SDK passa como recebido para o aviso de atualização.

`minNativeVersion` (string opcional): o SDK compara com `X-App-Version` e interrompe se o binário da loja for mais antigo. Permite publicar JS que depende de código nativo de uma versão posterior.

`expiresAt` (ISO 8601 opcional): horário de expiração de `downloadUrl`. É informativo para o SDK; o servidor impõe a expiração, e o SDK não tenta renovar URLs vencidas.

`delta` (objeto ou `null`): metadados opcionais do patch `NUDELTA/1` para a versão atual. O patch e o bundle reconstruído são verificados separadamente; qualquer falha volta a `downloadUrl`.

**Respostas de erro:** `400 MISSING_DEVICE_ID` se `X-Device-ID` estiver vazio; `401 Unauthorized` no middleware para chave ausente, revogada ou expirada; `429 Too Many Requests` ao exceder o limite.

Envelope comum de erro:

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## Endpoint: `GET /v1/bundles/{build}/download` assinado

Transmite o ZIP do bundle. A autenticação usa a consulta assinada `signature=` e `expires=`, com `app_id`, `checksum` e `device` incluídos na assinatura quando a URL é gerada.

**Cabeçalhos da requisição:** apenas os enviados pelo cliente HTTP do sistema. A resposta inclui `X-Bundle-Checksum` e `Content-Length`; o SDK usa ambos para retomar downloads.

**Resposta:** `200 OK` com os bytes do bundle, `Content-Type: application/zip` e `Content-Disposition: attachment; filename="bundle-<version>.zip"`.

**`403 Forbidden`:** assinatura ausente, inválida ou expirada; `app_id` embutido diferente do aplicativo do build; ou `checksum` embutido diferente do registro do servidor. O `403` é uma defesa deliberada: uma URL vazada ou alterada não pode expor o bundle de outro cliente.

**`404 Not Found`:** armazenamento sem o arquivo, por exemplo após arquivar e remover o bundle.

URLs assinadas do serviço hospedado duram 30 minutos. Se você assina URLs no seu servidor, mantenha duração de pelo menos 30 minutos; uma duração de cinco minutos já quebrou downloads de 20 MB ou mais em conexões móveis lentas.

## Endpoint: `POST /api/v1/analytics/mau`

Registro de MAU sem esperar resposta para continuar o fluxo. O SDK o chama ao entrar em primeiro plano, com controle de frequência. Alimenta a cobrança por MAU do serviço hospedado.

**Cabeçalhos:** `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`, `X-Bundle-Version`.

**Corpo:** nenhum obrigatório; a implementação de referência lê apenas os cabeçalhos.

**Resposta:** `200 OK`

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

**Erro:** `400 MISSING_DEVICE_ID` se `X-Device-ID` estiver vazio.

O SDK ignora falhas de rede nesta rota; falha no registro de MAU não impede atualização. Responda `200` rapidamente. Se não puder persistir durante a requisição, enfileire o registro e confirme imediatamente.

## Endpoint: `POST /api/v1/analytics/download`

Registra conclusão ou falha do download de um bundle. O SDK chama após cada tentativa.

**Cabeçalhos:** `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`.

**Corpo:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null
}
```

- `bundle_id` (UUID obrigatório): o `bundleId` retornado por `/updates/check`.
- `status` (string obrigatória): `complete` ou `failed`.
- `error` (string opcional de até 500 caracteres): apenas quando `status: failed`, com texto livre do SDK.

**Resposta:** `200 OK` com `{"success": true}` ou `404 BUILD_NOT_FOUND` se o ID não pertencer ao aplicativo autenticado.

O serviço hospedado incrementa `builds.downloads_count` nos eventos bem-sucedidos. Seu backend pode dispensar esse contador ou manter o próprio.

## Endpoint: `POST /api/v1/analytics/install`

Registra instalação concluída, falha ou reversão após o SDK tentar aplicar um bundle.

**Cabeçalhos:** iguais aos de `/analytics/download`.

**Corpo:**

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

- `bundle_id` (UUID obrigatório).
- `status` (string obrigatória): `complete`, `failed` ou `rollback`; `rollback` ocorre quando o SDK detecta falha ao iniciar o novo bundle e volta ao anterior.
- `error` (string opcional de até 500 caracteres): apenas se `status: failed`.
- `previous_version` (string opcional de até 50 caracteres): versão da qual o SDK reverteu, quando aplicável.

**Resposta:** `200 OK` com `{"success": true}` ou `404 BUILD_NOT_FOUND`.

O serviço hospedado incrementa `builds.installs_count` em `complete` e `builds.rollbacks_count` em `rollback`. O painel mostra esses contadores por build.

## Convenção de erros

Todo erro usa o mesmo envelope:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

`code` é uma string estável que o SDK pode interpretar, como `MISSING_DEVICE_ID`, `BUILD_NOT_FOUND`, `INVALID_API_KEY`, `RATE_LIMITED` e `SIGNATURE_VERIFICATION_FAILED`. `message` é legível, mas pode mudar entre versões; não o interprete por código.

Use, quando possível, os códigos de [Referência do SDK → Segurança → Códigos de erro](/reference/sdk/security/error-codes). Inventar códigos diferentes em cada backend faz o tratamento de erros do SDK divergir do servidor.

## Nomes de campos

Em backends próprios é tentador usar `latestVersion` em vez de `version`, `url` em vez de `downloadUrl` ou `sha256` em vez de `checksum`. **Não faça isso.** O SDK espera os nomes exatos usados pelo serviço hospedado; alterações podem quebrar a interpretação sem um erro fácil de localizar.

| Campo | Tipo |
|---|---|
| `available` | boolean |
| `version` | string |
| `bundleId` | string (UUID) |
| `downloadUrl` | string (URL absoluta) |
| `checksum` | string (SHA-256 hexadecimal) |
| `signature` | string (RSA-SHA256 em base64) |
| `size` | number (bytes) |
| `mandatory` | boolean |
| `releaseNotes` | string |
| `minNativeVersion` | string (SemVer) |
| `expiresAt` | string (ISO 8601) |

## Manutenção

A [equipe Native Update](/about) mantém `native-update` e esta página.
