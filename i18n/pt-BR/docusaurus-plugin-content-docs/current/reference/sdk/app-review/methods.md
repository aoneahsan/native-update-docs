---
sidebar_position: 2
title: App Review — Métodos
description: Referência dos métodos requestReview e canRequestReview da API App Review do native-update, com assinaturas, tipos de retorno e um exemplo completo de uso.
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, métodos de avaliação de app native-update]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Métodos

Dois métodos e dois tipos de retorno. As assinaturas vêm de `src/definitions.ts`.

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

Verificação preliminar leve. Informa se os próprios limites do plugin ([configuração](./config.md)) permitem solicitar uma avaliação agora. Não pergunta à plataforma se a folha realmente aparecerá.

**Retorna** [`CanRequestReviewResult`](#canrequestreviewresult).

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

Quando `canRequest` é `false`, `reason` identifica o limite não atendido:
- `'minimumDaysSinceInstall'`: pouco tempo desde a primeira instalação.
- `'minimumDaysSinceLastPrompt'`: pouco tempo desde o convite anterior.
- `'minimumLaunchCount'`: poucas aberturas do app.
- `'platformNotSupported'`: a plataforma não pode mostrar um convite nativo (por exemplo, web no computador).

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

Solicita a folha nativa de avaliação. Chama `SKStoreReviewController.requestReview` no iOS e `ReviewManager.launchReviewFlow` no Android. A plataforma decide se o usuário verá a folha; nenhuma das APIs informa isso.

**Retorna** [`ReviewResult`](#reviewresult). Em plataformas nativas, `shown` indica que a chamada à plataforma terminou; `displayed` é um alias de compatibilidade. Nenhum campo comprova que a folha apareceu.

**Lança** `REVIEW_NOT_SUPPORTED` quando Play Services falta no Android ou StoreKit não está disponível no iOS; `CONDITIONS_NOT_MET` quando o limite do plugin bloqueia a solicitação (os mesmos motivos de `canRequestReview()` retornar `false`).

```typescript
try {
  const result = await NativeUpdate.requestReview();
  if (result.shown ?? result.displayed) {
    console.log('[review] platform request completed (display not guaranteed)');
  } else {
    console.log('[review] declined to show:', result.reason);
  }
} catch (e) {
  // Falls through to the web fallback URL (config.webReviewUrl)
  console.error('[review] failed', e);
}
```

### Momento recomendado para chamar

Após um marco neutro válido para todos os usuários elegíveis, como concluir uma tarefa:

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// After a completed task, regardless of the user's rating or sentiment:
void maybeAskForReview().catch(() => {}); // review never blocks the task UI
```

Não espere por essa chamada dentro de um fluxo crítico. Trate os erros para que uma solicitação de avaliação com falha não bloqueie a tarefa concluída.

---

## Tipos de retorno

### `ReviewResult` {#reviewresult}

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `displayed` | `boolean` | sim | Melhor estimativa: `true` quando a chamada à plataforma terminou sem erro. **Não** confirma que o usuário viu a folha; Apple e Google não fornecem essa informação. |
| `shown` | `boolean` | nativo | Campo nativo com a mesma estimativa; prefira-o quando existir. |
| `error` | `string` | não | Erro legível se a chamada à plataforma falhar. |
| `reason` | `string` | não | Se `displayed: false`, explica por quê. Usa os mesmos valores de [`CanRequestReviewResult.reason`](#canrequestreviewresult). |

### `CanRequestReviewResult` {#canrequestreviewresult}

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `canRequest` | `boolean` | sim | `true` se todos os limites do plugin permitirem `requestReview()` agora. |
| `allowed` | `boolean` | nativo | Campo nativo para a mesma condição; prefira-o quando existir. |
| `reason` | `string` | não | Quando `canRequest: false`, identifica o limite não atendido. |

---

## Erros comuns

| Código | Quando ocorre | O que fazer |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Play Services ausente (Huawei, F-Droid, Android sem GMS), iOS sem StoreKit ou web sem `webReviewUrl` | Abra `webReviewUrl` no navegador como alternativa. |
| `CONDITIONS_NOT_MET` | Um limite do plugin bloqueou a chamada | Ignore silenciosamente e respeite o limite. |
| `QUOTA_EXCEEDED` | Algumas plataformas informam que sua cota interna acabou | Ignore silenciosamente; a cota será renovada. |

A lista completa está na [referência de códigos de erro](../security/error-codes.md).

---

<div className="nu-author-card">
Referência dos métodos conferida em <code>src/definitions.ts</code>, no repositório do plugin, em <strong>2026-05-10</strong>. Documentação da equipe Native Update.
</div>
