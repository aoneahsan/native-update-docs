---
sidebar_position: 4
title: Background Update — Événements
description: "Événements signalés à la fin d’une vérification planifiée ou lors de l’affichage ou de l’utilisation d’une notification de mise à jour."
keywords: [backgroundUpdateProgress, backgroundUpdateNotification, événements Native Update]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Background Update — Événements

Les workers natifs en arrière-plan vérifient la disponibilité. Ils ne téléchargent, ne préparent et n’appliquent aucun bundle Live Update. Ces événements signalent ce que le code natif a observé ; un écouteur JavaScript n’existe que pendant l’exécution de la WebView et du pont de l’application. Un worker peut fonctionner lorsque l’application est fermée : **ne faites pas d’un écouteur d’événements votre seule trace d’un résultat en arrière-plan**. Vérifiez de nouveau à l’ouverture.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  BackgroundUpdateProgressEvent,
  BackgroundUpdateNotificationEvent,
} from 'native-update';
```

## `backgroundUpdateProgress`

Le type admet les états `checking`, `downloading` et `installing`, mais les workers Android et iOS actuels n’émettent qu’un état final `completed` ou `failed`. Ils envoient alors `percent: 100` ; ce n’est pas la progression d’un téléchargement.

```typescript
interface BackgroundUpdateProgressEvent {
  type: BackgroundUpdateType;
  status: 'checking' | 'downloading' | 'installing' | 'completed' | 'failed';
  percent?: number;
  error?: UpdateError;
}
```

Abonnez-vous pendant l’exécution de l’application si vous avez besoin de diagnostics :

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateProgress',
  ({ type, status }: BackgroundUpdateProgressEvent) => {
    if (status === 'failed') {
      showBackgroundCheckFailure(type);
    }
  },
);

// Supprimez l’écouteur lorsque le composant propriétaire est détruit.
await handle.remove();
```

Le worker peut s’exécuter sans WebView montée. Un écouteur enregistré lors d’un lancement précédent ne revient pas dans une application fermée. Pour un résultat immédiat au premier plan, utilisez `checkForUpdate()` ; pour le travail planifié, utilisez la notification native et consultez l’état à la reprise.

## `backgroundUpdateNotification`

Le gestionnaire natif émet `shown` lorsqu’il publie une notification de mise à jour disponible. Une action sur celle-ci peut émettre `tapped` ou `dismissed` si le pont de l’application est actif. Cet événement ne signifie pas qu’un bundle a été téléchargé.

```typescript
interface BackgroundUpdateNotificationEvent {
  type: BackgroundUpdateType;
  updateAvailable: boolean;
  version?: string;
  action?: 'shown' | 'tapped' | 'dismissed';
}
```

```typescript
const handle = await NativeUpdate.addListener(
  'backgroundUpdateNotification',
  ({ action, updateAvailable }: BackgroundUpdateNotificationEvent) => {
    if (action === 'tapped' && updateAvailable) {
      openUpdateScreen();
    }
  },
);
```

Sur cet écran, vérifiez à nouveau la disponibilité et lancez votre parcours explicite de téléchargement et d’application au premier plan. `applyUpdate()` exige un bundle téléchargé et choisi ; l’appeler après une vérification en arrière-plan sans bundle ne constitue pas une installation valide. L’OS peut livrer la notification sans envoyer d’événement à une WebView fermée : traitez donc aussi le démarrage et la reprise indépendamment de cet écouteur.

<div className="nu-author-card">
Les formes des événements sont définies dans <code>src/definitions.ts</code> ; le comportement natif a été vérifié dans les workers Android et iOS le <strong>2 décembre 2026</strong>.
</div>
