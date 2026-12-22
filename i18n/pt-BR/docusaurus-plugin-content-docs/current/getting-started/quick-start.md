---
sidebar_position: 2
title: Início rápido
description: Publique sua primeira atualização OTA com native-update em cinco minutos — instale, configure, verifique e acompanhe o progresso do download.
keywords: [início rápido native-update, início rápido ota capacitor, primeira atualização ota, tutorial live update capacitor]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Início rápido

Este guia conecta o SDK de ponta a ponta ao serviço hospedado ou a outro backend HTTPS que implemente o contrato de atualização atual. Ao terminar, seu app Capacitor poderá verificar atualizações, baixar um pacote, conferir sua assinatura e aplicá-lo.

:::info Pré-requisitos
Você concluiu a [Instalação](./installation.md) e tem um projeto Capacitor 9 funcional em pelo menos um dispositivo ou simulador.
:::

## O que vamos criar

```mermaid
sequenceDiagram
    participant App as Seu aplicativo Capacitor
    participant SDK as SDK native-update
    participant Server as Servidor de atualizações
    Note over App,SDK: O aplicativo inicia
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: verifica o checksum e a assinatura
    SDK->>App: emite 'updateStateChanged'
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: notifyAppReady() depois que o novo bundle inicia
```

## Etapa 1 — Configure o plugin (`~30 s`)

Adicione isto ao arquivo de entrada do app (`src/main.ts`, `src/main.tsx`, `App.vue` ou onde o app iniciar):

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // app_id issued by the backend
    serverUrl: 'https://updates.yourdomain.com', // your update server origin
    apiKey: '<your app API key>',                  // from your dashboard
    channel: 'production',                       // or 'beta', 'staging'
    autoUpdate: false,                           // we listen and decide ourselves
    publicKey: '<your RSA public key PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

Chame `initialize()` uma vez na abertura. A configuração fica bloqueada depois; chame `reset()` antes de inicializar novamente com outros valores.

