---
sidebar_position: 8
title: monitor — Suivre les statistiques d’un déploiement
description: "native-update monitor interroge /api/stats toutes les cinq secondes et affiche dans le terminal la version, le canal, les téléchargements et l’activité récente."
keywords: [native-update monitor, tableau de bord déploiement OTA, statistiques mises à jour Capacitor, terminal native-update]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — Suivre un déploiement depuis le terminal

**`native-update monitor` interroge `/api/stats` sur votre backend toutes les cinq secondes et affiche un petit tableau de bord : version actuelle, canal, téléchargements cumulés et du jour, installations actives et activité récente.** Vous pouvez suivre un déploiement sans ouvrir de navigateur.

Cette commande ne modifie rien : elle envoie des requêtes HTTP `GET`, écrit dans le terminal et s’arrête proprement avec `Ctrl+C`.

## Syntaxe

```bash
npx native-update monitor --server <url> [options]
```

## Options

| Option | Obligatoire | Valeur par défaut | Description |
|---|---|---|---|
| `-s, --server <url>` | **Oui** | — | URL de base du backend. La commande ajoute `/api/stats` et interroge ce point d’accès toutes les cinq secondes. |
| `-k, --key <key>` | Non | — | Clé API envoyée sous la forme `Authorization: Bearer <key>`. Nécessaire si le backend protège `/api/stats`. |
| `-h, --help` | — | — | Affiche l’aide et quitte. |

## Exemples

### Surveiller un serveur local

```bash
npx native-update monitor --server http://localhost:3000
```

Le serveur de développement lancé par `native-update server start` ne propose **pas** `/api/stats`. `monitor` s’adresse aux backends qui fournissent ce point d’accès.

### Surveiller un backend de production avec authentification

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

L’en-tête `Authorization: Bearer …` n’est envoyé que si vous fournissez `--key`.

## Affichage du tableau de bord

À chaque interrogation réussie, le terminal est effacé puis affiche, par exemple :

```
📊 Update Monitor - 14:35:22
──────────────────────────────────────────────────

Current Version:
  Latest: 1.4.0
  Channel: production

Download Statistics:
  Total Downloads: 12,847
  Downloads Today: 1,203
  Active Installs: 9,512

Recent Activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)

Press Ctrl+C to stop
⠋ Updating...
```

Les nombres, le canal et l’activité proviennent de la réponse de votre backend à `/api/stats`.

## Format attendu de la réponse `/api/stats`

La CLI tolère l’absence de chaque champ : elle affiche alors `N/A` ou `0`. Renvoyez un JSON de cette forme :

```json
{
  "latestVersion": "1.4.0",
  "channel": "production",
  "totalDownloads": 12847,
  "downloadsToday": 1203,
  "activeInstalls": 9512,
  "recentActivity": [
    { "time": "14:35:18", "action": "downloaded",  "version": "1.4.0" },
    { "time": "14:34:55", "action": "applied",     "version": "1.4.0" },
    { "time": "14:34:30", "action": "rolled-back", "version": "1.3.9 -> 1.3.8" }
  ]
}
```

Un backend qui veut prendre en charge `monitor` doit aussi implémenter ce point d’accès.

## Interrogations, nouvelles tentatives et erreurs

- **Intervalle :** cinq secondes (5 000 ms), non configurable actuellement.
- **Première interrogation immédiate :** sur un serveur fonctionnel, le tableau de bord apparaît en environ une seconde.
- **Tolérance aux erreurs :** la commande abandonne après cinq échecs consécutifs. Elle affiche `Failed to fetch stats (N/5): <reason>` à chaque échec.
- **Abandon :** après cinq échecs consécutifs, elle affiche `Giving up after 5 consecutive failures.` et quitte avec le code `1`. Une réponse réussie remet le compteur à zéro.
- **Signaux :** `SIGINT` (`Ctrl+C`) et `SIGTERM` arrêtent proprement l’animation et l’intervalle avant une sortie avec le code `0`.

## Erreurs courantes

| Erreur | Cause | Solution |
|---|---|---|
| `Error: --server URL is required` | `--server` manque. | Ajoutez `--server https://your-backend.example.com`. |
| `Failed to fetch stats (N/5): fetch failed` | Problème réseau, DNS, serveur inaccessible ou échec TLS. | Vérifiez l’URL et testez-la avec `curl` depuis le même poste. |
| `Failed to fetch stats (N/5): Server returned 401` | Le backend demande une authentification et `--key` manque ou est invalide. | Ajoutez `--key <api-key>` et vérifiez le format de la clé. |
| `Failed to fetch stats (N/5): Server returned 404` | Le backend ne propose pas `/api/stats`. | Implémentez ce point d’accès ou n’utilisez pas `monitor` avec ce backend. |
| `Failed to fetch stats (N/5): Server returned 500` | Erreur du backend. | Consultez ses journaux. |
| `Giving up after 5 consecutive failures.` | Cinq échecs consécutifs. | Corrigez la cause et relancez `monitor`. |

## Remarques et limites

- **Interrogation périodique.** La CLI interroge le serveur toutes les cinq secondes ; elle ne s’abonne ni aux webhooks ni aux événements SSE. Les statistiques peuvent avoir jusqu’à cinq secondes de retard.
- **Un seul point d’accès.** La CLI lit uniquement `/api/stats` ; aucune option ne permet de changer ce chemin.
- **Aucun filtre.** Si vous voulez les statistiques d’un canal précis, le backend doit assurer ce filtrage. La commande actuelle n’a pas d’option `--channel`.
- **Aucun mode adapté au daltonisme.** L’affichage utilise les couleurs par défaut de `chalk`. Définissez `NO_COLOR=1` pour les désactiver.
- **Aucun mode sans interface interactive.** La commande appelle `console.clear()` entre les interrogations. Pour collecter des journaux, interrogez directement `/api/stats` avec `curl`.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
