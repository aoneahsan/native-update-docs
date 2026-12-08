---
title: Histórico de alterações para desenvolvedores
sidebar_label: Histórico de alterações
description: Mudanças na API Pública de Gerenciamento, no servidor MCP, nos webhooks e na verificação em duas etapas do Native Update, das mais recentes às mais antigas.
topics: [desenvolvedores, histórico de alterações]
keywords: [histórico api native-update, histórico mcp native-update, histórico webhooks native-update]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Histórico de alterações para desenvolvedores

**Mudanças nas ferramentas para desenvolvedores, da mais recente à mais antiga.** As versões do plugin e do SDK têm seu próprio [histórico de alterações](/changelog).

## 2026-11-22 {#2026-11-22}

- Um código de recuperação agora confirma apenas o login em que foi usado. Ele abre o painel e a opção **Mudar para outro celular**; revelar um segredo, gerar novos códigos de recuperação e acessar a área administrativa exige um código do aplicativo autenticador.
- Uma tentativa de envio de webhook que falha de forma inesperada agora é registrada na entrega, com o motivo, e repetida no intervalo normal, em vez de ficar com zero tentativas.
- Uma autorização MCP recusada agora informa o erro OAuth na página de consentimento.

## 2026-11-21 {#2026-11-21}

- **Servidor MCP** em `https://nativeupdatebe.aoneahsan.com/mcp` para Claude, ChatGPT, Claude Code e Cursor: OAuth 2.1 com PKCE `S256`, registro dinâmico de clientes, uma página de consentimento no painel com nove permissões próprias do Native Update e exclusões que aguardam sua confirmação. [Aplicativos de IA](/developers/assistants).
- **Webhooks** com assinatura Standard Webhooks, doze eventos de pacotes, aplicativos e chaves de aplicativo, novas tentativas, pausa, registro de entregas e endereços verificados contra redes privadas. [Webhooks](/developers/webhooks).
- **Verificação em duas etapas** para cada conta: aplicativo autenticador, dez códigos de recuperação e opção para lembrar o navegador por sete dias, no painel e no Nova. [Verificação em duas etapas](/developers/two-step-sign-in).
- **Regra dos dez minutos** para cada segredo: token, chave de aplicativo ou segredo de assinatura de webhook só volta a ser exibido nos dez minutos após um login, com um código quando a verificação em duas etapas está ativa. [Tokens de acesso](/developers/access-tokens#ten-minute-rule).
- **Documento OpenAPI 3.1** da API Pública de Gerenciamento, gerado a partir das rotas do backend: [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json). [A API](/developers/api).
- **Limites do plano** para tokens de acesso, requisições diárias à API, endereços de webhook e conexões de IA, mostrados na área de Desenvolvedor.
