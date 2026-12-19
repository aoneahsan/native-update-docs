---
slug: native-update-4-3-0
title: Native Update 4.3.0
description: "Notas da versão Native Update 4.3.0: cada consulta de atualizações informa o seu SDK e a versão dele, e o servidor só oferece pacotes que esse SDK consegue executar."
date: 2026-11-19
mdx:
  format: md
---

Native Update 4.3.0 foi publicado no npm em 19 de novembro de 2026. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

## [4.3.0] - 2026-11-19

O protocolo de atualização passa a identificar qual SDK fez a solicitação. É a base para os SDKs nativos de Android, Flutter e React Native que compartilham esta licença e backend (`docs/protocol/CLIENT-PROTOCOL.md`).

### Adicionado

- **Toda verificação de atualização envia `X-Client-Sdk: capacitor` e `X-Sdk-Version`** (web, Android e iOS). O servidor os usa para oferecer somente builds que o plugin pode executar.
- **`payloadType` na resposta de verificação** (campo do servidor; apps Capacitor recebem apenas `web_bundle`).
- **CLI `deploy --payload-type <web_bundle|assets>`** (padrão `web_bundle`) e o campo correspondente `payload_type` no envio pela API de gerenciamento (OpenAPI 1.2.0).

### Servidor

- Builds têm um `payload_type`. Uma build `assets` nunca é oferecida a clientes Capacitor ou React Native; um pacote web nunca é oferecido aos SDKs nativos de Android, Flutter ou iOS (`PAYLOAD_NOT_SUPPORTED`). Um cliente anterior à introdução do cabeçalho é tratado como Capacitor, mantendo a entrega de pacotes web aos apps existentes.
- O registro do dispositivo guarda o SDK que fez a comunicação e sua versão.
