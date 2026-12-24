---
sidebar_position: 2
title: API pública — endpoints
description: Rotas da API pública de gestão de Native Update para aplicativos, builds, chaves, backups e tarefas.
keywords: [API native-update, envio de bundle OTA, criar aplicativo, chaves API, liberação gradual]
last_update:
  date: 2026-07-23
  author: Native Update team
---

# Endpoints

URL base: `https://nativeupdatebe.aoneahsan.com/api/public/v1`. Cada requisição usa `Authorization: Bearer nu_pat_…`.

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

`{app}` aceita o ID numérico ou o UUID `app_id` gerado ao criar o aplicativo, por exemplo `07a6b603-fefc-4d0d-941e-8989a59ca780`. Prefira `app_id` no CI: ele permanece estável enquanto o aplicativo existir. Um valor como `com.example.app` é o `bundle_id`; um aplicativo novo recebe outro `app_id`.

## Token

### `GET /token`

Confira o escopo e as permissões do token antes de ações destrutivas. A resposta informa `name`, `permissions`, `all_apps`, `apps`, `last_used_at`, `expires_at` e `created_at`. Com `all_apps: true`, aplicativos criados depois também entram no escopo; a lista `apps` mostra apenas o estado atual. O segredo nunca é revelado nesta rota.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "all_apps": false,
  "apps": [{ "id": 12, "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780", "name": "Example" }],
  "last_used_at": "2026-07-16T09:12:44+00:00",
  "expires_at": null,
  "created_at": "2026-07-16T08:00:00+00:00"
} }
```

## Aplicativos

### `GET /apps`

Lista os aplicativos gerenciáveis pelo token, com 20 itens por página por padrão e limite de 50.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps?per_page=50"
```

### `GET /apps/{app}`

Retorna o registro do aplicativo: `id`, `app_id`, `bundle_id`, `name`, `platform`, `platforms`, `channels` e `created_at`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": {
  "id": 12,
  "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780",
  "bundle_id": "com.example.app",
  "name": "Example",
  "platform": "android",
  "platforms": ["android", "ios"],
  "channels": ["production", "staging"],
  "created_at": "2026-06-01T10:00:00+00:00"
} }
```

### `POST /apps` — criar

| Campo | Obrigatório | Detalhes |
|---|---|---|
| `name` | sim | Nome exibido. |
| `bundle_id` | não | Identificador nativo em DNS reverso, exclusivo na plataforma e imutável depois. |
| `platform` | não | `ios`, `android` ou `both`, o padrão. |
| `description` | não | Texto livre. |

Retorna `201`. Um token restrito a aplicativos específicos passa a incluir o aplicativo recém-criado. `409 BUNDLE_ID_TAKEN` indica identificador ocupado; `422 APP_LIMIT_REACHED`, limite do plano.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

### `PATCH /apps/{app}` — editar

Você pode alterar `name`, `platform` e `description`, mas **não** `bundle_id`. Retorna `200` com o registro atualizado.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

### `DELETE /apps/{app}`

Exige `apps.delete`; caso contrário, retorna `403 TOKEN_PERMISSION_DENIED`. A exclusão é permanente e também remove builds e chaves de API do aplicativo. Retorna `{"data":{"deleted":true,"id":12}}`.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": { "deleted": true, "id": 12 } }
```

## Builds

### `GET /apps/{app}/builds`

Lista do mais novo ao mais antigo. Aceita `channel` (`production`, `staging`, `development`), `status` (`uploading`, `processing`, `active`, `archived`, `failed`, `paused`), `per_page` de 1 a 50 (20 por padrão) e `page`. Um filtro desconhecido retorna `422`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

### `GET /apps/{app}/builds/{build}`

Retorna `id`, `version`, `channel`, `status`, `checksum`, `checksum_algorithm`, `signature`, `file_size`, `release_notes`, `min_native_version`, `payload_type`, `rollout_percentage`, `mandatory`, `promoted_from_id` e `created_at`.

```json
{ "data": {
  "id": 42,
  "version": "1.2.0",
  "channel": "production",
  "status": "active",
  "checksum": "e3b0c44298fc1c14…",
  "checksum_algorithm": "SHA-256",
  "signature": "…",
  "file_size": 2438012,
  "release_notes": "Bug fixes",
  "min_native_version": null,
  "payload_type": "web_bundle",
  "rollout_percentage": 100,
  "mandatory": false,
  "promoted_from_id": null,
  "created_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/builds` — enviar

O processamento sempre entra em fila. A resposta `202` inclui `job_id`, `status_url` e o registro inicial de `build`; veja [Tarefas assíncronas](/public-api/async-jobs).

