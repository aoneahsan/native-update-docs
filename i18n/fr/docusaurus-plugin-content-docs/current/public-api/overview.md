---
sidebar_position: 1
title: API publique — présentation
description: "Gérez les applications, versions et diffusions par HTTP avec un jeton d’accès personnel, depuis une CI, un script ou un serveur."
keywords: [API publique Native Update, jeton d’accès, API OTA, publication CI Capacitor, API REST]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# API publique de gestion

L’API HTTP couvre les opérations du tableau de bord : créer et configurer des applications, générer et renouveler des clés API, gérer une clé de signature, téléverser et publier un bundle, le promouvoir entre canaux, régler son déploiement progressif et sauvegarder un keystore. Vous pouvez ainsi automatiser le parcours de publication depuis une CI, un script ou un serveur.

**Adresse de base :** `https://nativeupdatebe.aoneahsan.com/api/public/v1`

## Jetons d’accès et clés d’application

Deux identifiants distincts servent deux usages :

| | Clé API d’application | Jeton d’accès |
|---|---|---|
| Préfixe | `nu_app_…` | `nu_pat_…` |
| Propriétaire | Une application | Vous |
| Utilisation | Plugin dans l’application | CI, scripts, serveur |
| Routes | `/api/v1/updates/check` | `/api/public/v1/*` |
| Restrictions au client | Oui : [origine, package et bundle](/backend/api-contract) | Non |
| À inclure dans une application ou un navigateur | Oui, après restriction | **Jamais** |

Un jeton d’accès n’a pas de restriction d’origine. Quiconque le détient peut agir sur les applications de sa portée. Conservez-le dans les secrets de la CI ou une variable serveur ; ne le commettez pas et ne l’envoyez jamais au navigateur.

:::warning Aucun en-tête CORS sur l’API de gestion
Un navigateur sur une autre origine ne peut pas appeler `/api/public/v1` directement. Cela ne rend pas un jeton envoyé au navigateur sûr : s’il y arrive, il est déjà exposé. Utilisez un serveur, la CLI ou la CI.
:::

## Créer un jeton

1. Ouvrez **Jetons d’accès** dans l’espace Développeur du tableau de bord, puis **Nouveau jeton**.
2. Nommez-le d’après son lieu d’utilisation, par exemple `GitHub Actions — application mobile`.
3. Choisissez les applications accessibles, ou activez **Toutes les applications** pour couvrir celles dont vous êtes propriétaire maintenant et à l’avenir.
4. Laissez les autorisations de **suppression** désactivées sauf nécessité. La lecture, le téléversement, la publication, la promotion, le déploiement et la gestion des clés sont compris.

Vous pouvez réafficher le secret dans les 10 minutes suivant une connexion, avec le code d’authentification lorsque la connexion en deux étapes est active. Voir la [règle des 10 minutes](/developers/access-tokens#ten-minute-rule). **Renouveler** invalide aussitôt l’ancien secret. Un jeton créé avant le stockage récupérable ne peut pas être réaffiché ; renouvelez-le.

:::note Les jetons ne gèrent pas d’autres jetons
La création, le renouvellement et la suppression d’un jeton restent dans le tableau de bord. L’API publique ne comporte pas de route pour ces actions. Un jeton compromis ne peut donc ni en créer un autre ni élargir sa propre portée.
:::

## Portée

Un jeton limité aux applications cochées n’en atteint aucune autre. Avec **Toutes les applications**, il atteint toutes celles dont vous êtes propriétaire, y compris les nouvelles. `GET /token` indique `all_apps: true | false`.

Une application hors de portée, qu’elle soit à vous, à quelqu’un d’autre ou inexistante, renvoie **404** plutôt que 403 pour ne pas révéler son existence. Si l’ID d’une application connue renvoie 404, contrôlez d’abord la portée du jeton :

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

Lorsqu’un jeton limité crée une application, celle-ci est ajoutée automatiquement à sa portée. Il peut donc la gérer sans nouvelle action dans le tableau de bord.

## Autorisations

Un jeton valide peut lire les applications, versions, clés et informations de signature ; créer ou modifier des applications ; gérer les clés API et de signature ; téléverser, publier, promouvoir et diffuser progressivement les versions ; sauvegarder ou récupérer un keystore.

Trois suppressions demandent une autorisation distincte, désactivée par défaut :

| Autorisation | Route protégée |
|---|---|
| `builds.delete` | `DELETE …/builds/{build}` |
| `apps.delete` | `DELETE …/apps/{app}`, avec ses versions et clés |
| `keys.delete` | `DELETE …/api-keys/{key}` |

Sans l’autorisation correspondante, l’API répond `403 TOKEN_PERMISSION_DENIED`. Le champ `details.required_permission` nomme l’autorisation manquante.

## Réponses

Une réussite utilise l’enveloppe `data`. Les listes ajoutent `meta` et `links` de Laravel :

```json
{ "data": [ { "id": 12, "app_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Example" } ],
  "meta": { "current_page": 1, "per_page": 20, "total": 1 } }
```

Une page contient 20 éléments par défaut ; `?per_page=` accepte jusqu’à 50. Les erreurs ont une forme unique :

```json
{ "error": { "code": "APP_NOT_FOUND", "message": "…", "details": { } } }
```

Dans un script, lisez `code` ; pour une personne, montrez `message`, qui donne la prochaine action.

## Limites de débit

| Portée | Limite |
|---|---|
| Chaque route | 120 requêtes par minute |
| Téléversements | 30 par heure |

Un dépassement renvoie **429** avec `Retry-After`.

## Pour continuer

- [Routes](/public-api/endpoints) : chaque opération et ses exemples `curl`.
- [Tâches en attente](/public-api/async-jobs) : pourquoi un téléversement renvoie 202, et comment savoir quand la tâche se termine.
- [Spécification OpenAPI](https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json) : version lisible par les outils ; le backend sert aussi son propre [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json).
- [Espace Développeur](/developers) : jetons, MCP, webhooks et connexion en deux étapes.
- [Guide d’intégration IA](/ai-integration) : repères pour les agents de programmation.
