---
sidebar_position: 2
title: API publique — points de terminaison
description: "Toutes les routes de l’API publique de gestion avec exemples curl : jetons, applications, clés, bundles, déploiements et tâches."
keywords: [points de terminaison native-update, API envoi OTA, création application API, gestion clés API, clé signature, sauvegarde keystore, promouvoir build, déploiement progressif]
last_update:
  date: 2026-07-23
  author: Native Update team
---

# Points de terminaison

URL de base : `https://nativeupdatebe.aoneahsan.com/api/public/v1`.
Chaque requête porte `Authorization: Bearer nu_pat_…`.

Les exemples utilisent :

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
export NU=https://nativeupdatebe.aoneahsan.com/api/public/v1
```

`{app}` accepte l’identifiant numérique ou `app_id`, UUID attribué par Native Update lors de la création de l’application, par exemple `07a6b603-fefc-4d0d-941e-8989a59ca780`. Utilisez l’UUID dans CI : il reste stable pendant la vie de l’application. Une nouvelle application reçoit un nouvel UUID. Une valeur comme `com.example.app` est le `bundle_id`.

## Jeton

### `GET /token`

Décrit le jeton et ce qu’il peut gérer. Appelez cette route en premier pour découvrir les identifiants d’applications et les droits de suppression.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/token
```

```json
{ "data": {
  "name": "GitHub Actions",
  "permissions": ["manage"],
  "all_apps": false,
  "apps": [{ "id": 12, "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780", "name": "Example" }],
  "last_used_at": "2026-07-16T09:12:44+00:00",
  "expires_at": null,
  "created_at": "2026-07-16T08:00:00+00:00"
} }
```

`all_apps: true` donne accès à toutes vos applications, y compris celles créées plus tard. Dans ce cas, `apps` ne montre que la situation actuelle. Le secret du jeton n’est jamais renvoyé ici ; copiez-le depuis le tableau de bord.

## Applications

### `GET /apps`

Applications accessibles au jeton, paginées par 20 (50 au maximum).

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" "$NU/apps?per_page=50"
```

### `GET /apps/{app}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": {
  "id": 12,
  "app_id": "07a6b603-fefc-4d0d-941e-8989a59ca780",
  "bundle_id": "com.example.app",
  "name": "Example",
  "platform": "android",
  "platforms": ["android", "ios"],
  "channels": ["production", "staging"],
  "created_at": "2026-06-01T10:00:00+00:00"
} }
```

### `POST /apps` — créer

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example","bundle_id":"com.example.app","platform":"both"}' \
  $NU/apps
```

| Champ | Obligatoire | Précision |
|---|---|---|
| `name` | oui | Nom affiché. |
| `bundle_id` | non | Identifiant de paquet en DNS inversé, unique sur la plateforme et immuable une fois défini. |
| `platform` | non | `ios`, `android` ou `both` (défaut). |
| `description` | non | Texte libre. |

Renvoie **201** et la nouvelle application. Un jeton limité à des applications précises est automatiquement autorisé sur celle qu’il crée.

| Statut | Code | Cause |
|---|---|---|
| 409 | `BUNDLE_ID_TAKEN` | `bundle_id` appartient déjà à une application. |
| 422 | `APP_LIMIT_REACHED` | Limite d’applications de votre formule atteinte. |

### `PATCH /apps/{app}` — modifier

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Example (renamed)","platform":"android"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

Modifie `name`, `platform` et `description`. **`bundle_id` est immuable** et n’est pas accepté. Renvoie **200** avec l’application modifiée.

### `DELETE /apps/{app}`

Exige la permission **`apps.delete`**, sinon `403 TOKEN_PERMISSION_DENIED`.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780
```

```json
{ "data": { "deleted": true, "id": 12 } }
```

Suppression définitive **en cascade** : les versions et clés API de l’application disparaissent aussi.

## Versions

### `GET /apps/{app}/builds`

Versions les plus récentes d’abord. Filtres `channel` et `status`.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  "$NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds?channel=production&status=active"
```

| Paramètre | Valeurs |
|---|---|
| `channel` | `production`, `staging`, `development` |
| `status` | `uploading`, `processing`, `active`, `archived`, `failed`, `paused` |
| `per_page` | 1 à 50 ; défaut 20 |
| `page` | Numéro de page |

Une valeur `channel` ou `status` inconnue renvoie 422 ; le filtre n’est pas ignoré silencieusement.

### `GET /apps/{app}/builds/{build}`

```json
{ "data": {
  "id": 42,
  "version": "1.2.0",
  "channel": "production",
  "status": "active",
  "checksum": "e3b0c44298fc1c14…",
  "checksum_algorithm": "SHA-256",
  "signature": "…",
  "file_size": 2438012,
  "release_notes": "Bug fixes",
  "min_native_version": null,
  "payload_type": "web_bundle",
  "rollout_percentage": 100,
  "mandatory": false,
  "promoted_from_id": null,
  "created_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/builds` — envoyer

