---
sidebar_position: 3
title: Preparar pacotes OTA no CI
description: Compile, assine e verifique um pacote OTA no CI e publique-o somente por uma etapa de lançamento autorizada.
keywords: [native-update CI, GitHub Actions OTA, assinatura de pacote Capacitor]
last_update:
  date: 2026-12-02
  author: Equipe Native Update
---

# Preparar pacotes OTA no CI

Um trabalho de CI pode compilar, assinar e verificar um pacote web sem publicá-lo a cada commit. Mantenha a publicação como uma etapa explícita: uma compilação aprovada não prova que o pacote funciona no dispositivo, e uma versão OTA de produção deve passar antes por um canal de teste.

Este guia usa a terminologia do GitHub Actions. As mesmas etapas funcionam em outro executor de CI. Não coloque chave privada de assinatura, token de gerenciamento ou chave API do aplicativo no repositório ou nos logs.

## Credenciais e funções

| Credencial | Usada por | Finalidade |
|---|---|---|
| Chave privada de assinatura | Trabalho confiável de assinatura | Assina o ZIP do pacote. Nunca é incluída no aplicativo. |
| Chave pública de assinatura | Compilação do aplicativo e trabalho de verificação | Verifica o ZIP e é fornecida ao aplicativo na inicialização. |
| `NATIVE_UPDATE_TOKEN` | Trabalho de publicação | Token de acesso de gerenciamento para `native-update deploy`. |
| Chave API do aplicativo | Aplicativo instalado | Autoriza `/v1/updates/check`; não autoriza publicações de gerenciamento. |

Guarde a chave privada e o token de gerenciamento no cofre de segredos do CI. Limite o acesso ao trabalho de publicação. A chave pública usada em `bundle verify` deve ser idêntica à incluída na versão do aplicativo que receberá o pacote. A troca da chave exige um novo binário; consulte [Trocar as chaves de assinatura](./rotate-signing-keys.md).

## Compile e verifique

Use os mesmos comandos da CLI localmente e no CI. A saída da compilação web pode estar em `dist/`, `build/` ou `www/`; informe a pasta real.

```bash
yarn install --immutable
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key "$SIGNING_PRIVATE_KEY_FILE"
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key "$SIGNING_PUBLIC_KEY_FILE"
```

Guarde o ZIP assinado como artefato de acesso restrito. A verificação encontra divergência de chave ou alteração no arquivo, mas não testa o comportamento do aplicativo em execução.

## Publique em um canal de teste

Após a aprovação local do pacote assinado, um trabalho de publicação com `NATIVE_UPDATE_TOKEN` pode enviá-lo:

```bash
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

Instale um binário de teste que confie nessa chave pública. No dispositivo, execute `checkForUpdate()`, `downloadUpdate()` e `applyUpdate()` explicitamente; depois chame `notifyAppReady()` quando o novo pacote renderizar. Confirme a versão instalada e o registro de instalação no servidor. Um trabalho de CI aprovado ou uma consulta `sync()` isolada não comprova a instalação.

## Publique em produção

Exija uma aprovação explícita de publicação e um token de gerenciamento de produção com escopo próprio. Compile ou promova somente o pacote exato aprovado no teste com dispositivo. Confira ID do aplicativo, canal, versão, versão nativa mínima, chave de assinatura e percentual antes de chamar `deploy` para produção. Se um pacote tiver defeito, suspenda novos envios pelos controles do backend hospedado; dispositivos que já instalaram precisam de uma reversão local ou versão corretiva.

Não use a chave API do aplicativo como credencial de gerenciamento nem envie um ZIP por POST para uma rota antiga de exemplo `/api/v1/bundles/upload`. O comando `deploy` atual usa sua API de gerenciamento e `NATIVE_UPDATE_TOKEN`.

## Leia também

- [CLI deploy](/reference/cli/deploy)
- [Testar pacotes em desenvolvimento](./test-bundles-locally.md)
- [Reverter um pacote com defeito](./roll-back-bundle.md)

## Manutenção

A [equipe Native Update](/about) mantém este guia.
