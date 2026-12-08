---
title: Webhooks
description: Native Update envia um POST assinado ao seu servidor quando um build, aplicativo ou chave muda. Inclui eventos, exemplos, verificação de assinaturas, tentativas e endereços recusados.
topics: [developers, webhooks, standard webhooks]
keywords: [native-update webhooks, ota webhook, build rolled out webhook, standard webhooks verify node, standard webhooks verify php]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Webhooks

**Um webhook é um `POST` assinado que Native Update envia ao seu servidor quando ocorre um evento escolhido:** um bundle chega, a liberação se amplia ou pausa, ou uma chave é revogada. Seu servidor valida a assinatura, responde `2xx` e executa sua próxima ação, como avisar `#releases`, abrir um chamado ou atualizar seu próprio painel.

## Adicionar um endereço {#add}

1. No painel, abra **Webhooks** na área de desenvolvedor e escolha **Adicionar endereço**.
2. Informe o endereço `https://` do seu servidor e, se quiser, uma nota como “envia para #releases”.
3. Selecione pelo menos um evento.
4. Copie o segredo de assinatura (`whsec_…`) para as configurações do servidor. Enviamos um e-mail quando o endereço é adicionado.
5. Clique em **Enviar teste**. A resposta aparece no registro de entregas.

Ao adicionar um endereço, o segredo aparece na tela. Por isso, é necessário ter entrado nos últimos dez minutos e, se a [verificação em duas etapas](/developers/two-step-sign-in) estiver ativa, informar um código do autenticador. A mesma exigência vale para revelar o segredo novamente.

## A requisição {#request}

Cada requisição usa `POST`, `content-type: application/json`, `user-agent: NativeUpdate-Webhooks/1.0` e os três cabeçalhos do padrão [Standard Webhooks](https://www.standardwebhooks.com):

| Cabeçalho | Conteúdo |
|---|---|
| `webhook-id` | ID do evento, como `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`. Permanece igual em todas as tentativas e em **Enviar novamente**; use-o para descartar duplicatas. |
| `webhook-timestamp` | Momento desta tentativa em segundos Unix. |
| `webhook-signature` | `v1,` seguido de HMAC-SHA256 em base64 de `id.timestamp.body`. Durante 24 horas após criar outro segredo, contém duas assinaturas separadas por espaço, uma para cada segredo. |

O corpo sempre tem os mesmos três campos. `data` contém apenas os campos documentados para aquele evento; uma coluna nova no nosso banco não chega ao seu servidor por acidente.

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## Verificar a assinatura {#verify}

Verifique usando o corpo **bruto**, exatamente como recebido, antes de interpretar o JSON. Rejeite horários com diferença superior a cinco minutos do seu relógio para impedir a repetição posterior de uma requisição capturada. Uma [biblioteca Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks) aceita o segredo `whsec_` sem alteração; os dois exemplos abaixo dispensam dependências.

### Node {#verify-node}

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Returns true when the request carries a valid Native Update signature. */
export function verifyNativeUpdate(rawBody, headers, secret, toleranceSeconds = 300, now = Date.now()) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !timestamp || !signatures) return false;

  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();

  return signatures.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || !value) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

No Express, leia o corpo bruto nessa rota: `app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)` e passe `req.body.toString('utf8')`.

### PHP {#verify-php}

```php
<?php

/** True when the request carries a valid Native Update signature. */
function verify_native_update(string $rawBody, array $headers, string $secret, int $tolerance = 300, ?int $now = null): bool
{
    $id = $headers['webhook-id'] ?? '';
    $timestamp = $headers['webhook-timestamp'] ?? '';
    $signatures = $headers['webhook-signature'] ?? '';
    if ($id === '' || $timestamp === '' || $signatures === '' || ! ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > $tolerance) {
        return false;
    }

    $key = base64_decode(substr($secret, strlen('whsec_')), true);
    if ($key === false) {
        return false;
    }
    $expected = base64_encode(hash_hmac('sha256', $id.'.'.$timestamp.'.'.$rawBody, $key, true));

    foreach (explode(' ', $signatures) as $entry) {
        [$version, $value] = array_pad(explode(',', $entry, 2), 2, '');
        if ($version === 'v1' && hash_equals($expected, $value)) {
            return true;
        }
    }

    return false;
}
```

Chame a função com `file_get_contents('php://input')` e os cabeçalhos em minúsculas por `array_change_key_case(getallheaders())`. No Laravel, use `$request->getContent()` e `$request->header('webhook-id')`.

### Conferir com uma resposta conhecida {#test-vector}

As duas funções retornam `true` para esta requisição, produzida pelo assinador de Native Update. O segredo é o valor público de teste da especificação Standard Webhooks, não uma credencial real. Como o horário já passou, informe `now` como `1795253400000` no Node ou `1795253400` no PHP.

| | |
|---|---|
| Segredo | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

Corpo, byte por byte:

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

Altere um único caractere do corpo: as duas funções devem retornar `false`.

## Todos os eventos {#events}

Cada exemplo mostra o corpo inteiro. IDs, datas e contagens são ilustrativos.

### `build.uploaded` {#build-uploaded}

