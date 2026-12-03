---
slug: native-update-4-1-0
title: Native Update 4.1.0
description: "Notes de version 4.1.0 : un bundle signé localement peut être téléversé avec sa signature ; la commande deploy détecte le fichier .sig voisin."
tags: [release]
date: 2026-09-05
mdx:
  format: md
---

Native Update 4.1.0 a été publié sur npm le 5 septembre 2026. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [4.1.0] — 5 septembre 2026

### Correction

- **Un bundle signé localement peut désormais être téléversé (ISSUE-08).** Le champ `builds.signature` existait, le modèle l’exposait et `/v1/updates/check` le renvoyait déjà. Pourtant, la validation du téléversement n’acceptait pas de signature et aucun des deux chemins de stockage ne l’enregistrait. La commande `native-update bundle sign` créait donc un fichier `.sig` qu’aucun envoi ne transmettait au serveur. Chaque version arrivait avec `signature: null`, puis une application configurée avec `requireSignature: true` rejetait le téléchargement **sur l’appareil**. `POST /apps/{app}/builds` accepte maintenant une `signature` facultative depuis le tableau de bord et l’API publique, l’enregistre et la renvoie lors de la vérification.

### Ajouts

- `native-update deploy --signature <file>` et **détection automatique du fichier `.sig` voisin** créé par `bundle sign`. Le parcours de signature locale fonctionne ainsi de bout en bout sans exiger un nouvel indicateur.
- `bundle sign` inscrit `bundleSha256` dans le fichier `.sig`. La commande `deploy` **refuse** une signature dont la somme de vérification ne correspond pas au bundle envoyé. Le serveur ne peut pas détecter lui-même ce décalage, car il ne possède pas la clé publique ; sans ce contrôle, une ancienne signature publierait une version rejetée par tous les appareils.

### Précisions

- Une signature fournie par l’appelant **prime sur la signature côté serveur** et n’est jamais remplacée sans avertissement. Signer le bundle d’un client avec la clé du serveur pourrait produire une version qui échoue sur l’appareil alors que les contrôles serveur semblent valides.
- Le serveur ne vérifie délibérément **pas** la signature fournie par l’appelant : il ne détient pas sa clé publique. La vérification a lieu sur l’appareil, avec la clé intégrée au binaire, et refuse le bundle en cas d’échec.
