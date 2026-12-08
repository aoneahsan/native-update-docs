---
sidebar_position: 7
title: server start — Lancer un serveur local d’inspection
description: "native-update server start lance un serveur Express local pour consulter les bundles et leurs métadonnées. Il ne fournit pas le contrat de vérification des mises à jour v5 sur appareil."
keywords: [native-update server start, serveur local OTA, inspection bundles Capacitor, serveur Express native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `server start` — Lancer un serveur local d’inspection

**`native-update server start` lance un petit serveur Express pour inspecter les bundles et métadonnées générés.** Ses points d’accès `/api/latest` et `/bundles/<filename>` servent à l’inspection avec la CLI. Le SDK v5 appelle `/v1/updates/check`, exige une clé API d’application et impose HTTPS pour les téléchargements natifs : ce serveur ne peut donc pas servir de `serverUrl` pour une mise à jour sur appareil.

Il s’agit d’un **outil de développement**, sans authentification, limitation de débit, persistance applicative ni logique de déploiement progressif. Pour les mises à jour sur appareil, utilisez le service hébergé ou un backend de production.

## Syntaxe

```bash
npx native-update server start [options]

# Alias :
npx native-update server start-server [options]
```

## Options

| Option | Valeur par défaut | Description |
|---|---|---|
| `-p, --port <port>` | `3000` | Port d’écoute. Vérifiez qu’aucun autre service ne l’utilise. |
| `-d, --dir <dir>` | `./update-bundles` | Dossier contenant les ZIP et leurs métadonnées JSON. `bundle create` y écrit par défaut. |
| `--cors` | `true` | Active CORS permissif (`Access-Control-Allow-Origin: *`). Déjà activé par défaut ; `--no-cors` le désactive. |
| `-h, --help` | — | Affiche l’aide et quitte. |

## Exemples

### Paramètres par défaut : port 3000 et dossier `./update-bundles`

```bash
npx native-update server start
```

La commande affiche :

```
🚀 Starting development update server...
✅ Server running at http://localhost:3000

Endpoints:
  GET  /api/latest?channel=production - Get latest bundle
  GET  /api/bundles - List all bundles
  GET  /bundles/<filename> - Download bundle
  GET  /health - Health check

Inspect generated bundles with these local endpoints.
The v5 device SDK needs an HTTPS backend with /v1/updates/check.

Press Ctrl+C to stop
```

### Port et dossier personnalisés

```bash
npx native-update server start --port 8765 --dir ./releases
```

### Inspecter un bundle local

```bash
# Terminal 1 : compiler, créer le bundle et le servir
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update server start

# Terminal 2 : consulter les métadonnées et le ZIP servi
curl 'http://localhost:3000/api/latest?channel=production'
```

## Points d’accès

| Méthode | Chemin | Description |
|---|---|---|
| `GET` | `/api/latest?channel=<channel>` | Renvoie les métadonnées du bundle le plus récent du canal. Par défaut, `channel` vaut `production`. Ajoute un champ `downloadUrl` vers `/bundles/<filename>` sur le même hôte. Renvoie **404** si aucun bundle ne correspond. |
| `GET` | `/api/bundles` | Renvoie `{ "bundles": ["bundle-…zip", "bundle-…zip"] }` : les fichiers `.zip` du dossier. |
| `GET` | `/bundles/<filename>` | Sert le ZIP brut avec `express.static`, sans authentification ni vérification de signature. |
| `GET` | `/health` | Renvoie `{ "status": "ok", "server": "native-update-dev" }`. |

### Format de réponse de `/api/latest`

```json
{
  "version": "1.2.0",
  "channel": "production",
  "created": "2026-05-11T12:34:56.000Z",
  "platform": "web",
  "checksum": "5f3a…b8d1",
  "size": 1843921,
  "filename": "bundle-1.2.0-1715450096000.zip",
  "downloadUrl": "http://localhost:3000/bundles/bundle-1.2.0-1715450096000.zip"
}
```

Ce format suit les fichiers de métadonnées JSON créés par `bundle create`. Le champ `downloadUrl` est ajouté au moment de la requête.

## Tester les mises à jour sur appareil

Utilisez le service hébergé ou un serveur autohébergé qui respecte le [contrat API v5](/backend/api-contract), sert du HTTPS et fournit des métadonnées de bundle signées. Le serveur local d’inspection ne respecte pas ce contrat. Un appareil mobile ne peut pas non plus accéder à votre machine par sa propre adresse `localhost`.

## Erreurs courantes

| Erreur | Cause | Solution |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | Le port 3000 est occupé. | Passez `--port <port libre>` ou arrêtez le service en conflit. |
| `Error: ENOENT, no such file or directory '<dir>'` (à la première requête) | Le dossier `--dir` n’existe pas. | Exécutez d’abord `bundle create` ou indiquez le bon dossier. |
| `404 {"error":"No bundles found"}` | Aucune métadonnée JSON dans `--dir` ne correspond au canal demandé. | Créez un bundle avec `--channel <channel>` correspondant à la configuration du SDK. |

## Ce que le serveur de développement ne fait pas

- **Aucune vérification de signature.** Il sert le ZIP présent dans le dossier, sans réponse de vérification v5 signée pour l’appareil.
- **Aucune authentification.** Toute personne sur votre réseau peut accéder à `http://<your-ip>:3000`. Ne l’exposez pas hors d’un réseau local de confiance.
- **Aucune limitation de débit.** Il peut être saturé facilement.
- **Aucun déploiement progressif.** Il sert toujours le bundle le plus récent du canal. Pour un déploiement par étapes, utilisez le service hébergé.
- **Aucune statistique.** Utilisez [`monitor`](./monitor.md) avec un backend adapté pour suivre les téléchargements.
- **Aucun HTTPS.** Un proxy TLS ne suffit pas à ajouter le point d’accès de vérification v5 manquant.
- **Aucune persistance au-delà des fichiers.** Le redémarrage ne supprime rien ; supprimer le dossier de bundles supprime tout son contenu.

## Arrêter le serveur

`Ctrl+C` arrête le serveur. La CLI n’installe aucun gestionnaire de signaux pour cette commande : le comportement par défaut de Node termine le processus et libère le port.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
