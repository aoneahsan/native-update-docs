---
sidebar_position: 1
title: CLI — Visão geral
description: A CLI do native-update acompanha o pacote npm e configura projetos, gera chaves, cria, assina e verifica pacotes, serve pacotes localmente para inspeção, lê estatísticas de implantação e gera um servidor de atualizações próprio.
keywords: [native-update cli, capacitor cli, ota bundle cli, native-update commands, bundle signing cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — Visão geral

**A CLI do `native-update` é uma ferramenta Node.js incluída no pacote npm do plugin.** Ela cria arquivos de configuração, gera chaves de assinatura, empacota o resultado web, assina e verifica pacotes, publica versões no backend hospedado, serve pacotes localmente para inspeção, lê as estatísticas de implantação de um backend e gera um servidor de atualizações próprio. O SDK roda no dispositivo; a CLI roda no seu computador ou em CI.

Não é necessária uma instalação global. O executável vem no campo `bin` do pacote `native-update`; `npx native-update <command>` funciona assim que o pacote entra nas dependências do projeto.

## Quando usar a CLI {#when-to-use-the-cli}

| Objetivo | Comando | Observações |
|---|---|---|
| Criar `native-update.config.js` com perguntas interativas | [`init`](./init.md) | Solicita ID do aplicativo, URL do servidor, chave de API do aplicativo e canal. |
| Gerar um par de chaves RSA | [`keys generate`](./keys-generate.md) | Cria `private-*.pem` e `public-*.pem` com carimbo de data e hora. |
| Empacotar `./dist` ou `./www` em ZIP e JSON de metadados | [`bundle create`](./bundle-create.md) | Inclui SHA-256, versão, canal e metadados extras. |
| Assinar um pacote com uma chave privada | [`bundle sign`](./bundle-sign.md) | RSA-SHA256; cria um arquivo JSON `.sig`. |
| Verificar a assinatura com a chave pública | [`bundle verify`](./bundle-verify.md) | Encerra com código 1 se a assinatura for inválida. |
| Enviar e publicar um pacote assinado | [`deploy`](./deploy.md) | Permite definir a porcentagem de distribuição e aguardar o processamento. |
| Servir pacotes gerados localmente com Express | [`server start`](./server-start.md) | Para inspecionar arquivos e metadados; não é um backend v5 de atualização de dispositivos. |
| Ler uma vez as estatísticas de um backend que serve `/api/stats` | [`monitor`](./monitor.md) | Uma leitura e encerra. |
| Gerar um servidor de atualizações Express próprio para o seu host HTTPS | [`backend create`](./backend-create.md) | Um aplicativo, uma chave de dispositivo, pacotes em disco |

## Instalação {#installing-the-cli}

A CLI faz parte do pacote npm `native-update`:

```bash
# Recommended: invoke via npx without installing globally
npx native-update <command>

# Or install the plugin locally and run from node_modules
yarn add native-update
yarn native-update <command>

# Or install globally (less common)
npm install -g native-update
native-update <command>
```

`npx native-update --version` mostra a versão do pacote instalado.

## Ajuda global {#global-help}

```bash
# Top-level help — lists every command with a short description
npx native-update --help

# Per-command help — every flag, default, and example
npx native-update bundle create --help
npx native-update keys generate --help
```

`-V` e `--version` também mostram a versão do pacote que contém a CLI.

## Fluxo inicial {#quick-start-workflow}

Estes são os quatro comandos mais comuns em um projeto real, na ordem:

```bash
# 1. One-time: scaffold a config and generate signing keys
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# 2. Per release: build your web app, then bundle, sign, and verify
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

Depois, execute [`npx native-update deploy`](./deploy.md) para o backend hospedado ou envie o ZIP assinado e o `.sig` pelo fluxo de publicação do seu backend. A partir da publicação, o SDK no dispositivo assume o processo.

## Códigos de saída {#exit-codes}

Todos os comandos seguem a mesma convenção, apropriada para scripts e CI:

| Código | Significado |
|---|---|
| `0` | Sucesso. |
| `1` | Erro tratado: argumento inválido, arquivo ausente, falha de leitura de JSON, assinatura incompatível, servidor indisponível etc. A CLI escreve a mensagem de erro em `stderr`. |

Em produção, a CLI captura os erros e mostra uma mensagem legível antes de `process.exit(1)`. Um stack trace do Node indica um defeito a ser relatado.

## Convenções de saída {#output-conventions}

- **Estado:** linhas com emoji colorido: `🔨` criar, `🔏` assinar, `🔍` verificar, `🔑` chaves, `🚀` servidor/inicialização e `📊` monitoramento.
- **Sucesso:** linha verde `✅`, muitas vezes seguida dos próximos passos.
- **Falha:** linha vermelha `❌` em `stderr`; `<cmd> 2>error.log` captura apenas os erros.
- **Comando contínuo:** `server start` mostra um cabeçalho e continua executando até você encerrar com `Ctrl+C`. O `monitor` lê uma vez e encerra.

## Locais padrão dos arquivos {#where-bundles-keys-and-configs-land-by-default}

| Artefato | Local padrão | Opção para alterar |
|---|---|---|
| Configuração gerada | `./native-update.config.js` | Não configurável |
| Exemplo de integração | `./native-update-example.js` (apenas com `--example`) | Não configurável |
| Chaves (`private-<ts>.pem`, `public-<ts>.pem`) | `./keys/` | `keys generate --output <dir>` |
| ZIP e JSON de metadados | `./update-bundles/` | `bundle create --output <dir>` |
| Cópia assinada e arquivo `.sig` | Ao lado do pacote de entrada | `bundle sign --output <path>` |
| Servidor de atualizações próprio | `./native-update-backend/` | `backend create express --output <dir>` |

Você pode mover ou renomear esses arquivos. O SDK no dispositivo só precisa saber a URL que serve o pacote, não o caminho usado na máquina de compilação.

## O que a CLI não faz {#what-the-cli-does-not-do}

- **`deploy` envia arquivos ao backend hospedado.** Aceita um pacote e uma assinatura opcional e cria a versão. `bundle create`, `sign` e `verify` operam localmente.
- **Ela não chama o SDK do dispositivo.** Métodos como `NativeUpdate.checkForUpdate()` existem no dispositivo ou navegador; a CLI roda no Node.
- **Ela não altera `AndroidManifest.xml` nem `Info.plist`.** Os [guias de plataforma](/platforms/android) cobrem essas configurações. `init` escreve apenas a configuração JavaScript.
- **`backend create` não cria um serviço para vários aplicativos.** O servidor dele responde à consulta de atualização de um único aplicativo, com uma chave de dispositivo, em um único processo; contas, porcentagens de lançamento gradual e patches delta pertencem ao serviço hospedado. Consulte a página de [`backend create`](./backend-create.md).

## Perguntas frequentes {#faq}

### Preciso instalar a CLI globalmente?

Não. Com `native-update` nas dependências, `npx native-update` usa a CLI em `node_modules`. A instalação global funciona, mas não acrescenta recursos e pode deixar projetos em versões diferentes.

### Posso executar dois comandos em paralelo?

Sim, para comandos somente de leitura, como `bundle verify` e `monitor`. Evite executar simultaneamente comandos que escrevem no mesmo diretório, como `bundle create` e `keys generate`: os nomes incluem carimbos de data e hora e podem colidir no mesmo milissegundo.

### A CLI envia dados automaticamente?

Não há telemetria, análise de uso nem verificação automática de atualização. As chamadas de rede ocorrem nos comandos que você executa: `deploy` envia ao serviço hospedado configurado e `monitor --server <url>` lê a URL fornecida uma única vez. `bundle create` não usa a rede.

### Qual versão do Node é necessária?

Node 24.16 ou superior, conforme `engines.node` do plugin. A CLI usa ESM e `fetch`.

### Onde está o código-fonte?

A CLI fica em `cli/` no [repositório de `native-update`](https://www.npmjs.com/package/native-update). Cada comando tem um arquivo `cli/commands/*.js`, e o despachante baseado em `commander` fica em `cli/index.js`.

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
