---
sidebar_position: 6
title: Gérer les erreurs de mise à jour
description: "Traitez les échecs de mise à jour sans appliquer de bundle non vérifié ni bloquer le démarrage normal de l’application."
keywords: [Native Update gestion erreurs, échec signature OTA, résilience Capacitor OTA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Gérer les erreurs de mise à jour

Une vérification des mises à jour peut échouer sans rendre inutilisable l’application installée. Lors d’un démarrage ordinaire, considérez l’OTA comme un parcours facultatif : laissez tourner le bundle actuel, affichez un message utile si la personne a demandé une vérification et conservez assez de détails pour enquêter.

## Refuser les bundles non fiables

Lorsque la vérification des signatures est configurée, le SDK contrôle l’intégrité et la signature du bundle téléchargé avant son application. Une somme de vérification incorrecte ou une signature qui ne correspond pas à la clé publique fournie à l’initialisation doit arrêter la mise à jour. Ne désactivez pas le contrôle de signature pour faire passer une version. Corrigez l’archive signée, la clé configurée ou la sélection du serveur, puis réessayez sur un canal de test.

L’URL du serveur de mises à jour doit utiliser HTTPS. Le serveur local d’inspection de la CLI n’implémente pas le contrat v5 des appareils et ne remplace pas un serveur de test.

## Traiter chaque étape asynchrone

La méthode native `sync()` vérifie la disponibilité ; elle ne télécharge, ne prépare et n’applique aucun bundle. Un parcours complet au premier plan vérifie la version, la télécharge, applique le bundle choisi, puis appelle `notifyAppReady()` après le rendu de la nouvelle application. Gérez les échecs à chaque étape. Si la vérification échoue, l’application actuelle doit rester accessible. Si le téléchargement ou la signature échoue, le bundle actuel doit rester actif. Contrôlez la version réellement installée avant d’annoncer une réussite.

```typescript
import { NativeUpdate } from 'native-update';

try {
  const result = await NativeUpdate.checkForUpdate();
  if (result.available) {
    showAvailableUpdate(result);
  }
} catch (error) {
  reportUpdateFailure(error);
  // Continuez d’afficher l’application installée.
}
```

`reportUpdateFailure` et `showAvailableUpdate` représentent les fonctions d’interface et de suivi de votre application. Évitez d’afficher publiquement des détails d’erreur pouvant contenir des URL ou des identifiants. Utilisez les codes documentés lorsqu’une méthode en fournit, mais les rejets du pont natif et les erreurs web n’ont pas nécessairement la même forme. Vérifiez qu’une erreur possède bien une propriété `code` avant de l’utiliser.

## Vérifications en arrière-plan à cadence variable

Android WorkManager et iOS BGTaskScheduler décident quand exécuter les vérifications planifiées. Les workers natifs actuels vérifient la disponibilité et peuvent afficher une notification ; ils ne téléchargent ni n’installent le bundle. Une application fermée peut ne plus posséder de pont JavaScript actif : un écouteur d’événements JS ne constitue pas une trace durable du résultat. Revérifiez au démarrage ou à la reprise si vous avez besoin d’une réponse actuelle.

## Confirmer le bundle exécuté

Appelez `notifyAppReady()` uniquement après que l’application a réussi à s’afficher avec le nouveau bundle. En cas d’échec du démarrage, le mécanisme natif de retour arrière peut rétablir un bundle précédemment vérifié. Testez ce comportement avec un binaire et un canal de test avant de vous y fier en production. Une vérification de signature réussie par la CLI ne prouve ni l’installation sur appareil ni le retour arrière.

## Voir aussi

- [Méthodes Live Update](/reference/sdk/live-update/methods)
- [Codes d’erreur de sécurité](/reference/sdk/security/error-codes)
- [Tester les bundles avant publication](/how-to/test-bundles-locally)

## Maintenance

L’[équipe Native Update](/about) maintient cette page.
