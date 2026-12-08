---
sidebar_position: 2
title: Planos, limites e entrega de atualizações
description: O que acontece no serviço hospedado Native Update quando uma conta excede o limite de aplicativos ou usuários ativos mensais, como a entrega é suspensa após sete dias e o que as pessoas que usam seu aplicativo veem.
keywords: [planos native-update, limite de usuários ativos mensais, atualização ota suspensa, conta acima do limite]
last_update:
  date: 2026-10-26
  author: Equipe Native Update
---

# Planos, limites e entrega de atualizações

O serviço hospedado Native Update tem três planos. O Free inclui todos os recursos, 30 aplicativos e 5.000 usuários ativos mensais; Pro e Team aumentam os limites. Preços e limites atuais estão na [página de preços](https://nativeupdate.aoneahsan.com/pricing). Um usuário ativo mensal é um dispositivo distinto que consultou atualizações durante o mês do calendário.

Esta página trata apenas do serviço hospedado. Um servidor operado por você não envia essas respostas.

## Quando a conta passa do limite

Uma vez por dia, o serviço compara cada conta aos limites de aplicativos e usuários ativos mensais do seu plano.

**Desde o primeiro dia acima do limite:**

- Novos envios, promoções de versões e ampliações de lançamentos graduais são recusados com HTTP `402` e código `PLAN_LIMIT`. Você ainda pode restringir ou pausar um lançamento gradual.
- Dispositivos continuam recebendo a versão atual e qualquer lançamento gradual já em andamento.
- Você recebe um e-mail, e a página de cobrança mostra a data em que a entrega será suspensa.

**Após sete dias acima do limite:** a entrega de atualizações é suspensa. O dispositivo fica sabendo que existe uma atualização, mas não recebe o pacote até você mudar de plano ou voltar a ficar dentro do limite. O aplicativo continua usando o pacote já instalado. A entrega recomeça na próxima consulta depois que a conta voltar aos limites do plano.

Quando um plano pago termina, a conta volta ao Free. Nada é apagado. Se ela exceder os limites do Free, as mesmas etapas se aplicam.

## O que as pessoas que usam seu aplicativo veem

Desde o plugin 4.2.0, `checkForUpdate()` e `getLatest()` informam a suspensão para que você possa explicar por que uma atualização prometida ainda não chegou:

```ts
const result = await NativeUpdate.checkForUpdate();

if (result.held) {
  // Existe uma versão mais recente (result.latestVersion), mas a entrega está suspensa na conta do desenvolvedor.
  showBanner(result.heldMessage);
}
```

`available` permanece `false` enquanto a atualização está suspensa, então nada é baixado. Versões anteriores do plugin interpretam a mesma resposta como "sem atualização". O formato da resposta está no [contrato da API](./api-contract.md).
