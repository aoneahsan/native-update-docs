---
sidebar_position: 3
title: Serveur de référence Node et Express
description: "Examinez la route de vérification v5 du petit exemple Express et les changements indispensables avant une mise en production."
keywords: [Native Update Express, exemple serveur OTA, contrat vérification mise à jour]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Serveur de référence Node et Express

Le dépôt du paquet contient `example-apps/node-express/index.js`, un petit serveur illustrant la réponse v5 de vérification sur appareil. Il sert de référence pour le format du protocole, **pas** de service prêt pour la production. Il garde les métadonnées dans un fichier JSON local, sert les bundles par identifiant et n’offre ni séparation des applications, ni contrôles de déploiement, ni URL de téléchargement signée, ni protections d’exploitation du service hébergé.

## Fonctions présentes

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/health` | Réponse de santé |
| `GET` | `/v1/updates/check?channel=...` | Vérification de disponibilité avec `X-API-Key` |
| `GET` | `/v1/bundles/:id/download` | Téléchargement du bundle par identifiant |
| `POST` | `/api/bundles/upload` | Téléversement administratif protégé par `X-Admin-Key` |
| `GET` | `/api/bundles` | Liste administrative des bundles |

La réponse de vérification fournit `available`, `version`, `bundleId`, `downloadUrl`, `checksum`, `signature`, `signatureAlgorithm`, `size`, `mandatory` et `releaseNotes`. Le SDK appelle `GET {serverUrl}/v1/updates/check` : `serverUrl` doit donc être l’origine HTTPS qui transmet cette route à Express. L’exemple exige que `PUBLIC_BASE_URL` commence par `https://` pour produire les URL de téléchargement. Il ne constitue pas un serveur HTTP local pour les appareils.

## L’utiliser pour l’inspection

L’exemple requiert `API_KEY`, `ADMIN_KEY`, `SIGNING_PRIVATE_KEY_FILE` et un `PUBLIC_BASE_URL` en HTTPS. Fournissez-les par votre environnement local ou un coffre de secrets, puis exécutez l’exemple dans un environnement de développement isolé. Gardez la clé privée hors du dépôt. Le processus local peut écouter en HTTP derrière un proxy inverse HTTPS de confiance, mais `serverUrl` et `downloadUrl` vus par l’appareil doivent être en HTTPS.

La route de téléversement accepte un ZIP, calcule son SHA-256 et le signe en RSA-SHA256 avec la clé privée configurée. Son `X-Admin-Key` est distinct de la clé API des appareils. L’exemple **n’implémente pas** l’API de gestion hébergée utilisée par `native-update deploy` ; cette route de téléversement lui est propre.

## Changements requis avant une mise en production

- Remplacez le fichier JSON partagé par une vraie base de données avec transactions et autorisation limitée à chaque application.
- Hachez et limitez les clés API, appliquez une limite de débit et autorisez chaque appareil ou application selon votre modèle de menace.
- Restreignez le téléchargement : l’URL stable de l’exemple peut être réutilisée par quiconque connaît l’identifiant du bundle.
- Validez les téléversements, versions, canaux, signatures, critères de diffusion et compatibilité native avant de proposer un bundle.
- Servez le tout en HTTPS avec certificats gérés, stockage durable des objets, supervision et procédure de reprise testée.

Le champ `mandatory` de la réponse est une métadonnée destinée à la politique de l’application hôte. Il ne fait pas télécharger ni appliquer le bundle par la méthode native `sync()`. L’application doit exécuter au premier plan `checkForUpdate()`, `downloadUpdate()` et `applyUpdate()`, puis appeler `notifyAppReady()` après un rendu réussi. Pour un serveur hébergé complet, utilisez [Native Update](./overview) ; pour les champs du protocole, consultez le [contrat API](./api-contract).

## Maintenance

L’[équipe Native Update](/about) maintient cette page de référence.
