---
sidebar_position: 1
title: CLI — présentation
description: "La CLI incluse dans native-update prépare les projets, les clés, les bundles, leur signature et leur vérification, ainsi que les mises à jour du service hébergé."
keywords: [CLI native-update, CLI Capacitor, bundle OTA, commandes native-update, signature bundle]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# CLI — présentation

**La CLI `native-update` est fournie avec le package npm.** Elle crée la configuration d’un projet, génère les clés, prépare et signe les bundles, vérifie leurs signatures, publie sur le service hébergé, sert les bundles en local pour les examiner, lit les statistiques de déploiement d’un serveur et écrit un serveur de mise à jour auto-hébergé. Le SDK s’exécute sur l’appareil ; la CLI, sur votre machine ou dans la CI.

Une installation globale n’est pas nécessaire. Dès que `native-update` figure dans votre `package.json`, appelez `npx native-update <command>`.

## Choisir une commande

| Besoin | Commande | Précision |
|---|---|---|
| Créer `native-update.config.js` en répondant à des questions | [`init`](./init.md) | ID d’application, URL du serveur, clé API et canal. |
| Générer une paire RSA | [`keys generate`](./keys-generate.md) | Fichiers `private-*.pem` et `public-*.pem` horodatés. |
| Préparer `./dist` ou `./www` | [`bundle create`](./bundle-create.md) | ZIP et métadonnées, dont la somme SHA-256. |
| Signer avec une clé privée | [`bundle sign`](./bundle-sign.md) | Signature RSA-SHA256 et fichier `.sig`. |
| Vérifier avec une clé publique | [`bundle verify`](./bundle-verify.md) | Quitte avec `1` si la signature est invalide. |
| Téléverser et publier sur le service hébergé | [`deploy`](./deploy.md) | Pourcentage de diffusion et attente du traitement. |
| Servir localement des fichiers préparés | [`server start`](./server-start.md) | Inspection locale ; ce serveur n’implémente pas le backend d’appareil v5. |
| Lire une fois les statistiques d’un backend qui sert `/api/stats` | [`monitor`](./monitor.md) | Une lecture, puis fin. |
| Écrire un serveur de mise à jour Express auto-hébergé pour votre propre hôte HTTPS | [`backend create`](./backend-create.md) | Une application, une clé d’appareil, des bundles sur disque. |

## Installer la CLI

Elle fait partie du package `native-update` :

```bash
# Sans installation globale
npx native-update <command>

# Ou comme dépendance locale du projet
yarn add native-update
yarn native-update <command>

# Installation globale possible, mais moins courante
npm install -g native-update
native-update <command>
```

`npx native-update --version` affiche la version du package utilisé.

## Aide

```bash
npx native-update --help
npx native-update bundle create --help
npx native-update keys generate --help
```

`-V` et `--version` affichent aussi la version du package.

## Parcours courant

```bash
# Une fois par projet : configuration et paire de clés
npx native-update init --example
npx native-update keys generate --type rsa --size 4096

# À chaque version : construire, préparer, signer, vérifier
yarn build
npx native-update bundle create ./dist --version 1.4.0 --channel production
npx native-update bundle sign ./update-bundles/bundle-1.4.0-*.zip --key ./keys/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.4.0-*.signed.zip --key ./keys/public-*.pem
```

Ensuite, utilisez [`deploy`](./deploy.md) pour le service hébergé, ou téléversez le ZIP signé et son fichier `.sig` selon le parcours de votre propre serveur. Le SDK prend le relais sur l’appareil après publication.

## Codes de sortie

| Code | Sens |
|---|---|
| `0` | Réussite. |
| `1` | Erreur traitée : argument invalide, fichier absent, JSON illisible, signature incorrecte, serveur inaccessible, etc. Un message est écrit sur `stderr`. |

Les chemins d’erreur connus affichent un message lisible avant `process.exit(1)`. Une trace Node inattendue mérite d’être signalée comme défaut.

## Sortie de la CLI

Les lignes de statut portent un pictogramme coloré : `🔨` pour la création, `🔏` pour la signature, `🔍` pour la vérification, `🔑` pour les clés, `🚀` pour le serveur ou l’initialisation, `📊` pour la surveillance. Une réussite se termine par `✅`, souvent suivie d’une prochaine étape ; un échec écrit `❌` sur `stderr`. `server start` continue à tourner jusqu’à `Ctrl+C` ; `monitor` lit une fois, puis se termine.

## Emplacements initiaux

| Élément | Dossier ou fichier | Option |
|---|---|---|
| Configuration | `./native-update.config.js` | Non configurable. |
| Exemple d’intégration | `./native-update-example.js` avec `--example` | Non configurable. |
| Clés de signature | `./keys/` | `keys generate --output <dir>` |
| ZIP et métadonnées | `./update-bundles/` | `bundle create --output <dir>` |
| Copie signée et fichier `.sig` | À côté du ZIP fourni | `bundle sign --output <path>` |
| Serveur de mise à jour auto-hébergé | `./native-update-backend/` | `backend create express --output <dir>` |

Vous pouvez déplacer ces fichiers. Sur l’appareil, le SDK ne dépend que de l’URL qui sert le bundle, pas du dossier utilisé par la CI.

## Ce que la CLI ne fait pas

- `deploy` publie sur le service hébergé ; `bundle create`, `sign` et `verify` fonctionnent localement.
- La CLI n’appelle pas le SDK sur l’appareil. `NativeUpdate.checkForUpdate()` s’exécute dans l’application, pas sous Node.
- `init` n’édite ni `AndroidManifest.xml` ni `Info.plist`. Suivez les [guides de plateforme](/platforms/android).
- `backend create` **ne crée pas un service multi-applications.** Son serveur répond à la vérification de mise à jour pour une seule application, avec une clé d’appareil et un seul processus ; les comptes, les pourcentages de déploiement et les correctifs delta relèvent du service hébergé. Consultez la [référence de la commande](./backend-create.md).

## Questions fréquentes

### Dois-je l’installer globalement ?

Non. Une dépendance locale suffit pour `npx native-update`. Une installation globale peut créer des différences de version entre projets.

### Puis-je lancer deux commandes en parallèle ?

Oui pour la lecture seule, comme `bundle verify` et `monitor`. Évitez de lancer simultanément deux commandes qui écrivent dans le même dossier : leurs noms horodatés peuvent coïncider à la milliseconde.

### La CLI envoie-t-elle des données sans action de ma part ?

Elle n’a ni télémétrie ni vérification automatique de version. `deploy` téléverse vers l’API configurée et `monitor --server <url>` lit une seule fois l’URL fournie. `bundle create` ne fait aucun appel réseau.

### Quelle version de Node faut-il ?

Node 24.16 ou plus récent, conformément à `engines.node` dans le package. La CLI utilise ESM et `fetch`.

### Où est le code source ?

La CLI se trouve dans le dossier `cli/` du produit `native-update`. Chaque commande est définie dans `cli/commands/*.js`, avec un répartiteur fondé sur `commander` dans `cli/index.js`. Le [package npm](https://www.npmjs.com/package/native-update) contient le code distribué.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
