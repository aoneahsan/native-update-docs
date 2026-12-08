---
title: Native Update para desenvolvedores
sidebar_label: Visão geral
description: Gerencie aplicativos, pacotes e distribuições fora do painel por token e API, por um aplicativo de IA ou por webhooks no seu servidor.
topics: [desenvolvedores, api, mcp, webhooks, verificação em duas etapas]
keywords: [api native-update, mcp native-update, webhooks native-update, automação distribuição ota, ci capacitor ota]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Native Update para desenvolvedores

**As operações de versão disponíveis no painel também podem ser feitas por script ou por um aplicativo de IA; seu servidor pode receber um aviso quando elas ocorrerem.** Envie um pacote pela CI, pergunte a um aplicativo de IA quanto da versão 4.2.1 já foi distribuída ou avise sua equipe quando o processamento de um pacote falhar. As três opções ficam na área **Desenvolvedor** do painel: **Tokens de acesso**, **Conexões de IA** e **Webhooks**.

Cada opção alcança apenas os aplicativos da sua própria conta. Aplicativos aos quais você tem acesso por uma equipe não entram nesse escopo; o titular configura essas integrações.

## Três formas de acesso {#three-ways-in}

| Você quer | Use | Leia |
|---|---|---|
| Enviar, publicar, promover ou distribuir pela CI ou por script | Token de acesso (`nu_pat_…`) e API Pública de Gerenciamento | [Tokens de acesso](/developers/access-tokens), [A API](/developers/api) |
| Consultar versões por um aplicativo de IA ou alterar uma distribuição | Conexão de IA por MCP, com as permissões que você selecionar | [Aplicativos de IA](/developers/assistants) |
| Receber eventos de upload, distribuição ou mudança de chave no seu servidor | Endereço de webhook com segredo de assinatura | [Webhooks](/developers/webhooks) |

## Proteções das três formas {#guards}

- **Segredos só podem ser mostrados novamente logo após um login.** Um token, uma chave de aplicativo ou o segredo de assinatura de webhook volta a ser exibido apenas nos dez minutos após entrar com Google e, quando a verificação em duas etapas está ativa, com um código do autenticador. Veja [Verificação em duas etapas](/developers/two-step-sign-in).
- **Exclusões exigem permissão.** Um token não exclui nada sem a permissão de exclusão selecionada. Um aplicativo de IA pode solicitar a exclusão; você confirma a ação no Native Update.
- **Cada recurso tem um limite no seu plano.** A área Desenvolvedor mostra o consumo de tokens, requisições diárias à API (reinício às 00:00 UTC), endereços de webhook e conexões de IA. Os limites por plano estão na [página de preços](https://nativeupdate.aoneahsan.com/pricing/).

## Documentação legível por máquina {#machine-readable}

- Documento OpenAPI 3.1 gerado pelas rotas do backend: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) e versão Markdown [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md).
- Descoberta MCP: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) e [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server).
- Mudanças e datas: [histórico para desenvolvedores](/developers/changelog).
