---
title: Guia de integração com IA
description: Referência rápida para agentes de desenvolvimento com IA que integram o native-update.
sidebar_position: 9
mdx:
  format: md
---


Referência rápida para agentes de desenvolvimento com IA (Claude Code, Cursor, Copilot e outros) integrarem o native-update a projetos Capacitor.

## Instalação

```bash
yarn add native-update
```

## Conceitos principais

O Native Update oferece cinco áreas principais:
1. **Live Updates (OTA)** — Publicar atualizações de JS, HTML e CSS sem aprovação da loja
2. **App Updates** — Gerenciar atualizações do app nativo nas lojas (Google Play, App Store)
3. **App Reviews** — Solicitar avaliações dentro do app
4. **Background Update** — Agendar verificações nativas de disponibilidade e notificações opcionais
5. **Update Floor** — Definir a versão mais antiga que cada plataforma ainda aceita; abaixo dela, o aplicativo se atualiza sozinho, depois mostra um aviso e, no modo bloqueio, uma tela cheia de bloqueio

## Início rápido

### Configuração básica

```typescript
import { NativeUpdate } from 'native-update';

// Configure the plugin (nested UpdateConfig — one section per feature)
await NativeUpdate.configure({
  liveUpdate: {
    appId: '550e8400-e29b-41d4-a716-446655440000', // UUID issued by the dashboard; not the native package ID
    // Canonical rule: serverUrl is the backend base; the plugin appends
    // /v1/updates/check. Hosted backend: https://api.nativeupdate.com/api
    serverUrl: 'https://api.nativeupdate.com/api',
    // Sent as X-API-Key on every check. Mint/copy in the dashboard
    // (Apps → your app → API Keys). Supported here since v3.1.3.
    apiKey: 'nu_app_…',
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production', // e.g. 'development' | 'staging' | 'production'
    autoUpdate: false, // native sync() checks only; download and apply explicitly
  },
});
```

### Live Updates (OTA)

```typescript
import { NativeUpdate } from 'native-update';

// Confirm the current bundle after a successful render.
await NativeUpdate.notifyAppReady();

// Native sync() only checks. Use the explicit cross-platform flow.
const latest = await NativeUpdate.checkForUpdate();
if (latest.available) {
  // Fetches the complete signed manifest and uses a compatible NUDELTA/1
  // patch when available, with verified full-bundle fallback.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

### Atualizações pela loja

```typescript
import { NativeUpdate } from 'native-update';
import { Capacitor } from '@capacitor/core';

// Check for app store updates
const updateInfo = await NativeUpdate.getAppUpdateInfo();
if (updateInfo.updateAvailable && Capacitor.getPlatform() === 'android') {
  if (updateInfo.immediateUpdateAllowed && (updateInfo.updatePriority ?? 0) >= 4) {
    await NativeUpdate.performImmediateUpdate();
  } else if (updateInfo.flexibleUpdateAllowed) {
    const ready = await NativeUpdate.addListener('appUpdateReady', () => {
      showRestartPrompt(async () => {
        await ready.remove();
        await NativeUpdate.completeFlexibleUpdate();
      });
    });
    await NativeUpdate.startFlexibleUpdate();
  }
} else if (updateInfo.updateAvailable) {
  await NativeUpdate.openAppStore();
}
```

### Avaliações do app

```typescript
import { NativeUpdate } from 'native-update';

// Request review at appropriate moment
const eligibility = await NativeUpdate.canRequestReview();
if (eligibility.canRequest) {
  const result = await NativeUpdate.requestReview();
  // result.displayed — note: actual review submission not guaranteed (platform controls)
}
```

### Versão mínima (camada 3)

```typescript
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.opensLeft); // null: observe
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