Toujours mis en file. Renvoie **202** avec une tâche à suivre ; voir [Tâches asynchrones](/public-api/async-jobs).

```bash
curl -X POST \
  -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" \
  -F "version=1.2.0" \
  -F "channel=production" \
  -F "release_notes=Bug fixes" \
  -F "rollout_percentage=10" \
  -F "signature=$(python3 -c 'import json,sys;print(json.load(open("bundle.sig"))["signature"])')" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds
```

| Champ | Obligatoire | Précision |
|---|---|---|
| `file` | oui | Bundle `.zip`, 100 Mo maximum par défaut. |
| `version` | oui | Version sémantique stricte, par exemple `1.2.0`, **plus récente** que la version en tête du canal. |
| `channel` | oui | `production`, `staging`, `development`. |
| `release_notes` | non | Au plus 5 000 caractères. |
| `min_native_version` | non | Version native minimale. |
| `payload_type` | non | `web_bundle` (défaut) : code Capacitor ou React Native. `assets` : fichiers lus par une application Android native ou Flutter, jamais du code. Un appareil ne reçoit qu’une version applicable par son SDK. |
| `rollout_percentage` | non | De 1 à 100 ; défaut 100. |
| `mandatory` | non | Marque la version comme obligatoire dans les métadonnées de l’appareil. L’application hôte décide comment appliquer cette règle ; le SDK ne l’installe pas automatiquement. Défaut `false`. |
| `signature` | non | Signature détachée Base64 des octets du bundle, RSA-SHA256 (depuis **4.1.0**). |

:::tip Deux modèles de signature
Si l’application possède une **clé de signature côté serveur**, celui-ci signe chaque bundle et ce champ peut rester vide. Si vous signez **localement** avec `native-update bundle sign`, gardez la clé privée chez vous, intégrez la partie publique au binaire et envoyez la signature ici. La valeur fournie **prime sur la signature côté serveur**.

La CLI récupère automatiquement le fichier `.sig` placé à côté du bundle et **refuse** l’envoi si sa somme de contrôle ne correspond pas au bundle.

Le serveur ne vérifie **pas** votre signature : il n’a pas votre clé publique. La vérification se fait sur l’appareil, avec la clé intégrée à l’application. Avant 4.1.0, il était impossible d’envoyer une signature locale ; `requireSignature: true` ne pouvait donc pas être satisfait par ce modèle.
:::

```json
{ "data": {
  "job_id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "build": { "id": 42, "version": "1.2.0", "status": "processing" }
} }
```

Deux refus sont immédiats, avant la création d’une tâche :

| Statut | Code | Cause |
|---|---|---|
| 409 | `VERSION_ALREADY_EXISTS` | Version déjà présente sur le canal. |
| 422 | `VERSION_NOT_NEWER` | Version pas plus récente que la version active en tête du canal. |

La règle de progression monotone empêche de republier par erreur une ancienne version vulnérable sur un canal actif.

### `PATCH /apps/{app}/builds/{build}` — suspendre, reprendre, archiver

```bash
# Arrêter immédiatement la diffusion d’une version problématique
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"paused"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

| Champ | Valeurs |
|---|---|
| `status` | `active`, `paused`, `archived`. |
| `release_notes` | Au plus 5 000 caractères. |
| `min_native_version` | Chaîne ou `null`. |
| `mandatory` | Booléen. |

Seules les versions `active` sont proposées aux appareils ; une suspension prend effet au prochain contrôle. Activer manuellement une version encore `uploading`, `processing` ou `failed` renvoie **422 `BUILD_NOT_READY`**. Seule la fin de la tâche d’envoi peut la rendre active.

### `POST /apps/{app}/builds/{build}/promote`

Copie une version dans un autre canal sans nouvel envoi ; la nouvelle entrée référence le même objet stocké.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_channel":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/promote
```

Renvoie **201** et la nouvelle version ; `promoted_from_id` désigne l’origine. Une promotion dans le même canal donne `422 ALREADY_IN_CHANNEL`.