| Campo | Obrigatório | Detalhes |
|---|---|---|
| `file` | sim | ZIP de até 100 MB por padrão. |
| `version` | sim | SemVer estrito, como `1.2.0`, maior que a versão ativa do canal. |
| `channel` | sim | `production`, `staging` ou `development`. |
| `release_notes` | não | Até 5.000 caracteres. |
| `min_native_version` | não | Versão nativa mínima. |
| `payload_type` | não | `web_bundle` por padrão para código Capacitor ou React Native; `assets` para arquivos lidos por Android ou Flutter, nunca código. O SDK recebe apenas formatos que pode aplicar. |
| `rollout_percentage` | não | 1–100, padrão 100. |
| `mandatory` | não | Metadado de obrigatoriedade, `false` por padrão. O aplicativo decide como impor; o SDK não instala automaticamente. |
| `signature` | não | Assinatura RSA-SHA256 separada dos bytes do bundle, em Base64, desde 4.1.0. |

:::tip Duas formas de assinar
Se o aplicativo tiver uma chave de assinatura no servidor, ele assina o bundle. Se você assinar localmente com `native-update bundle sign`, envie a assinatura e mantenha a chave privada no seu ambiente; a assinatura enviada tem prioridade. A CLI `deploy` encontra o arquivo `.sig` ao lado do ZIP e rejeita um checksum que não corresponda aos bytes enviados. O servidor **não verifica** a assinatura local porque não tem a chave pública incluída no binário; o dispositivo faz essa verificação. Antes de 4.1.0, não era possível enviar essa assinatura.
:::

Antes de criar a tarefa, `409 VERSION_ALREADY_EXISTS` recusa uma versão duplicada, e `422 VERSION_NOT_NEWER` recusa uma versão menor ou igual à ativa no canal. Isso evita downgrade acidental e reutilização do número de uma versão já corrigida.

```bash
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  -F "rollout_percentage=10" \
  -F "signature=$(python3 -c 'import json,sys;print(json.load(open("bundle.sig"))["signature"])')" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

### `PATCH /apps/{app}/builds/{build}` — pausar, retomar ou arquivar

Aceita `status: active | paused | archived`, `release_notes` de até 5.000 caracteres, `min_native_version` como texto ou `null`, e `mandatory` booleano. Só versões `active` são entregues; pausar afeta a próxima verificação. Ativar um build `uploading`, `processing` ou `failed` retorna `422 BUILD_NOT_READY`; aguarde a tarefa de envio terminar.

```bash
# Stop serving a bad release immediately
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

### `POST /apps/{app}/builds/{build}/promote`

Copia o build para outro canal sem novo envio; o registro novo compartilha o objeto armazenado, e `promoted_from_id` identifica a origem. Retorna `201`; o mesmo canal retorna `422 ALREADY_IN_CHANNEL`.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

### `PATCH /apps/{app}/builds/{build}/rollout`

Envie `rollout_percentage` de 0 a 100, `enabled` booleano ou ambos. Por exemplo, avance 10 → 25 → 50 → 100; `0` interrompe a entrega. `enabled: false` pausa sem alterar a porcentagem; ao retomar, o valor é preservado.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

### `DELETE /apps/{app}/builds/{build}`

Exige `builds.delete` ou retorna `403 TOKEN_PERMISSION_DENIED`. A exclusão é permanente; a limpeza do arquivo ocorre em segundo plano. Um build promovido para outro canal continua funcionando porque a limpeza respeita o objeto compartilhado.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

## Chaves de API do aplicativo

As chaves `nu_app_…` autenticam o plugin nas requisições dos dispositivos. O segredo completo só aparece ao criar, trocar ou revelar uma chave.

### `GET /apps/{app}/api-keys`

Lista apenas campos seguros: `id`, `name`, `key_preview`, `status`, `recoverable`, `restrictions`, `unrestricted`, `blocked_count`, `last_blocked_at`, `last_blocked_reason`, `last_used_at`, `rotated_at` e `created_at`. Nunca retorna o segredo.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": [ {
  "id": 5,
  "name": "production",
  "key_preview": "nu_app_9f…c2",
  "status": "active",
  "recoverable": true,
  "restrictions": { "origins": ["https://app.example.com"] },
  "unrestricted": false,
  "blocked_count": 0,
  "last_blocked_at": null,
  "last_blocked_reason": null,
  "last_used_at": "2026-07-16T09:00:00+00:00",
  "rotated_at": null,
  "created_at": "2026-06-01T10:00:00+00:00"
} ] }
```

### `POST /apps/{app}/api-keys` — criar

Retorna `201` e `plaintext_key`. São permitidas **três chaves ativas** por aplicativo (`422 MAX_KEYS_REACHED`). Muitas ações no período retornam `429 KEY_ACTION_RATE_LIMITED` com `Retry-After`.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `GET /apps/{app}/api-keys/{key}`

Retorna os mesmos campos seguros da lista, sem o segredo.

### `POST /apps/{app}/api-keys/{key}/rotate`

Gera outro segredo, invalida o anterior imediatamente e retorna `200` com `plaintext_key`.

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

Recupera o texto de uma chave recuperável e retorna `200` com `plaintext_key`. Para uma chave criada antes dessa capacidade, retorna `409 PLAINTEXT_UNAVAILABLE`; troque o segredo para obter outro valor copiável.

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

Restringe clientes ou remove todas as restrições com um **corpo vazio**, deixando a chave utilizável de qualquer origem. Retorna `200` com a chave atualizada. Veja [Restringir chaves de API](/how-to/restrict-api-keys).

`origins` exige correspondência exata de esquema e porta; aceita host exato ou curinga como `https://*.example.com`. HTTP só é aceito em hosts locais. `android` aceita `package_name`, `sha256?: []` e `sha1?: []`; `ios` aceita `bundle_id` e `team_id?`.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "origins": ["https://app.example.com", "https://*.example.com"],
        "android": [{ "package_name": "com.example.app", "sha256": ["AB:CD:…"] }],
        "ios": [{ "bundle_id": "com.example.app" }]
      }' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys/6/restrictions
