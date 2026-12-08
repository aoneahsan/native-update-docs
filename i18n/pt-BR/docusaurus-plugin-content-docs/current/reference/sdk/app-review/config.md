---
sidebar_position: 3
title: App Review — Configuração
description: Referência campo a campo de AppReviewConfig, com opções de limite de solicitações, gatilhos próprios, modo de depuração e URL web alternativa.
keywords: [AppReviewConfig, configuração de avaliação native-update, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Configuração

`AppReviewConfig` controla os limites do plugin além dos limites impostos pela plataforma. Passe-o em `appReview` ao chamar `NativeUpdate.initialize()`.

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## Tipo completo

```typescript
interface AppReviewConfig {
  minimumDaysSinceInstall?: number;
  minimumDaysSinceLastPrompt?: number;
  minimumLaunchCount?: number;
  customTriggers?: string[];
  debugMode?: boolean;
  webReviewUrl?: string;
}
```

---

## Referência dos campos

### `minimumDaysSinceInstall`

| | |
|---|---|
| Tipo | `number` (dias) |
| Obrigatório | não |
| Padrão | `7` |

Intervalo mínimo entre a primeira instalação e a primeira solicitação de avaliação feita pelo plugin. O padrão é sete dias. Escolha outro valor conforme o uso do seu app; a loja ainda decide se a folha aparece.

```typescript
minimumDaysSinceInstall: 14   // wait two weeks
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| Tipo | `number` (dias) |
| Obrigatório | não |
| Padrão | `90` |

Intervalo mínimo entre duas solicitações feitas pelo plugin. O padrão é 90 dias. Isso não garante que o limite separado da Apple permita mostrar a folha.

---

### `minimumLaunchCount`

| | |
|---|---|
| Tipo | `number` |
| Obrigatório | não |
| Padrão | `3` |

Número mínimo de aberturas do app antes de solicitar uma avaliação. Evita convidar quem instalou o app e não voltou a usá-lo.

---

### `customTriggers`

| | |
|---|---|
| Tipo | `string[]` |
| Obrigatório | não |
| Padrão | `[]` |

O tipo de configuração aceita nomes de gatilhos, mas a implementação nativa atual não os registra nem aplica. Chame `requestReview()` após a conclusão de um fluxo neutro para todos os usuários elegíveis, sem filtrar pela nota ou opinião. Por exemplo:

```typescript
customTriggers: ['completed_workflow']
```

Depois, seu código emite cada gatilho no momento adequado:

```typescript
// The plugin does not record these triggers itself; store them in your
// app's own analytics or storage layer.
```

Na implementação nativa atual, `customTriggers` sozinho não faz [`canRequestReview()`](./methods.md#canrequestreview) esperar esses eventos.

---

### `debugMode`

| | |
|---|---|
| Tipo | `boolean` |
| Obrigatório | não |
| Padrão | `false` |

Quando `true`, ignora todos os limites do plugin. As cotas da plataforma (três solicitações em 365 dias na Apple e a cota não divulgada do Google) continuam valendo; `debugMode` não as contorna.

Use `true` apenas em builds de desenvolvimento:

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| Tipo | `string` |
| Obrigatório | recomendado para cobrir todas as plataformas |
| Padrão | — |

URL alternativa para plataformas ou situações sem convite nativo (app web, Huawei sem GMS, iOS com jailbreak e sem StoreKit, dispositivos em modo quiosque). Quando [`requestReview()`](./methods.md#requestreview) não pode mostrar a folha, o plugin abre essa URL em uma nova aba ou no Safari View Controller.

Use o link direto para a tela de avaliação na loja:

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// or for Android:
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## Configuração recomendada para produção

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // a bit more conservative than the default
  minimumLaunchCount: 5,
  // Call after a neutral completed task for each eligible user.
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## Configuração recomendada para desenvolvimento

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // skip every plugin-side throttle
};
```

:::warning O iOS controla a folha de avaliação
`debugMode: true` ignora somente os limites do **plugin**. Builds de desenvolvimento podem mostrar a folha para testes; solicitações no TestFlight não têm efeito. Em produção, a plataforma decide se a folha aparece. Uma solicitação bem-sucedida não comprova que ela foi exibida.
:::

---

<div className="nu-author-card">
Referência da configuração conferida em <code>src/definitions.ts</code>, no repositório do plugin, em <strong>2026-05-10</strong>. Documentação da equipe Native Update.
</div>
