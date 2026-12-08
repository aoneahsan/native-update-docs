---
title: Tokens de acesso e chaves de aplicativo
sidebar_label: Tokens de acesso
description: As duas credenciais do Native Update. Uma chave nu_app_ acompanha o aplicativo e consulta atualizações; um token nu_pat_ gerencia seus aplicativos pela API e fica somente no servidor ou CI.
topics: [desenvolvedores, api, tokens de acesso, chaves de aplicativo, segurança]
keywords: [token nu_pat_, chave nu_app_, token de acesso native-update, chave api native-update, token ci capacitor ota]
last_update:
  date: 2026-11-22
  author: Equipe Native Update
---

# Tokens de acesso e chaves de aplicativo

**Native Update usa duas credenciais diferentes, sem substituição entre elas.** A chave de aplicativo (`nu_app_…`) pertence a um aplicativo e é distribuída com ele para que o plugin consulte atualizações. O token de acesso (`nu_pat_…`) pertence a você e gerencia seus aplicativos pela [API pública de gerenciamento](/developers/api), a partir do CI, de um programa ou servidor.

| | Chave de aplicativo | Token de acesso |
|---|---|---|
| Formato | `nu_app_…` | `nu_pat_…` |
| Pertence a | Um aplicativo | Você |
| Usada por | Plugin dentro do aplicativo | CI, programas, seu servidor |
| Chama | `/api/v1/updates/check` e outras rotas de dispositivo | `/api/public/v1/*` |
| Pode ser restrita a um cliente | Sim: [origens web, pacote e certificado de assinatura Android, identificador iOS](/how-to/restrict-api-keys) | Não |
| Pode ser incluída em aplicativo ou navegador | Sim, após configurar restrições | Nunca |

## Criar um token de acesso {#make}

1. No painel, abra **Tokens de acesso** na área Desenvolvedores e escolha **Novo token**.
2. Dê um nome que indique onde ele ficará, por exemplo `GitHub Actions — aplicativo checkout`.
3. Defina o alcance: marque os aplicativos que ele pode gerenciar ou ative **Todos os aplicativos** para incluir os atuais e futuros da sua conta.
4. Deixe as permissões de exclusão desligadas, exceto se o trabalho realmente precisar excluir. Leia [Permissões de exclusão](#delete-permissions).
5. Copie o token para o cofre de segredos do CI. Enviamos um e-mail avisando que ele foi criado.

A criação mostra o token na tela. Por isso, exige um acesso feito nos últimos dez minutos e um código do aplicativo autenticador quando a [entrada em duas etapas](/developers/two-step-sign-in) está ativa.

## Alcance do token {#reach}

Um token acessa os aplicativos **de sua propriedade**. Aplicativos de uma equipe da qual você participa ficam fora do alcance; o proprietário deles precisa criar o token. Uma tentativa fora do alcance responde `404`, nunca `403`, para não revelar a existência do aplicativo de outra pessoa. `GET /token` informa ao programa exatamente quais aplicativos pode acessar:

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

Todo token pode ler, criar e editar aplicativos; enviar, publicar, promover e distribuir versões gradualmente; criar, trocar e restringir chaves de aplicativo; gerenciar a chave de assinatura e guardar uma cópia do keystore. Criar, trocar e excluir os próprios tokens continua sendo função do painel: nenhum token pode criar outro.

## Permissões de exclusão {#delete-permissions}

Três permissões começam desligadas. Assim, um token de CI exposto pode publicar uma versão, mas não apagá-la:

| Permissão | Permite |
|---|---|
| `builds.delete` | `DELETE /apps/{app}/builds/{build}` |
| `apps.delete` | `DELETE /apps/{app}`, incluindo versões e chaves |
| `keys.delete` | `DELETE /apps/{app}/api-keys/{key}` |

Sem a permissão correspondente, a exclusão responde `403` com código `TOKEN_PERMISSION_DENIED`, e `details.required_permission` informa qual opção ativar.

## Exibir novamente um segredo: regra dos dez minutos {#ten-minute-rule}

Você pode exibir novamente um token ou uma chave de aplicativo pelo painel. Native Update só mostra o valor quando:

- você entrou com Google **nos últimos dez minutos**; e
- se a entrada em duas etapas está ativa, você informou um **código do aplicativo autenticador** nesse acesso.

Um navegador lembrado não substitui o código. Um código de recuperação também não basta: ele permite entrar no painel, mas exibir um segredo ainda exige um código do autenticador. Após os dez minutos, o painel pede novo acesso e leva você de volta à mesma tela.

A mesma regra cobre criar ou trocar um token e adicionar um endereço de webhook, pois cada ação coloca um novo segredo na tela. Um token criado antes de haver armazenamento recuperável não tem cópia para exibir; troque-o e guarde o novo valor.

## Trocar, revogar ou excluir {#rotate}

- **Trocar** gera um novo segredo para o token. O anterior para de funcionar imediatamente.
- **Revogar** suspende o token na hora e mantém sua linha no painel, para você consultar seu histórico.
- **Excluir** remove o token. Um token revogado ou excluído libera a vaga no seu plano.

Uma chave de aplicativo trocada pelo painel ou por `POST /apps/{app}/api-keys/{key}/rotate` devolve a nova chave nessa resposta; a antiga para de funcionar imediatamente. Uma chave revogada também deixa de funcionar, e consultas feitas com ela recebem `401`. Para trocar a chave usada por um aplicativo publicado sem interromper as consultas, crie uma segunda chave, inclua-a em uma nova versão distribuída pela loja e só depois revogue a primeira.