```

### `POST /apps/{app}/api-keys/{key}/revoke` e `/deprecate`

`revoke` desativa imediatamente. `deprecate` marca a chave para retirada sem impedir seu uso. Ambos retornam `200` com a chave atualizada.

### `DELETE /apps/{app}/api-keys/{key}`

Exige `keys.delete`; caso contrário, retorna `403 TOKEN_PERMISSION_DENIED`. Retorna `{"data":{"deleted":true,"id":6}}`. Uma chave ausente retorna `404 KEY_NOT_FOUND`.

```json
{ "data": { "deleted": true, "id": 6 } }
```

## Chave de assinatura do servidor

Cada aplicativo pode ter no máximo uma chave de assinatura ativa. A API devolve apenas a **chave pública** e sua impressão digital; a privada nunca sai do servidor.

### `GET /apps/{app}/signing-key`

Sem chave, retorna `200 {"data":{"configured":false}}`, não `404`. Com chave, retorna `configured: true`, `id`, `name`, `public_key`, `fingerprint`, `status`, `created_at` e `rotated_at`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

```json
{ "data": { "configured": false } }
```

```json
{ "data": {
  "configured": true,
  "id": 3,
  "name": "release",
  "public_key": "-----BEGIN PUBLIC KEY-----\n…",
  "fingerprint": "e3b0c44298fc1c14…",
  "status": "active",
  "created_at": "2026-06-01T10:00:00+00:00",
  "rotated_at": null
} }
```

### `POST /apps/{app}/signing-key` — criar

Aceita um nome em JSON e retorna `201`. Se já existir uma chave, retorna `409 SIGNING_KEY_EXISTS`; nesse caso, troque-a.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

### `POST /apps/{app}/signing-key/rotate`

Retorna `200` com a nova chave pública. Sem chave ativa, retorna `409 NO_ACTIVE_SIGNING_KEY`; crie uma primeiro.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release-2027"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key/rotate
```

## Backup do keystore

É possível guardar um ZIP do keystore de assinatura Android para recuperá-lo em outra máquina ou no CI. O arquivo fica **privado** e é enviado apenas pela API; nunca recebe uma URL pública.

### `GET /apps/{app}/keystore`

Sem cópia, retorna `{"data":{"configured":false}}`. Caso exista, retorna `configured`, `original_name`, `size_bytes`, `sha256` e `uploaded_at`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

```json
{ "data": { "configured": false } }
```

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — enviar ou substituir

Envie `file` multipart obrigatório, um **ZIP de até 10 MB**. Outro envio substitui a cópia anterior. Retorna `201` com os metadados; outro tipo de arquivo retorna `422 KEYSTORE_MUST_BE_ZIP`.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

### `GET /apps/{app}/keystore/download`

Transmite o ZIP do armazenamento privado como `application/zip` pelo backend. Sem cópia, retorna `404 KEYSTORE_NOT_FOUND`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

### `DELETE /apps/{app}/keystore`

Exclui a cópia e retorna `{"data":{"deleted":true}}`.

```json
{ "data": { "deleted": true } }
```

## Tarefas

### `GET /jobs/{jobId}`

Retorna `id`, `type`, `status`, `attempts`, `result`, `error`, `status_url`, `queued_at` e `finished_at`. Uma tarefa pode ser vista por qualquer token que gerencie seu aplicativo; trocar um token não impede o acompanhamento de um envio em andamento.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" },
  "error": null,
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "queued_at": "2026-07-16T09:00:00+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

## Erros

| Status | Código | Significado |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | Token ausente. |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | Formato diferente de `nu_pat_…`; `nu_app_…` pertence ao dispositivo. |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | Token truncado ou digitado incorretamente. |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | Desconhecido ou revogado. |
| 401 | `ACCESS_TOKEN_INVALID` | Expirado. |
| 403 | `ACCOUNT_SUSPENDED` | A conta à qual o token pertence está suspensa. |
| 403 | `TOKEN_PERMISSION_DENIED` | Falta permissão opcional (`builds.delete`, `apps.delete`, `keys.delete`); veja `details.required_permission`. |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | Recurso inexistente ou fora do escopo do token. |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Conflito ou pré-condição não cumprida. |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Operação recusada por regra do domínio. |
| 429 | `KEY_ACTION_RATE_LIMITED` | Limite de 120 por minuto, 30 envios por hora ou ações por chave; respeite `Retry-After`. |
| 500 | `UPLOAD_FAILED` | O bundle não pôde ser aceito para processamento. |
