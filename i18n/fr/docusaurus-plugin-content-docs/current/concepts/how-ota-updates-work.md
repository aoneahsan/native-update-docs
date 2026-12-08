---
sidebar_position: 1
title: Fonctionnement des mises à jour OTA
description: "Le parcours d’un bundle web dans native-update, de sa création à son installation : livraison, vérification, chargement et retour après un échec."
keywords: [fonctionnement OTA, Capacitor OTA, cycle Native Update, bundle, retour automatique]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Fonctionnement des mises à jour OTA

Une mise à jour OTA remplace les ressources web livrées dans une application Capacitor : HTML, CSS, JavaScript, polices et images. Le shell natif reste en place. Ce guide suit une version du build à l’appareil pour vous aider à comprendre où elle peut échouer et comment elle est rétablie.

Le parcours tient en quelques verbes : préparer, signer, téléverser, proposer, télécharger, vérifier, installer, puis confirmer ou revenir en arrière. Chacun correspond à une décision technique distincte.

## Les cinq éléments

**La CLI** tourne sur votre machine de build ou dans la CI. Elle transforme un répertoire web compilé comme `./dist` en archive ZIP déterministe et en signature détachée. Le SDK installé dans l’application ne crée pas cette archive.

**Le backend** est le service hébergé Native Update ou votre propre serveur suivant le contrat HTTP. Il reçoit le bundle, éventuellement signé par l’appelant, stocke ses octets et expose les métadonnées permettant à un appareil de choisir une version active. La réponse hébergée fournit une URL de téléchargement signée à durée limitée vers le backend. Cette route diffuse un objet FilesHub sous-jacent public : une URL directe connue permet aussi de le lire.

**Le SDK sur l’appareil** interroge le backend, télécharge le bundle, vérifie ses octets, le prépare sur disque et charge la version choisie. Il peut aussi signaler le résultat au serveur.

**Le système d’exploitation** contrôle les fichiers, la suspension de l’application et l’exécution des tâches en arrière-plan. Le SDK demande un comportement ; Android ou iOS décide quand le travail peut effectivement avoir lieu.

**La personne qui utilise l’application** la ferme, la rouvre et perd parfois sa connexion. Le parcours doit rester cohérent lors d’un téléchargement interrompu ou d’un démarrage sans réseau.

## Les onze étapes d’une version

**1. Préparer.** La CI lance `yarn build`, puis `npx native-update bundle create ./dist`. La CLI refuse les répertoires qui ressemblent à une racine de projet, notamment ceux contenant `node_modules`, `.git` ou `.env*`. Elle produit un ZIP déterministe et des métadonnées JSON : version, canal, SHA-256, taille, horodatage et éventuelles valeurs `--metadata`.

**2. Signer.** `npx native-update bundle sign --key ./keys/private.pem` signe les octets du ZIP avec RSA-SHA256 et écrit un fichier `.sig`. La clé privée reste dans la CI. L’application contient la clé publique correspondante, fournie lors de la construction du binaire.

**3. Téléverser.** La CI envoie le ZIP et sa signature. Le service hébergé enregistre une signature fournie par l’appelant **sans** la vérifier contre la clé publique intégrée à l’application ; c’est l’appareil qui effectue cette vérification. En l’absence de signature, le serveur peut signer lui-même si l’application possède une clé gérée côté serveur. Il stocke le bundle sur FilesHub et enregistre la version, le canal, la somme de contrôle, la signature et l’état du déploiement.

**4. Vérifier la disponibilité.** L’application appelle `NativeUpdate.checkForUpdate()` au démarrage ou à la reprise. Sur Android, `sync()` peut servir à vérifier la disponibilité, sans installer le bundle. La requête `GET /api/v1/updates/check` comporte la clé API, l’identifiant de l’appareil, la version active, la plateforme, la version native et le canal demandé.

**5. Décider côté serveur.** Le backend choisit la version active la plus récente du canal, puis vérifie la compatibilité de plateforme, l’appartenance au groupe de déploiement et la version native minimale. S’il n’y a rien de plus récent, il répond `{available: false}`. Sinon, il renvoie la version, l’ID du bundle, la somme de contrôle, la signature, la taille et une URL signée vers le backend, normalement valable 30 minutes. L’objet FilesHub sous-jacent est public : cette durée ne rend pas l’objet privé.

