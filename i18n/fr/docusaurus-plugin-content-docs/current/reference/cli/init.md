---
sidebar_position: 2
title: init — créer la configuration native-update
description: "native-update init crée native-update.config.js après avoir demandé l’identifiant d’application, l’URL du serveur, la clé API et le canal. L’option --example ajoute un exemple d’intégration."
keywords: [native-update init, configuration OTA Capacitor, native-update.config.js, installation Native Update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `init` — créer la configuration Native Update

**`native-update init` prépare un projet de manière interactive.** La commande pose quatre questions, écrit `native-update.config.js` et, avec `--example`, ajoute un exemple d’intégration. Exécutez-la après l’installation du plugin.

## Syntaxe

```bash
npx native-update init [options]
```

## Options

| Option | Valeur initiale | Effet |
|---|---|---|
| `--example` | `false` | Crée aussi `native-update-example.js`, qui vérifie, télécharge et prépare une mise à jour. |
| `--backend <type>` | `custom` | Modifie seulement la liste « Next steps » de la fin. `express` y ajoute une étape pour lancer `backend create express` ; `custom` n’ajoute rien. `firebase` et `vercel` affichent un avis : ces modèles ont été retirés en 5.0.4. |
| `-h, --help` | — | Affiche l’aide et termine la commande. |

## Questions posées

La commande demande toujours les quatre valeurs suivantes. Elle ne propose pas encore de mode non interactif.

| Question | Type | Validation ou valeur initiale | Utilisation |
|---|---|---|---|
| **ID de l’application** | texte | Obligatoire, non vide | Utilisez l’UUID `app_id` attribué par le tableau de bord hébergé, par exemple `550e8400-e29b-41d4-a716-446655440000`. Il devient `config.appId`. La CLI vérifie seulement qu’il n’est pas vide. |
| **URL du serveur** | texte | `https://nativeupdatebe.aoneahsan.com/api` | Devient `config.serverUrl` ; utilisez votre propre serveur HTTPS si vous l’hébergez. |
| **Clé API de l’application** | texte | Obligatoire, non vide | Devient `config.apiKey` ; copiez-la depuis le tableau de bord et restreignez-la à votre client. |
| **Canal par défaut** | choix | `production`, `staging`, `development` | Devient `config.channel`. |

## Exemples

### Initialisation de base

```bash
npx native-update init
```

Après les réponses, la commande écrit `./native-update.config.js`. Si ce fichier existe, elle demande confirmation avant de le remplacer.

### Avec un exemple d’intégration

```bash
npx native-update init --example
```

La commande crée `native-update.config.js` et `native-update-example.js`. L’exemple suit l’ordre : initialiser, confirmer le démarrage courant, vérifier, télécharger, puis préparer le prochain démarrage à froid.

### Avec un serveur Express

```bash
npx native-update init --backend express --example
```

`--backend` change seulement le conseil final, qui suggère ici `npx native-update backend create express`. Il ne crée pas le serveur.

## Fichier produit

Voici la forme de `native-update.config.js`, avec les valeurs fournies lors des questions :

```js
export default {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: 'nu_app_example',
  channel: 'production',

  // Sécurité
  publicKey: `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`,

  requireSignature: true,
};
```

Le champ `publicKey` doit être remplacé par la clé produite avec `keys generate`.

## Erreurs fréquentes

| Erreur | Cause | Action |
|---|---|---|
| `Initialization cancelled.` | Vous avez refusé de remplacer un fichier existant. | Relancez `init` et confirmez, ou retirez l’ancien fichier si c’est voulu. |
| `Initialization failed: <message>` | L’écriture a échoué : droits, disque en lecture seule ou plein. | Lancez la commande dans un dossier modifiable et vérifiez ses droits. |

## Étape suivante

```bash
# 1. Créer une paire de clés de signature.
npx native-update keys generate --type rsa --size 4096

# 2. Copier la clé publique dans native-update.config.js.
# 3. Importer la configuration lors du démarrage du plugin.
```

Si vous avez passé `--backend express`, la CLI propose aussi `npx native-update backend create express`, qui écrit un serveur de mise à jour auto-hébergé fonctionnel. La [référence de cette commande](./backend-create.md) en décrit la configuration.

## Limites

- `init` est uniquement interactif. Les options `--app-id`, `--server-url` et `--channel` n’existent pas. En CI, écrivez directement `native-update.config.js`.
- Le fichier généré utilise ESM avec `export default`. Dans un projet CommonJS, adaptez l’export ou placez le fichier dans un package de type `module`.
- `init` ne modifie ni `AndroidManifest.xml`, ni `Info.plist`, ni `capacitor.config.ts`. Suivez les guides de plateforme pour ces étapes.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
