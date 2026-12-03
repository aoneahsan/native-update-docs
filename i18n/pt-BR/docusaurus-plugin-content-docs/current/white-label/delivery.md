---
sidebar_position: 2
title: "O que uma licença white-label entrega"
description: "As duas partes licenciáveis: painel e servidor de atualizações, e o plugin com CLI nos aplicativos dos seus clientes."
keywords: [painel ota white-label, servidor atualização white-label, licença plugin native-update, capacitor ota agências]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# O que uma licença white-label entrega

A licença cobre as partes escolhidas na [página de preços](https://nativeupdate.aoneahsan.com/white-label/pricing). Hoje há duas.

## Painel e servidor de atualizações

A parte hospedada do Native Update, operada com a sua marca:

- **Seus domínios.** Painel e API respondem nos domínios que você escolher, como `releases.your-company.com` e `updates.your-company.com`, ambos com HTTPS.
- **Seu nome e suas cores.** Logotipo, nome do produto e cores no painel, na página de login e nos emails enviados.
- **Contas dos seus clientes.** Eles entram, criam aplicativos, enviam pacotes assinados, controlam a distribuição por porcentagem, acompanham falhas de inicialização e interrompem novas entregas quando necessário. Dispositivos que já instalaram uma versão continuam com ela até receberem uma correção ou fazerem uma reversão local. Aplicativos e versões ficam na sua implantação.
- **Hospedagem e versões.** Hospedamos o servidor, aplicamos as novas versões do Native Update e acompanhamos a operação.

## Plugin e CLI {#plugin-and-cli}

A parte instalada nos aplicativos dos seus clientes:

- Eles instalam o mesmo pacote `native-update` do npm e apontam para o seu servidor:

  ```ts
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000',
    serverUrl: 'https://updates.your-company.com/api',
    apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
    publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
    requireSignature: true,
    channel: 'production',
  });
  ```

- O CLI publica as versões no seu servidor a partir da CI com `--server` ou `NATIVE_UPDATE_SERVER`:

  ```bash
  NATIVE_UPDATE_SERVER=https://updates.your-company.com/api \
  NATIVE_UPDATE_TOKEN=nu_pat_... \
  npx native-update deploy dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  ```

- Continuamos publicando o pacote com o nome atual. A licença não o renomeia nem publica uma cópia.

Atualizações OTA carregam mudanças da camada web; mudanças nativas ainda passam pelas lojas. Isso vale sob qualquer marca.

## Não incluído

- Código-fonte. Ele só acompanha a [compra exclusiva](https://nativeupdate.aoneahsan.com/white-label/buyout).
- Mudanças feitas apenas para você. São [trabalho personalizado](https://nativeupdate.aoneahsan.com/white-label/custom-work), com orçamento separado.
- Custos escolhidos por você, como o domínio ou serviços pagos que adicionar.
