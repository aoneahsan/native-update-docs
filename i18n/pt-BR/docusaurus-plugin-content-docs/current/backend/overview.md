---
sidebar_position: 1
title: Backend — Visão geral
description: native-update precisa de um backend que entregue metadados e o ZIP do pacote. Use o serviço hospedado Native Update ou um servidor próprio que implemente o contrato documentado.
keywords: [backend native-update, backend ota capacitor, serviço ota hospedado, servidor ota próprio, contrato api native-update]
last_update:
  date: 2026-05-11
  author: Equipe Native Update
---

# Backend — Visão geral

`native-update` precisa de um backend acessível pelo SDK instalado no dispositivo. O contrato é pequeno — uma rota de consulta de atualização, uma de download e algumas gravações analíticas —, mas você precisa escolher onde executá-lo e quem controla os dados. Esta página compara os dois caminhos antes de você avançar para o restante da seção.

## O que o backend faz

O SDK no dispositivo não guarda o estado das versões. Ele pergunta ao backend se existe um pacote mais recente e onde baixá-lo. O restante — pacote atual de cada canal, dispositivos elegíveis, assinatura e contagem de downloads — fica no servidor.

O contrato HTTP completo está em [Contrato da API](./api-contract). No mínimo, o backend precisa servir:

| Rota | Método | Finalidade |
|---|---|---|
| `/api/v1/updates/check` | `GET` | Informa se há atualização e, se houver, uma URL de download assinada. |
| `/api/v1/bundles/{id}/download` | `GET` | Envia o ZIP ao dispositivo, autenticado pela URL assinada retornada na consulta. |
| `/api/v1/analytics/mau` | `POST` | Registra a atividade diária de um dispositivo; alimenta a cobrança por MAU no serviço hospedado. |
| `/api/v1/analytics/download` | `POST` | Registra sucesso ou falha do download. |
| `/api/v1/analytics/install` | `POST` | Registra sucesso, falha ou reversão da instalação. |
| `/api/health` | `GET` | Verificação simples de disponibilidade; retorna `{status: "ok"}`. |

Painel, troca de chave, lançamento gradual e cobrança dependem do backend escolhido. O serviço hospedado Native Update oferece esses recursos; o exemplo mínimo em Node e Express não.

## Dois caminhos

Você pode usar o serviço hospedado em produção e um servidor HTTPS separado nos testes, desde que o servidor de teste implemente todo o contrato da versão 5. O servidor de inspeção da CLI, sozinho, não atende a esse requisito.

### Opção A — Serviço hospedado Native Update

Crie uma conta em [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com), cadastre um aplicativo, coloque a chave API resultante em `native-update.config.js` e envie pacotes pelo painel ou CLI. Você não precisa operar servidores. Os planos estão na página de preços desse site. É o caminho mais curto para uma equipe que quer usar OTA sem assumir a operação do backend.

Você recebe painel, downloads assinados, métricas, troca de chaves de assinatura, lançamento gradual por percentual, entrada com Google, acesso por função e registros de auditoria. A equipe Native Update opera o serviço, seu banco de dados e o armazenamento dos pacotes. A API hospedada está em `https://nativeupdatebe.aoneahsan.com`.

### Opção B — Servidor próprio que implementa o contrato

A rota de consulta é pequena, mas um backend de produção também precisa de autenticação por aplicativo, entrega assinada, armazenamento durável, seleção para lançamento gradual e controles operacionais. O [backend de referência Node e Express](./node-express-minimal) demonstra a resposta da versão 5 com metadados em JSON local; ele tem lacunas conhecidas para produção. O comando [`backend create`](/reference/cli/backend-create) gera uma estrutura incompleta, não um serviço da versão 5 pronto para uso.

Escolha este caminho se precisa controlar armazenamento, autenticação e observabilidade, por exemplo ao incorporar OTA a um serviço existente. Em troca, você implementa cada recurso além do contrato mínimo: troca de chaves, lançamentos graduais, painéis de métricas e interface administrativa.

## Como escolher

A pergunta central é se você quer operar um servidor.

| Se sua resposta for… | Escolha |
|---|---|
| “Não, só quero o OTA funcionando.” | **Serviço hospedado** (opção A). |
| “Sim, posso operar todo o contrato do dispositivo com segurança.” | **Servidor próprio**, seguindo o [contrato da API](./api-contract) e usando o exemplo Express como referência (opção B). |
| “Preciso testar a integração no dispositivo.” | **Canal de teste** do serviço hospedado ou backend HTTPS próprio completo. `server start` da CLI apenas inspeciona pacotes locais. |

Trocar de backend exige conferir ID do aplicativo, URL do servidor, chave API do aplicativo, chave pública de assinatura e relação entre versões e canais em um novo binário. Teste a seleção do backend e a instalação no dispositivo antes de mudar o tráfego de produção.

## O que não muda entre backends

O SDK exige as mesmas convenções de qualquer backend que implemente esse contrato. Se criar o seu, reproduza o comportamento:

A consulta retorna `{available: false, message: "..."}` quando não há atualização, nunca `404` ou `null`. Mesmo sem atualização, a resposta é `200`: o cliente distingue “sem atualização” de “rota com defeito” pelo corpo. Quando há atualização, a resposta inclui `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm`, `size`, `mandatory`, `releaseNotes`, `minNativeVersion`, `expiresAt` e, opcionalmente, metadados de patch `NUDELTA/1`. A URL do pacote completo permanece disponível como alternativa.

A URL normal de download hospedado é uma rota assinada pelo backend, válida por 30 minutos. O objeto subjacente no FilesHub pode ser lido pela URL direta se ela for divulgada; a rota assinada não torna o objeto privado por si só. Em um backend próprio, escolha regras de acesso ao armazenamento adequadas ao seu modelo de ameaça. Uma URL assinada pelo backend não protege outra URL pública para o mesmo objeto.

A autenticação usa uma chave API opaca no cabeçalho `X-API-Key`. O serviço hospedado limita cada chave a um aplicativo, aplica limite por chave (padrão de 600 requisições a cada 15 minutos) e permite revogá-la ou marcá-la como obsoleta. Sua implementação deve, no mínimo, limitar chaves por aplicativo e permitir sua troca.

As métricas são somente de gravação e não exigem que o dispositivo espere pela resposta. Uma falha em POST de métrica não bloqueia download nem instalação: o SDK ignora o erro e continua. A rota pode responder `202 Accepted` ou `200 {success: true}`, desde que responda rapidamente.

## Próximos passos

- Se escolheu o **serviço hospedado**, siga para [Início rápido](/getting-started/quick-start).
- Se escolheu o **servidor próprio**, leia [Backend mínimo Node e Express](./node-express-minimal) e depois [Contrato da API](./api-contract) para completar o que o exemplo não faz.

## Manutenção

A [equipe Native Update](/about) mantém `native-update` e esta página.