A versão mínima é definida no servidor por aplicativo e plataforma (`npx native-update floor set <app> --platform android --min-version 1.16.0`). A web sempre recebe `allow`. Abaixo dela, o plugin executa por conta própria a atualização imediata do Play e uma consulta OTA, espera até `firstRunWaitMinutes` (10) na primeira execução e depois informa `notice` com `startsLeft`; com `graceStarts` (3) inicializações contadas, `mode: 'block'` informa `block`. Para uma janela do Tauri ou uma extensão de navegador, importe `createUpdateFloor` de `native-update/update-floor` (sem importar o Capacitor) com `tauriUpdateStep` / `extensionUpdateStep`; extensões contam `extensionGraceDays` (7) em vez de inicializações. Formato da comunicação: `docs/protocol/CLIENT-PROTOCOL.md`, seção 6.

**O que exibir.** `opensLeft` é quantas vezes o aplicativo ainda abre antes de ser bloqueado. É `null` no modo observe, que nunca bloqueia: diga que há uma atualização pendente e não mencione limite. `startsLeft` também conta no modo observe, e a última inicialização dele é a que bloqueia. Em uma extensão, informe `daysLeft` só quando `mode` for `block`.

**Extensões e janelas do Tauri.** Instale [`native-update-client`](https://www.npmjs.com/package/native-update-client) (`/tauri` ou `/extension`): ele consulta nos momentos certos e diz o que exibir. Para controlar tudo a partir deste pacote, passe a sua própria página como terceiro argumento: `extensionUpdateNow(browser.runtime, openUrl, listingUrl)` ou `tauriUpdateNow(updater, openUrl, downloadUrl)`. Ela abre quando o servidor não tem um link da loja; sem nenhum dos dois, Update Now não tem o que abrir.

## Referência da API

### Métodos de Live Update

| Método | Descrição | Retorno |
|--------|-------------|---------|
| `sync(options?)` | Verifica atualizações no Android e iOS; baixe e aplique explicitamente | `Promise<SyncResult>` |
| `download(options)` | Baixa uma versão específica | `Promise<BundleInfo>` |
| `set({ ...bundle, applyOn? })` | Define o pacote do app: `'now'` (padrão) troca imediatamente; `'next-start'` (4.4.5+) prepara para a próxima inicialização a frio | `Promise<void>` |
| `reload()` | Recarrega o app com o pacote atual | `Promise<void>` |
| `reset()` | Retorna ao pacote original | `Promise<void>` |
| `current()` | Consulta o pacote atual | `Promise<BundleInfo>` |
| `list()` | Lista todos os pacotes baixados | `Promise<BundleInfo[]>` |
| `delete(options)` | Exclui pacotes | `Promise<void>` |
| `notifyAppReady()` | Confirma que a atualização funciona | `Promise<void>` |
| `getLatest()` | Consulta a versão mais recente | `Promise<LatestVersion>` |
| `setChannel(channel)` | Muda o canal de atualização | `Promise<void>` |
| `setUpdateUrl(url)` | Operação obsoleta sem efeito; use reset e inicialize novamente | `Promise<void>` |

### Métodos de App Update

| Método | Descrição | Retorno |
|--------|-------------|---------|
| `getAppUpdateInfo()` | Consulta atualizações na loja | `Promise<AppUpdateInfo>` |
| `performImmediateUpdate()` | Inicia atualização imediata | `Promise<void>` |
| `startFlexibleUpdate()` | Inicia download em segundo plano | `Promise<void>` |
| `completeFlexibleUpdate()` | Instala a atualização baixada | `Promise<void>` |
| `openAppStore(options?)` | Abre a página na loja | `Promise<void>` |

### Métodos de App Review

| Método | Descrição | Retorno |
|--------|-------------|---------|
| `requestReview()` | Solicita avaliação dentro do app | `Promise<ReviewResult>` |
| `canRequestReview()` | Verifica se a solicitação é permitida | `Promise<CanRequestReviewResult>` |

### Métodos da versão mínima

| Método | Descrição | Retorno |
|--------|-------------|---------|
| `checkUpdateFloor({ trigger })` | Lê a versão mínima e decide; `trigger` é `cold-start` ou `resume` | `Promise<UpdateFloorStatus>` |
| `getUpdateFloorStatus()` | A última decisão, sem fazer requisição | `Promise<UpdateFloorStatus>` |
| `dismissUpdateFloorNotice()` | Oculta o aviso até a próxima inicialização (nunca o bloqueio) | `Promise<UpdateFloorStatus>` |
| `updateFloorNow()` | Abre a página da loja para atualizar | `Promise<UpdateFloorActionResult>` |
| `resetUpdateFloor()` | Esquece o estado salvo da versão mínima (para testes) | `Promise<void>` |

## Opções de configuração

`configure()` recebe um `UpdateConfig` aninhado, com uma seção opcional por recurso:

```typescript
interface UpdateConfig {
  liveUpdate?: LiveUpdateConfig;             // OTA updates
  appUpdate?: AppUpdateConfig;               // app store updates
  appReview?: AppReviewConfig;               // in-app reviews
  backgroundUpdate?: BackgroundUpdateConfig; // background checks + notifications
  security?: SecurityConfig;                 // HTTPS enforcement, cert pinning
}

interface LiveUpdateConfig {
  appId: string;                    // Your app identifier (required)
  serverUrl?: string;               // Backend base URL; checks hit {serverUrl}/v1/updates/check (HTTPS required in production)
  apiKey?: string;                  // Sent as X-API-Key on every check (dashboard: Apps → your app → API Keys). Since v3.1.3
  channel?: string;                 // Update channel (default: 'production')
  autoUpdate?: boolean;             // Compatibility field; native sync() checks only
  updateStrategy?: 'immediate' | 'background' | 'manual';
  publicKey?: string;               // RSA public key for RSA-SHA256 verification
  requireSignature?: boolean;       // Reject unsigned bundles (default: true)
  allowUnsignedDevelopmentUpdates?: boolean; // Explicit debug-only escape hatch
  enableDeltaUpdates?: boolean;     // Use verified NUDELTA/1 patches when available
  maxBundleSize?: number;           // Maximum compressed download (default: 100 MiB)
  maxUncompressedBundleSize?: number; // Native extraction cap (default: 500 MiB)
  checksumAlgorithm?: 'SHA-256' | 'SHA-512'; // (default: 'SHA-256')
  checkInterval?: number;           // Compatibility field in ms; does not schedule native checks
}
```

Consulte a lista completa de campos de cada seção em `src/definitions.ts` ou no
[Guia de configuração](https://docs.nativeupdate.com/reference/sdk/core/config/).

## Listeners de eventos

Eventos disponíveis (os tipos de payload estão em `src/definitions.ts`):

| Evento | Quando é emitido |
|-------|------------|
| `downloadProgress` | O download do pacote OTA avança (`{ percent, bytesDownloaded, totalBytes, bundleId }`) |
| `updateStateChanged` | Um pacote OTA muda de estado (pending → downloading → ready → active/failed) |
| `backgroundUpdateProgress` | Uma atualização em segundo plano passa por suas etapas |
| `backgroundUpdateNotification` | Uma notificação de atualização em segundo plano é exibida ou tocada |
| `appUpdateStateChanged` / `appUpdateProgress` | Mudam o estado ou progresso da atualização nativa pela loja |
| `appUpdateAvailable` / `appUpdateReady` / `appUpdateFailed` | O ciclo de uma atualização pela loja avança |
| `appUpdateNotificationClicked` / `appUpdateInstallClicked` | O usuário interage com uma notificação de atualização do app |
| `updateFloorChanged` | A versão mínima foi avaliada de novo (`UpdateFloorStatus`: `verdict`, `opensLeft`, `startsLeft`, `daysLeft`, `noticeDismissed`, …) |

```typescript
import { NativeUpdate } from 'native-update';

const progressListener = await NativeUpdate.addListener('downloadProgress', (progress) => {
  console.log(`Download: ${progress.percent}%`);
});

const stateListener = await NativeUpdate.addListener('updateStateChanged', (event) => {
  console.log('Bundle state:', event.status);
});

// Later: await progressListener.remove(); or await NativeUpdate.removeAllListeners();
```

## Canais de atualização

| Canal | Uso comum |
|---------|-------------|
| `development` | Builds internas e pacotes de teste |
| `staging` | Validação da versão |
| `production` | Usuários em produção |

Os nomes dos canais não definem um intervalo automático de verificação nem uma política de instalação. O app nativo decide quando chamar `checkForUpdate()`, `downloadUpdate()` e `applyUpdate()`.

## Requisitos do backend

O caminho mais simples é usar o backend hospedado em [nativeupdate.com](https://nativeupdate.com)
(painel gratuito para registrar o app, enviar pacotes e obter `serverUrl` e a chave de API).
Se você operar seu próprio servidor, ele deverá implementar este contrato
(especificação completa em [requisitos do servidor](https://docs.nativeupdate.com/backend/overview/)):

### GET {serverUrl}/v1/updates/check?channel={channel}

Cabeçalhos enviados pelo plugin: `X-API-Key`, `X-Device-ID`,
`X-Current-Version`, `X-Platform` (e `X-App-Version` quando conhecido). Builds nativas
também enviam cabeçalhos de identidade do cliente (`X-Android-Package`,
`X-Android-Cert-Sha256`/`-Sha1`, `X-Ios-Bundle-Id`); veja “Restrinja a chave de API aos seus clientes” abaixo.

Resposta: `200` com `available: false` quando não há atualização; caso contrário, `200` com:

```json
{
  "available": true,
  "version": "1.2.0",
  "bundleId": "bundle-ulid",
  "downloadUrl": "https://cdn.example.com/bundles/1.2.0.zip",
  "checksum": "sha256-hex...",
  "signature": "base64signature...",
  "signatureAlgorithm": "RSA-SHA256",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.1.0",
    "patchUrl": "https://cdn.example.com/delta.json",
    "patchSize": 32768,
    "patchChecksum": "sha256-hex...",
    "targetChecksum": "sha256-hex..."
  },
  "size": 1048576,
  "mandatory": false,
  "releaseNotes": "Bug fixes and improvements"
}
```

`downloadUrl` deve ser uma URL HTTPS que retorne o ZIP do pacote.

A versão mínima acrescenta três rotas para dispositivos com a mesma chave: `GET /v1/update-floor?platform=`, que responde `{"floor": {...}}` ou `{"floor": null}`, além de `POST /v1/update-floor/reports` e `/v1/update-floor/recovered`. Um servidor sem elas deixa todo aplicativo em `allow`. Formatos: `docs/protocol/CLIENT-PROTOCOL.md`, seção 6.

## Restrinja a chave de API aos seus clientes

A chave de API `nu_app_…` foi feita para ser incluída **no app**; você não precisa de um backend próprio só para escondê-la. No painel (**Apps → API Keys → Restrictions**), é possível restringir cada chave aos clientes autorizados:

- **Web:** origens permitidas (uma origem exata como `https://app.example.com` ou um curinga como `https://*.example.com`). Navegadores enviam o cabeçalho `Origin`, permitindo que o app web consulte a API diretamente. Um cliente fora do navegador pode falsificar esse cabeçalho; a restrição limita o uso comum no navegador, mas não comprova a identidade do solicitante. A API `/v1/*` permite CORS; a restrição por chave é verificada no servidor.
- **Android:** apps permitidos por nome do pacote e SHA-256/SHA-1 do certificado de assinatura (`keytool -list -printcert`; adicione a chave de upload e o certificado do Play App Signing).
- **iOS:** apps permitidos por identificador do bundle.

Uma chave **sem** restrições funciona em qualquer lugar (padrão). Um cliente que não atende às restrições recebe `403 { error: { code: "API_KEY_RESTRICTED", … } }`.

O plugin envia os cabeçalhos necessários automaticamente nas verificações nativas. Se você fizer uma requisição **própria**, consulte a identidade primeiro e acrescente os cabeçalhos:

```typescript
import { NativeUpdate } from 'native-update';

const id = await NativeUpdate.getAppIdentity();
const headers: Record<string, string> = { 'X-API-Key': apiKey, /* … */ };
if (id.platform === 'android') {
  if (id.packageName) headers['X-Android-Package'] = id.packageName;
  if (id.certSha256) headers['X-Android-Cert-Sha256'] = id.certSha256;
  if (id.certSha1) headers['X-Android-Cert-Sha1'] = id.certSha1;
} else if (id.platform === 'ios') {
  if (id.bundleId) headers['X-Ios-Bundle-Id'] = id.bundleId;
}
```

**Requisitos e limites:** as restrições de Android/iOS só funcionam em apps compilados com **native-update ≥ 3.2.0** (builds anteriores não enviam identidade e são bloqueadas por essas restrições; as restrições web funcionam em qualquer versão). Os cabeçalhos de identidade nativa são **informados pelo cliente**, como nas restrições de chaves de API do Google Maps: impedem a reutilização casual entre sites e o abuso de cotas, mas não um invasor determinado que reproduza os cabeçalhos manualmente. Nos navegadores, o cabeçalho web `Origin` é controlado pelo navegador, mas pode ser falsificado fora dele.

## Ferramentas da CLI

```bash
# Create a bundle from your build
npx native-update bundle create ./dist --version 1.2.0 --output ./bundles

# Sign a bundle
npx native-update bundle sign ./bundles/1.2.0.zip --key ./private.key

# Verify a bundle
npx native-update bundle verify ./bundles/1.2.0.zip --key ./public.key

# Generate signing keys
npx native-update keys generate --type rsa --size 4096
```

Envie o pacote gerado pelo painel, pela API pública de gerenciamento ou pelo comando `deploy` abaixo.

## API pública de gerenciamento (tokens de acesso)

Tudo o que o painel faz — criar e configurar apps, emitir e girar chaves de API, gerenciar uma chave de assinatura, fazer backup de um keystore, enviar pacotes, publicar, promover e ajustar a distribuição — também está disponível por HTTP. Use a API para gerenciar todo o ciclo do app pelo CI, por um script ou por um agente.

**Há duas famílias de tokens. Elas não são intercambiáveis.**

| Token | Prefixo | Usado por | Onde guardar |
|---|---|---|---|
| Chave de API do app | `nu_app_…` | O plugin no app (`/api/v1/updates/check`) | Incluída no app. Restrinja-a aos clientes permitidos. |
| **Token de acesso** | `nu_pat_…` | **Você, o CI ou um agente** (`/api/public/v1/*`) | **Somente em segredos do servidor ou CI; NUNCA no navegador ou repositório.** |

Um token de acesso é um segredo de usuário sem restrições de origem. Quem o possuir pode gerenciar os apps em seu escopo. Trate-o como uma senha.

**Para criar:** painel → **Access Tokens** → *New token*. Marque os apps específicos que ele poderá gerenciar ou ative **All apps** para cobrir todos os seus apps, inclusive os criados depois. Conceda permissões de exclusão de builds, apps e chaves somente quando necessárias. Copie o token nessa página quando precisar.

**Tokens de acesso são gerenciados apenas no painel.** Não há endpoint para criar, girar ou excluir tokens: um token vazado não pode emitir outro token nem ampliar seu escopo. `GET /token` informa `all_apps` e a lista de apps do token.

### Autenticação

```
Authorization: Bearer nu_pat_…
```

URL base: `https://api.nativeupdate.com/api/public/v1`
(`X-Access-Token: nu_pat_…` também funciona se seu transporte controlar `Authorization`.)

**Comece aqui.** `GET /token` informa ao agente sua identidade e o que ele pode acessar, sem precisar adivinhar um ID de app:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "apps": [{ "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" }]
} }
```

### Endpoints

`{app}` aceita o ID numérico **ou** a string `app_id` (UUID gerado pelo servidor, por exemplo `550e8400-e29b-41d4-a716-446655440000`).

| Método | Caminho | Função |
|---|---|---|
| GET | `/token` | Identidade do token, seu campo `all_apps` e apps gerenciáveis |
| GET · POST | `/apps` | Lista apps · **cria um app** (vinculado automaticamente a um token restrito) |
| GET · PATCH · DELETE | `/apps/{app}` | Detalhes · edição (nome/plataforma/descrição) · exclusão (exige `apps.delete`, em cascata) |
| GET · POST | `/apps/{app}/api-keys` | Lista chaves (campos seguros) · emite uma chave (`plaintext_key` mostrado uma vez; até três ativas) |
| GET · DELETE | `/apps/{app}/api-keys/{key}` | Detalhes da chave · exclusão (exige `keys.delete`) |
| POST | `/apps/{app}/api-keys/{key}/rotate` · `/reveal` | Novo segredo · leitura do valor original (409 `PLAINTEXT_UNAVAILABLE` para chaves legadas) |
| PATCH | `/apps/{app}/api-keys/{key}/restrictions` | Define origens/Android/iOS; corpo vazio remove as restrições |
| POST | `/apps/{app}/api-keys/{key}/revoke` · `/deprecate` | Desativa imediatamente · marca para retirada |
| GET · POST | `/apps/{app}/signing-key` | Chave pública e impressão digital (`{configured:false}` se ausente) · criação (409 `SIGNING_KEY_EXISTS`) |
| POST | `/apps/{app}/signing-key/rotate` | Gira a chave (409 `NO_ACTIVE_SIGNING_KEY` se ausente) |
| GET · POST · DELETE | `/apps/{app}/keystore` | Metadados do backup · envia/substitui um `.zip` (≤10 MB, privado) · exclui |
| GET | `/apps/{app}/keystore/download` | Transmite o `.zip` de volta (`application/zip`, nunca uma URL pública) |
| GET | `/apps/{app}/builds` | Lista builds; filtros `?channel=` e `?status=` |
| GET | `/apps/{app}/builds/{build}` | Detalhes da build |
| POST | `/apps/{app}/builds` | **Envia um pacote para a fila; retorna 202** (aceita o campo `mandatory`) |
| PATCH | `/apps/{app}/builds/{build}` | Define `status`, `release_notes`, `mandatory` (ativar build ainda não pronta = 422 `BUILD_NOT_READY`) |
| POST | `/apps/{app}/builds/{build}/promote` | Copia para outro canal (`target_channel`) |
| PATCH | `/apps/{app}/builds/{build}/rollout` | Define `rollout_percentage` (0 interrompe) e/ou `enabled` (pausa/retoma) |
| DELETE | `/apps/{app}/builds/{build}` | Exclui; exige `builds.delete` |
| GET · PUT | `/apps/{app}/update-floor` | A versão mínima de cada plataforma com os dispositivos travados · define uma plataforma (`platform` e qualquer um de `min_version`, `min_version_code`, `mode`, `first_run_wait_minutes`, `grace_starts`, `extension_grace_days`, `store_url`; o que é omitido se mantém e `null` limpa) |
| GET | `/jobs/{jobId}` | Consulta o estado de um trabalho na fila |

Especificação legível por máquina (OpenAPI 3.1):
<https://docs.nativeupdate.com/openapi/public-api.json>

**Markdown bruto para agentes.** As páginas da API pública, da integração com IA e do histórico de alterações também são disponibilizadas sem frontmatter em `/raw/<name>.md`, com índice em <https://docs.nativeupdate.com/raw/manifest.json>. Consulte esses arquivos para implementar a API sem extrair conteúdo do HTML renderizado.

### Envio: 202 agora, publicação depois

Assinar e armazenar um pacote leva tempo demais para manter uma requisição aberta. Por isso, todo envio **entra na fila**. Você recebe um ID de trabalho e lê o trabalho até ele informar `completed` ou `failed`. A resposta traz um bloco `live` que indica onde o serviço anuncia cada mudança, então o cliente escuta em vez de ler em intervalos fixos.

```bash
# 1. Upload → 202
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  https://api.nativeupdate.com/api/public/v1/apps/550e8400-e29b-41d4-a716-446655440000/builds
```

```json
{ "data": {
  "job_id": "01hq2xk8...",
  "status_url": "https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

```bash
# 2. Read the job: once now, then again after each signal its `live` block announces
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://api.nativeupdate.com/api/public/v1/jobs/01hq2xk8...
```

```json
{ "data": {
  "status": "processing",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

```json
{ "data": {
  "status": "completed",
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" }
} }
```

**Agentes: esperem `completed`, não presumam.** 202 significa *aceito*, não *publicado*. A build permanece em `processing` e os dispositivos não a recebem até o trabalho informar `completed`. Em `failed`, leia `error`; a build não fica disponível e quem é dono do app recebe um e-mail. `live` é um canal do Supabase Realtime Broadcast: entre em `realtime:<topic>` com a chave publicável `key`, leia o trabalho uma vez depois de entrar e de novo a cada `signal` cujo `kind` seja `jobs`. A mensagem é só um aviso; a resposta é a leitura do trabalho. `live` vem como `null` para um token de outra conta ou um servidor sem sinais: nesse caso, leia em intervalos crescentes (2 s, 4 s… 30 s). O processamento normalmente termina em bem menos de um minuto, e `npx native-update jobs status <id> --wait` faz tudo isso por você.

### Comandos equivalentes na CLI

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…   # never pass --token in CI; it leaks into logs

npx native-update token info                     # who am I, which apps?

# Apps
npx native-update apps list
npx native-update apps create --name "Example" --bundle-id com.example.app --platform both
npx native-update apps show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps update 550e8400-e29b-41d4-a716-446655440000 --name "Example (renamed)"
npx native-update apps delete 550e8400-e29b-41d4-a716-446655440000

# API keys
npx native-update apps keys list     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keys create   550e8400-e29b-41d4-a716-446655440000 --name production   # prints the secret once
npx native-update apps keys show     550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys rotate   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys reveal   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys restrict 550e8400-e29b-41d4-a716-446655440000 6 --origins https://app.example.com
npx native-update apps keys revoke   550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys deprecate 550e8400-e29b-41d4-a716-446655440000 6
npx native-update apps keys delete   550e8400-e29b-41d4-a716-446655440000 6

# Signing key (public key + fingerprint only) and keystore backup
npx native-update apps signing show   550e8400-e29b-41d4-a716-446655440000
npx native-update apps signing create 550e8400-e29b-41d4-a716-446655440000 --name release
npx native-update apps signing rotate 550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore upload   550e8400-e29b-41d4-a716-446655440000 ./example-release.zip
npx native-update apps keystore info     550e8400-e29b-41d4-a716-446655440000
npx native-update apps keystore download 550e8400-e29b-41d4-a716-446655440000 ./keystore.zip
npx native-update apps keystore delete   550e8400-e29b-41d4-a716-446655440000

# Builds — deploy: zips the directory, uploads, and (with --wait) blocks until
# live. Exits non-zero if the release fails, so CI fails too.
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

npx native-update builds list    550e8400-e29b-41d4-a716-446655440000
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 10
npx native-update builds status  550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update jobs status 01hq2xk8... --wait

# Update floor: the lowest version each platform still accepts
npx native-update floor get 550e8400-e29b-41d4-a716-446655440000
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --clear
```

### Erros

Todos os erros seguem o mesmo formato:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

| Status | Código | Significado |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN`, `INVALID_ACCESS_TOKEN_FORMAT`, `ACCESS_TOKEN_NOT_FOUND`, `ACCESS_TOKEN_INVALID` | Token ausente, malformado, desconhecido, revogado ou expirado |
| 403 | `TOKEN_PERMISSION_DENIED` | Falta uma permissão de exclusão concedida separadamente (`builds.delete` / `apps.delete` / `keys.delete`; veja `details.required_permission`) |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | Recurso ausente **ou** fora dos apps do token; os casos são intencionalmente indistinguíveis |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Pré-condição conflitante ou ausente |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Requisição recusada pela regra de negócio (aumente a versão, libere uma vaga, compacte o keystore etc.) |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | Limite de requisições: 120 por minuto; 30 envios por hora; limite de ação por chave (`Retry-After`) |

**404 nem sempre significa “excluído”.** Recursos fora do escopo retornam 404 de propósito, impedindo que a API revele quais apps existem. Se um ID de app que você conhece retornar 404, consulte os apps do token com `GET /token` antes de concluir que o app desapareceu.

## Configuração por plataforma

### Android

A configuração Gradle do plugin inclui as bibliotecas Google Play App Update e Play Review (não adicione o artefato legado `com.google.android.play:core`). Para verificações em segundo plano, confira as permissões mescladas e a configuração do worker no [guia do Android](https://docs.nativeupdate.com/platforms/android/).

### iOS

Os redirecionamentos à loja e convites de avaliação usam APIs nativas. Verificações em segundo plano exigem a entrada `BGTaskSchedulerPermittedIdentifiers` e a capacidade Background fetch no app; veja o [guia do iOS](https://docs.nativeupdate.com/platforms/ios/).

### Web

A implementação web pode verificar atualizações em registros de service workers e oferece APIs para baixar pacotes. Seu `applyUpdate()` registra um pacote verificado e recarrega a página atual; ele não instala recursos em uma WebView nativa nem substitui os arquivos publicados no site. Execute os fluxos do Android Play e da App Store do iOS apenas nas respectivas plataformas nativas.

## Práticas de segurança

1. **Use sempre HTTPS** nas URLs de atualização.
2. **Mantenha a verificação de assinatura ativa** com uma chave RSA (`RSA-SHA256`, PKCS#1 v1.5).
3. **Use checksums** para verificar a integridade dos pacotes.
4. **Teste cenários de reversão** antes da produção.
5. **Implemente `notifyAppReady()`** para evitar a reversão automática de atualizações estáveis.

## Padrões comuns

### Verificar ao iniciar o app

```typescript
import { App } from '@capacitor/app';
import { NativeUpdate } from 'native-update';

App.addListener('appStateChange', async ({ isActive }) => {
  if (isActive) {
    const update = await NativeUpdate.checkForUpdate();
    if (!update.available) return;
    const bundle = await NativeUpdate.downloadUpdate();
    await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
  }
});
```

### Solicitar avaliação após concluir uma tarefa

```typescript
async function handleTaskComplete() {
  // Call only after the user finishes an ordinary task in your app.
  const eligibility = await NativeUpdate.canRequestReview();
  if (eligibility.canRequest) {
    await NativeUpdate.requestReview();
  }
}
```

## Solução de problemas

| Problema | Solução |
|-------|----------|
| Atualização não é aplicada | Chame `notifyAppReady()` depois que a atualização funcionar |
| Reversão na reinicialização | A atualização anterior falhou; confira os logs de erro |
| Falha no download | Verifique a rede e o formato da resposta do servidor |
| Assinatura inválida | Gere as chaves novamente e assine o pacote de novo |

## Links

- [Documentação completa](https://docs.nativeupdate.com/)
- [Referência da API](https://docs.nativeupdate.com/reference/sdk/live-update/methods/)
- [Exemplos de apps](https://docs.nativeupdate.com/tutorials/first-ota-update/)
- [Referência da CLI](https://docs.nativeupdate.com/reference/cli/overview/)
- [Guia de segurança](https://docs.nativeupdate.com/concepts/security-model/)
