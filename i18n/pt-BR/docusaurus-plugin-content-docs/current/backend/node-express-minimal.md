---
sidebar_position: 3
title: Backend de referência em Node e Express
description: Entenda a rota de consulta da versão 5 no pequeno exemplo Express e o que precisa mudar antes de colocá-lo em produção.
keywords: [native-update Express, exemplo de backend OTA, contrato de consulta de atualização]
last_update:
  date: 2026-12-08
  author: Equipe Native Update
---

# Backend de referência em Node e Express

O repositório do pacote contém `example-apps/node-express/index.js`, um pequeno servidor que responde à consulta de dispositivo da versão 5 para um aplicativo. Desde a versão 5.0.4, [`backend create express`](/reference/cli/backend-create) grava esse mesmo arquivo no seu projeto como `server.js`, com um `package.json`, um `.env.example` e um README. Ele guarda metadados em um arquivo JSON local e entrega pacotes por ID. Não oferece o isolamento entre aplicativos, controles de lançamento gradual, URLs de download assinadas ou proteções operacionais do serviço hospedado.

## O que implementa

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/health` | Resposta de saúde |
| `GET` | `/v1/updates/check?channel=...` | Consulta de disponibilidade; exige `X-API-Key` e `X-Device-ID` |
| `GET` | `/v1/bundles/:id/download` | Download do pacote por ID |
| `POST` | `/api/bundles/upload` | Envio administrativo protegido por `X-Admin-Key` |
| `GET` | `/api/bundles` | Lista administrativa de pacotes |

A resposta de consulta inclui `available`, `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm`, `payloadType`, `size`, `mandatory` e `releaseNotes`. Uma consulta sem chave recebe 401 `MISSING_API_KEY`; com outra chave, 401 `API_KEY_INVALID`; e sem ID de dispositivo, 400 `MISSING_DEVICE_ID`. O SDK solicita `GET {serverUrl}/v1/updates/check`; portanto, o `serverUrl` do aplicativo deve ser a origem HTTPS que encaminha essa rota ao Express. O exemplo exige que `PUBLIC_BASE_URL` comece com `https://` ao gerar URLs de download. Ele não é um backend HTTP local para dispositivos.

## Executar

O exemplo exige `API_KEY`, `ADMIN_KEY`, `SIGNING_PRIVATE_KEY_FILE` e um `PUBLIC_BASE_URL` HTTPS. Defina essas variáveis no ambiente local ou em um cofre de segredos e mantenha a chave privada de assinatura fora do repositório. Por padrão, o processo escuta em `127.0.0.1:3000` (`HOST` e `PORT` mudam isso), atrás de um proxy reverso HTTPS confiável; `serverUrl` e `downloadUrl` vistos pelo dispositivo devem usar HTTPS. A página [`backend create`](/reference/cli/backend-create) mostra a configuração, um envio e uma consulta.

A rota de envio recebe um ZIP e calcula seu checksum SHA-256 e sua assinatura RSA-SHA256 com a chave privada configurada. `X-Admin-Key` é diferente da chave API usada nas consultas de dispositivo. O exemplo **não** implementa a API hospedada de gerenciamento usada por `native-update deploy`; sua rota de envio pertence apenas a este exemplo.

## O que acrescentar para uma implantação maior

- Substitua o arquivo JSON compartilhado por um banco de dados com transações e autorização por aplicativo.
- Faça hash das chaves API, limite seu escopo e a taxa de requisições, e autorize dispositivos ou aplicativos conforme seu modelo de ameaça.
- Restrinja o acesso aos downloads: qualquer pessoa que conheça a URL estável por ID pode reutilizá-la.
- Verifique canais, elegibilidade para o lançamento gradual e compatibilidade nativa antes de oferecer um pacote; o exemplo verifica apenas o tipo ZIP, o limite de 100 MB e a versão semântica.
- Use HTTPS com certificados gerenciados, armazenamento durável de objetos, monitoramento e um procedimento de recuperação testado.

O campo `mandatory` da resposta é um metadado para a política de atualização do aplicativo hospedeiro. Ele não faz o `sync()` nativo baixar ou aplicar o pacote. O aplicativo precisa executar o fluxo explícito em primeiro plano com `checkForUpdate()`, `downloadUpdate()` e `applyUpdate()`, seguido de `notifyAppReady()` após renderizar corretamente. Para um backend hospedado completo, consulte [Native Update](./overview.md); para os campos HTTP, veja o [contrato da API](./api-contract.md).

## Manutenção

A [equipe Native Update](/about) mantém esta referência.
