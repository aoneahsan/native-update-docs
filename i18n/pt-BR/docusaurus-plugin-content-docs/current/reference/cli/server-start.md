---
sidebar_position: 7
title: server start — Executar servidor local de desenvolvimento
description: native-update server start executa um servidor Express local para inspecionar metadados e arquivos de pacotes gerados. Ele não implementa o contrato de verificação de atualização de dispositivos do v5.
keywords: [native-update server start, servidor local de desenvolvimento ota, servidor de teste de atualização capacitor, desenvolvimento express native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — Executar um servidor local de desenvolvimento

**`native-update server start` executa um pequeno servidor Express para inspecionar pacotes gerados e seus metadados.** Seus endpoints `/api/latest` e `/bundles/<filename>` servem à inspeção pela CLI. O SDK v5 chama `/v1/updates/check`, exige uma chave de API do app e HTTPS para downloads nativos. Portanto, este servidor não pode ser usado como `serverUrl` em um fluxo de atualização no dispositivo.

Esta é uma **ferramenta de desenvolvimento**. Ela não oferece autenticação, limites de requisições, persistência nem distribuição gradual. Para além da inspeção local, use o serviço hospedado ou um servidor real de produção.

## Sintaxe

```bash
npx native-update server start [options]

# Alias:
npx native-update server start-server [options]
```

## Opções

| Opção | Padrão | Descrição |
|---|---|---|
| `-p, --port <port>` | `3000` | Porta de escuta. Confira se não está em uso por outro serviço. |
| `-d, --dir <dir>` | `./update-bundles` | Pasta com ZIPs dos pacotes e metadados JSON. É a saída padrão de `bundle create`. |
| `--cors` | `true` | Ativa CORS permissivo (`Access-Control-Allow-Origin: *`). Já vem ativado; passe `--no-cors` para desativar. |
| `-h, --help` | — | Mostra a ajuda e encerra. |

## Exemplos

### Padrão: porta 3000, pasta `./update-bundles`

```bash
npx native-update server start
```

Você verá:

```
🚀 Starting development update server...
✅ Server running at http://localhost:3000

Endpoints:
  GET  /api/latest?channel=production - Get latest bundle
  GET  /api/bundles - List all bundles
  GET  /bundles/<filename> - Download bundle
  GET  /health - Health check

Inspect generated bundles with these local endpoints.
The v5 device SDK needs an HTTPS backend with /v1/updates/check.

Press Ctrl+C to stop
```

### Porta e pasta próprias

```bash
npx native-update server start --port 8765 --dir ./releases
```

### Inspeção local de um pacote

```bash
# Terminal 1: build, bundle, and serve
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2: inspect metadata and the served ZIP
curl 'http://localhost:3000/api/latest?channel=production'
```

## Endpoints

| Método | Caminho | Descrição |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | Retorna os metadados do pacote mais recente do canal. `channel` usa `production` por padrão. Acrescenta `downloadUrl` apontando para `/bundles/<filename>` no mesmo servidor. Retorna **404** se o canal não tiver pacote. |
| `GET` | `/api/bundles` | Retorna `{ "bundles": ["bundle-…zip", "bundle-…zip"] }`, a lista de arquivos `.zip` na pasta. |
| `GET` | `/bundles/<filename>` | Entrega o ZIP bruto. Usa `express.static`, sem verificar assinatura nem autenticar. |
| `GET` | `/health` | Retorna `{ "status": "ok", "server": "native-update-dev" }`. |

### Formato da resposta de `/api/latest`

```json
{
  "version": "1.2.0",
  "channel": "production",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip",
  "downloadUrl": "http://localhost:3000/bundles/bundle-1.2.0-1715450096000.zip"
}
```

O formato corresponde aos arquivos de metadados JSON gerados por `bundle create`. `downloadUrl` é acrescentado no momento da requisição.

## Testes de atualização no dispositivo

Use o serviço hospedado ou um servidor próprio que implemente o [contrato da API v5](/backend/api-contract), ofereça HTTPS e envie metadados de pacote assinados. Este servidor de inspeção local não cumpre esse contrato. Um dispositivo móvel também não consegue acessar seu computador pelo próprio endereço `localhost`.

## Erros comuns

| Erro | Causa | Correção |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | A porta 3000 já está em uso. | Passe `--port <free port>` ou encerre o serviço conflitante. |
| `Error: ENOENT, no such file or directory '<dir>'` (na primeira requisição) | A pasta de `--dir` não existe. | Execute `bundle create` antes ou aponte para a pasta de saída correta. |
| `404 {"error":"No bundles found"}` (em um cliente) | Nenhum JSON de metadados em `--dir` corresponde ao canal solicitado. | Crie o pacote com `--channel <channel>` igual ao canal configurado no SDK. |

## O que o servidor de desenvolvimento NÃO faz

- **Não verifica assinaturas.** Entrega qualquer ZIP da pasta. Não produz a resposta de verificação assinada exigida pelo SDK v5.
- **Não autentica.** Qualquer pessoa na rede pode acessar `http://<your-ip>:3000`. Não exponha o servidor fora de uma rede local confiável.
- **Não limita requisições.** Pode ser sobrecarregado facilmente.
- **Não distribui gradualmente.** Sempre entrega o pacote mais recente do canal. Use o serviço hospedado para distribuições graduais.
- **Não gera análises de uso.** Use [`monitor`](./monitor.md) com um backend real se precisar de estatísticas de download.
- **Não usa HTTPS.** Um proxy TLS sozinho não acrescenta o endpoint v5 de verificação ausente.
- **Não persiste além dos arquivos no disco.** Reiniciar não apaga nada; excluir a pasta de pacotes apaga tudo.

## Encerrar o servidor

`Ctrl+C` interrompe o servidor. A CLI não instala handlers de sinal para este comando; o comportamento padrão do Node encerra o processo e libera a porta.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
