---
slug: native-update-4-2-0
title: Native Update 4.2.0
description: "Notas da versão Native Update 4.2.0: a consulta de atualizações informa uma suspensão por cobrança, com uma mensagem que o aplicativo pode mostrar."
date: 2026-10-26
mdx:
  format: md
---

Native Update 4.2.0 foi publicado no npm em 26 de outubro de 2026. As versões de correção, até a 4.2.4, estão abaixo. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

## [4.2.4] - 2026-11-19

Correções nativas de Android, identificadas e comprovadas em um telefone físico. Como alteram código nativo, os apps precisam de uma nova build (pela loja ou instalação lateral); um pacote OTA não pode levá-las.

### Corrigido

- **OTA no Android não iniciava com `configure({ config })` simples sem `maxBundleSize`.** Campos opcionais eram lidos por getters de `org.json` que lançavam erro quando faltava uma chave; a configuração falhava e OTA ficava desativado. Todos os campos opcionais agora são lidos com segurança para valores nulos (ISSUE-14).
- **Falha na verificação aparecia como “sem atualização”.** A verificação nativa agora registra o motivo da falha e `checkForUpdate()` rejeita com `NETWORK_ERROR`, como na web.
- **`applyUpdate()` não encontrava o pacote baixado no Android.** `list()` retornava os pacotes como string; voltou a retornar um array, permitindo aplicar o pacote sem baixá-lo duas vezes (ISSUE-15).
- **O `configure()` do próprio pacote aplicado era recusado por bloqueio.** Repetir uma configuração idêntica agora funciona; alterá-la continua recusado até `reset()` (ISSUE-16).
- **O pacote aplicado se perdia a cada inicialização a frio.** Seu caminho agora é armazenado onde o Capacitor pode restaurá-lo; um pacote registrado para um binário nativo anterior é aposentado após uma atualização pela loja (ISSUE-17).
- **Pacotes antigos permaneciam no dispositivo para sempre.** Após uma abertura saudável, ficam apenas o pacote ativo, o alvo de reversão e um download preparado mais recente. `delete({ keepVersions })` nunca remove o pacote ativo nem o de reversão (ISSUE-18).
- **Resultados de avaliação no app agora incluem os nomes tipados** `displayed` e `canRequest` no Android e iOS; `shown` e `allowed` permanecem por mais uma versão secundária (ISSUE-11).

## [4.2.3] - 2026-11-16

### Alterado

- A CLI de publicação usa `commander` 15. Comandos e opções não mudaram.
- Os pacotes foram recompilados com Rollup 4.68 em Node 26.13.1 LTS, com dependências nas versões estáveis mais recentes. Sem mudanças na API; o pacote e sua CLI ainda exigem Node 24.16 ou mais recente.

## [4.2.2] - 2026-11-04

### Corrigido

- **“Capacitor plugin "App" already registered” em todos os apps.** As builds incluíam `@capacitor/app` (e `@capacitor/device`) no próprio bundle, registrando o plugin uma segunda vez ao lado da cópia do app. Agora todos os pacotes `@capacitor/*` são externos, e `@capacitor/app` e `@capacitor/device` são dependências pares opcionais. Sem mudança na API.

### Alterado

- `ora` 10 na CLI (exige Node 22, abaixo do mínimo já exigido por este pacote). Dependências nas versões estáveis mais recentes.

## [4.2.1] - 2026-10-30

### Corrigido

- **Builds de lançamento Android com R8.** O plugin agora entrega suas regras R8 a todo app que o usa (`consumerProguardFiles`), dispensando regras próprias em uma build com `minifyEnabled true`. Antes, um app sem Google Play services no classpath parava com `Missing class com.google.android.gms.common.annotation.NoNullnessRewrite` (referência da biblioteca de avaliações do Play Core). Remova qualquer `-dontwarn` acrescentado pelo app para isso. Sem mudança na API.

## [4.2.0] - 2026-10-26

### Adicionado

- **Suspensão de cobrança na verificação de atualização.** `checkForUpdate()` e `getLatest()` agora retornam `held: true`, a `version`/`latestVersion` suspensa e um `heldMessage` quando o serviço hospedado tem uma versão mais recente, mas pausou a entrega porque a conta do desenvolvedor ultrapassou os limites do plano por mais tempo que o período de tolerância. `available` continua `false`, portanto nada é baixado; o app pode mostrar `heldMessage` aos usuários. Funciona na web, Android e iOS. Servidores que não enviam esse campo não são afetados.