### `PATCH /apps/{app}/builds/{build}/rollout`

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"rollout_percentage":25}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42/rollout
```

| Champ | Valeurs |
|---|---|
| `rollout_percentage` | 0 à 100 ; progression possible 10 → 25 → 50 → 100. `0` arrête la diffusion. |
| `enabled` | Booléen ; `false` suspend et `true` reprend sans changer le pourcentage. |

Envoyez un champ ou les deux. La suspension empêche de nouveaux appareils de récupérer la version ; la reprise conserve le même pourcentage.

### `DELETE /apps/{app}/builds/{build}`

Exige **`builds.delete`**, sinon `403 TOKEN_PERMISSION_DENIED`.

```bash
curl -X DELETE -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/builds/42
```

La suppression est définitive et le bundle stocké est nettoyé en arrière-plan. Une promotion sur un autre canal continue de fonctionner : le nettoyage tient compte du partage de l’objet.

## Clés API

Les clés d’application `nu_app_…` authentifient le plugin auprès du service de mises à jour des appareils. Vous pouvez les créer, renouveler, afficher, restreindre et retirer ici. Le secret complet n’apparaît qu’à la création, au renouvellement et lors de l’affichage explicite.

### `GET /apps/{app}/api-keys`

Liste les clés avec leurs champs non secrets.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": [ {
  "id": 5,
  "name": "production",
  "key_preview": "nu_app_9f…c2",
  "status": "active",
  "recoverable": true,
  "restrictions": { "origins": ["https://app.example.com"] },
  "unrestricted": false,
  "blocked_count": 0,
  "last_blocked_at": null,
  "last_blocked_reason": null,
  "last_used_at": "2026-07-16T09:00:00+00:00",
  "rotated_at": null,
  "created_at": "2026-06-01T10:00:00+00:00"
} ] }
```

### `POST /apps/{app}/api-keys` — créer

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"production"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys
```

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

Renvoie **201**. `plaintext_key` est la clé entière ; elle n’apparaît qu’ici et dans `reveal`.

| Statut | Code | Cause |
|---|---|---|
| 422 | `MAX_KEYS_REACHED` | **Trois clés actives** au maximum par application ; renouvelez ou retirez-en une. |
| 429 | `KEY_ACTION_RATE_LIMITED` | Trop d’opérations sur les clés ; respectez `Retry-After`. |

### `GET /apps/{app}/api-keys/{key}`

Renvoie une seule clé, avec les mêmes champs non secrets que la liste.

### `POST /apps/{app}/api-keys/{key}/rotate`

Crée un nouveau secret et invalide l’ancien immédiatement. Renvoie **200**.

```json
{ "data": { "id": 6, "name": "production", "status": "active", "plaintext_key": "nu_app_…" } }
```

### `POST /apps/{app}/api-keys/{key}/reveal`

Affiche de nouveau le secret d’une clé récupérable. Renvoie **200**.

```json
{ "data": { "id": 6, "plaintext_key": "nu_app_…" } }
```

Une ancienne clé créée avant cette fonction renvoie **409 `PLAINTEXT_UNAVAILABLE`**. Renouvelez-la pour obtenir un secret copiable.

### `PATCH /apps/{app}/api-keys/{key}/restrictions`

Limite une clé à certains clients ou retire cette limite. Le [guide des restrictions](/how-to/restrict-api-keys) détaille le modèle.

```bash
curl -X PATCH -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
        "origins": ["https://app.example.com", "https://*.example.com"],
        "android": [{ "package_name": "com.example.app", "sha256": ["AB:CD:…"] }],
        "ios": [{ "bundle_id": "com.example.app" }]
      }' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/api-keys/6/restrictions
```

| Champ | Précision |
|---|---|
| `origins` | Origines Web autorisées, avec protocole et port **exacts**. `http://` seulement pour les hôtes locaux ; hôte exact ou joker `https://*.example.com`. |
| `android` | `[{ package_name, sha256?: [], sha1?: [] }]`. |
| `ios` | `[{ bundle_id, team_id? }]`. |

Un **corps vide retire toutes les restrictions** : la clé fonctionne alors de partout. Renvoie **200** avec la clé modifiée.

### `POST /apps/{app}/api-keys/{key}/revoke` · `POST …/deprecate`

`revoke` désactive immédiatement la clé ; `deprecate` la marque pour retrait tout en la laissant fonctionner. Les deux renvoient **200** avec la clé modifiée.

### `DELETE /apps/{app}/api-keys/{key}`

Exige **`keys.delete`**, sinon `403 TOKEN_PERMISSION_DENIED`.

```json
{ "data": { "deleted": true, "id": 6 } }
```

Une clé absente renvoie `404 KEY_NOT_FOUND`.

## Clé de signature

Chaque application possède au maximum une clé de signature active. Seules la clé **publique** et son empreinte sont renvoyées ; la clé privée ne quitte jamais le serveur.

### `GET /apps/{app}/signing-key`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

Sans clé, la réponse est **200**, pas 404 :

```json
{ "data": { "configured": false } }
```

Avec une clé :

```json
{ "data": {
  "configured": true,
  "id": 3,
  "name": "release",
  "public_key": "-----BEGIN PUBLIC KEY-----\n…",
  "fingerprint": "e3b0c44298fc1c14…",
  "status": "active",
  "created_at": "2026-06-01T10:00:00+00:00",
  "rotated_at": null
} }
```

