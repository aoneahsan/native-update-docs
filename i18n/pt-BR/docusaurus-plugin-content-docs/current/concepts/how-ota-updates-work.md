---
sidebar_position: 1
title: Como funcionam as atualizações OTA
description: Acompanhe o ciclo de uma atualização OTA no native-update, da publicação até a exibição do novo pacote. Abrange criação, entrega, sincronização, verificação, aplicação atômica e reversão.
keywords: [como funcionam atualizações ota, funcionamento interno ota capacitor, ciclo native-update, troca atômica de pacote, explicação atualização pelo ar]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Como funcionam as atualizações OTA

Uma atualização OTA substitui os recursos web incluídos em um app Capacitor — HTML, CSS, JavaScript, fontes e imagens — sem passar pela App Store ou Play Store. A estrutura nativa permanece; somente a camada JavaScript muda. Esta página explica como o `native-update` faz isso de ponta a ponta, para que você possa entender os casos extremos e as falhas sem procurar no código-fonte do SDK.

O ciclo é fácil de resumir e difícil de implementar bem: empacotar, assinar, enviar, entregar, baixar, verificar, preparar, trocar de forma atômica na próxima abertura, observar falhas e reverter quando necessário. Cada etapa representa uma decisão técnica concreta.

## Os cinco componentes

As atualizações OTA envolvem cinco componentes, mais do que se costuma esperar:

O primeiro é a **CLI**, executada na máquina de build ou no CI. Ela recebe uma pasta web compilada (`./dist`, `./www` ou outra) e produz dois artefatos: um ZIP determinístico e um arquivo de assinatura separado. O SDK em execução não participa da criação do ZIP; essa tarefa acontece durante a build.

O segundo é seu **backend** — o serviço hospedado do Native Update ou um servidor próprio que siga o contrato. Ele recebe o pacote e uma assinatura opcional do cliente, armazena os bytes e expõe um endpoint de metadados que escolhe um pacote ativo para o dispositivo. A resposta do serviço hospedado fornece uma URL assinada do backend, de curta duração, para download. Essa rota transmite um objeto público subjacente do FilesHub; a URL direta dele pode ser lida se for divulgada.

O terceiro é o **SDK no dispositivo**, executado dentro da WebView do app. Ele consulta o backend, baixa e verifica os pacotes, prepara-os no disco, troca o pacote ativo na próxima abertura e informa o resultado ao backend.

O quarto é o **sistema operacional** do dispositivo, com seu sistema de arquivos e ciclo de vida. iOS e Android decidem quando o app é suspenso, quando as tarefas em segundo plano rodam e quando a WebView recebe o novo pacote. O SDK pode solicitar um comportamento; o sistema operacional decide o que acontece.

O quinto é o **usuário**, que fecha e reabre o app em momentos imprevisíveis e cuja conexão pode variar de excelente a um Wi-Fi de hotel com portal cativo. Todas as decisões de design do `native-update` levam isso em conta.

## O ciclo, passo a passo

Uma versão OTA passa por onze etapas. Cada uma é pequena por si só e pode falhar de uma forma que vale conhecer.

**Etapa 1 — Empacotar.** Seu CI executa `yarn build` para produzir uma pasta web estática e, depois, `npx native-update bundle create ./dist`. A CLI percorre a pasta, recusa erros evidentes (uma pasta com `node_modules`, `.git` ou `.env*` quase certamente é a raiz do projeto, não a saída da build) e produz um ZIP determinístico e um arquivo JSON de metadados com versão, canal, checksum SHA-256, tamanho, data e qualquer metadado livre passado por `--metadata`.

**Etapa 2 — Assinar.** `npx native-update bundle sign --key ./keys/private.pem` lê os bytes do ZIP, calcula uma assinatura RSA-SHA256 e grava um arquivo `.sig` separado com a assinatura em base64 e o campo `algorithm`. A chave privada nunca sai do CI; a chave pública correspondente foi incorporada ao binário do app quando ele foi lançado na loja.

