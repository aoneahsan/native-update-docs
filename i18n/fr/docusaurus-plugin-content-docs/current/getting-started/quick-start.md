---
sidebar_position: 2
title: Démarrage rapide
description: "Publiez votre première mise à jour OTA avec native-update en cinq minutes : installation, configuration, téléchargement et suivi de la progression."
keywords: [démarrage rapide native-update, démarrage OTA Capacitor, première mise à jour OTA, tutoriel mise à jour Capacitor]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Démarrage rapide

Ce guide relie le SDK au service hébergé ou à un autre backend HTTPS qui respecte le contrat actuel de mise à jour. À la fin, votre application Capacitor saura chercher une mise à jour, télécharger un bundle, vérifier sa signature et l’appliquer.

:::info Prérequis
Vous avez suivi le guide d’[installation](./installation.md). Votre projet Capacitor 9 fonctionne sur au moins un appareil ou simulateur.
:::

## Ce que nous allons mettre en place

```mermaid
sequenceDiagram
    participant App as Application Capacitor
    participant SDK as SDK native-update
    participant Server as Serveur de mises à jour
    Note over App,SDK: Démarrage de l’application
    App->>SDK: initialize(config)
    SDK->>Server: GET /v1/updates/check
    Server-->>SDK: { version, url, checksum, signature }
    SDK->>Server: GET <bundle url>
    Server-->>SDK: bundle.zip
    SDK->>SDK: vérifie somme + signature
    SDK->>App: émet 'updateStateChanged'
    App->>SDK: applyUpdate(bundleId)
    App->>SDK: notifyAppReady() après démarrage du nouveau bundle
```

## Étape 1 — Configurer le plugin (`~30 s`)

Ajoutez ceci au fichier d’entrée de votre application (`src/main.ts`, `src/main.tsx`, `App.vue` ou l’endroit où vous la démarrez) :

```typescript title="src/main.ts"
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

async function bootUpdates() {
  await NativeUpdate.initialize({
    appId: '550e8400-e29b-41d4-a716-446655440000', // app_id fourni par le backend
    serverUrl: 'https://updates.yourdomain.com', // origine du serveur de mises à jour
    apiKey: '<votre clé API d’application>',     // depuis le tableau de bord
    channel: 'production',                       // ou 'beta', 'staging'
    autoUpdate: false,                           // nous décidons quand l’appliquer
    publicKey: '<votre clé publique RSA PEM>',
    requireSignature: true,
    checksumAlgorithm: ChecksumAlgorithm.SHA256,
    enableLogging: true,
  });
}

void bootUpdates();
```

Appelez `initialize()` une seule fois au démarrage. La configuration est ensuite verrouillée ; appelez `reset()` avant une nouvelle initialisation avec d’autres valeurs.

