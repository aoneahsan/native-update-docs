---
sidebar_position: 3
title: App Review — Configuration
description: "Référence des champs AppReviewConfig : délais entre demandes d’avis, déclencheurs, mode débogage et URL de secours web."
keywords: [AppReviewConfig, configuration avis native-update, minimumDaysSinceInstall, customTriggers, webReviewUrl]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# App Review — Configuration

`AppReviewConfig` règle les limites propres au plugin, en plus de celles de la plateforme. Fournissez cette configuration sous `appReview` lors de `NativeUpdate.initialize()`.

```typescript
import type { AppReviewConfig } from 'native-update';
```

---

## Type complet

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

## Champs

### `minimumDaysSinceInstall`

| | |
|---|---|
| Type | `number`, en jours |
| Obligatoire | non |
| Défaut | `7` |

Délai minimal entre la première installation et la première demande d’avis. La valeur par défaut de sept jours est un choix du plugin, pas une obligation imposée par Apple. Une application utilisée brièvement peut choisir moins, tandis qu’une application dont l’usage s’installe dans la durée peut attendre davantage.

```typescript
minimumDaysSinceInstall: 14   // attendre deux semaines
```

---

### `minimumDaysSinceLastPrompt`

| | |
|---|---|
| Type | `number`, en jours |
| Obligatoire | non |
| Défaut | `90` |

Délai minimal entre deux demandes émises par le plugin. Le défaut est de 90 jours. La limite indépendante d’Apple peut toujours empêcher l’affichage de la fenêtre.

---

### `minimumLaunchCount`

| | |
|---|---|
| Type | `number` |
| Obligatoire | non |
| Défaut | `3` |

Nombre minimal de démarrages de l’application avant qu’une demande puisse être envoyée. Une personne qui n’a ouvert l’application qu’une fois n’est pas invitée.

---

### `customTriggers`

| | |
|---|---|
| Type | `string[]` |
| Obligatoire | non |
| Défaut | `[]` |

Le type de configuration accepte des noms de déclencheur, mais le contrôle natif actuel ne les enregistre ni ne les impose. Appelez `requestReview()` après un parcours terminé et neutre pour toutes les personnes admissibles, sans filtrer selon leur note ou leur opinion. Par exemple :

```typescript
customTriggers: ['completed_workflow']
```

Votre application peut enregistrer ces événements dans son propre système de statistiques ou de stockage :

```typescript
// Le plugin ne suit pas ces déclencheurs lui-même.
```

`customTriggers` seul ne fait pas attendre ces événements à [`canRequestReview()`](./methods.md#canrequestreview) dans l’implémentation native actuelle.

---

### `debugMode`

| | |
|---|---|
| Type | `boolean` |
| Obligatoire | non |
| Défaut | `false` |

Avec `true`, toutes les limites propres au plugin sont contournées. Les limites de la plateforme restent en vigueur : Apple contrôle l’affichage des fenêtres d’avis et Google applique aussi son quota interne.

Activez ce mode uniquement pour un build de développement :

```typescript
debugMode: import.meta.env.DEV
```

---

### `webReviewUrl`

| | |
|---|---|
| Type | `string` |
| Obligatoire | recommandé pour couvrir plusieurs plateformes |
| Défaut | — |

URL de secours lorsque la demande native n’est pas disponible, par exemple sur le web ou sur un appareil Android sans GMS. Si [`requestReview()`](./methods.md#requestreview) ne peut pas ouvrir la fenêtre native, le plugin ouvre cette URL dans un nouvel onglet ou dans Safari View Controller.

Utilisez un lien direct vers la page d’avis du store :

```typescript
webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review'
// ou, sur Android :
webReviewUrl: 'https://play.google.com/store/apps/details?id=com.yourcompany.yourapp&showAllReviews=true'
```

---

## Configuration conseillée en production

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 7,
  minimumDaysSinceLastPrompt: 120,           // plus prudent que le défaut
  minimumLaunchCount: 5,
  // Appeler après une tâche terminée, neutre pour chaque personne admissible.
  debugMode: false,
  webReviewUrl: 'https://apps.apple.com/app/id1234567890?action=write-review',
};
```

## Configuration conseillée en développement

```typescript
const appReview: AppReviewConfig = {
  minimumDaysSinceInstall: 0,
  minimumDaysSinceLastPrompt: 0,
  minimumLaunchCount: 0,
  debugMode: true,                           // ignore les limites du plugin
};
```

:::warning iOS garde le contrôle de l’affichage
`debugMode: true` ne contourne que les limites **du plugin**. La plateforme décide toujours d’afficher ou non sa fenêtre d’avis, y compris en développement et dans les builds TestFlight. Un appel réussi ne prouve pas que la fenêtre est apparue.
:::

---

<div className="nu-author-card">
Configuration vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