**Etapa 3 — Enviar.** O CI envia o ZIP e sua assinatura. O backend hospedado registra uma assinatura fornecida pelo cliente sem conferi-la com a chave pública incorporada ao app; essa verificação é feita pelo dispositivo. Se nenhuma assinatura for fornecida e houver uma chave de assinatura gerenciada pelo servidor, o backend também pode assinar o pacote. Ele armazena os bytes no FilesHub e registra versão, canal, checksum, assinatura e estado de distribuição em um registro de build.

**Etapa 4 — Solicitar verificação.** Um dispositivo abre seu app. O código de atualização chama `NativeUpdate.checkForUpdate()`; `sync()` é uma chamada de conveniência que apenas verifica atualizações no Android e não instala nada. O SDK envia `GET /api/v1/updates/check` com cabeçalhos que identificam a chave de API, o hash do dispositivo, a versão do pacote instalado, a plataforma e a versão nativa do app. O canal vai na string de consulta.

**Etapa 5 — Decisão do servidor.** O backend busca a build ativa mais recente do canal solicitado, verifica a compatibilidade da plataforma, a elegibilidade na distribuição e a versão nativa mínima e responde. Se nada for mais recente, responde `{available: false}`. Caso contrário, retorna a versão, o ID do pacote, o checksum, a assinatura, o tamanho e uma URL assinada do backend para download, normalmente válida por 30 minutos. O objeto subjacente no FilesHub é público; a validade limitada da rota não o torna privado.

**Etapa 6 — Baixar.** Depois de uma verificação positiva, o código chama `NativeUpdate.downloadUpdate()`. O SDK segue a URL assinada do backend, que transmite o ZIP para o armazenamento local do app, e emite eventos de progresso. A consulta assinada da URL a vincula à build, ao app e ao checksum; alterar esses valores faz a verificação da rota falhar. Considere conexões interrompidas e repita o download em um ponto adequado do fluxo do app.

**Etapa 7 — Verificar integridade.** Após o download, o SDK calcula o SHA-256 do ZIP local e o compara ao checksum informado pelo servidor. Uma diferença — corrupção no transporte, troca por um intermediário ou alteração dos bytes no servidor — faz o pacote ser rejeitado e o arquivo parcial ser removido.

**Etapa 8 — Verificar assinatura.** Quando assinaturas obrigatórias estão configuradas, o SDK usa a chave pública confiável fornecida pelo app para verificar a assinatura RSA-SHA256 dos bytes baixados. Se os bytes ou o par de chaves não corresponderem, o pacote é rejeitado. Nunca busque a chave confiável na mesma resposta de metadados não confiável que descreve o pacote.

**Etapa 9 — Preparar.** O SDK descompacta o ZIP verificado em uma pasta nova dentro dos dados do app (`<sandbox>/native-update/bundles/<version>/`). O app em execução ainda usa o pacote atual. Seu código escolhe quando aplicar o novo.

**Etapa 10 — Aplicar.** `NativeUpdate.applyUpdate(bundle.bundleId)` troca para o pacote verificado e recarrega o app imediatamente. Se isso interromper um trabalho em andamento, use `NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`; o pacote novo será carregado na próxima inicialização a frio. A troca é atômica: cada abertura lê o pacote novo ou o antigo, nunca uma mistura dos dois.

**Etapa 11 — Confirmar ou reverter.** Depois que o novo pacote inicia, o código do app chama `NativeUpdate.notifyAppReady()`. Isso informa ao SDK que o pacote funciona. Para um pacote preparado com `applyOn: 'next-start'`, duas inicializações a frio sem essa chamada fazem o SDK voltar ao pacote verificado anterior na abertura seguinte. Chame-a apenas depois que a parte do app necessária a uma inicialização saudável estiver pronta.

