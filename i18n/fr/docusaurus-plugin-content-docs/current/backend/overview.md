---
sidebar_position: 1
title: Serveur — Présentation
description: "native-update a besoin d’un serveur qui fournit les métadonnées et le ZIP du bundle. Choisissez le service Native Update hébergé ou un serveur conforme au contrat documenté."
keywords: [serveur native-update, serveur OTA Capacitor, service OTA hébergé, serveur OTA personnalisé, contrat API]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# Serveur — Présentation

`native-update` a besoin d’un serveur que le SDK installé sur l’appareil peut appeler. Le contrat tient en une route de vérification, une route de téléchargement et quelques écritures analytiques. Vous devez néanmoins décider où le serveur fonctionne et qui possède les données. Cette page présente les deux possibilités et leurs compromis avant d’entrer dans les détails.

## Rôle réel du serveur

Le SDK de l’appareil ne conserve jamais l’état des versions. Il demande au serveur « un bundle plus récent m’est-il destiné ? » puis « envoie-moi ses octets ». Le choix du bundle par canal, l’admissibilité des appareils, sa signature et le nombre de téléchargements résident sur le serveur.

Le contrat HTTP complet figure dans [Contrat API](./api-contract.md). Au minimum, le serveur fournit :

| Route | Méthode | Rôle |
|---|---|---|
| `/api/v1/updates/check` | `GET` | Indique si une mise à jour est disponible et, le cas échéant, renvoie une URL de téléchargement signée. |
| `/api/v1/bundles/{id}/download` | `GET` | Transmet le ZIP à l’appareil ; l’URL signée renvoyée par la vérification autorise le téléchargement. |
| `/api/v1/analytics/mau` | `POST` | Enregistre l’activité du jour d’un appareil, utilisée pour la facturation par appareils actifs mensuels du service hébergé. |
| `/api/v1/analytics/download` | `POST` | Enregistre la réussite ou l’échec d’un téléchargement. |
| `/api/v1/analytics/install` | `POST` | Enregistre une installation réussie, ratée ou annulée par retour arrière. |
| `/api/health` | `GET` | Contrôle rapide de disponibilité, avec `{status: "ok"}`. |

Le tableau de bord, la rotation des clés de signature, les pourcentages de diffusion et la facturation dépendent du serveur choisi. Le service Native Update hébergé possède ces fonctions ; le petit exemple Node/Express ne les possède pas.

## Deux possibilités

Vous pouvez utiliser le service hébergé en production et un serveur HTTPS séparé pour les tests sur appareil, à condition que ce dernier implémente tout le contrat v5. Le seul serveur d’inspection de la CLI ne suffit pas.

### Option A — Service Native Update hébergé

Créez un compte sur [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com), ajoutez une application, placez la clé API obtenue dans `native-update.config.js`, puis téléversez vos bundles depuis le tableau de bord ou la CLI. Vous n’avez aucun serveur à exploiter. Les offres figurent sur la page des tarifs. C’est le chemin le plus court pour une équipe qui veut utiliser l’OTA sans prendre en charge l’exploitation du serveur.

Le service comprend le tableau de bord, les téléchargements signés, les statistiques, la rotation des clés, la diffusion par pourcentage, la connexion Google au tableau de bord, les accès par rôle et les journaux d’audit. L’équipe Native Update exploite le serveur, sa base de données et le stockage des bundles. L’API hébergée répond à `https://nativeupdatebe.aoneahsan.com`.

### Option B — Votre serveur conforme au contrat

La route de vérification de l’appareil est courte, mais un serveur qui sert plusieurs applications doit aussi authentifier chaque application, stocker durablement les bundles, sélectionner les appareils admissibles et fournir des moyens d’exploitation. Le [serveur de référence Node et Express](./node-express-minimal.md) répond à la vérification v5 pour une application, signe chaque téléversement et garde son index dans un fichier JSON local ; [`backend create express`](/reference/cli/backend-create) écrit ce même serveur dans votre projet.

Choisissez cette voie si vous voulez contrôler intégralement stockage, authentification et observabilité, par exemple en ajoutant l’OTA à un service existant. En contrepartie, les fonctions au-delà du contrat minimal — rotation des clés, diffusion progressive, tableau de bord statistique, administration — restent à construire par vos soins.

## Faire son choix

La question centrale est « voulez-vous exploiter un serveur ? »

| Votre réponse | Choix |
|---|---|
| « Non, je veux simplement utiliser l’OTA. » | **Service hébergé** (option A). |
| « Oui, et je peux exploiter le contrat complet des appareils en sécurité. » | **Votre serveur**, avec le [contrat API](./api-contract.md) et l’exemple Express comme référence (option B). |
| « Je dois tester l’intégration sur appareil. » | **Canal de test** du service hébergé ou serveur HTTPS autonome complet. La commande CLI `server start` sert uniquement à examiner les bundles locaux. |

Changer de serveur exige de vérifier l’identifiant de l’application, l’URL du serveur, la clé API de l’application, la clé publique de signature et la correspondance entre versions et canaux dans un nouveau binaire. Contrôlez la sélection du serveur et l’installation sur appareil avant de basculer le trafic de production.

## Ce qui ne change pas selon le serveur

Tout serveur conforme à ce contrat respecte les mêmes conventions, car le SDK de l’appareil les attend. Si vous écrivez le vôtre, reproduisez exactement ces comportements.

La route de vérification renvoie `{available: false, message: "..."}` lorsqu’il n’y a rien à livrer, jamais `404` ni `null`. Elle répond `200` même sans mise à jour : les clients distinguent « rien de nouveau » d’une route défaillante dans le corps, pas dans le statut HTTP. Si une version est disponible, la réponse comporte `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm`, `size`, `mandatory`, `releaseNotes`, `minNativeVersion`, `expiresAt` et, éventuellement, les métadonnées du correctif `NUDELTA/1`. L’URL du bundle complet reste toujours disponible comme solution de repli.

L’URL de téléchargement doit être temporaire et difficile à deviner. Le service hébergé utilise des URL signées valables 30 minutes par défaut ; votre serveur peut utiliser une requête signée par HMAC ou une URL S3 présignée. Un chemin fixe `/bundles/<filename>` convient seulement au développement local, jamais à la production.

L’authentification repose sur une clé API opaque dans l’en-tête `X-API-Key`. Le service hébergé limite chaque clé à une application, applique une limite de débit par clé (600 requêtes sur 15 minutes par défaut) et permet révocation et remplacement. Votre serveur doit au minimum limiter les clés à une application et permettre leur rotation.

Les statistiques s’écrivent sans bloquer l’appareil. Si un `POST` analytique échoue, le SDK laisse le téléchargement ou l’installation continuer. Votre route peut répondre `202 Accepted` ou `200 {success: true}`, à condition de répondre rapidement.

## Étapes suivantes

- Pour le **service hébergé**, passez au [guide de démarrage](/getting-started/quick-start).
- Pour **votre serveur**, lisez l’[exemple minimal Node + Express](./node-express-minimal.md), puis le [contrat API](./api-contract.md) pour compléter ses fonctions manquantes.

## Maintenance

L’[équipe Native Update](/about) maintient `native-update` et cette page.
