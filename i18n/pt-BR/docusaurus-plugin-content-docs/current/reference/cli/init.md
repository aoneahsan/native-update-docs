---
sidebar_position: 2
title: init — Criar a configuração do native-update
description: native-update init cria native-update.config.js perguntando pelo ID do app, URL do servidor, chave de API do app e canal padrão. A opção --example gera um exemplo funcional de integração.
keywords: [native-update init, configuração ota capacitor, native-update.config.js, instalar native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — Criar a configuração do native-update

**`native-update init` é um comando interativo de configuração inicial. Ele faz quatro perguntas, grava `native-update.config.js` e, com `--example`, cria ao lado um exemplo de integração pronto para importar.** Execute-o uma vez por projeto, logo após instalar o plugin.

## Sintaxe

```bash
npx native-update init [options]
```

## Opções

| Opção | Padrão | Descrição |
|---|---|---|
| `--example` | `false` | Também cria `native-update-example.js` com uma sequência funcional de verificação, download e preparação. |
| `--backend <type>` | `custom` | Altera apenas a lista “Próximos passos” ao final. `express` acrescenta um passo para executar `backend create express`; `custom` não acrescenta nada. `firebase` e `vercel` exibem um aviso de que esses modelos foram retirados na versão 5.0.4. |
| `-h, --help` | — | Mostra a ajuda e encerra. |

## Perguntas interativas

O comando sempre solicita estes quatro valores; atualmente não há modo não interativo. Use `--example` para também criar um arquivo inicial de integração.

| Pergunta | Tipo | Validação / padrão | Observações |
|---|---|---|---|
| **ID do app** | texto | Obrigatório; não pode estar vazio | Use o UUID `app_id` do app hospedado, mostrado no painel, por exemplo `550e8400-e29b-41d4-a716-446655440000`. Ele vai para `config.appId`. A CLI verifica apenas se o valor não está vazio; um ID incorreto falha quando o app consulta atualizações. |
| **URL do servidor de atualização** | texto | Padrão `https://nativeupdatebe.aoneahsan.com/api` | Vai para `config.serverUrl`. Use seu próprio backend HTTPS se hospedar o serviço. |
| **Chave de API do app** | texto | Obrigatória; não pode estar vazia | Vai para `config.apiKey`. Copie a chave do app no painel e restrinja seu uso ao seu cliente. |
| **Canal padrão de atualização** | seleção | `production` / `staging` / `development` | Vai para `config.channel`. É o canal que o dispositivo consulta por padrão. |

## Exemplos

### Inicialização básica

```bash
npx native-update init
```

O comando pedirá os quatro valores acima e gravará `./native-update.config.js`. Se já houver um arquivo de configuração, a CLI pedirá confirmação antes de substituí-lo. Passe também `--example` se quiser criar o exemplo de integração ao lado da configuração regravada.

### Inicializar com o exemplo de integração

```bash
npx native-update init --example
```

Cria `native-update.config.js` e `native-update-example.js`. O exemplo mostra a sequência recomendada: inicializar → confirmar a abertura atual → verificar → baixar → preparar para a próxima inicialização a frio.

### Inicializar para um backend Express

```bash
npx native-update init --backend express --example
```

Funciona como `init --example`, mas a sugestão de “Próximos passos” ao final recomenda executar `npx native-update backend create express`. `--backend` altera somente a sugestão; não gera o backend.

## Formato do arquivo de configuração

Uma execução bem-sucedida de `init` grava `native-update.config.js` assim, com os valores informados nas perguntas:

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Security
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

O campo `publicKey` permanece intencionalmente como um marcador: preencha-o depois de executar `keys generate`.

## Erros comuns

| Erro | Causa | Correção |
|---|---|---|
| `Initialization cancelled.` | Você respondeu `No` quando a CLI pediu confirmação para substituir um `native-update.config.js` existente. | Execute `init` novamente e responda `Yes`, ou exclua antes o arquivo existente. |
| `Initialization failed: <message>` | A gravação no sistema de arquivos falhou (permissão negada, volume somente leitura ou disco cheio). | Execute o comando em uma pasta gravável. Confira `ls -l` na pasta atual. |

## Próximos passos

```bash
# 1. Generate your signing keypair (writes ./keys/private-*.pem + public-*.pem)
npx native-update keys generate --type rsa --size 4096

# 2. Paste the public key contents into native-update.config.js
# 3. Import the config wherever you boot the plugin in your app
```

Se você passou `--backend express`, a CLI também sugere executar `npx native-update backend create express`, que gera um servidor de atualizações próprio e funcional. A página [backend create](./backend-create.md) explica a configuração.

## Observações e limitações

- Hoje, `init` funciona **apenas de forma interativa**. Não existem opções `--app-id`, `--server-url` ou `--channel`; pipelines automatizados devem gravar `native-update.config.js` diretamente, sem tentar automatizar as perguntas.
- A configuração gerada usa ESM (`export default { … }`). Se o projeto usa CommonJS, adapte o export ou coloque o arquivo em um pacote com `"type": "module"`.
- `init` **não** edita `AndroidManifest.xml`, `Info.plist` nem `capacitor.config.ts`. A configuração das plataformas está documentada nos Guias de Plataforma.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
