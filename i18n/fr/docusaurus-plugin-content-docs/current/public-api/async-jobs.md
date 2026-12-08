---
sidebar_position: 3
title: API publique — Tâches en attente
description: "Les téléversements renvoient 202 avec un identifiant de tâche. Suivez son cycle de vie sans interroger à intervalle fixe et traitez les échecs de préparation."
keywords: [Native Update tâches asynchrones, 202 accepted, signal d’état de tâche, déploiement CI]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# Tâches en attente

Le téléversement d’un bundle prend du temps : le serveur calcule son empreinte, le signe avec la clé de votre application et le stocke. Garder la requête HTTP ouverte ferait expirer un gros bundle sur une liaison lente. L’API publique **place donc chaque téléversement en file** et vous remet une tâche à suivre.

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202 signifie accepté, pas publié

Une réponse 202 signifie que le serveur a reçu votre bundle. La version existe immédiatement avec l’état `processing`, mais **les appareils ne la voient pas** : seules les versions `active` leur sont proposées. Elle devient disponible lorsque la tâche passe à `completed`.

Ne considérez donc jamais 202 comme une publication réussie. Suivez la tâche jusqu’à son résultat.

## La lire, puis écouter

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production",
              "status": "active", "checksum": "e3b0c442…", "file_size": 2438012 },
  "error": null,
  "queued_at": "2026-07-16T09:00:00+00:00",
  "started_at": "2026-07-16T09:00:03+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

| État | Sens | Action |
|---|---|---|
| `pending` | En attente, pas encore commencée | Attendre le signal suivant |
| `processing` | Signature et stockage en cours | Attendre le signal suivant |
| `completed` | **Disponible.** `result` contient la version | Arrêter : réussite |
| `failed` | Toutes les tentatives ont échoué ; `error` explique pourquoi | Arrêter : faire échouer la compilation |

`live` indique où le service annonce les changements de cette tâche : un sujet Supabase Realtime Broadcast propre à votre compte. Rejoignez `realtime:<topic>` sur `socket` avec `key` (une clé publiable qui n’ouvre que des sujets de signal publics), lisez la tâche une fois après la connexion, puis à chaque `signal` dont `kind` vaut `"jobs"`. Le message dit seulement « relisez » ; la réponse, c’est la lecture de la tâche. Le traitement prend généralement bien moins d’une minute. Arrêtez-vous à `completed` ou `failed` : ces états sont finaux.

`live` vaut `null` lorsque votre jeton appartient à un autre compte que celui qui a lancé la tâche, ou lorsque le serveur n’envoie aucun signal (un backend auto-hébergé sans Realtime). Lisez alors la tâche à intervalles croissants — 2 s, 4 s, jusqu’à 30 s — avec une limite de temps, comme la boucle shell ci-dessous.

## En cas d’échec

Une tâche en échec est réessayée **3 fois** avec attente croissante (60 secondes, puis 300 secondes), pour supporter une brève indisponibilité du stockage. Si toutes les tentatives échouent :

- la tâche passe à `failed`, et `error` précise la cause ;
- la version passe à `failed` et **ne devient jamais active** : un bundle défectueux n’atteint pas les appareils ;
- le propriétaire de l’application reçoit un e-mail.

Corrigez le problème, puis téléversez à nouveau avec le même numéro de version. Une version en échec ne réserve pas ce numéro indéfiniment.

## En intégration continue

Utilisez `--wait` et fiez-vous au code de sortie :

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

`--wait` rejoint le sujet `live` de la tâche, relit la tâche à chaque signal, puis sort avec 0 pour `completed` et 1 pour `failed`. Si la machine CI ne peut pas joindre le socket, la commande lit à intervalles croissants, avec la même limite de dix minutes. Sans cet indicateur, elle se termine dès l’acceptation du téléversement, et un échec ultérieur pourrait paraître réussi.

Vous écrivez votre propre client en shell, sans WebSocket ? Lisez à intervalles croissants et abandonnez à une limite de temps :

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

gap=2; deadline=$(( $(date +%s) + 600 ))
while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
  esac
  [ "$(date +%s)" -ge "$deadline" ] && { echo "timed out"; exit 1; }
  sleep "$gap"; gap=$(( gap * 2 > 30 ? 30 : gap * 2 ))
done
```

Gardez la limite. Une tâche qui ne se termine jamais doit faire échouer la chaîne CI, pas la bloquer sans fin.

## Visibilité

Tout jeton autorisé à gérer l’application peut voir sa tâche, pas seulement celui qui l’a créée. Remplacer un jeton n’isole donc pas un déploiement déjà lancé. Une tâche d’une application hors de la portée du jeton renvoie 404, comme toute autre ressource inaccessible.