Esse é o caminho normal, com o desvio de recuperação de falhas. O SDK também trata distribuição percentual, mudanças de canal, agendamento de tarefas em segundo plano e downloads interrompidos. O sistema operacional ainda controla quando o trabalho em segundo plano é executado.

## Por que não usar uma solução mais simples?

Quem está começando com OTA poderia perguntar: “Por que onze etapas? Não seria mais fácil baixar um novo `bundle.js` e usar `eval()`?” Três restrições tornam essa solução inviável.

A primeira é a **integridade**. Sem verificar o checksum e uma assinatura obrigatória, uma CDN comprometida, um intermediário de rede ou um operador hostil de armazenamento poderia trocar o pacote. O código OTA é executado com as permissões do app no dispositivo do usuário. Uma chave de assinatura confiável impede que a invasão apenas do armazenamento seja suficiente para falsificar um pacote aceito; a chave privada e o binário do app que contém a chave pública confiável também precisam ser protegidos.

A segunda é a **atomicidade**. Se os arquivos fossem substituídos um por um, o app poderia abrir no momento errado e carregar três arquivos do pacote novo e dois do antigo, causando erros de incompatibilidade. A preparação seguida da troca garante que cada abertura use um pacote inteiramente consistente. O custo é manter duas cópias por alguns segundos durante a troca — alguns megabytes extras.

A terceira é a **reversibilidade**. Se o novo pacote falhar, o dispositivo precisa se recuperar sozinho: não existe um canal síncrono para o dispositivo informar ao backend “o pacote funcionou?”. `notifyAppReady` é a confirmação local do SDK. Se o pacote falhar antes dessa chamada em duas inicializações a frio consecutivas, o SDK presume que ele está quebrado e reverte na abertura seguinte. Não há temporizador; uma abertura lenta nunca é confundida com uma falha, e um pacote quebrado dura no máximo duas aberturas antes da reversão.

O modelo de onze etapas é a forma mais simples de atender às três restrições. Ignore qualquer uma delas e você terá um sistema que parece funcionar no desenvolvimento, mas falha de maneira difícil de perceber na produção.

## O que isso oferece além de publicar uma nova build web?

Publicar HTML e JavaScript novos em uma CDN já permite que navegadores busquem o código na próxima visita. Por que usar OTA?

Há três motivos, em ordem de importância.

Apps Capacitor normalmente incluem os recursos web dentro do app nativo. Sem um mecanismo OTA, alterá-los exige publicar outro binário na loja. Uma versão OTA pode entregar recursos web compatíveis a um binário existente depois que o app verifica atualizações; o prazo de entrega depende da conexão e das configurações de distribuição.

As políticas das lojas continuam valendo. Atualizar os recursos web dentro de uma WebView existente não garante a aprovação da App Store ou Play Store. Consulte as regras atuais da loja para as funcionalidades do app e não use OTA para adicionar capacidades nativas que exigem uma nova versão binária.

OTA também permite preparar a atualização antes da aplicação: o pacote já está armazenado quando o usuário abre o app, sem esperar uma ida à rede nessa abertura. Uma abordagem carregada da CDN não faz isso sem service workers e IndexedDB, o que recria boa parte da estrutura OTA.

## Próximos passos

Esta página apresenta o modelo conceitual. Para se aprofundar:

- [Integridade e assinatura dos pacotes](./bundle-integrity-and-signing.md) — o que as camadas SHA-256 e RSA-SHA256 protegem.
- [Comparação das estratégias de atualização](./update-strategies-compared.md) — imediata, em segundo plano e manual.
- [Arquitetura](./architecture.md) — diagramas que mostram como os cinco componentes se conectam.
- [Modelo de segurança](./security-model.md) — o modelo de ameaças e seu escopo.
- [Filosofia de tratamento de erros](./error-handling-philosophy.md) — por que o SDK tolera falhas de análise de uso, mas rejeita assinaturas inválidas.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
