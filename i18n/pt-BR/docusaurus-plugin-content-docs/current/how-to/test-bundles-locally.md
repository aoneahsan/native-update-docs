---
sidebar_position: 6
title: Testar pacotes OTA antes da publicação
description: Verifique a assinatura localmente, inspecione metadados e execute consulta, download e aplicação em um canal de teste.
keywords: [teste local native-update, bundle verify, canal de teste ota, teste de pacote capacitor]
last_update:
  date: 2026-12-02
  author: Equipe Native Update
---

# Testar pacotes OTA antes da publicação

Use a CLI para verificar a assinatura localmente. Depois, use um canal de teste hospedado e um aplicativo instalado para executar o fluxo no dispositivo. `native-update server start` serve para inspeção: sua resposta `/api/latest` **não** implementa o contrato `/v1/updates/check` do SDK. Apontar `serverUrl` para esse servidor não testa a instalação OTA.

## 1. Verifique o ZIP assinado

Crie e assine um pacote a partir da compilação web; depois verifique-o com a chave pública configurada no binário:

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

Uma verificação bem-sucedida confere a assinatura do arquivo com essa chave. Ela não prova que o JavaScript funciona, que o servidor escolhe o pacote correto ou que um dispositivo consegue instalá-lo.

## 2. Inspecione uma pasta local de pacotes

Se precisar ver a listagem e as rotas de metadados da CLI, execute:

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

Consulte `GET /health`, `GET /api/bundles`, `GET /api/latest?channel=test` e `GET /bundles/<filename>` com um cliente HTTP local. Esse servidor não implementa a consulta autenticada da versão 5 nem o download assinado e vinculado ao dispositivo. Mantenha-o em localhost; não o use como backend de atualizações para dispositivos.

## 3. Teste o fluxo real no dispositivo

Publique o pacote assinado em um **canal de teste** do serviço hospedado ou de outro backend que implemente o [contrato atual da API](/backend/api-contract). Instale um binário de teste configurado com esse canal, URL do servidor, ID do aplicativo, chave API e chave pública de assinatura. Use HTTPS no servidor de atualizações.

No dispositivo, chame os métodos em primeiro plano nesta ordem:

1. `checkForUpdate()` e confira se o pacote de teste está disponível.
2. `downloadUpdate()` para o pacote disponível e verifique o resultado baixado.
3. `applyUpdate()` com o ID do pacote baixado.
4. Depois que o aplicativo renderizar o novo pacote, chame `notifyAppReady()` no ponto normal de confirmação do aplicativo.

O `sync()` nativo apenas consulta a disponibilidade. Ele não baixa, prepara, aplica ou confirma o pacote. Teste tanto uma atualização bem-sucedida quanto a recusa de um pacote com assinatura incorreta. Não coloque o pacote recusado em canais de produção.

No Android, inspecione `adb logcat` e a interface. No iOS, use os logs de dispositivo do Xcode. Confirme no aplicativo a versão realmente em execução após aplicar ou reiniciar e confira o registro de instalação no servidor, quando existir. Testes no dispositivo são necessários para comprovar aplicação e reversão nativas; a CLI ou uma prévia web não bastam.

## Leia também

- [CLI `server start`](/reference/cli/server-start)
- [Sua primeira atualização OTA](/tutorials/first-ota-update)
- [Métodos do Live Update](/reference/sdk/live-update/methods)

## Manutenção

A [equipe Native Update](/about) mantém este guia.
