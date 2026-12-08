---
sidebar_position: 1
title: Live Update — présentation
description: "L’API Live Update livre des bundles JavaScript aux applications Capacitor installées. Commencez ici avant les références des méthodes, types, événements et réglages."
keywords: [Native Update live update, API OTA Capacitor, synchronisation, bundle OTA]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Live Update — présentation

**L’API Live Update de `native-update` livre des bundles web aux applications Capacitor installées, sans reconstruire le binaire pour chaque changement compatible.** C’est l’un des quatre ensembles fonctionnels du plugin, avec App Update, App Review et Background Updates. Il comprend les méthodes de vérification, de téléchargement, d’application et de retour à une version précédente.

Pour les signatures et paramètres complets, consultez les [méthodes](./methods.md), les [types](./types.md), les [énumérations](./enums.md), les [événements](./events.md) et la [configuration](./config.md).

## Quand utiliser Live Update ?

| Besoin | Adapté ? | Précision |
|---|---|---|
| Diffuser un correctif JavaScript, CSS ou de ressource web | Oui | Le binaire existant peut charger un bundle compatible. |
| Appliquer une version urgente après téléchargement | Oui | Appelez `applyUpdate()` quand le rechargement est attendu. |
| Tester un parcours sur un canal distinct | Oui | Utilisez `production`, `staging`, `beta` et `setChannel()`. |
| Livrer d’abord à un pourcentage d’appareils | Oui | Le serveur décide de l’éligibilité selon le déploiement progressif. |
| Demander une mise à jour du binaire du store | Non | Utilisez App Update. |
| Remplacer du code Kotlin ou Swift compilé | Non | Une nouvelle version binaire est nécessaire. |
| Installer une version depuis le réseau alors que l’appareil est hors ligne | Non | Le téléchargement exige une connexion. |

## Modèle des états

```mermaid
stateDiagram-v2
    [*] --> Active: bundle du binaire
    Active --> Downloading: downloadUpdate() après vérification
    Downloading --> Ready: somme et signature vérifiées
    Downloading --> Failed: erreur réseau ou de vérification
    Ready --> Active: applyUpdate() ou prochain démarrage
    Active --> Active: notifyAppReady() confirme le bundle
    Active --> [*]: reset() revient au bundle d’origine
```

Un bundle local passe par des états décrits dans les [énumérations](./enums.md#bundlestatus). Les méthodes lisent cet état, l’avancent ou rétablissent un bundle précédent.

## Parcours d’une version

1. **L’application démarre** sur le bundle intégré au binaire ou sur le dernier bundle OTA actif.
2. **Votre code appelle `checkForUpdate()`**, souvent au lancement ou à la reprise. Le plugin demande la dernière version admissible du canal. Sur Android et iOS, `sync()` vérifie aussi, sans installer.
3. **Votre code appelle `downloadUpdate()`** si une version existe. Quand un patch delta est disponible, le plugin peut l’utiliser ; sinon il télécharge le ZIP complet. Il vérifie SHA-256 et, lorsque la signature est obligatoire, RSA-SHA256 avant de placer le bundle à l’état `READY`.
4. **Votre code appelle `applyUpdate()`** lorsque l’application peut être rechargée. Pour attendre le prochain démarrage à froid, utilisez `set({ ...bundle, applyOn: 'next-start' })` après le téléchargement.
5. **Votre code appelle `notifyAppReady()`** après le premier rendu sain. Deux démarrages à froid sans confirmation peuvent provoquer un retour au bundle précédent au démarrage suivant.
6. **`reset()`** ramène l’appareil au bundle livré avec le binaire du store.

## Groupes de méthodes

| Groupe | Méthodes | Rôle |
|---|---|---|
| Vérifier | `sync`, `getLatest`, `checkForUpdate` | Interroger le serveur et décider si une action est nécessaire. |
| Télécharger | `download`, `downloadUpdate`, `cancelDownload`, `cancelAllDownloads`, `isDownloading`, `getActiveDownloadCount` | Récupérer les octets et gérer les transferts en cours. |
| Appliquer et revenir | `set`, `reload`, `applyUpdate`, `reset`, `notifyAppReady` | Charger, confirmer ou rétablir un bundle. |
| Inspecter | `current`, `list` | Lire les bundles présents sur l’appareil. |
| Configurer | `setChannel`, `setUpdateUrl` | Changer de canal ; `setUpdateUrl` est obsolète et n’a plus d’effet. |
| Entretenir | `delete`, `validateUpdate` | Supprimer les anciens bundles ou revérifier un bundle. |

## Conditions de production

1. **Un bundle signé.** Activez `requireSignature: true` et fournissez `publicKey` dans la [configuration](./config.md). Réservez les bundles non signés au développement explicite.
2. **`notifyAppReady()` après le premier rendu utile.** Sans cet appel, des démarrages non confirmés peuvent déclencher le retour automatique.
3. **HTTPS pour `serverUrl`.** Une URL HTTP est refusée en production ; la configuration réseau du système compte aussi.

## Coût

Le package npm peut être utilisé dans vos applications sous la [licence Native Update](/about). Côté serveur, vous pouvez choisir le [service hébergé](https://nativeupdate.aoneahsan.com), dont les offres figurent sur la page des tarifs, ou un [serveur personnel](/backend/api-contract) implémentant le contrat HTTP. Le SDK n’envoie pas de télémétrie à un tiers.

## Questions fréquentes

### Quelle taille peut avoir un bundle ?

La valeur initiale de `maxBundleSize` est 100 Mo ; celle de `maxUncompressedBundleSize`, 500 Mo. Modifiez-les dans la [configuration](./config.md) et tenez compte du réseau des appareils visés.

### Puis-je livrer du code natif ?

Non. Le plugin change les ressources web : JavaScript, HTML, CSS, polices, images et autres fichiers du build web. Du code Kotlin ou Swift compilé demande un nouveau binaire du store.

### Quand le SDK revient-il en arrière ?

Deux démarrages à froid sur un nouveau bundle sans `notifyAppReady()` signalent un échec ; le démarrage suivant rétablit une version saine. Arrêter le déploiement sur le serveur bloque seulement les nouvelles livraisons. Les appareils déjà touchés demandent un retour local ou une version corrigée.

### Les patches delta sont-ils pris en charge ?

Oui. La version 5 peut télécharger un patch `NUDELTA/1` quand le serveur en possède un pour le bundle courant. Le client vérifie les sommes de la source et du patch, les bornes des opérations, la taille cible, la somme finale puis la signature normale du bundle. En cas d’échec, il revient automatiquement au ZIP signé complet. `enableDeltaUpdates: false` force le téléchargement complet.

### Quels canaux existent par défaut ?

Le SDK n’impose aucune liste. `production`, `staging`, `beta` et `dev` sont des noms courants. Vérifiez les canaux autorisés par votre serveur et votre application.

### Puis-je utiliser un émulateur ?

Pour les essais, réglez `allowEmulator: true` dans la [configuration](./config.md). La valeur initiale est `false`.

<div className="nu-author-card">
Référence de l’équipe Native Update. Les types sont définis dans <code>src/definitions.ts</code>. Une divergence ? <a href="https://nativeupdate.aoneahsan.com/contact">Écrivez-nous</a>.
</div>
