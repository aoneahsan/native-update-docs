---
sidebar_position: 1
title: API pública — Visão geral
description: Gerencie apps, builds e versões por HTTP com um token de acesso pessoal. Publique pelo CI, script ou agente de IA, com as mesmas ações do painel.
keywords: [api pública native-update, token de acesso, api de publicação ota, publicação capacitor no ci, api rest native update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# API pública de gerenciamento

Tudo o que o painel faz — criar e configurar apps, emitir e girar chaves de API, gerenciar chaves de assinatura, enviar e publicar pacotes, promovê-los entre canais, ajustar a distribuição e fazer backup de keystore — também está disponível por HTTP. Use a API para gerenciar todo o ciclo de um app pelo CI, por um script ou por um agente de IA.

**URL base:** `https://nativeupdatebe.aoneahsan.com/api/public/v1`

## Tokens de acesso e chaves de API do app

A plataforma tem duas famílias de tokens. Elas autenticam ações diferentes e não são intercambiáveis.

| | Chave de API do app | Token de acesso |
|---|---|---|
| Formato | `nu_app_…` | `nu_pat_…` |
| Pertence a | Um app | Você |
| Usado por | Plugin dentro do app | Você, CI, scripts e agentes |
| API | `/api/v1/updates/check` | `/api/public/v1/*` |
| Pode ser restrito a um cliente | Sim: [origem, pacote e bundle](/backend/api-contract) | Não |
| Pode ser incluído no app ou navegador | Sim, depois de restringido | **Nunca** |

Um token de acesso não tem restrição de origem. Quem o possuir pode gerenciar os apps em seu escopo. Guarde-o em um segredo do CI ou em uma variável de ambiente do servidor. Nunca o inclua no repositório nem o envie pelo navegador.

:::warning A API pública deliberadamente não envia cabeçalhos CORS
Navegadores não podem chamar `/api/public/v1` de outra origem. Um token que chega ao navegador já vazou. Chame a API por servidor, CLI ou CI.
:::

## Crie um token

1. No painel, abra **Access tokens** (na área Developer) → **New token**.
2. Dê um nome que indique onde ele ficará (`GitHub Actions — mobile app`).
3. **Escolha o alcance.** Marque os apps específicos ou ative **All apps** para abranger todos os apps que você possui, atuais *e* futuros. Um token restrito não acessa apps fora da lista.
4. Deixe as permissões de **exclusão** (builds, apps e chaves) desativadas, salvo se forem necessárias. As demais ações — leitura, envio, publicação, promoção, distribuição, criação de chaves, rotação de chave de assinatura e backup de keystore — já são permitidas.

Você pode mostrar o token novamente nessa página até dez minutos após entrar na conta, com um código do aplicativo autenticador quando a verificação em duas etapas estiver ativa: a [regra dos dez minutos](/developers/access-tokens#ten-minute-rule). **Rotate** gera um novo segredo e invalida o anterior imediatamente. Um token criado antes do armazenamento recuperável não pode ser mostrado; gire-o e guarde o novo segredo.

:::note Tokens de acesso são a única coisa que esta API não gerencia
Criar, girar e excluir um token continua exclusivo do painel. A API pública não tem endpoint de gerenciamento de tokens. Um token vazado não pode emitir outro nem ampliar seu próprio escopo.
:::

## Escopo

Um token acessa exatamente os apps marcados ou, se foi criado com **All apps**, todos os apps que você possui, inclusive os futuros. `GET /token` informa isso em `all_apps: true | false`.

Qualquer recurso fora do alcance — app de outra pessoa, seu app não marcado ou ID inexistente — responde **404**, nunca 403. Isso é intencional: 403 confirmaria a existência do recurso e permitiria descobrir apps de outras pessoas. Se um ID conhecido retornar 404, confira primeiro a lista do token:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

Um app criado por um token restrito a apps específicos é **vinculado automaticamente** ao token. Assim, o token usado no provisionamento pode gerenciá-lo imediatamente, sem conceder acesso pelo painel.

## Permissões

Todo token válido pode **gerenciar**: ler apps, builds, chaves e a chave de assinatura; criar e editar apps; emitir, girar e restringir chaves de API; criar e girar a chave de assinatura; enviar, publicar, promover e distribuir builds; enviar e baixar um backup de keystore. Essa permissão é implícita.

As três permissões de **exclusão** são separadas e desativadas por padrão. Assim, um token do CI vazado pode publicar, mas não apagar o histórico ou destruir um app:

| Permissão | Protege |
|---|---|
| `builds.delete` | `DELETE …/builds/{build}` |
| `apps.delete` | `DELETE …/apps/{app}` (exclusão em cascata de builds e chaves) |
| `keys.delete` | `DELETE …/api-keys/{key}` |

Sem a permissão correspondente, uma dessas chamadas retorna `403 TOKEN_PERMISSION_DENIED`. O campo `details.required_permission` identifica a permissão necessária.

## Formato das respostas

Respostas bem-sucedidas usam o envelope `data`. Listagens acrescentam `meta` e `links` do Laravel:

```json
{ "data": [ { "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" } ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 } }
```

As listas retornam 20 itens por página; `?per_page=` aceita até 50.

Erros seguem sempre o mesmo formato:

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

Em scripts, leia `code`. Para uma pessoa, mostre `message`, que explica a correção.

## Limites de requisições

| Escopo | Limite |
|---|---|
| Todos os endpoints | 120 requisições por minuto |
| Envios | 30 por hora |

Ultrapassar um limite retorna **429** com o cabeçalho `Retry-After`.

## Próximos passos

- [Endpoints](/public-api/endpoints) — todas as rotas, com exemplos curl.
- [Trabalhos em fila](/public-api/async-jobs) — por que envios retornam 202 e como saber quando o trabalho termina.
- [Especificação OpenAPI](https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json) — legível por máquina; o backend também disponibiliza o documento gerado a partir das próprias rotas em [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json).
- [Desenvolvedores](/developers) — tokens de acesso, apps de IA via MCP, webhooks e verificação em duas etapas.
- [Guia de integração com IA](/ai-integration) — referência resumida para agentes de programação.
