---
title: Native Update pour les développeurs
sidebar_label: Présentation
description: "Gérez vos applications, bundles et déploiements Native Update hors du tableau de bord avec un jeton et l’API, une application IA ou des webhooks."
topics: [developers, api, mcp, webhooks, two-step sign-in]
keywords: [Native Update API, Native Update MCP, Native Update webhooks, automatisation OTA Capacitor]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Native Update pour les développeurs

**Les opérations de version effectuées dans le tableau de bord sont aussi accessibles depuis un script ou une application IA ; votre serveur peut être averti dès qu’un événement survient.** Téléversez un bundle depuis l’intégration continue, demandez à Claude où en est le déploiement de 4.2.1 ou informez votre messagerie d’équipe lorsqu’une version échoue à ses contrôles. Ces trois voies se configurent dans l’**espace Développeur** du tableau de bord : **Jetons d’accès**, **Connexions IA** et **Webhooks**.

Chacune ne donne accès qu’aux applications appartenant à votre compte. Les applications sur lesquelles vous collaborez en équipe n’y sont pas accessibles ; leur propriétaire doit configurer ces accès.

## Trois voies d’accès {#three-ways-in}

| Besoin | Outil | Documentation |
|---|---|---|
| Téléverser, publier, promouvoir ou déployer progressivement depuis l’intégration continue ou un script | Jeton d’accès (`nu_pat_…`) et API publique de gestion | [Jetons d’accès](/developers/access-tokens), [L’API](/developers/api) |
| Interroger une application IA sur les versions ou lui demander de modifier un déploiement | Connexion IA par MCP, avec les autorisations que vous sélectionnez | [Applications IA](/developers/assistants) |
| Recevoir sur votre serveur chaque téléversement, changement de déploiement ou modification de clé | Adresse de webhook et secret de signature | [Webhooks](/developers/webhooks) |

## Protections communes {#guards}

- **Les secrets ne sont réaffichés que juste après une connexion.** Jeton, clé d’application ou secret de signature de webhook : leur réaffichage exige une connexion Google datant de moins de 10 minutes et, si la connexion en deux étapes est active, un code de votre application d’authentification. Voir [Connexion en deux étapes](/developers/two-step-sign-in).
- **Les suppressions sont facultatives.** Un jeton d’accès ne peut rien supprimer sans l’autorisation de suppression que vous lui avez attribuée. Une application IA peut demander une suppression, mais vous devez la confirmer dans Native Update.
- **Chaque outil a ses limites selon l’offre.** L’espace Développeur affiche l’utilisation et les limites de vos jetons, des requêtes API quotidiennes (remise à zéro à 00 h 00 UTC), des adresses de webhook et des connexions IA. Les chiffres par offre figurent sur la [page des tarifs](https://nativeupdate.aoneahsan.com/pricing/).

## Documentation lisible par machine {#machine-readable}

- Document OpenAPI 3.1 généré par le serveur depuis ses routes : [`openapi.json`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.json) et sa copie Markdown [`openapi.md`](https://nativeupdatebe.aoneahsan.com/api/public/v1/openapi.md).
- Découverte MCP : [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) et [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server).
- Historique des changements : [journal des modifications pour les développeurs](/developers/changelog).
