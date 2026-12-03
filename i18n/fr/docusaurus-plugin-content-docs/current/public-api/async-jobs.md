---
sidebar_position: 3
title: API publique — Tâches en attente
description: "Les téléversements renvoient 202 avec un identifiant de tâche. Suivez son cycle de vie et traitez les échecs de préparation."
keywords: [Native Update tâches asynchrones, 202 accepted, état tâche, déploiement CI]
last_update:
  date: 2026-07-16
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

## Consulter la tâche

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
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

| État | Sens | Action |
|---|---|---|
| `pending` | En attente, pas encore commencée | Continuer à consulter |
| `processing` | Signature et stockage en cours | Continuer à consulter |
| `completed` | **Disponible.** `result` contient la version | Arrêter : réussite |
| `failed` | Toutes les tentatives ont échoué ; `error` explique pourquoi | Arrêter : faire échouer la compilation |

Consultez l’état environ toutes les 5 secondes. Le traitement prend généralement bien moins d’une minute ; le worker récupère les tâches chaque minute, laissez donc un peu de marge avant de conclure à un problème. Arrêtez-vous à `completed` ou `failed` : ces états sont finaux.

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
  --app com.example.app \
  --version 1.2.0 \
  --wait
```

`--wait` consulte l’état jusqu’à la fin : la commande sort avec 0 pour `completed` et 1 pour `failed`. Sans cet indicateur, elle se termine dès l’acceptation du téléversement, et un échec ultérieur pourrait paraître réussi.

Si vous écrivez votre propre client, suivez la même forme :

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/com.example.app/builds" | jq -r '.data.job_id')

while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
    *)         sleep 5 ;;
  esac
done
```

Donnez une limite de temps à la boucle. Une tâche qui ne se termine jamais doit faire échouer la chaîne CI, pas la bloquer sans fin.

## Visibilité

Tout jeton autorisé à gérer l’application peut voir sa tâche, pas seulement celui qui l’a créée. Remplacer un jeton n’isole donc pas un déploiement déjà lancé. Une tâche d’une application hors de la portée du jeton renvoie 404, comme toute autre ressource inaccessible.
