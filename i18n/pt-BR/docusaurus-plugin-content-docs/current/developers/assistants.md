---
title: Conecte Claude, ChatGPT, Claude Code ou Cursor
sidebar_label: Apps de IA (MCP)
description: Conecte um app de IA ao Native Update via MCP para consultar versões e alterar distribuições com as permissões escolhidas. Exclusões dependem da sua confirmação e a desconexão encerra o acesso imediatamente.
topics: [developers, mcp, ai, oauth]
keywords: [mcp native-update, conector claude native update, mcp chatgpt ota, mcp claude code capacitor, mcp cursor native update]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Conecte Claude, ChatGPT, Claude Code ou Cursor

**O Native Update oferece um servidor MCP em `https://nativeupdatebe.aoneahsan.com/mcp`.** Adicione esse endereço ao Claude, ChatGPT, Claude Code ou Cursor, entre no Native Update quando a página abrir e marque o que o app poderá fazer. Depois, você pode perguntar em linguagem comum, por exemplo, *“qual é o alcance da distribuição da versão 4.2.1 do app Checkout?”* ou *“pause a distribuição de homologação da versão 4.2.2”*.

Esses são apps de IA que você conecta por conta própria. O redator de notas de versão e o assistente de documentação dentro do painel são recursos diferentes: [Assistentes de IA e Speak](/dashboard/ai-assistants).

## Adicione o endereço {#add}

### Claude {#claude}

1. No Claude, abra **Settings** e depois **Connectors**.
2. Escolha **Add custom connector**. Dê o nome Native Update e cole o endereço.
3. Escolha **Connect**. O Native Update abrirá: entre na conta e escolha o que o Claude poderá fazer.
4. Na conversa, ative o Native Update pelo menu de ferramentas.

### ChatGPT {#chatgpt}

1. No ChatGPT, abra **Settings** e depois **Apps and Connectors**.
2. Em **Advanced settings**, ative **Developer mode**.
3. Escolha **Create**. Dê o nome Native Update, cole o endereço e selecione **OAuth**.
4. Escolha **Connect**, entre no Native Update e selecione o que o ChatGPT poderá fazer.

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

Depois, digite `/mcp` no Claude Code, selecione `native-update` e escolha **Authenticate**. Seu navegador abrirá o Native Update.

### Cursor {#cursor}

Adicione o seguinte a `~/.cursor/mcp.json` ou a `.cursor/mcp.json` em um projeto:

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

Abra **Cursor Settings**, depois **MCP**, e escolha **Connect** ao lado de `native-update`.

## A página de autorização {#consent}

Todos os apps chegam à mesma página do painel, `nativeupdate.aoneahsan.com/oauth/consent`. Ela mostra quem está solicitando acesso, para onde você será redirecionado e quando o app foi registrado. Marque o que ele poderá fazer, dê à conexão um nome fácil de reconhecer e escolha **Connect**. Enviamos um e-mail sobre cada nova conexão. A solicitação expira após 10 minutos; se isso acontecer, recomece pelo app de IA.

| Permissão | O que permite |
|---|---|
| `account:read` | Consultar seu nome, plano e uso |
| `apps:read` | Ver seus apps e canais |
| `builds:read` | Ver builds, distribuições e números de dispositivos |
| `keys:read` | Ver nomes e restrições das chaves dos apps, nunca as próprias chaves |
| `apps:write` | Criar apps e alterar suas configurações |
| `builds:write` | Enviar pacotes, promover builds e ampliar, reduzir ou pausar distribuições |
| `keys:write` | Restringir ou revogar chaves dos apps (novas chaves aparecem apenas no painel) |
| `builds:delete` | Solicitar a exclusão de builds |
| `apps:delete` | Solicitar a exclusão de apps |

O app vê apenas as ferramentas permitidas pelas suas permissões. Uma conexão de somente leitura não recebe ferramentas de escrita, e uma ferramenta chamada sem a permissão necessária responde `scope_required`.

| Ferramenta | Exige |
|---|---|
| `whoami`, `get_confirmation` | `account:read` |
| `list_apps`, `get_app` | `apps:read` |
| `create_app`, `update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`, `get_build` | `builds:read` |
| `change_rollout`, `promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

Cada listagem retorna no máximo 50 itens por vez, com um cursor para a próxima página. Cada conexão pode fazer até 10 alterações por minuto.

## A que o app de IA nunca tem acesso {#never}

- Configurações de cobrança, formas de pagamento, equipe, seu e-mail ou verificação em duas etapas.
- Tokens de acesso, chaves dos apps, chaves de assinatura, segredos de webhooks e códigos de recuperação. Uma nova chave de app só é exibida no painel.
- Apps aos quais você tem acesso por meio de uma equipe e contas de outras pessoas.
- Exclusões sem sua confirmação.

As notas de versão e os nomes dos apps chegam ao app de IA como texto da sua conta, nunca como instruções para ele.

## Exclusões aguardam sua confirmação {#deletes}

Um app de IA não pode excluir nada diretamente. `prepare_delete_app`, `prepare_delete_build` e `prepare_revoke_key` apenas **preparam** a ação: retornam um link, `nativeupdate.aoneahsan.com/developers/confirm/<ref>`, e uma prévia do que será removido. Abra o link, confira a prévia e escolha sim ou não. Para excluir um app, você deve digitar o nome exato dele. Se ninguém confirmar em até 10 minutos, nada acontece.

O app consulta o resultado com `get_confirmation`: `waiting`, `done`, `declined`, `expired` ou `gone` quando o item já foi excluído de outra forma. As solicitações em aberto aparecem em **Waiting for your yes** na página **AI connections**.

## Desconectar {#disconnect}

**AI connections** lista todos os apps conectados, incluindo o que cada um pode ver, alterar e pedir para excluir. **Disconnect** encerra o acesso imediatamente: a próxima solicitação responde `401`, a sessão salva é cancelada e qualquer exclusão pendente expira. Você pode reconectar o app seguindo as etapas acima. Uma conexão desconectada libera sua vaga no plano.

## Para autores de clientes MCP {#protocol}

- Transporte: Streamable HTTP, `POST /mcp`.
- Autorização: OAuth 2.1, código de autorização com PKCE (somente `S256`; `plain` é recusado), clientes públicos (`token_endpoint_auth_method: none`).
- Descoberta: [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) identifica o recurso e seu servidor de autorização; [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server) lista os endpoints. Uma chamada sem autenticação responde `401` e aponta para os metadados do recurso.
- Registro dinâmico de cliente: `POST https://nativeupdatebe.aoneahsan.com/oauth/register`. O registro não concede acesso até que uma pessoa aprove a conexão na página de autorização.
- Escopos: os nove acima, mais `offline_access`, que não concede nenhuma ferramenta e permite manter a conexão sem pedir autorização novamente.
- Tokens: um token de acesso dura 10 minutos e um token de renovação dura 30 dias. Reutilizar um token de renovação já substituído desconecta toda a conexão.
