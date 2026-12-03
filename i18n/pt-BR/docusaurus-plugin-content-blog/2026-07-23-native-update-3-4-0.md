---
slug: native-update-3-4-0
title: Native Update 3.4.0
description: "Notas da versão Native Update 3.4.0: ciclo completo do aplicativo pela API pública de gerenciamento, escopo all_apps e novos comandos CLI."
tags: [release]
date: 2026-07-23
mdx:
  format: md
---

Native Update 3.4.0 foi publicado no npm em 23 de julho de 2026. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

## [3.4.0] - 2026-07-23

### Adições

- **Ciclo completo do aplicativo pela API pública de gerenciamento.** Além dos pacotes, a API `/api/public/v1` passou a criar, editar e excluir **aplicativos**; gerenciar suas **chaves API** (listar, criar, trocar, revelar, restringir, revogar, marcar como obsoleta e excluir; o segredo só aparece ao criar, trocar ou revelar); gerenciar a **chave de assinatura** (mostrar chave pública e impressão digital, criar e trocar; a chave privada nunca sai do servidor); e guardar uma cópia privada do **keystore** (envio e download de `.zip` até 10 MB, com acesso privado e retorno somente pela API, nunca por URL pública). CI ou um agente passaram a poder provisionar e operar um aplicativo sem usar o painel. Especificação legível por máquina: <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json> (então na versão 1.1.0), com uma cópia Markdown sem frontmatter em `/raw/*.md` e índice em `/raw/manifest.json`.
- **Escopo de token `all_apps`.** Um token de acesso pode cobrir **todos os aplicativos da sua conta**, atuais e futuros, no lugar de uma lista fixa. Criar um aplicativo com um token de escopo específico vincula automaticamente o novo aplicativo a ele. `GET /token` informa `all_apps`.
- **Mais duas permissões opcionais de exclusão.** Além de `builds.delete`, um token pode receber `apps.delete` e `keys.delete`, ambas desativadas por padrão. Excluir um aplicativo ou chave sem a permissão correspondente responde `403 TOKEN_PERMISSION_DENIED`. Os próprios tokens de acesso permanecem gerenciados **somente no painel**; a API não os cria, troca ou exclui.
- **Controles de versão:** campo `mandatory` no envio e edição; proteção `BUILD_NOT_READY` que impede ativar um pacote antes de terminar seu trabalho de envio; e pausa ou retomada do lançamento gradual por `enabled`, além do percentual, em que `0` interrompe a entrega.
- **Novos comandos CLI** para toda essa área: `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate` e `apps keystore upload|info|download|delete`. A autenticação usa `NATIVE_UPDATE_TOKEN`, como em `deploy`.

### Backend

- A versão exigiu implantação de novos controladores e rotas públicas para operações de aplicativos, chaves API, assinatura e cópia do keystore; migrações para a cópia do keystore e o escopo de token `all_apps`; e nova execução do seeder de permissões para `apps.delete` e `keys.delete`. Passaram 423 testes PHPUnit.