:::tip Ainda não tem servidor?
No [serviço hospedado do Native Update](https://nativeupdate.aoneahsan.com), defina `serverUrl` como `https://nativeupdatebe.aoneahsan.com/api`. O SDK acrescenta `/v1/updates/check`. Se você hospedar seu backend, use a URL HTTPS da API dele. `setUpdateUrl()` é intencionalmente obsoleto e sem efeito; escolha o servidor na inicialização.
:::

## Etapa 2 — Confirme que o app iniciou (`~30 s`)

Após a primeira renderização significativa (roteador resolvido, tela de abertura fechada etc.), informe ao SDK que o pacote atual funciona. Sem confirmação, inicializações a frio repetidas com falha podem acionar a reversão automática.

```typescript title="src/App.tsx (or your root component)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## Etapa 3 — Verifique, baixe e acompanhe (`~1 min`)

```typescript title="src/main.ts (continued)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // Android's sync() only checks, so use the explicit download and apply path.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Listen to download progress for a UI progress bar
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Listen for the moment the bundle becomes the active one
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// Don't forget to remove listeners when the app shuts down
// progressHandle.remove();
// stateHandle.remove();
```

## Etapa 4 — Aplique a atualização (`~30 s`)

Escolha o momento de aplicar o pacote baixado conforme o fluxo do app:

| Estratégia | Quando o novo pacote entra em vigor | Melhor para |
|---|---|---|
| **Aplicar agora** (`NativeUpdate.applyUpdate(bundle.bundleId)`) | O app troca imediatamente para o pacote verificado. | Um momento seguro, sem trabalho não salvo do usuário. |
| **Preparar para a próxima abertura** (`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`) | O pacote verificado carrega na próxima inicialização a frio. | Tarefas que precisam terminar sem recarregamento. |

O exemplo da etapa 3 aplica imediatamente. Para preparar, substitua `applyUpdate()` por `set({ ...bundle, applyOn: 'next-start' })`. Chame `notifyAppReady()` após o novo pacote iniciar.

## Etapa 5 — Crie e publique um pacote (`~3 min`)

Esta etapa pressupõe que o app web já foi compilado (`dist/`, `build/`, `www/` etc.). Antes de usar `deploy` no serviço hospedado, crie um token de acesso de gerenciamento no painel e forneça-o como `NATIVE_UPDATE_TOKEN` pelo shell ou pelos segredos do CI. Esse token é diferente da chave de API do app usada pelos dispositivos.

```bash
# 1. Generate a signing keypair once — keep the private key OUT of git
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Build a signed bundle from your built web output
npx native-update bundle create ./dist --version 1.0.1 --channel production

npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Verify the signed copy locally
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publish through the hosted service
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

A lista completa está na [referência da CLI](/reference/cli/overview).

## Confira o resultado

1. Aumente a `version` do pacote na etapa 5 (por exemplo, de `1.0.0` para `1.0.1`).
2. Abra o app novamente.
3. Execute `installAvailableUpdate()` e acompanhe os logs de progresso da etapa 3.
4. Depois que `notifyAppReady()` for chamado no pacote novo, a nova versão fica confirmada.

Se algo não funcionar, confira os **[Erros comuns](#common-errors)** abaixo antes de abrir uma solicitação.

---

## Erros comuns {#common-errors}

| Código de erro | Significado | Correção |
|---|---|---|
| `NETWORK_ERROR` | Não foi possível alcançar `serverUrl`. | Confira se o dispositivo ou simulador consegue acessar `serverUrl` (o App Transport Security do iOS bloqueia HTTP simples). |
| `VERIFICATION_ERROR` | Checksum diferente. | O pacote foi alterado após a assinatura. Assine e envie novamente. |
| `SIGNATURE_ERROR` | A chave pública não confirmou a assinatura. | Confira se a chave pública em `initialize()` corresponde à chave privada usada em `bundle sign`. |
| `QUOTA_EXCEEDED` | Cache local cheio. | Chame `NativeUpdate.delete()` para remover pacotes antigos. |
| `PERMISSION_DENIED` | Não foi possível gravar no sistema de arquivos do app. | O plugin `@capacitor/filesystem` é necessário durante a execução; ele é incluído como dependência principal do Capacitor. |

Todos os códigos de erro e suas classes de exceção estão na [referência de códigos de erro](/reference/sdk/security/error-codes).

---

## O que você tem agora

Depois dessas etapas, o app:

- Verifica atualizações quando `installAvailableUpdate()` é executado.
- Faz o download no fluxo em primeiro plano acima sem bloquear a interface.
- Verifica os pacotes criptograficamente antes de aplicá-los.
- Reverte automaticamente se um pacote falhar antes de `notifyAppReady()`.
- Emite eventos que podem alimentar uma interface “Reiniciar agora para aplicar a atualização”.

O que este início rápido não aborda, mas está na documentação completa:

- **Gerenciamento de canais:** `production`, `staging`, `beta` e canais próprios ([guia](/how-to/manage-channels)).
- **Verificações em segundo plano:** o sistema operacional agenda verificações com o app fechado; os workers atuais não baixam nem instalam pacotes ([referência](/reference/sdk/background-update/overview)).
- **Convites de atualização pela loja dentro do app:** encaminham usuários à App Store ou Play Store ([referência](/reference/sdk/app-update/overview)).
- **Convites de avaliação dentro do app:** mostram a interface nativa de avaliação em um momento adequado ([referência](/reference/sdk/app-review/overview)).
- **Backend de produção:** serviço hospedado ou servidor próprio ([visão geral](/backend/overview)).

Para ver tudo funcionando, rode os [projetos de exemplo](https://github.com/aoneahsan/native-update-examples): um aplicativo Capacitor e o servidor Express que entrega as atualizações dele.

---

<div className="nu-author-card">
Criado e mantido pela equipe Native Update. Dúvidas? <a href="https://nativeupdate.aoneahsan.com/contact">Entre em contato</a>.
</div>
