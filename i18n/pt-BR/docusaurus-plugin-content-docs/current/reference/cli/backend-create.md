---
sidebar_position: 9
title: backend create — Gerar um servidor de atualizações Express próprio
description: native-update backend create express gera um pequeno servidor Express que responde à consulta de atualização do plugin, assina cada bundle que você envia e o entrega aos dispositivos atrás do seu proxy HTTPS.
keywords: [native-update backend create, servidor OTA próprio, servidor de atualizações Capacitor, servidor Express native-update, consulta v1 updates check]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `backend create` — Gerar um servidor de atualizações Express próprio

**`native-update backend create express` gera um pequeno servidor Node.js que responde à consulta de atualização feita pelo plugin (`GET /v1/updates/check`), assina com a sua chave privada cada bundle que você envia e entrega o ZIP aos dispositivos.** Ele atende um aplicativo com uma única chave de dispositivo, guarda os bundles em disco com um índice JSON e roda atrás do seu próprio proxy reverso HTTPS. Desde a versão 5.0.4 é o mesmo código de `example-apps/node-express` no repositório do pacote; um teste faz o build do pacote falhar se os dois ficarem diferentes.

Contas, painel, porcentagens de lançamento gradual, patches delta e armazenamento de objetos não fazem parte dele. O serviço hospedado [Native Update](/backend/overview) oferece tudo isso.

## Sintaxe {#synopsis}

```bash
npx native-update backend create express [--output <dir>]

# Alias:
npx native-update backend create-backend express [--output <dir>]
```

## Argumentos e opções {#arguments-and-flags}

| Argumento ou opção | Padrão | Descrição |
|---|---|---|
| `<type>` | — | `express`, o único modelo. |
| `-o, --output <dir>` | `./native-update-backend` | Diretório a criar. Se ele já existir, o comando termina com código de saída `1` e não sobrescreve nada. |
| `-h, --help` | — | Mostra a ajuda e sai. |

## O que é gerado {#what-it-writes}

```
native-update-backend/
├── server.js        # o servidor inteiro
├── package.json     # express 5, multer 2, cors, dotenv; npm start
├── .env.example     # cada configuração que o servidor lê
├── .gitignore       # node_modules/, .env, keys/, bundles/, metadata.json
└── README.md        # configuração e comandos de envio e consulta
```

## Rotas {#routes}

| Rota | Quem chama | O que faz |
|---|---|---|
| `GET /v1/updates/check?channel=production` | o plugin | Exige `X-API-Key` e `X-Device-ID` e lê `X-Current-Version`. Oferece o bundle ativo mais recente do canal somente quando ele é mais novo que a versão do dispositivo. |
| `GET /v1/bundles/:id/download` | o plugin | Envia o ZIP do bundle. |
| `POST /api/bundles/upload` | você, com `X-Admin-Key` | Recebe um ZIP de até 100 MB com uma versão semântica, calcula o checksum SHA-256 e assina os bytes exatos com RSA-SHA256. |
| `GET /api/bundles` | você, com `X-Admin-Key` | Lista todos os envios. |
| `GET /api/health` | o seu monitoramento | Responde `{ "status": "ok" }`. |

Uma oferta traz `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm` (`RSA-SHA256`), `payloadType` (`web_bundle`), `size`, `mandatory` e `releaseNotes`, os campos descritos no [contrato da API](/backend/api-contract).

## Configuração {#set-it-up}

```bash
npx native-update backend create express --output ./update-server
cd ./update-server
npm install
npx native-update keys generate --output ./keys
cp .env.example .env
```

Preencha o `.env`:

| Configuração | Valor |
|---|---|
| `PUBLIC_BASE_URL` | A origem HTTPS do seu proxy, por exemplo `https://updates.example.com`. As URLs de download são montadas a partir dela. |
| `API_KEY` | Um valor aleatório longo. O aplicativo o envia como `X-API-Key`. |
| `ADMIN_KEY` | Outro valor aleatório longo, diferente do anterior, para os envios e a lista. |
| `SIGNING_PRIVATE_KEY_FILE` | O arquivo `private-….pem` que o `keys generate` gravou. |
| `PORT`, `HOST` | Onde o proxy alcança o processo: `3000` e `127.0.0.1` por padrão. Use `HOST=0.0.0.0` apenas quando o proxy rodar em outro contêiner. |

Depois execute `npm start`. Se faltar um valor obrigatório, ou se `PUBLIC_BASE_URL` não for HTTPS, o servidor para na hora e diz o que está errado. O plugin recusa HTTP sem criptografia, inclusive em localhost, então os dispositivos sempre chegam ao servidor pelo proxy.

## Enviar uma versão e consultá-la {#upload-a-release-and-check-it}

