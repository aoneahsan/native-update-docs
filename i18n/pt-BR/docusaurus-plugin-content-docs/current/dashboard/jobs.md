---
sidebar_position: 2
title: Página de tarefas
description: Acompanhe no painel o processamento de pacotes, a redação de notas de versão e as respostas do assistente de documentação.
keywords: [tarefas Native Update, status processamento pacote, upload em fila, falha upload ota]
last_update:
  date: 2026-10-27
  author: Native Update team
---

# Página de tarefas

**Painel → Tarefas.** O trabalho que demora mais que uma requisição roda como tarefa para não deixar a página travada. Três tipos aparecem aqui:

- **Processamento de pacotes** — soma de verificação, assinatura e patches delta dos pacotes enviados.
- **Rascunho de notas de versão** — execução do [redator de notas de versão](./ai-assistants.md#release-notes-writer).
- **Resposta do assistente de documentação** — uma pergunta feita ao [assistente de documentação](./ai-assistants.md#docs-assistant).

Cada linha mostra o estado (*na fila*, *em execução*, *concluída* ou *com falha*), o número de tentativas e um link para a versão correspondente. Filtre pelo estado no topo da página.

Uma tarefa com falha mostra o motivo na própria linha. Se o processamento de um pacote falhar, ele não entra no ar: os dispositivos só recebem versões cuja tarefa foi concluída.

As mesmas tarefas podem ser consultadas pela CI na API pública; veja [Tarefas assíncronas](../public-api/async-jobs.md).
