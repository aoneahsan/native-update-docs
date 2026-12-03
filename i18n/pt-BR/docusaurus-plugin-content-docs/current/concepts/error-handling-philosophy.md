---
sidebar_position: 6
title: Como tratar erros de atualização
description: Lide com falhas de atualização sem aplicar pacotes não verificados nem impedir que o aplicativo abra normalmente.
keywords: [native-update tratamento de erros, falha de assinatura ota, resiliência ota capacitor]
last_update:
  date: 2026-12-02
  author: Equipe Native Update
---

# Como tratar erros de atualização

Uma consulta de atualização pode falhar sem tornar o aplicativo instalado inutilizável. Trate o OTA como um caminho opcional durante a abertura normal: mantenha o pacote atual em execução, mostre uma mensagem útil se a pessoa pediu a consulta e registre detalhes suficientes para investigar.

## Recuse pacotes não confiáveis

O SDK verifica a integridade e a assinatura do pacote baixado antes de aplicá-lo quando a exigência de assinatura está configurada. Se o checksum não corresponder ou a assinatura não puder ser verificada com a chave pública fornecida na inicialização, interrompa essa atualização. Não desative a exigência de assinatura para fazer uma versão passar. Corrija o pacote assinado, a chave configurada ou a escolha do servidor e tente novamente em um canal de teste.

A URL do servidor de atualizações deve usar HTTPS. Um servidor local de inspeção da CLI não implementa o contrato de atualização para dispositivos da versão 5 e não substitui um backend de teste.

## Trate cada etapa assíncrona

O `sync()` nativo só verifica a disponibilidade: ele não baixa, prepara ou aplica o pacote. Um fluxo completo em primeiro plano consulta, baixa e aplica o pacote escolhido; depois, chama `notifyAppReady()` quando o novo aplicativo termina de renderizar. Trate falhas em cada etapa. Uma falha na consulta deve deixar o aplicativo atual disponível. Falhas no download ou na assinatura devem manter o pacote atual ativo. Confirme a versão realmente instalada antes de informar sucesso.

```typescript
import { NativeUpdate } from 'native-update';

try {
  const result = await NativeUpdate.checkForUpdate();
  if (result.available) {
    showAvailableUpdate(result);
  }
} catch (error) {
  reportUpdateFailure(error);
  // Continue showing the installed app.
}
```

`reportUpdateFailure` e `showAvailableUpdate` representam funções de interface e registro do seu aplicativo. Não mostre detalhes de erro em uma interface pública se eles puderem conter URLs ou identificadores. Use os códigos de erro documentados quando o método os fornecer; rejeições nativas e erros web não têm necessariamente o mesmo formato. Verifique antes de supor que toda falha contém a propriedade `code`.

## Verificações em segundo plano são oportunistas

Android WorkManager e iOS BGTaskScheduler decidem quando executar as verificações agendadas. Os workers nativos atuais verificam a disponibilidade e podem mostrar uma notificação de atualização; eles não baixam nem instalam pacotes. Um aplicativo fechado pode não ter a ponte JavaScript ativa, então não dependa de um listener JS para receber um resultado durável. Consulte novamente ao abrir ou retomar o aplicativo quando precisar de uma resposta atual.

## Confirme o pacote em execução

Chame `notifyAppReady()` somente depois que o aplicativo renderizar corretamente a partir de um pacote recém-aplicado. Se ele não conseguir iniciar, o mecanismo nativo de reversão pode voltar a um pacote verificado anterior. Teste esse comportamento com um binário e canal de teste antes de depender dele em produção. Uma verificação bem-sucedida da assinatura pela CLI, sozinha, não comprova a instalação nem a reversão no dispositivo.

## Leia também

- [Métodos do Live Update](/reference/sdk/live-update/methods)
- [Códigos de erro de segurança](/reference/sdk/security/error-codes)
- [Teste os pacotes antes do lançamento](/how-to/test-bundles-locally)

## Manutenção

A [equipe Native Update](/about) mantém esta página.