### `POST /apps/{app}/signing-key` — créer

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key
```

Renvoie **201**. Une clé déjà présente donne **409 `SIGNING_KEY_EXISTS`** ; renouvelez-la.

### `POST /apps/{app}/signing-key/rotate`

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"release-2027"}' \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/signing-key/rotate
```

Renvoie **200** et la nouvelle clé publique. Sans clé active, renvoie **409 `NO_ACTIVE_SIGNING_KEY`** ; créez-en une d’abord.

## Sauvegarde du keystore

Conservez une copie ZIP du keystore de signature Android pour la récupérer sur une machine CI ou la transmettre à un nouveau membre de l’équipe. Le ZIP reste **privé** et n’est renvoyé qu’en flux par l’API, jamais par une URL publique.

### `GET /apps/{app}/keystore`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

Sans sauvegarde :

```json
{ "data": { "configured": false } }
```

Avec sauvegarde, seules les métadonnées sont renvoyées :

```json
{ "data": {
  "configured": true,
  "original_name": "example-release.zip",
  "size_bytes": 4821,
  "sha256": "e3b0c44298fc1c14…",
  "uploaded_at": "2026-07-16T09:00:00+00:00"
} }
```

### `POST /apps/{app}/keystore` — envoyer ou remplacer

Requête multipart. Le champ `file` est **obligatoire** et doit contenir un **ZIP de 10 Mo maximum**. Un nouvel envoi remplace la sauvegarde précédente.

```bash
curl -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./example-release.zip" \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore
```

Renvoie **201** et les métadonnées. Un autre format donne **422 `KEYSTORE_MUST_BE_ZIP`**.

### `GET /apps/{app}/keystore/download`

Renvoie le ZIP en flux `application/zip` depuis le stockage privé, sans exposer de lien public.

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -o keystore.zip \
  $NU/apps/07a6b603-fefc-4d0d-941e-8989a59ca780/keystore/download
```

Sans sauvegarde : **404 `KEYSTORE_NOT_FOUND`**.

### `DELETE /apps/{app}/keystore`

```json
{ "data": { "deleted": true } }
```

## Tâches

### `GET /jobs/{jobId}`

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" $NU/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production" },
  "error": null,
  "status_url": "https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…",
  "queued_at": "2026-07-16T09:00:00+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

Tout jeton autorisé sur l’application peut lire ses tâches ; renouveler un jeton ne fait donc pas perdre le suivi d’un déploiement en cours.

## Erreurs

| Statut | Code | Signification |
|---|---|---|
| 401 | `MISSING_ACCESS_TOKEN` | Aucun jeton transmis. |
| 401 | `INVALID_ACCESS_TOKEN_FORMAT` | Jeton différent de `nu_pat_…` ; `nu_app_…` appartient à l’API des appareils. |
| 401 | `INVALID_ACCESS_TOKEN_CHECKSUM` | Jeton tronqué ou mal saisi. |
| 401 | `ACCESS_TOKEN_NOT_FOUND` | Inconnu ou révoqué. |
| 401 | `ACCESS_TOKEN_INVALID` | Expiré. |
| 403 | `ACCOUNT_SUSPENDED` | Le compte auquel appartient le jeton est suspendu. |
| 403 | `TOKEN_PERMISSION_DENIED` | Permission facultative manquante (`builds.delete`, `apps.delete`, `keys.delete`) ; voir `details.required_permission`. |
| 404 | `APP_NOT_FOUND`, `BUILD_NOT_FOUND`, `KEY_NOT_FOUND`, `KEYSTORE_NOT_FOUND`, `JOB_NOT_FOUND` | Élément absent **ou** hors des applications autorisées au jeton. |
| 409 | `VERSION_ALREADY_EXISTS`, `BUNDLE_ID_TAKEN`, `SIGNING_KEY_EXISTS`, `NO_ACTIVE_SIGNING_KEY`, `PLAINTEXT_UNAVAILABLE` | Conflit ou condition préalable manquante. |
| 422 | `VERSION_NOT_NEWER`, `ALREADY_IN_CHANNEL`, `APP_LIMIT_REACHED`, `MAX_KEYS_REACHED`, `BUILD_NOT_READY`, `KEYSTORE_MUST_BE_ZIP` | Opération refusée en raison des données fournies. |
| 429 | `KEY_ACTION_RATE_LIMITED`, — | Fréquence dépassée : 120 requêtes/minute, 30 envois/heure ou limite par action de clé ; voir `Retry-After`. |
| 500 | `UPLOAD_FAILED` | Le bundle n’a pas pu être accepté pour traitement. |
