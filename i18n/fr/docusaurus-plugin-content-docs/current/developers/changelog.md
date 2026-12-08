---
title: Journal des modifications pour les développeurs
sidebar_label: Modifications
description: "Évolutions de l’API publique de gestion, du serveur MCP, des webhooks et de la connexion en deux étapes, de la plus récente à la plus ancienne."
topics: [developers, changelog]
keywords: [Native Update API modifications, Native Update MCP modifications, Native Update webhooks modifications]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Journal des modifications pour les développeurs

**Évolutions des interfaces destinées aux développeurs, de la plus récente à la plus ancienne.** Les versions du plugin et des SDK ont leur propre [journal des versions](/changelog).

## 22 novembre 2026 {#2026-11-22}

- Un code de récupération ne valide désormais que la session au cours de laquelle il est utilisé. Il permet d’ouvrir le tableau de bord et **Passer sur un nouveau téléphone**. Afficher un secret, créer de nouveaux codes de récupération ou accéder à l’administration exige un code de l’application d’authentification.
- Un envoi de webhook qui échoue de manière inattendue est maintenant inscrit dans l’historique de livraison avec sa raison, puis réessayé selon le calendrier habituel. Il ne reste plus à zéro tentative.
- Un refus d’autorisation MCP indique maintenant l’erreur OAuth sur la page de consentement.

## 21 novembre 2026 {#2026-11-21}

- **Serveur MCP** à `https://nativeupdatebe.aoneahsan.com/mcp` pour Claude, ChatGPT, Claude Code et Cursor : OAuth 2.1 avec PKCE `S256`, enregistrement dynamique des clients, page de consentement dans le tableau de bord avec neuf autorisations propres à Native Update et confirmation avant les suppressions. [Applications IA](/developers/assistants).
- **Webhooks** signés selon Standard Webhooks : douze événements concernant les versions, les applications et leurs clés ; nouvelles tentatives, pause, journal de livraison et vérification des adresses contre les réseaux privés. [Webhooks](/developers/webhooks).
- **Connexion en deux étapes** pour chaque compte : application d’authentification, dix codes de récupération et navigateur mémorisé pendant 7 jours sur demande, dans le tableau de bord et Nova. [Connexion en deux étapes](/developers/two-step-sign-in).
- **Règle des 10 minutes** pour chaque secret : un jeton, une clé d’application ou le secret de signature d’un webhook ne peut être réaffiché que dans les 10 minutes suivant une connexion, avec un code si la connexion en deux étapes est active. [Jetons d’accès](/developers/access-tokens#ten-minute-rule).
- Document **OpenAPI 3.1** pour l’API publique de gestion, généré depuis les routes du serveur : [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json). [L’API](/developers/api).
- **Limites par offre** pour les jetons d’accès, les requêtes API quotidiennes, les adresses de webhook et les connexions IA, affichées dans l’espace Développeur.
