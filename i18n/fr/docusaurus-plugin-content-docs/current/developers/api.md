---
title: L’API publique de gestion
sidebar_label: L’API
description: "Adresse, authentification, limites et document OpenAPI 3.1 de l’API publique de gestion Native Update, généré à partir des routes du serveur."
topics: [developers, api, openapi]
keywords: [Native Update OpenAPI, Native Update API REST, api/public/v1, API OTA téléversement]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# L’API publique de gestion

**L’API à `https://nativeupdatebe.aoneahsan.com/api/public/v1` permet de gérer vos propres applications comme dans le tableau de bord** : création et modification d’applications, téléversement de bundles, publication, promotion et déploiement progressif des versions, création et restriction des clés d’application, gestion de la clé de signature et sauvegarde d’un keystore. Chaque appel fournit un [jeton d’accès](/developers/access-tokens) :

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "https://nativeupdatebe.aoneahsan.com/api/public/v1/apps?per_page=50"
```

Le guide complet se trouve déjà dans la rubrique API publique :

- [Présentation](/public-api/overview) : portée du jeton, formats des réponses et erreurs, limites de débit.
- [Routes](/public-api/endpoints) : chaque route avec un exemple `curl`.
- [Tâches en attente](/public-api/async-jobs) : pourquoi un téléversement renvoie `202` et comment suivre son traitement.

## Document OpenAPI {#openapi}

Le serveur produit un document OpenAPI 3.1 à partir de ses routes. Un test de contrat fait échouer la compilation serveur si une route et le document divergent. Le document est public ; aucun jeton n’est nécessaire :

- [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) : à fournir à un générateur de client, Postman ou un agent de programmation IA.
- [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md) : les mêmes opérations en Markdown, pour la lecture ou l’insertion dans une demande.

Chaque opération de suppression nomme l’autorisation facultative nécessaire. Un script peut ainsi savoir à l’avance si l’appel renverra `403 TOKEN_PERMISSION_DENIED`.

## Limites {#limits}

- **Par minute :** 120 requêtes par route, et 30 téléversements par heure. Au-delà, la réponse est `429` avec `Retry-After`.
- **Par jour :** nombre de requêtes API de votre offre, comptabilisées par compte et réinitialisées à 00 h 00 UTC. L’espace Développeur affiche le total du jour ; au-delà de la limite, vous recevez `429` jusqu’à la réinitialisation.

## Erreurs {#errors}

Toutes les opérations renvoient la même forme d’erreur. Dans un script, lisez `code` ; pour une personne, affichez `message`, qui indique la prochaine action.

```json
{ "error": { "code": "TOKEN_PERMISSION_DENIED", "message": "…", "details": { "required_permission": "apps.delete" } } }
```

L’API publique n’envoie volontairement aucun en-tête CORS. Un navigateur ne doit pas l’appeler : un jeton transmis au navigateur serait déjà exposé.
