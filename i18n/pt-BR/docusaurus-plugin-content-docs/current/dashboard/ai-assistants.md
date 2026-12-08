---
sidebar_position: 1
title: Assistentes de IA e Speak
description: Os dois assistentes do painel. Um redige notas e histórico de uma versão a partir do que você escreve ou fala; o outro responde perguntas de configuração com base nesta documentação e cita a página consultada.
keywords: [native-update ia, redator de notas da versão, assistente de documentação, speak, notas de versão ota]
last_update:
  date: 2026-10-27
  author: Equipe Native Update
---

# Assistentes de IA e Speak

O painel tem dois assistentes em **Assistentes** na barra lateral. Ambos aceitam texto digitado ou sua voz. Para trabalhar com Native Update no Claude, ChatGPT, Claude Code ou Cursor, consulte [Aplicativos de IA (MCP)](/developers/assistants).

## Redator de notas da versão {#release-notes-writer}

**Painel → Assistentes → Notas da versão.**

1. Escolha o aplicativo e a versão. O redator precisa de um pacote enviado; se não houver, a página leva a **Enviar pacote**.
2. Conte o que mudou. Digite até 4.000 caracteres ou pressione **Speak** e fale.
3. Pressione **Criar rascunho das notas**. O rascunho traz um título, resumo de uma linha e histórico de mudanças, com cada item classificado como *adicionado*, *alterado*, *corrigido* ou *segurança*.
4. Edite o rascunho e salve. Ele passa a ser as notas daquela versão.

O redator lista apenas as mudanças que você informou. Ele não inventa recursos.

## Assistente de documentação {#docs-assistant}

**Painel → Assistentes → Assistente de documentação.** Faça uma pergunta de configuração por texto ou voz. A resposta usa esta documentação e indica a página consultada. Se a documentação não cobrir a pergunta, o assistente diz isso em vez de adivinhar.

## Speak

Speak transforma sua fala em texto duas vezes: uma no navegador e outra no servidor, que envia a gravação a um serviço de transcrição e não a guarda. As duas transcrições chegam juntas ao assistente, para que uma palavra ouvida incorretamente em uma delas possa ser corrigida pela outra.

## Cota e níveis

Cada resposta de um assistente conta uma vez na cota mensal de IA do seu plano. O painel mostra o saldo e a data de reinício, no primeiro dia de cada mês.

| Plano | Respostas por mês | Nível |
|---|---:|---|
| Free | 30 | Spark — rápido e eficiente |
| Pro | 300 | Pulse — raciocínio mais apurado |
| Team | 1.000 | Surge — análise mais profunda |

Estes são os números atuais. A equipe Native Update define a cota de cada plano e pode alterá-la. Os valores exibidos no seu painel são sempre os vigentes.

Um rascunho ou resposta roda como tarefa em fila e aparece na [página de tarefas](./jobs.md) durante a execução.