```bash
npx native-update bundle create ./www --version 1.1.0
# Use o caminho "File:" que ele imprime, por exemplo:
ZIP=update-bundles/bundle-1.1.0-1765180800000.zip

curl -X POST \
  -H "X-Admin-Key: $ADMIN_KEY" \
  -F "bundle=@$ZIP;type=application/zip" \
  -F "version=1.1.0" \
  -F "channel=production" \
  -F "releaseNotes=Bug fixes" \
  "$PUBLIC_BASE_URL/api/bundles/upload"

curl \
  -H "X-API-Key: $API_KEY" \
  -H "X-Device-ID: test-device" \
  -H "X-Current-Version: 1.0.0" \
  -H "X-Platform: web" \
  "$PUBLIC_BASE_URL/v1/updates/check?channel=production"
```

A consulta responde `available: true` com os campos acima. Um dispositivo que já está na `1.1.0`, ou uma consulta em outro canal, recebe `available: false`.

## Conectar o aplicativo {#point-the-app-at-it}

Coloque a chave pública correspondente no aplicativo e configure o plugin uma única vez. `serverUrl` é o valor de `PUBLIC_BASE_URL`, e `apiKey` é a `API_KEY`:

```ts
await NativeUpdate.configure({
  liveUpdate: {
    appId: 'com.example.app',
    serverUrl: 'https://updates.example.com',
    apiKey: import.meta.env.VITE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  },
});
```

## Respostas que não são uma oferta {#responses-that-are-not-an-offer}

| Status | Corpo | Quando |
|---|---|---|
| `401` | `{ "code": "MISSING_API_KEY" }` | Uma consulta sem `X-API-Key`. |
| `401` | `{ "code": "API_KEY_INVALID" }` | Uma consulta com outra chave. As chaves são comparadas em tempo constante. |
| `400` | `{ "code": "MISSING_DEVICE_ID" }` | Uma consulta sem `X-Device-ID`. |
| `401` | `Invalid or missing X-Admin-Key header` | Um envio ou uma lista sem a chave de administração. |
| `400` | o motivo, por exemplo `Only ZIP bundles are accepted` | Um envio que não é um único ZIP ou que não traz uma versão semântica. |
| `413` | `Bundle exceeds the 100 MB limit` | Um bundle com mais de 100 MB. |
| `404` | `Bundle not found` | Um ID de bundle desconhecido. Um ID conhecido cujo arquivo sumiu do disco responde `Not Found`. |

## Antes de confiar nele {#before-you-rely-on-it}

- Rode uma única instância. Dois processos gravando `metadata.json` ao mesmo tempo podem perder um envio.
- Faça backup de `bundles/` e `metadata.json`. O `.gitignore` os mantém fora do git, junto com `.env` e `keys/`.
- A chave privada fica no servidor. Quem tiver essa chave consegue assinar um bundle que o seu aplicativo vai aceitar.
- Todos os dispositivos compartilham a mesma `API_KEY`, e uma URL de download funciona para qualquer pessoa que a tenha. A página [Backend de referência em Node e Express](/backend/node-express-minimal) lista o que uma implantação maior acrescenta.

## Antes da versão 5.0.4 {#before-504}

Até a versão 5.0.3, o comando gerava pontos de partida para Express, Firebase e Vercel que nunca respondiam à consulta de atualização do plugin, e `--with-monitoring` e `--with-admin` acrescentavam rotas que devolviam números inventados. A versão 5.0.4 substituiu o modelo Express pelo servidor funcional desta página e retirou o resto:

| Retirado | O que faz agora |
|---|---|
| `backend create firebase`, `backend create vercel` | Termina com código de saída `1` e indica `backend create express` ou o serviço hospedado. |
| `--with-monitoring`, `--with-admin` | Exibe um aviso e não muda nada. |

## Erros comuns {#common-errors}

| Mensagem | Causa | Solução |
|---|---|---|
| `<path> already exists; choose a new directory with --output` | O diretório de saída já existe. | Informe outro `--output`. |
| `The firebase template was retired in 5.0.4: …` | Um tipo retirado (`firebase` ou `vercel`). | Use `express` ou o serviço hospedado. |
| `Unknown backend type "<type>". The one template is express.` | Qualquer outro tipo. | Use `express`. |
| `Could not write the server: <message>` | Um erro do sistema de arquivos, como permissão negada ou disco cheio. | Corrija a causa e execute de novo. |

O código de saída é `1` em cada um desses casos e `0` quando tudo dá certo.

## Saída exibida ao concluir {#what-it-prints-on-success}

```
✔ Express update server written to /srv/my-app/native-update-backend

Next steps:
  1. cd ./native-update-backend
  2. npm install
  3. npx native-update keys generate --output ./keys
  4. Copy .env.example to .env and fill in PUBLIC_BASE_URL, API_KEY, ADMIN_KEY and SIGNING_PRIVATE_KEY_FILE
  5. npm start, behind an HTTPS reverse proxy
  6. Set the plugin's serverUrl to PUBLIC_BASE_URL and its publicKey to the matching public key
  README.md has the upload and check commands.
```

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
