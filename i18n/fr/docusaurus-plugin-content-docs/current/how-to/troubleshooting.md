---
sidebar_position: 7
title: Résoudre les problèmes de mise à jour
description: "Diagnostiquez les échecs courants de native-update : version non détectée, téléchargement ou installation refusé, retour arrière après crash et décalage du tableau de bord."
keywords: [dépannage native-update, OTA Capacitor ne fonctionne pas, mise à jour introuvable, échec téléchargement, retour arrière]
last_update:
  date: 2026-07-14
  author: Native Update team
---

# Résoudre les problèmes de mise à jour

Vérifiez les points dans cet ordre : une différence de canal ou d’identifiant d’application explique souvent une mise à jour introuvable.

## Mise à jour non détectée

1. **Le canal doit correspondre au téléversement.** L’appareil ne consulte qu’un canal ; le build doit y être actif.

   ```typescript
   await NativeUpdate.setChannel('production'); // canal du build dans le tableau de bord
   const result = await NativeUpdate.sync();
   console.log(result.status); // natif : 'UP_TO_DATE' | 'UPDATE_AVAILABLE' | 'ERROR'
   ```

2. **L’identifiant d’application et la clé API doivent appartenir à la même application du tableau de bord.** Une clé d’une autre application ne donne aucune mise à jour ou provoque `401`.
3. **La version du nouveau bundle doit dépasser** celle annoncée par l’appareil. Une version identique ou inférieure n’est pas proposée.
4. **Pourcentage de déploiement :** hors du groupe sélectionné, l’appareil peut recevoir `UP_TO_DATE`. Augmentez le pourcentage dans le tableau de bord pour l’inclure.
5. **Inspectez la requête HTTP.** Le SDK appelle `GET {serverUrl}/v1/updates/check?channel=…` avec les en-têtes `X-API-Key`, `X-Device-ID`, `X-Current-Version` et `X-Platform` :

   ```bash
   curl -H "X-API-Key: nu_app_…" -H "X-Device-ID: test" \
        -H "X-Current-Version: 1.0.0" -H "X-Platform: android" \
        "https://nativeupdatebe.aoneahsan.com/api/v1/updates/check?channel=production"
   ```

   Une réponse `{"available": false}` signifie que le backend n’a rien de plus récent pour cette requête. Vérifiez d’abord le build publié.

## Téléchargement échoué

1. **Suivez les événements de progression et d’état :**

   ```typescript
   const progress = await NativeUpdate.addListener('downloadProgress', (p) => {
     console.log(`${p.percent}% of ${p.totalBytes} bytes (${p.bundleId})`);
   });
   const state = await NativeUpdate.addListener('updateStateChanged', (e) => {
     console.log('bundle state:', e.status, e.version);
   });
   ```

2. **Une somme de contrôle incorrecte interrompt volontairement l’installation.** Recréez et retéléversez le bundle, plutôt que de réessayer le même fichier.
3. **HTTPS est exigé en production.** Une URL de téléchargement en HTTP est rejetée.
4. **Réseau instable :** réessayez le téléchargement avec des délais croissants, sans relancer sans cesse la vérification du serveur :

   ```typescript
   async function downloadWithRetry(retries = 3) {
     for (let i = 0; i < retries; i++) {
       try {
         return await NativeUpdate.downloadUpdate();
       } catch (error) {
         if (i === retries - 1) throw error;
         await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
       }
     }
   }
   ```

## Installation refusée ou échouée

1. **Validez le bundle explicitement** pour diagnostiquer la signature ou la somme :

   ```typescript
   const validation = await NativeUpdate.validateUpdate({
     bundlePath: bundle.path,
     checksum: expectedChecksum,
     signature: expectedSignature, // si la signature est obligatoire
   });
   console.log(validation.isValid, validation.details);
   ```

2. **Signature :** la clé publique de `liveUpdate.publicKey` doit correspondre à la clé privée ayant signé le bundle. Pour une rotation, consultez [Changer les clés de signature](/how-to/rotate-signing-keys).
3. **Seuil `minNativeVersion` :** le backend refuse un bundle qui exige un binaire natif plus récent. Publiez d’abord la version du store.

## Crash après une mise à jour et retour arrière

1. **Appelez `notifyAppReady()` après chaque démarrage réussi.** Sans confirmation, le plugin considère le nouveau bundle comme défectueux et peut revenir à la version précédente :

   ```typescript
   import { NativeUpdate } from 'native-update';
   // Après le premier affichage stable de l’application :
   await NativeUpdate.notifyAppReady();
   ```

2. **Récupération manuelle :** `await NativeUpdate.reset()` efface les bundles téléchargés et l’état d’initialisation ; sur appareil natif, cela ramène au bundle fourni avec le binaire. Réinitialisez ensuite le plugin avant toute nouvelle vérification. Pour réutiliser un bundle déjà téléchargé, inspectez `NativeUpdate.list()` et appliquez le bon bundle **sans** appeler `reset()` d’abord.
3. Pour la procédure automatique, serveur et par appareil, voir [Annuler un bundle défectueux](/how-to/roll-back-bundle).

## Contrôles dans le tableau de bord

- **Build bloqué sur « Processing » :** le téléversement n’a pas terminé sa préparation. Retéléversez-le s’il ne devient jamais actif.
- **Build absent sur l’appareil :** vérifiez dans l’ordre le canal, l’identifiant d’application, l’état actif et le pourcentage de déploiement.
- **Connexion impossible :** le tableau de bord utilise Google. Effacez les cookies de son domaine ou essayez une fenêtre privée.

## Journalisation de développement

Activez les journaux détaillés lors de l’initialisation :

```typescript
await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_…',
  publicKey: '<votre clé publique PEM>',
  requireSignature: true,
  enableLogging: true, // journaux détaillés en développement
});
```

Examinez ensuite l’état avec les méthodes prévues :

```typescript
console.log('active bundle:', await NativeUpdate.current());
console.log('downloaded bundles:', await NativeUpdate.list());
console.log('latest on server:', await NativeUpdate.getLatest());
console.log('security info:', await NativeUpdate.getSecurityInfo());
```

## Notes par plateforme

- **Demandes d’avis iOS :** Apple limite l’affichage. Testez `requestReview()` sur un appareil ; `result.shown` ou son alias `displayed` indique que l’appel s’est terminé, pas que la fenêtre est apparue.
- **Mises à jour intégrées Play sur Android :** `getAppUpdateInfo()`, `performImmediateUpdate()` et les méthodes associées nécessitent une installation depuis Play sur un appareil équipé de Play Services.
- **Vérifications iOS en arrière-plan :** activez Background App Refresh et la capacité **Background Modes → Background fetch** dans Xcode, puis déclarez l’identifiant autorisé dans `BGTaskSchedulerPermittedIdentifiers`. Le plugin planifie une `BGAppRefreshTask` avec `BGTaskScheduler` ; elle vérifie la disponibilité, sans télécharger ni installer lorsque l’application est fermée.

## Besoin d’aide ?

Rassemblez la version du plugin, la plateforme et sa version système, l’état renvoyé par `sync()` et les éventuels événements `updateStateChanged`, puis contactez-nous depuis la [page de contact](https://nativeupdate.aoneahsan.com/contact).
