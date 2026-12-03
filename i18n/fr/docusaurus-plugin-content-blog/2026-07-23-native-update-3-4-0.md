---
slug: native-update-3-4-0
title: Native Update 3.4.0
description: "Notes de version 3.4.0 : cycle de vie complet des applications dans l’API publique de gestion, portée all_apps et nouvelles commandes CLI."
tags: [release]
date: 2026-07-23
mdx:
  format: md
---

Native Update 3.4.0 a été publié sur npm le 23 juillet 2026. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [3.4.0] — 23 juillet 2026

### Ajouts

- **Cycle de vie complet des applications dans l’API publique de gestion.** Au-delà des versions, les routes `/api/public/v1` créent, modifient et suppriment les **applications**. Elles gèrent leurs **clés API** (liste, création, rotation, affichage du secret, restrictions, révocation, dépréciation et suppression ; le secret n’apparaît qu’à la création, lors d’une rotation ou d’une demande d’affichage), leurs **clés de signature** (clé publique et empreinte, création, rotation ; la clé privée ne quitte jamais le serveur) et une **sauvegarde privée du keystore** (envoi et téléchargement d’un `.zip` de 10 Mo au plus, conservé en accès privé et renvoyé uniquement par l’API, jamais par une URL publique). Une intégration continue ou un agent peut ainsi préparer et exploiter une application sans passer par le tableau de bord. La spécification lisible par machine se trouve à <https://nativeupdate-docs.aoneahsan.com/openapi/public-api.json> (version 1.1.0) ; une copie Markdown sans métadonnées initiales est disponible dans `/raw/*.md`, indexée par `/raw/manifest.json`.
- **Portée de jeton `all_apps`.** Un jeton d’accès peut couvrir **toutes vos applications**, présentes et futures, au lieu d’une liste figée. Une application créée avec un jeton limité à des applications précises y est ajoutée automatiquement. `GET /token` indique `all_apps`.
- **Deux autorisations facultatives de suppression.** Outre `builds.delete`, un jeton peut recevoir `apps.delete` et `keys.delete`, toutes deux désactivées par défaut. Une suppression sans l’autorisation correspondante renvoie `403 TOKEN_PERMISSION_DENIED`. Les jetons d’accès eux-mêmes restent **gérés uniquement dans le tableau de bord** : l’API ne peut ni les créer, ni les renouveler, ni les supprimer.
- **Contrôles des versions.** Indicateur `mandatory` à l’envoi et à la modification ; garde `BUILD_NOT_READY` qui empêche d’activer une version avant la fin du traitement du téléversement ; suspension et reprise du déploiement via `enabled`, en plus du pourcentage (`0` arrête la diffusion).
- **Nouvelles commandes CLI** couvrant ces opérations : `apps create|show|update|delete`, `apps keys list|create|show|rotate|reveal|revoke|deprecate|restrict|delete`, `apps signing show|create|rotate` et `apps keystore upload|info|download|delete`. L’authentification utilise `NATIVE_UPDATE_TOKEN`, comme `deploy`.

### Serveur

- Déploiement nécessaire : nouveaux contrôleurs et routes de l’API publique pour les applications, clés API, clés de signature et sauvegardes de keystore ; migrations pour la sauvegarde et le drapeau `all_apps` ; nouvelle exécution du seeder d’autorisations pour `apps.delete` et `keys.delete`. Les 423 tests PHPUnit réussissent.
