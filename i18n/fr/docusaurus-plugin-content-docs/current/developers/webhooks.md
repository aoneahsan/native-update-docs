---
title: Webhooks
description: "Native Update envoie des requêtes POST signées à votre serveur lors des changements de bundles, d’applications et de clés. Événements, vérification, relances et journal."
topics: [developers, webhooks, standard webhooks]
keywords: [webhooks native-update, webhook OTA, déploiement de bundle, vérifier Standard Webhooks Node, vérifier Standard Webhooks PHP]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Webhooks

**Un webhook est une requête `POST` signée que Native Update envoie à votre serveur lorsqu’un événement choisi se produit** : arrivée d’un bundle, modification d’un déploiement progressif ou révocation d’une clé. Votre serveur vérifie la signature, répond `2xx`, puis effectue l’action voulue, comme informer une équipe ou mettre à jour un tableau de bord.

## Ajouter une adresse {#add}

1. Dans le tableau de bord, ouvrez **Webhooks** dans l’espace Développeur, puis choisissez **Ajouter une adresse**.
2. Saisissez l’adresse `https://` de votre serveur et, éventuellement, une note.
3. Choisissez au moins un événement.
4. Copiez le secret de signature (`whsec_…`) dans la configuration de votre serveur. Un courriel confirme l’ajout de l’adresse.
5. Cliquez sur **Envoyer un test** ; la réponse apparaît dans le journal des livraisons.

L’ajout révèle un secret à l’écran : il exige une connexion datant de moins de dix minutes et, si la [connexion en deux étapes](/developers/two-step-sign-in) est activée, un code de votre application d’authentification. Les mêmes conditions s’appliquent pour afficher de nouveau le secret.

## Requête envoyée {#request}

