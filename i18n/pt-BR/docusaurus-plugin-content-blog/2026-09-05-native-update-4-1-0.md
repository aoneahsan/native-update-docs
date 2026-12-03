---
slug: native-update-4-1-0
title: Native Update 4.1.0
description: "Notas da versão Native Update 4.1.0: pacotes assinados localmente podem ser enviados com sua assinatura, e deploy detecta o arquivo .sig ao lado."
tags: [release]
date: 2026-09-05
mdx:
  format: md
---

Native Update 4.1.0 foi publicado no npm em 5 de setembro de 2026. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

## [4.1.0] - 2026-09-05

### Correção

- **Agora é possível enviar um pacote assinado localmente (ISSUE-08).** O campo `builds.signature` existia, o modelo o expunha e `/v1/updates/check` já o devolvia. Porém, a validação do envio não aceitava assinatura, e nenhum dos dois caminhos de armazenamento gravava uma recebida. Assim, `native-update bundle sign` criava um `.sig` separado que não chegava ao servidor; todos os pacotes ficavam com `signature: null`, e um aplicativo com `requireSignature: true` recusava o download **no dispositivo**, como se nenhuma atualização tivesse chegado. `POST /apps/{app}/builds` agora aceita `signature` opcional no painel e na API pública, grava o valor e o entrega na consulta de atualização.

### Adições

- `native-update deploy --signature <file>` e **detecção automática do `.sig` ao lado** criado por `bundle sign`. O fluxo documentado de assinatura local funciona do início ao fim sem exigir outra opção.
- `bundle sign` grava `bundleSha256` no `.sig`, e `deploy` **recusa** uma assinatura cujo checksum não corresponda ao pacote enviado. O servidor não consegue detectar essa diferença porque não possui a chave pública correspondente; sem essa proteção, um `.sig` antigo poderia publicar uma versão recusada por todos os dispositivos.

### Observações

- Uma assinatura fornecida por quem envia o pacote **prevalece sobre a assinatura no servidor** e não é substituída silenciosamente. Assinar com a chave do servidor o pacote de um cliente produziria uma versão recusada no dispositivo, embora as verificações do servidor parecessem corretas.
- O servidor deliberadamente **não** verifica a assinatura fornecida pelo cliente, pois não possui a chave pública. A verificação ocorre no dispositivo, usando a chave incluída no binário, e recusa o pacote em caso de falha.
