---
sidebar_position: 1
title: Sua primeira atualização OTA
description: Publique um pacote web assinado em um canal de teste e, em seguida, verifique, baixe, aplique e confirme a atualização em um dispositivo Capacitor 9.
keywords: [tutorial native-update, OTA no Capacitor 9, primeira atualização em tempo real]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Sua primeira atualização OTA

Este tutorial publica uma alteração web pelo ar em uma versão de teste. Você precisa de um app Capacitor 9 funcional, um dispositivo Android ou iOS para testes e uma conta no [serviço hospedado do Native Update](https://nativeupdate.aoneahsan.com). O servidor de atualização deve usar HTTPS. Faça esta primeira execução em um canal de teste para verificar o caminho completo antes de liberar a atualização para os usuários.

## 1. Prepare o app e a chave de assinatura

Instale o plugin e sincronize o projeto nativo:

```bash
yarn add native-update
npx cap sync
```

Gere um par de chaves RSA fora do repositório. A chave privada assina os pacotes; o app recebe apenas a chave pública:

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

Crie um app no painel hospedado e copie o **UUID do app** emitido pelo backend e a **chave de API do app** para as verificações feitas pelo dispositivo. O identificador do pacote nativo em `capacitor.config.ts` é separado. Crie um **token de acesso de gerenciamento** para publicar com a CLI e disponibilize-o como `NATIVE_UPDATE_TOKEN` pelo shell ou gerenciador de segredos. Não inclua a chave privada no repositório.

## 2. Inicialize uma vez na abertura do app

Passe os campos simples de `PluginInitConfig`. A URL do servidor hospedado inclui `/api`; o SDK acrescenta `/v1/updates/check`.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000', // hosted dashboard app_id
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

Forneça o texto PEM de `VITE_NATIVE_UPDATE_PUBLIC_KEY` no ambiente de build. A chave de API do app é vinculada a ele e deve ser restrita às origens ou identidades de app permitidas no painel. Consulte [Restringir uma chave de API](/how-to/restrict-api-keys).

Chame `notifyAppReady()` depois que o app for renderizado com sucesso. Um pacote recém-aplicado precisa confirmar que iniciou corretamente; inicializações a frio repetidas sem confirmação podem provocar uma reversão.

## 3. Compile, assine, verifique e publique

Compile o app web e execute a CLI a partir do projeto do app:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

O token de gerenciamento autoriza `deploy`; a chave de API do app autoriza as verificações do dispositivo. Uma verificação local de assinatura bem-sucedida comprova que as chaves correspondem ao arquivo, mas o teste em um dispositivo ainda é necessário.

## 4. Teste o fluxo no dispositivo

Instale o binário de teste configurado com o canal `test`. Em um ponto seguro da interface do app, execute este fluxo explícito em primeiro plano:

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

Após a primeira renderização bem-sucedida do novo pacote, chame `NativeUpdate.notifyAppReady()`. Confira a versão visível do app e o registro de instalação no painel hospedado. No Android, examine o `adb logcat`; no iOS, os logs do dispositivo no Xcode. `sync()` apenas verifica a disponibilidade em plataformas nativas e não substitui as chamadas de download e aplicação acima.

Se nenhuma atualização for oferecida, confira o ID do app, o canal, a restrição da chave de API, o limite de versão nativa e se a versão do pacote é mais recente que a instalada. Se a verificação falhar, confirme que a chave pública do binário corresponde à chave privada usada por `bundle sign`. Mantenha o canal de teste separado da produção enquanto resolve a divergência.

## Próximos passos

- [Início rápido](/getting-started/quick-start) para listeners de eventos e momento de aplicação.
- [Teste pacotes antes da publicação](/how-to/test-bundles-locally) para testes negativos e de reversão.
- [Métodos do Live Update](/reference/sdk/live-update/methods) para as assinaturas dos métodos.

## Mantido por

A [equipe Native Update](/about) mantém este tutorial.
