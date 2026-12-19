---
sidebar_position: 3
title: Préparer les bundles OTA en intégration continue
description: "Compilez, signez et vérifiez un bundle OTA en CI, puis publiez-le lors d’une étape de version autorisée."
keywords: [Native Update CI, GitHub Actions OTA, signature bundle Capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Préparer les bundles OTA en intégration continue

Un travail CI peut compiler, signer et vérifier un bundle web sans le publier à chaque commit. Gardez l’étape de sortie explicite : une compilation réussie ne prouve pas que le bundle fonctionne sur appareil, et une version OTA de production doit suivre un contrôle sur canal de test.

Ce guide emploie le vocabulaire de GitHub Actions, mais les mêmes étapes conviennent à d’autres outils CI. Ne placez jamais une clé privée de signature, un jeton de gestion ou une clé API d’application dans le dépôt ou les journaux de compilation.

## Identifiants et rôles

| Identifiant | Utilisé par | Rôle |
|---|---|---|
| Clé privée de signature | Travail de signature de confiance | Signe le ZIP du bundle. Ne va jamais dans l’application. |
| Clé publique de signature | Binaire et travail de vérification | Vérifie le ZIP et est fournie à l’application à l’initialisation. |
| `NATIVE_UPDATE_TOKEN` | Travail de publication | Jeton de gestion utilisé par `native-update deploy`. |
| Clé API de l’application | Application installée | Autorise `/v1/updates/check` ; ne permet pas la publication par l’API de gestion. |

Conservez la clé privée et le jeton de gestion dans le coffre de secrets de votre CI, et réservez leur accès au travail de publication. La clé publique utilisée par `bundle verify` doit être celle intégrée à la version de l’application que vous ciblez. Une rotation de clé nécessite un nouveau binaire ; voir [Renouveler les clés de signature](./rotate-signing-keys.md).

## Compiler et vérifier

Les commandes CLI sont identiques en local et en CI. Votre sortie web peut se trouver dans `dist/`, `build/` ou `www/` ; utilisez votre vrai dossier.

```bash
yarn install --immutable
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key "$SIGNING_PRIVATE_KEY_FILE"
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key "$SIGNING_PUBLIC_KEY_FILE"
```

Conservez le ZIP signé comme fichier de compilation à accès restreint. La vérification détecte une clé incompatible ou une archive modifiée ; elle ne teste pas le comportement de l’application.

## Publier sur un canal de test

Après validation du fichier signé, un travail de publication doté de `NATIVE_UPDATE_TOKEN` peut l’envoyer :

```bash
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

Installez un binaire de test qui approuve la clé publique de signature. Sur appareil, exécutez explicitement `checkForUpdate()`, `downloadUpdate()` et `applyUpdate()`, puis appelez `notifyAppReady()` après le rendu du nouveau bundle. Confirmez la version installée et l’enregistrement d’installation côté serveur. Un travail CI réussi ou un simple `sync()` ne prouvent pas l’installation.

## Publier en production

Exigez une autorisation de publication explicite et un jeton de gestion de production à portée distincte. Ne compilez ou ne promouvez que le bundle exact qui a passé le contrôle sur appareil du canal de test. Vérifiez l’identifiant d’application, le canal, la version, la version native minimale, la clé de signature et le pourcentage de diffusion avant d’appeler `deploy` en production. Si un bundle défectueux est découvert, arrêtez les nouvelles livraisons avec les commandes du serveur hébergé ; les appareils qui l’ont déjà installé nécessitent un retour arrière local ou une version corrective.

N’utilisez pas la clé API de l’application comme identifiant de gestion et n’envoyez pas le ZIP vers l’ancienne route d’exemple `/api/v1/bundles/upload`. La commande `deploy` actuelle utilise l’API de gestion et `NATIVE_UPDATE_TOKEN`.

## Voir aussi

- [CLI deploy](/reference/cli/deploy)
- [Tester les bundles en développement](./test-bundles-locally.md)
- [Revenir sur un bundle défectueux](./roll-back-bundle.md)

## Maintenance

L’[équipe Native Update](/about) maintient ce guide.