:::tip Vous n’avez pas encore de serveur ?
Pour le [service hébergé Native Update](https://nativeupdate.aoneahsan.com), réglez `serverUrl` sur `https://nativeupdatebe.aoneahsan.com/api`. Le SDK ajoute `/v1/updates/check`. Pour un backend auto-hébergé, utilisez son URL d’API HTTPS. `setUpdateUrl()` est obsolète et n’a volontairement aucun effet : choisissez le serveur lors de l’initialisation.
:::

## Étape 2 — Confirmer que le démarrage a réussi (`~30 s`)

Après le premier affichage utile de l’application (route résolue, écran de démarrage fermé, etc.), indiquez au SDK que le bundle actuel fonctionne. Sans cette confirmation, plusieurs démarrages à froid échoués peuvent déclencher un retour automatique à la version précédente.

```typescript title="src/App.tsx (ou votre composant racine)"
import { useEffect } from 'react';
import { NativeUpdate } from 'native-update';

useEffect(() => {
  NativeUpdate.notifyAppReady().catch(console.error);
}, []);
```

## Étape 3 — Chercher, télécharger et suivre (`~1 min`)

```typescript title="src/main.ts (suite)"
async function installAvailableUpdate() {
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  // Sur Android, sync() ne fait que vérifier la disponibilité.
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}

// Suivre le téléchargement pour alimenter une barre de progression
const progressHandle = await NativeUpdate.addListener(
  'downloadProgress',
  ({ percent, bundleId }) => {
    console.log(`[native-update] ${bundleId} → ${percent.toFixed(1)}%`);
  },
);

// Détecter l’activation du nouveau bundle
const stateHandle = await NativeUpdate.addListener(
  'updateStateChanged',
  ({ status, version }) => {
    console.log('[native-update] state', status, version);
  },
);

void installAvailableUpdate();

// Retirer les écouteurs à la fermeture de l’application
// progressHandle.remove();
// stateHandle.remove();
```

## Étape 4 — Appliquer la mise à jour (`~30 s`)

Choisissez le moment d’application selon le parcours de votre application :

| Stratégie | Quand le nouveau bundle prend effet | Cas conseillé |
|---|---|---|
| **Appliquer maintenant** (`NativeUpdate.applyUpdate(bundle.bundleId)`) | L’application bascule immédiatement sur le bundle vérifié. | Un moment où l’utilisateur n’a aucun travail non enregistré. |
| **Préparer pour le prochain démarrage** (`NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`) | Le bundle vérifié se charge au prochain démarrage à froid. | Une tâche à terminer sans rechargement. |

L’exemple de l’étape 3 applique la mise à jour immédiatement. Pour la préparer, remplacez l’appel à `applyUpdate()` par `set({ ...bundle, applyOn: 'next-start' })`. Appelez `notifyAppReady()` après le démarrage du nouveau bundle.

## Étape 5 — Construire et publier un bundle (`~3 min`)

Cette étape suppose que vous avez déjà compilé votre application web (`dist/`, `build/`, `www/`, etc.). Avant la commande hébergée `deploy`, créez un jeton d’accès de gestion dans le tableau de bord et fournissez-le comme `NATIVE_UPDATE_TOKEN` dans votre shell ou dans le gestionnaire de secrets de la CI. Il est distinct de la clé API d’application utilisée par les appareils.

```bash
# 1. Générer une paire de clés de signature une seule fois — garder la clé privée HORS de Git
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app

# 2. Créer un bundle à partir de la version web compilée, puis le signer
npx native-update bundle create ./dist --version 1.0.1 --channel production

npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem

# 3. Vérifier localement la copie signée
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem

# 4. Publier via le service hébergé
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel production --wait
```

La [référence CLI](/reference/cli/overview) présente toutes les commandes.

## Vérifier le résultat

1. Augmentez la `version` du bundle à l’étape 5 (par exemple de `1.0.0` à `1.0.1`).
2. Relancez l’application.
3. Exécutez `installAvailableUpdate()` et observez les messages de progression de l’étape 3.
4. Quand `notifyAppReady()` s’exécute sur le nouveau bundle, la nouvelle version est conservée.

Si cela ne fonctionne pas, consultez les **[erreurs courantes](#common-errors)** avant d’ouvrir un ticket.

---

## Erreurs courantes {#common-errors}

| Code d’erreur | Signification | Solution |
|---|---|---|
| `NETWORK_ERROR` | Impossible de joindre `serverUrl`. | Vérifiez que l’appareil ou le simulateur peut joindre `serverUrl` (App Transport Security sur iOS bloque HTTP simple). |
| `VERIFICATION_ERROR` | La somme de contrôle ne correspond pas. | Le bundle a été modifié après sa signature. Signez-le à nouveau et retéléversez-le. |
| `SIGNATURE_ERROR` | La clé publique ne valide pas la signature. | Vérifiez que la clé publique de `initialize()` correspond à la clé privée utilisée par `bundle sign`. |
| `QUOTA_EXCEEDED` | Le cache local est plein. | Appelez `NativeUpdate.delete()` pour supprimer d’anciens bundles. |
| `PERMISSION_DENIED` | Impossible d’écrire dans les fichiers de l’application. | Le plugin Capacitor `@capacitor/filesystem` est nécessaire à l’exécution ; il est fourni comme dépendance principale de Capacitor. |

La [référence des codes d’erreur](/reference/sdk/security/error-codes) recense chaque code et les classes d’exception associées.

---

## Ce qui fonctionne maintenant

Votre application :

- cherche une mise à jour quand `installAvailableUpdate()` s’exécute ;
- télécharge dans le parcours au premier plan montré ci-dessus sans bloquer l’interface ;
- vérifie les bundles par cryptographie avant de les appliquer ;
- revient automatiquement à la version précédente si un bundle échoue avant l’appel à `notifyAppReady()` ;
- émet des événements que vous pouvez relier à une interface « Redémarrer pour appliquer la mise à jour ».

Ce guide n’aborde pas encore :

- **La gestion des canaux** — `production`, `staging`, `beta` et vos propres canaux ([guide](/how-to/manage-channels)).
- **Les vérifications en arrière-plan** — vérifications de disponibilité planifiées par le système d’exploitation lorsque l’application est fermée ; les tâches actuelles ne téléchargent ni n’installent de bundle ([référence](/reference/sdk/background-update/overview)).
- **Les invitations à mettre à jour depuis le store** — orientation vers l’App Store ou le Play Store ([référence](/reference/sdk/app-update/overview)).
- **Les demandes d’avis dans l’application** — affichage de la fenêtre d’évaluation native au moment approprié ([référence](/reference/sdk/app-review/overview)).
- **Le backend de production** — service hébergé ou serveur que vous exploitez ([présentation du backend](/backend/overview)).

Pour voir l’ensemble fonctionner, lancez les [projets d’exemple](https://github.com/aoneahsan/native-update-examples) : une application Capacitor et le serveur Express qui lui fournit ses mises à jour.

---

<div className="nu-author-card">
Développé et entretenu par l’équipe Native Update. Une question ? <a href="https://nativeupdate.aoneahsan.com/contact">Contactez-nous</a>.
</div>
