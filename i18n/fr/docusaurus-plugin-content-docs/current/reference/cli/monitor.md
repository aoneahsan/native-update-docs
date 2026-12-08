---
sidebar_position: 8
title: monitor — Lire les statistiques une fois
description: "native-update monitor lit la route /api/stats d’un backend que vous exploitez, affiche une fois la version, le canal, les téléchargements, les installations actives et l’activité récente, puis se termine."
keywords: [native-update monitor, statistiques déploiement OTA, statistiques mises à jour Capacitor, backend auto-hébergé native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — Lire les statistiques de votre propre backend

**`native-update monitor` lit la route `/api/stats` d’un backend que vous exploitez, affiche la version actuelle, le canal, les téléchargements cumulés et du jour, les installations actives et l’activité récente, puis se termine.** Relancez-la pour obtenir des chiffres à jour.

Cette route est à servir par vous, au format ci-dessous. Le service hébergé, `native-update server start` et les modèles de `backend create` n’ont pas de route `/api/stats` ; sur le service hébergé, le tableau de bord affiche ces chiffres et se met à jour seul quand les versions et les tâches avancent.

La commande ne fait que lire : une requête HTTP `GET`, un affichage dans le terminal, le code de sortie `0` en cas de réussite et `1` pour tout échec.

## Syntaxe

```bash
npx native-update monitor --server <url> [options]
```

## Options

| Option | Obligatoire | Défaut | Description |
|---|---|---|---|
| `-s, --server <url>` | **Oui** | — | URL de base du backend. La commande y ajoute `/api/stats`. |
| `-k, --key <key>` | Non | — | Clé d’API, envoyée comme `Authorization: Bearer <key>`. Nécessaire si votre backend protège `/api/stats`. |
| `-h, --help` | — | — | Affiche l’aide et quitte. |

## Exemples

### Un backend sur votre machine

```bash
npx native-update monitor --server http://localhost:3000
```

### Un backend de production protégé

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

L’en-tête `Authorization: Bearer …` n’est envoyé que si `--key` est fourni.

## Ce qui s’affiche

```
📊 Update statistics — 12/8/2026, 2:35:22 PM
──────────────────────────────────────────────────

Current version:
  Latest: 1.4.0
  Channel: production

Downloads:
  Total: 12847
  Today: 1203
  Active installs: 9512

Recent activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)
```

Les chiffres, le canal et l’activité sont ceux que renvoie votre backend. Le bloc d’activité récente n’apparaît que si la liste contient des entrées.

## Format de la réponse `/api/stats`

Tous les champs sont facultatifs : une version absente s’affiche `N/A`, un canal absent `production`, un compteur absent `0`.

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

## Pourquoi une seule lecture

Jusqu’à la version 5.0.3, `monitor` relisait toutes les cinq secondes. Une minuterie est en retard d’au plus son intervalle et coûte à chaque terminal ouvert toute la journée ; depuis la version 5.0.4, la commande lit donc une seule fois. Pour des chiffres qui bougent au fil des publications, le tableau de bord hébergé relit dès que le service annonce un changement.

## Erreurs courantes

| Erreur | Cause | Solution |
|---|---|---|
| `Error: --server URL is required` | `--server` manque. | Ajoutez-le : `--server https://your-backend.example.com`. |
| `<url> has no /api/stats route.` | Le backend a répondu 404. Le service hébergé, `server start` et les modèles de `backend create` n’ont pas cette route. | Servez la route depuis votre backend, ou utilisez le tableau de bord hébergé. |
| `Could not read the statistics: fetch failed` | Erreur réseau, échec DNS, serveur injoignable ou échec TLS. | Vérifiez l’URL ; lancez `curl` sur la même URL depuis la même machine. |
| `Could not read the statistics: the server answered 401` | Le backend exige une clé et `--key` manque ou est incorrect. | Passez `--key <api-key>`. |
| `Could not read the statistics: the server answered 500` | Erreur du backend. | Consultez les journaux du backend. |

## Remarques et limites

- **Une seule route.** La CLI lit uniquement `/api/stats` ; aucune option ne change le chemin.
- **Pas de filtre.** Des chiffres par canal exigent que votre backend accepte un filtre comme `/api/stats?channel=staging` ; la CLI n’a pas d’option `--channel`.
- **Couleurs.** Définissez `NO_COLOR=1` pour un affichage sans couleur.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
