---
sidebar_position: 5
title: Live Update — événements
description: "Référence des événements downloadProgress et updateStateChanged de l’API Live Update de native-update, avec leurs données et la gestion des écouteurs."
keywords: [événements native-update, downloadProgress, updateStateChanged, native-update addListener]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — événements

Deux événements accompagnent le cycle de vie de Live Update. Abonnez-vous avec `addListener()` ; l’objet retourné possède une méthode `remove()` à appeler lorsque l’écouteur n’est plus utile, généralement au démontage du composant ou à la fermeture de l’application.

```typescript
import { NativeUpdate } from 'native-update';
import type {
  DownloadProgressEvent,
  UpdateStateChangedEvent,
  PluginListenerHandle,
} from 'native-update';
```

---

## `downloadProgress`

Émis pendant le téléchargement d’un bundle. La plateforme détermine la fréquence et le nombre d’événements ; mettez à jour votre indicateur à partir des valeurs reçues sans supposer un intervalle fixe.

### Données

```typescript
interface DownloadProgressEvent {
  percent: number;          // 0–100
  bytesDownloaded: number;  // octets reçus jusqu’ici
  totalBytes: number;       // taille totale du bundle en octets
  bundleId: string;         // bundle en cours de téléchargement
}
```

| Champ | Type | Description |
|---|---|---|
| `percent` | `number` | `bytesDownloaded / totalBytes * 100`. |
| `bytesDownloaded` | `number` | Nombre d’octets déjà reçus. |
| `totalBytes` | `number` | Taille totale du bundle, renseignée à la réception des en-têtes de réponse. |
| `bundleId` | `string` | Identifiant stable du bundle téléchargé, utile si plusieurs téléchargements sont en cours. |

### Déclenchement

- À chaque point de progression pendant `download()` ou `downloadUpdate()`.
- Une valeur de progression, même 100 %, ne prouve pas que le bundle est vérifié et prêt. Attendez la résolution de l’appel de téléchargement et contrôlez l’état du bundle avant de l’appliquer.

### Exemple

```typescript
const handle: PluginListenerHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId, bytesDownloaded, totalBytes }: DownloadProgressEvent) => {
    setDownloadPercent(percent);
    setDownloadBundleId(bundleId);
    if (percent === 100) {
      console.log(`[native-update] ${bundleId} download complete (${totalBytes} B)`);
    }
  },
);

// Plus tard, lors du nettoyage :
await handle.remove();
```

---

## `updateStateChanged`

Émis chaque fois que le [`BundleStatus`](./enums.md#bundlestatus) d’un bundle change. C’est le signal le plus utile pour savoir si le nouveau bundle est devenu actif.

### Données

```typescript
interface UpdateStateChangedEvent {
  status: BundleStatus;  // PENDING | DOWNLOADING | READY | ACTIVE | FAILED
  bundleId: string;
  version: string;
}
```

| Champ | Type | Description |
|---|---|---|
| `status` | [`BundleStatus`](./enums.md#bundlestatus) | Nouvel état. |
| `bundleId` | `string` | Identifiant du bundle. |
| `version` | `string` | Version sémantique du bundle dont l’état a changé. |

### Exemple de suite d’états

```
PENDING → DOWNLOADING → READY → ACTIVE (exemple d’un parcours réussi ; les erreurs, les annulations et les différences entre plateformes peuvent modifier la suite observée)
```

Un échec de vérification ou l’annulation d’un téléchargement produit une transition unique vers `FAILED`.

### Déclenchement

| Transition | Cause |
|---|---|
| `→ PENDING` | Le serveur a renvoyé une nouvelle version ; le téléchargement n’a pas commencé. |
| `→ DOWNLOADING` | Le téléchargement a démarré avec `download()` ou `downloadUpdate()`. |
| `→ READY` | Le bundle a été téléchargé **et** vérifié. |
| `→ ACTIVE` | `applyUpdate()` a été appelé ou un bundle préparé avec `set()` est devenu actif au démarrage choisi. |
| `→ FAILED` | La vérification a échoué, le téléchargement a été annulé ou une restauration automatique s’est déclenchée faute de `notifyAppReady()` au démarrage précédent. |

### Exemple — inviter au redémarrage

```typescript
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }: UpdateStateChangedEvent) => {
    if (status === 'READY') {
      showSnackbar(`Update ${version} is ready — restart to apply.`);
    }
    if (status === 'FAILED') {
      reportToSentry(new Error(`Bundle ${version} failed`));
    }
  },
);
```

---

## Nettoyage

L’objet retourné par `addListener()` possède `remove()`. Appelez cette méthode dès que l’écouteur n’est plus nécessaire :

```typescript
await handle.remove();
```

Pour supprimer tous les écouteurs, par exemple à la déconnexion ou pendant des tests :

```typescript
await NativeUpdate.removeAllListeners();
```

Cette méthode retire tous les écouteurs créés par `addListener()`, pour tous les types d’événements du plugin.

---

## Erreurs fréquentes

- **Oublier `remove()` au démontage d’un composant React.** Chaque enregistrement ajoute un abonnement. Retirez-le dans la fonction de nettoyage de `useEffect`.
- **Modifier l’état après le démontage.** Vérifiez que le composant est encore monté ou utilisez une référence.
- **S’abonner après le lancement du téléchargement.** Enregistrez les écouteurs avant `download()` ou `downloadUpdate()` pour ne pas manquer le premier événement.

---

<div className="nu-author-card">
Référence des événements vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
