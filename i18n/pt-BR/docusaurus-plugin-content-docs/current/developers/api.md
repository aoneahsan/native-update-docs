---
title: API pública de gerenciamento
sidebar_label: A API
description: Onde fica a API pública de gerenciamento do Native Update, como autenticar e limitar as chamadas e como obter o documento OpenAPI 3.1 gerado a partir das rotas do servidor.
topics: [desenvolvedores, api, openapi]
keywords: [native-update openapi, native-update rest api, api/public/v1, api de envio ota, api de lançamento gradual]
last_update:
  date: 2026-11-22
  author: Equipe Native Update
---

# API pública de gerenciamento

**A API em `https://nativeupdatebe.aoneahsan.com/api/public/v1` realiza nas suas próprias aplicações as mesmas ações do painel:** criar e editar aplicativos, enviar pacotes, publicar e promover versões, iniciar lançamentos graduais, criar e restringir chaves, gerenciar a chave de assinatura e guardar uma cópia do keystore. Cada chamada usa um [token de acesso](/developers/access-tokens):

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

O guia completo fica na seção API pública:

- [Visão geral](/public-api/overview): escopo, formato das respostas e erros, limites de chamadas.
- [Endpoints](/public-api/endpoints): todas as rotas com exemplos de `curl`.
- [Tarefas em fila](/public-api/async-jobs): por que um envio responde `202` e como acompanhar a tarefa.

## Documento OpenAPI {#openapi}

O servidor gera um documento OpenAPI 3.1 a partir da própria lista de rotas. Um teste de contrato falha a compilação do backend se uma rota e o documento divergirem. O documento é público e dispensa token:

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json): para geradores de clientes, Postman ou agentes de programação.
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md): as mesmas operações em Markdown, para ler ou incluir em um pedido.

Cada operação de exclusão indica a permissão necessária. Assim, um programa pode saber antes da chamada se receberá `403 TOKEN_PERMISSION_DENIED`.

## Limites {#limits}

- **Por minuto:** 120 chamadas em cada endpoint e 30 envios por hora. Se ultrapassar um deles, a resposta será `429` com `Retry-After`.
- **Por dia:** a cota diária de chamadas da API do seu plano, contada por conta e reiniciada à meia-noite UTC. A área Desenvolvedores mostra o uso de hoje; ao passar do limite, você recebe `429` até a renovação.

## Erros {#errors}

Todos os erros seguem o mesmo formato. Em programas, leia `code`; para a pessoa, mostre `message`, que explica o próximo passo.

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

A API pública de gerenciamento não envia cabeçalhos CORS. Um navegador não pode chamá-la, pois um token entregue ao navegador já estaria exposto.
