---
sidebar_position: 2
title: App Review — Méthodes
description: "Référence des deux méthodes App Review de native-update, requestReview et canRequestReview ; signatures, types de retour et exemple d’utilisation."
keywords: [requestReview, canRequestReview, ReviewResult, CanRequestReviewResult, méthodes avis native-update]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Méthodes

Deux méthodes et deux types de retour. Les signatures proviennent de `src/definitions.ts`.

```typescript
import { NativeUpdate } from 'native-update';
import type { ReviewResult, CanRequestReviewResult } from 'native-update';
```

---

## `canRequestReview()` {#canrequestreview}

```typescript
canRequestReview(): Promise<CanRequestReviewResult>
```

Vérification préalable légère : indique si les limites propres au plugin ([configuration](./config.md)) autorisent actuellement une demande d’avis. Elle ne demande pas à la plateforme si la fenêtre s’affichera réellement.

**Renvoie** [`CanRequestReviewResult`](#canrequestreviewresult).

```typescript
const { canRequest, reason } = await NativeUpdate.canRequestReview();

if (!canRequest) {
  console.log('[review] gate not met:', reason);
  return;
}
await NativeUpdate.requestReview();
```

Si `canRequest` vaut `false`, `reason` indique quelle condition n’est pas remplie :

- `'minimumDaysSinceInstall'` : installation trop récente ;
- `'minimumDaysSinceLastPrompt'` : dernière demande trop récente ;
- `'minimumLaunchCount'` : trop peu de démarrages de l’application ;
- `'platformNotSupported'` : la plateforme ne peut pas afficher de demande native (par exemple, un navigateur sur ordinateur).

---

## `requestReview()` {#requestreview}

```typescript
requestReview(): Promise<ReviewResult>
```

Demande l’affichage de la fenêtre d’évaluation native. La méthode appelle `SKStoreReviewController.requestReview` sur iOS et `ReviewManager.launchReviewFlow` sur Android. La plateforme décide si la personne voit effectivement la fenêtre ; aucune des deux API ne communique cette information.

**Renvoie** [`ReviewResult`](#reviewresult). Sur les plateformes natives, `shown` indique que l’appel à la plateforme s’est terminé ; `displayed` est un alias de compatibilité. Aucun champ ne confirme que la fenêtre a été visible.

**Peut lancer** `REVIEW_NOT_SUPPORTED` (Play Services absent sur Android, iOS sans StoreKit) ou `CONDITIONS_NOT_MET` (une limite du plugin bloque l’appel, pour les mêmes raisons que `canRequestReview()` renvoie `false`).

```typescript
try {
  const result = await NativeUpdate.requestReview();
  if (result.shown ?? result.displayed) {
    console.log('[review] platform request completed (display not guaranteed)');
  } else {
    console.log('[review] declined to show:', result.reason);
  }
} catch (e) {
  // Utiliser l’URL de secours web (config.webReviewUrl)
  console.error('[review] failed', e);
}
```

### Moment conseillé pour l’appel

Après une étape neutre qui s’applique à toutes les personnes admissibles, comme la fin d’une tâche :

```typescript
async function maybeAskForReview() {
  const availability = await NativeUpdate.canRequestReview();
  if (!(availability.allowed ?? availability.canRequest)) return;
  await NativeUpdate.requestReview();
}

// Après une tâche terminée, quelle que soit la note ou l’opinion de la personne :
void maybeAskForReview().catch(() => {}); // l’avis ne bloque jamais l’interface
```

N’attendez pas la réponse à une demande d’avis au milieu d’un parcours essentiel. Interceptez les erreurs pour qu’un échec ne bloque pas la tâche terminée.

---

## Types de retour

### `ReviewResult` {#reviewresult}

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `displayed` | `boolean` | oui | Indication approximative : `true` quand l’appel à la plateforme se termine sans erreur. **Ne confirme pas** que la personne a vu la fenêtre ; ni Apple ni Google ne fournissent ce signal. |
| `shown` | `boolean` | natif | Champ natif ayant la même signification approximative. Privilégiez-le lorsqu’il est présent. |
| `error` | `string` | non | Message lisible en cas d’échec de l’appel à la plateforme. |
| `reason` | `string` | non | Si `displayed: false`, raison de l’échec ; mêmes valeurs que [`CanRequestReviewResult.reason`](#canrequestreviewresult). |

### `CanRequestReviewResult` {#canrequestreviewresult}

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `canRequest` | `boolean` | oui | `true` si les limites du plugin autorisent actuellement `requestReview()`. |
| `allowed` | `boolean` | natif | Champ natif pour la même vérification ; privilégiez-le lorsqu’il est présent. |
| `reason` | `string` | non | Si `canRequest: false`, condition non remplie. |

---

## Erreurs courantes

| Code | Situation | Action |
|---|---|---|
| `REVIEW_NOT_SUPPORTED` | Play Services absent (Huawei, F-Droid, Android sans GMS), iOS sans StoreKit ou web sans `webReviewUrl` | Ouvrez `webReviewUrl` dans un navigateur. |
| `CONDITIONS_NOT_MET` | Une limite du plugin bloque l’appel. | Ignorez l’échec et respectez la limite. |
| `QUOTA_EXCEEDED` | Certaines plateformes renvoient ce code lorsque leur quota interne est épuisé. | Ignorez l’échec ; le quota finira par se renouveler. |

La [référence des codes d’erreur](../security/error-codes.md) contient la liste complète.

---

<div className="nu-author-card">
Référence vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