Chaque requête est un `POST`, avec `content-type: application/json`, `user-agent: NativeUpdate-Webhooks/1.0` et trois en-têtes [Standard Webhooks](https://www.standardwebhooks.com) :

| En-tête | Contenu |
|---|---|
| `webhook-id` | Identifiant de l’événement, par exemple `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X`. Il reste identique lors des relances et de **Renvoyer** : utilisez-le pour ignorer les doublons. |
| `webhook-timestamp` | Heure d’envoi de cette tentative, en secondes Unix. |
| `webhook-signature` | `v1,` suivi d’un HMAC-SHA256 Base64 de `id.timestamp.body`. Pendant 24 heures après un renouvellement de secret, deux signatures séparées par un espace sont envoyées. |

Le corps contient toujours trois champs. `data` ne contient que les champs décrits pour son événement ; l’ajout d’une colonne dans notre base ne la divulgue pas automatiquement.

```json
{ "type": "build.rolled_out", "timestamp": "2026-11-21T09:30:00Z", "data": { "id": 1842, "version": "4.2.1" } }
```

## Vérifier la signature {#verify}

Vérifiez le corps **brut**, tel que reçu, avant toute analyse JSON. Refusez un horodatage éloigné de plus de cinq minutes de votre horloge pour empêcher la réutilisation tardive d’une requête capturée. Une [bibliothèque Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks) accepte directement le secret `whsec_` ; les deux exemples ci-dessous n’exigent aucune installation.

### Node {#verify-node}

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Returns true when the request carries a valid Native Update signature. */
export function verifyNativeUpdate(rawBody, headers, secret, toleranceSeconds = 300, now = Date.now()) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !timestamp || !signatures) return false;

  const age = Math.abs(Math.floor(now / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();

  return signatures.split(' ').some((entry) => {
    const [version, value] = entry.split(',');
    if (version !== 'v1' || !value) return false;
    const given = Buffer.from(value, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

Avec Express, lisez le corps brut sur cette route : `app.post('/hooks/native-update', express.raw({ type: 'application/json' }), …)`, puis transmettez `req.body.toString('utf8')`.

### PHP {#verify-php}

```php
<?php

/** True when the request carries a valid Native Update signature. */
function verify_native_update(string $rawBody, array $headers, string $secret, int $tolerance = 300, ?int $now = null): bool
{
    $id = $headers['webhook-id'] ?? '';
    $timestamp = $headers['webhook-timestamp'] ?? '';
    $signatures = $headers['webhook-signature'] ?? '';
    if ($id === '' || $timestamp === '' || $signatures === '' || ! ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > $tolerance) {
        return false;
    }

    $key = base64_decode(substr($secret, strlen('whsec_')), true);
    if ($key === false) {
        return false;
    }
    $expected = base64_encode(hash_hmac('sha256', $id.'.'.$timestamp.'.'.$rawBody, $key, true));

    foreach (explode(' ', $signatures) as $entry) {
        [$version, $value] = array_pad(explode(',', $entry, 2), 2, '');
        if ($version === 'v1' && hash_equals($expected, $value)) {
            return true;
        }
    }

    return false;
}
```

Appelez cette fonction avec `file_get_contents('php://input')` et des en-têtes en minuscules (`array_change_key_case(getallheaders())`). Dans Laravel, utilisez `$request->getContent()` et `$request->header('webhook-id')`.

### Vérifier avec une valeur connue {#test-vector}

Les deux fonctions doivent renvoyer `true` pour la requête suivante, produite par Native Update. Il s’agit du secret public d’essai de la spécification Standard Webhooks, jamais d’un vrai secret. Passez `now = 1795253400000` en Node ou `1795253400` en PHP, car l’horodatage est ancien.

| | |
|---|---|
| Clé secrète | `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw` |
| `webhook-id` | `msg_2LJlAeVbqWVuJ7mH0u3SxZ5X` |
| `webhook-timestamp` | `1795253400` |
| `webhook-signature` | `v1,gf0AyTWi1a0jE8qqq3UehYGYB+rSErV+FnUry1JzDCs=` |

Corps exact, octet pour octet :

```json
{"type":"webhook.test","timestamp":"2026-11-21T09:30:00Z","data":{"address":"wh_k3v9q2m8x1p7r4tz","message":"A test from Native Update. Your server checked its signature if it answers 2xx."}}
```

Modifiez un seul caractère du corps : les deux fonctions doivent alors renvoyer `false`.

## Tous les événements {#events}

Chaque exemple montre le corps complet. Les identifiants, dates et nombres sont fictifs.

### `build.uploaded` {#build-uploaded}

Un bundle a été envoyé et ses contrôles ont commencé. S’il est validé immédiatement, l’événement `build.rolled_out` suit.

```json
{
  "type": "build.uploaded",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "processing",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.rolled_out` {#build-rolled-out}

Le bundle a passé les contrôles et les appareils de son canal peuvent le récupérer.

```json
{
  "type": "build.rolled_out",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1842,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "staging",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.failed` {#build-failed}

Les contrôles du bundle ont échoué, par exemple à cause d’une signature incorrecte.

```json
{
  "type": "build.failed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `build.promoted` {#build-promoted}

Une version a été copiée vers un autre canal. `data` décrit la nouvelle version ; `promoted_from_id` indique la version d’origine.

```json
{
  "type": "build.promoted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.rollout_changed` {#build-rollout-changed}

Le déploiement progressif a été élargi, réduit, suspendu ou repris, manuellement ou après une suspension automatique liée à des démarrages échoués. Une suspension porte `status: "paused"`.

```json
{
  "type": "build.rollout_changed",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1843,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.1",
    "channel": "production",
    "status": "active",
    "rollout_percentage": 40,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 318,
    "install_count": 301,
    "rollback_count": 2,
    "promoted_from_id": 1842,
    "created_at": "2026-11-21T10:02:17+00:00"
  }
}
```

### `build.deleted` {#build-deleted}

Une version a été supprimée. `data` décrit son état avant la suppression.

```json
{
  "type": "build.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 1844,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "version": "4.2.2",
    "channel": "staging",
    "status": "failed",
    "rollout_percentage": 100,
    "mandatory": false,
    "payload_type": "web_bundle",
    "file_size": 2481337,
    "download_count": 0,
    "install_count": 0,
    "rollback_count": 0,
    "promoted_from_id": null,
    "created_at": "2026-11-21T09:28:41+00:00"
  }
}
```

### `app.created` {#app-created}

Une application a été créée.

```json
{
  "type": "app.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `app.deleted` {#app-deleted}

Une application a été supprimée avec ses versions et ses clés. Aucun événement `build.deleted` ou de clé séparé n’est envoyé pour ces éléments.

```json
{
  "type": "app.deleted",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Checkout",
    "bundle_id": "com.example.checkout",
    "description": "Customer checkout app",
    "platform": "both",
    "channels": [
      "production",
      "staging"
    ],
    "created_at": "2026-11-21T09:12:05+00:00"
  }
}
```

### `api_key.created` {#api-key-created}

Une clé `nu_app_` a été créée pour une application. La clé elle-même ne figure jamais dans un webhook.

```json
{
  "type": "api_key.created",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.rotated` {#api-key-rotated}

Le secret d’une clé d’application a changé. L’ancien cesse immédiatement de fonctionner ; `key_preview` montre le début du nouveau.

```json
{
  "type": "api_key.rotated",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_4b7e90c2f15da...",
    "status": "active",
    "restrictions": null,
    "last_used_at": null,
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `api_key.revoked` {#api-key-revoked}

Une clé d’application a été révoquée et a immédiatement cessé de fonctionner.

```json
{
  "type": "api_key.revoked",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "id": 311,
    "app_id": "3f6c2a91-8d4e-4b7a-9c15-62e0d7a4b8f3",
    "name": "Production app key",
    "key_preview": "nu_app_9f2c41d07ab3e...",
    "status": "revoked",
    "restrictions": null,
    "last_used_at": "2026-11-21T11:40:03+00:00",
    "created_at": "2026-11-21T09:14:52+00:00"
  }
}
```

### `webhook.test` {#webhook-test}

Envoyé uniquement lorsque vous cliquez sur **Envoyer un test**, à cette seule adresse.

```json
{
  "type": "webhook.test",
  "timestamp": "2026-11-21T09:30:00Z",
  "data": {
    "address": "wh_k3v9q2m8x1p7r4tz",
    "message": "A test from Native Update. Your server checked its signature if it answers 2xx."
  }
}
```

## Réponses, relances et désactivation {#retries}

- **Livré :** toute réponse `2xx` reçue en moins de dix secondes.
- **Échec :** toute autre réponse, y compris une redirection, qui n’est jamais suivie. Native Update conserve uniquement le statut et les quatre premiers kilo-octets du corps de réponse, sans les en-têtes.
- **Relances :** huit tentatives au total : une immédiate, puis après 5 secondes, 5 minutes, 30 minutes, 2 heures, 5 heures, 10 heures et encore 10 heures. Le `webhook-id` reste identique.
- **`410 Gone`** désactive immédiatement l’adresse.
- **Cinq jours d’échecs consécutifs** désactivent également l’adresse. Dans les deux cas, un courriel indique la dernière réponse et le nombre d’événements non envoyés.

La **réactivation** vérifie de nouveau l’adresse et envoie les nouveaux événements. Ceux survenus pendant la désactivation restent dans le journal ; **Renvoyer** permet de retransmettre chacun avec son `webhook-id` d’origine.

## Suspendre {#pause}

**Suspendre** arrête les envois sans supprimer l’adresse. Les événements survenus pendant la suspension sont consignés comme **ignorés**, sans être envoyés. Après **Reprendre**, vous pouvez les retransmettre depuis le journal. Une adresse suspendue ou désactivée compte toujours dans la limite de votre formule.

## Renouveler le secret de signature {#rotate}

**Créer un nouveau secret** attribue un autre `whsec_…` à l’adresse. Pendant 24 heures, chaque requête contient deux signatures, une par secret, afin de permettre la transition de votre serveur. Ensuite, seul le nouveau secret signe les requêtes.

## Adresses refusées {#refused}

Native Update contrôle l’adresse lors de son ajout et avant chaque envoi, puis se connecte uniquement aux adresses contrôlées :

- `https://` uniquement, sur le port 443 ou 8443, avec au plus 2 048 caractères.
- Aucun nom d’utilisateur ou mot de passe dans l’adresse : vérifiez les requêtes au moyen du secret de signature.
- Aucune adresse locale ou privée : boucle locale, plages privées, liens locaux (dont les métadonnées cloud), NAT d’opérateur, plages de documentation et de multidiffusion, IPv4 encapsulées dans IPv6 et formes numériques telles que `2130706433`. Un nom d’hôte est refusé si l’une des adresses auxquelles il mène appartient à ces plages.
- Aucun hôte de Native Update, ni nom `localhost`, `.local` ou `.internal`.

Un envoi refusé compte comme un échec ; aucune donnée n’est lue à cette adresse.

## Journal des livraisons {#log}

La page **Webhooks** affiche les 50 dernières requêtes, filtrables par adresse et par résultat (livré, échoué, en attente, ignoré). Chaque entrée indique le corps envoyé, le statut de réponse du serveur, la durée et la prochaine tentative. Les journaux sont conservés 30 jours.