**6. Télécharger.** Après une réponse positive, votre code appelle `NativeUpdate.downloadUpdate()`. Le SDK suit l’URL signée vers le backend, qui diffuse le ZIP dans le stockage local, et émet des événements de progression. La requête signée lie la version, l’application et la somme de contrôle ; modifier ces valeurs fait échouer la vérification de la route. Prévoyez une reprise adaptée à votre parcours après une coupure de connexion.

**7. Vérifier la somme.** Le SDK calcule SHA-256 sur le ZIP téléchargé et compare le résultat à la valeur annoncée. Une corruption pendant le transfert, ou une substitution dont la somme n’a pas été modifiée, entraîne le rejet du bundle.

**8. Vérifier la signature.** Si les signatures sont obligatoires, le SDK utilise la clé publique de confiance fournie par l’application pour vérifier la signature RSA-SHA256 sur les octets du ZIP. Une erreur indique que les octets, la signature ou la paire de clés ne correspondent pas. Ne récupérez jamais la clé de confiance dans la même réponse de métadonnées non fiable que le bundle.

**9. Préparer sur disque.** Le SDK extrait l’archive vérifiée dans un nouveau répertoire sous `<sandbox>/native-update/bundles/<version>/`. L’application en cours reste sur son bundle actuel.

**10. Charger.** `NativeUpdate.applyUpdate(bundle.bundleId)` sélectionne le bundle vérifié et recharge l’application immédiatement. Pour attendre un prochain démarrage, utilisez `NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`. Un démarrage lit la nouvelle version ou l’ancienne, jamais un mélange des deux.

**11. Confirmer ou revenir.** Une fois la nouvelle version correctement démarrée, votre code appelle `NativeUpdate.notifyAppReady()`. Pour un bundle préparé avec `applyOn: 'next-start'`, deux démarrages à froid sans confirmation entraînent un retour au bundle vérifié précédent au démarrage suivant. Appelez la confirmation seulement quand le parcours nécessaire à un démarrage sain fonctionne.

C’est le parcours normal, avec sa branche de récupération après échec. Le SDK gère aussi les pourcentages de déploiement, les changements de canal, les tâches en arrière-plan et les transferts interrompus. Le système d’exploitation garde la main sur l’exécution de ces tâches.

## Pourquoi autant d’étapes ?

**La vérification des octets.** Sans somme de contrôle et signature obligatoire, un stockage compromis ou un intermédiaire réseau pourrait substituer du code qui s’exécuterait avec les droits de votre application. Une clé de confiance empêche une compromission du seul stockage de produire un bundle accepté. Protégez aussi la clé privée et le binaire contenant sa clé publique.

**Le changement cohérent.** Remplacer les fichiers un par un risquerait de mélanger les ressources de deux versions lors d’un démarrage. Le SDK extrait d’abord le ZIP complet, puis change le bundle actif. Il faut temporairement assez d’espace pour conserver les deux versions.

**Le retour possible.** Le serveur ne sait pas immédiatement si le nouveau bundle démarre sur chaque appareil. `notifyAppReady()` est le signal local de réussite. Après deux démarrages à froid sans ce signal, le SDK rétablit la version précédente au lancement suivant. Aucun minuteur ne prend un démarrage lent pour un échec.

## Pourquoi une mise à jour OTA plutôt qu’un nouveau site web ?

Une application Capacitor embarque généralement ses ressources web dans le binaire natif. Sans OTA, modifier ces ressources demande une nouvelle version du store. Une version OTA peut livrer les ressources compatibles au binaire déjà installé, après vérification par l’application ; le délai dépend du réseau et du pourcentage de déploiement.

Les règles des stores restent applicables. Mettre à jour des ressources dans la WebView ne garantit ni l’approbation Apple ni l’approbation Google Play. Vérifiez les règles actuelles propres aux fonctionnalités livrées. Une capacité native nouvelle demande un nouveau binaire.

Le bundle peut être téléchargé et préparé avant le lancement où il sera chargé. L’application n’a alors pas besoin de télécharger ces octets au moment de ce lancement. Le chargement depuis un CDN exigerait une autre stratégie de stockage hors ligne.

## Pour continuer

- [Intégrité et signature](./bundle-integrity-and-signing.md) : ce que protègent SHA-256 et RSA-SHA256.
- [Comparer les stratégies de mise à jour](./update-strategies-compared.md) : installation immédiate, en arrière-plan ou manuelle.
- [Architecture](./architecture.md) : les éléments et leurs échanges.
- [Modèle de sécurité](./security-model.md) : les menaces prises en compte.
- [Gestion des erreurs](./error-handling-philosophy.md) : échecs tolérés et vérifications qui bloquent.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