Um bundle chegou e suas verificações começaram. Se a verificação terminar imediatamente, `build.rolled_out` é enviado em seguida.

```json
{
  "type": "build.uploaded",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "processing",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.rolled_out` {#build-rolled-out}

O bundle passou nas verificações e os dispositivos do canal podem recebê-lo.

```json
{
  "type": "build.rolled_out",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.failed` {#build-failed}

O bundle falhou nas verificações, por exemplo por assinatura divergente.

```json
{
  "type": "build.failed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.promoted` {#build-promoted}

Um build foi copiado para outro canal. `data` descreve o novo build; `promoted_from_id` identifica o de origem.

```json
{
  "type": "build.promoted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.rollout_changed` {#build-rollout-changed}

A liberação foi ampliada, reduzida, pausada ou retomada por uma pessoa ou pela pausa automática após falhas de inicialização. Uma pausa aparece como `status: "paused"`.

```json
{
  "type": "build.rollout_changed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 40,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 318,
    "install_count": 301,
    "rollback_count": 2,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.deleted` {#build-deleted}

Um build foi excluído. `data` mostra seu estado anterior.

```json
{
  "type": "build.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `app.created` {#app-created}

Um aplicativo foi criado.

```json
{
  "type": "app.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `app.deleted` {#app-deleted}

Um aplicativo foi excluído junto com seus builds e chaves. Não são enviados eventos separados `build.deleted` nem eventos de chave para esses itens.

```json
{
  "type": "app.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `api_key.created` {#api-key-created}

Uma chave `nu_app_` foi criada para um aplicativo. O segredo da chave nunca aparece em um webhook.

```json
{
  "type": "api_key.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.rotated` {#api-key-rotated}

O segredo de uma chave foi trocado. O segredo anterior parou de funcionar imediatamente; `key_preview` mostra o início do novo.

```json
{
  "type": "api_key.rotated",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_4b7e90c2f15da...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.revoked` {#api-key-revoked}

Uma chave de aplicativo foi revogada e parou de funcionar imediatamente.

```json
{
  "type": "api_key.revoked",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "revoked",
    "restrictions": null,
    "last_used_at": "2026-11-21T11:40:03+00:00",
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `webhook.test` {#webhook-test}

Enviado apenas ao endereço escolhido quando você clica em **Enviar teste**.

```json
{
  "type": "webhook.test",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "address": "wh_k3v9q2m8x1p7r4tz",
    "message": "A test from Native Update. Your server checked its signature if it answers 2xx."
  }
}
```

## Respostas, novas tentativas e desativação {#retries}

- **Entregue:** qualquer resposta `2xx` em até dez segundos.
- **Falha:** qualquer outra resposta, inclusive redirecionamento, que não é seguido. Native Update guarda apenas o status e os primeiros 4 KB da resposta, nunca os cabeçalhos.
- **Novas tentativas:** oito no total. A primeira é imediata; as demais ocorrem após 5 segundos, 5 minutos, 30 minutos, 2 horas, 5 horas, 10 horas e mais 10 horas. Todas usam o mesmo `webhook-id`.
- **`410 Gone`:** desativa o endereço imediatamente.
- **Cinco dias seguidos de falhas:** desativam o endereço. Nos dois casos enviamos um e-mail com a última resposta e o número de eventos não enviados.

**Reativar** verifica o endereço de novo e envia os próximos eventos. Os eventos ocorridos durante a desativação ficam no registro; **Enviar novamente** reenvia um deles com seu `webhook-id` original.

## Pausar {#pause}

**Pausar** interrompe o envio sem remover o endereço. Eventos ocorridos nesse período são registrados como **ignorados** e não são enviados; após **Retomar**, você pode reenviá-los pelo registro. Um endereço pausado ou desativado ainda conta no limite do plano.

## Novo segredo de assinatura {#rotate}

**Criar novo segredo** atribui outro `whsec_…` ao endereço. Durante 24 horas, cada requisição leva duas assinaturas, uma por segredo, para permitir a troca no seu servidor sem perder eventos. Depois, apenas o novo segredo assina.

## Endereços recusados {#refused}

Native Update verifica o endereço ao adicioná-lo e antes de cada envio; a conexão usa apenas endereços que passaram nessa verificação:

- Apenas `https://`, porta 443 ou 8443 e até 2.048 caracteres.
- Sem usuário ou senha na URL. Valide requisições pelo segredo de assinatura.
- Nenhum endereço de rede local ou privada: loopback, faixas privadas, link-local (metadados de nuvem), NAT de operadora, faixas de documentação e multicast, IPv4 embutido em IPv6 ou formas numéricas como `2130706433`. O host é recusado se qualquer IP resolvido pertencer a essas faixas.
- Nenhum host do próprio Native Update, nem nomes `localhost`, `.local` ou `.internal`.

Um envio recusado conta como falha, e nada é lido daquele endereço.

## Registro de entregas {#log}

A página **Webhooks** mostra as 50 requisições mais recentes, filtradas por endereço e resultado (entregue, falhou, aguardando, ignorado). Para cada uma, mostra o corpo enviado, o status da resposta, a duração e a próxima tentativa. Os registros ficam guardados por 30 dias.
