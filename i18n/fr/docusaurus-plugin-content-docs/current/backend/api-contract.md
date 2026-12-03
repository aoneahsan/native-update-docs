---
sidebar_position: 4
title: Contrat API
description: "Contrat HTTP des mises à jour Native Update : requêtes des appareils, réponses, authentification, codes d’erreur et signification des champs."
keywords: [contrat API native-update, API OTA Capacitor, URL signée, authentification clé API]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Contrat API

Cette page décrit la vérification des mises à jour v5 par les appareils et les routes connexes du service hébergé. Un backend autohébergé peut respecter le même contrat côté appareil. Le petit exemple Express omet toutefois plusieurs contrôles du service hébergé, et sa route de téléversement diffère de l’API de gestion.

Les noms des champs comptent : une réponse mal formée peut empêcher le SDK de lire une mise à jour. Lisez le contrat avant de construire ou d’auditer un backend.

:::note Cette page concerne les appareils
Ces points d’accès sont appelés par **l’application** avec une clé API `nu_app_…`.

La gestion des versions depuis une CI ou un script utilise une autre partie du service hébergé, avec un jeton `nu_pat_…`. Consultez l’[API publique de gestion](/public-api/overview). Les deux familles de jetons ne sont pas interchangeables.
:::

## Conventions

Le serveur et les téléchargements destinés aux appareils utilisent HTTPS. Le SDK refuse les URL de mise à jour non HTTPS ; le serveur local d’inspection de la CLI n’est pas un backend v5 pour appareils.

`serverUrl` est fourni à `NativeUpdate.initialize()`. Les chemins ci-dessous lui sont relatifs. Pour le service hébergé, utilisez `https://nativeupdatebe.aoneahsan.com/api` ; le SDK ajoute `/v1/updates/check`. Un serveur autohébergé peut utiliser une origine sans `/api`.

Une réponse `200 OK` signifie aussi bien « aucune mise à jour » que « mise à jour disponible ». Le SDK lit `available` dans le corps. Réservez les codes `4xx` et `5xx` aux échecs. Employez des horodatages ISO 8601 avec fuseau pour les champs facultatifs comme `expiresAt`.

## Authentification

| Chemin | Authentification | Usage |
|---|---|---|
| `{serverUrl}/v1/updates/check` | En-tête `X-API-Key: <key>` | Recherche d’une mise à jour sur appareil. |
| `downloadUrl` signée renvoyée par la vérification | Paramètres de signature dans l’URL | Téléchargement normal du bundle via le backend. L’objet FilesHub sous-jacent est public si son URL directe est révélée. |
| API de gestion hébergée | Jeton d’accès `nu_pat_…` | Gestion des versions par la CLI. |

La clé API d’application sert aux vérifications et ne peut pas publier de bundle. L’authentification du tableau de bord ne fait pas partie du contrat côté appareil.

### Exigences pour les clés API {#api-key-requirements}

La clé est une chaîne opaque envoyée dans `X-API-Key`. Sur le service hébergé, elle n’autorise qu’une application. Le middleware recherche `apps.api_keys` par les douze premiers caractères (`key_prefix`), vérifie la clé complète contre `key_hash` avec bcrypt, puis attache l’application résolue à la requête. Les opérations suivantes doivent filtrer par `$app->id`, sans faire confiance à un identifiant envoyé par le client.

La limite par défaut est de 600 requêtes en 15 minutes. Au-delà, le middleware renvoie `429 Too Many Requests` avec `Retry-After`. La route applique aussi `throttle:600,15` avant le middleware, ce qui limite également par adresse IP.

Une clé peut être révoquée immédiatement, dépréciée avec avertissement tout en restant utilisable, ou expirée selon `expires_at`. La révocation sert en cas de fuite ; la dépréciation facilite une rotation progressive.

Pour votre propre backend, ne stockez pas les clés en clair, évitez une même clé pour les builds de développement et de production et empêchez la clé d’une application d’accéder aux bundles d’une autre.

## `GET /api/health`

Point d’accès léger, sans authentification, pour les contrôles de disponibilité.

```json
{
  "status": "ok",
  "app": "Native Update",
  "env": "production",
  "time": "2026-05-11T12:34:56.000Z"
}
```

Une réponse `200 OK` suffit. Sur un backend personnalisé, les quatre champs sont facultatifs : le SDK n’appelle jamais cette route. Renvoyez les informations utiles à votre surveillance.

## `GET {serverUrl}/v1/updates/check`

C’est la route appelée par `sync()` et `checkForUpdate()`.

| En-tête | Obligatoire | Usage |
|---|---|---|
| `X-API-Key` | oui | Identifie l’application ; `401` si absent ou invalide. |
| `X-Device-ID` | oui | Identifiant stable et opaque de l’appareil, haché par le SDK. Sert aux utilisateurs actifs et au déploiement progressif ; `400 MISSING_DEVICE_ID` si absent. |
| `X-Current-Version` | oui | Version du bundle actif ; le serveur peut s’arrêter si elle correspond déjà à la dernière. |
| `X-Platform` | oui | `ios`, `android`, `web` ou `all`, pour filtrer les builds. |
| `X-App-Version` | non | Version du binaire natif, par exemple `1.4.0`, pour `minNativeVersion`. |

Le paramètre de requête `channel` est facultatif et vaut `production` par défaut. Le SDK transmet le canal configuré.

**Aucune mise à jour :** réponse `200 OK` :

```json
{
  "available": false,
  "message": "No updates available"
}
```

Le SDK ne dépend pas du texte de `message`. Le serveur peut répondre ainsi si aucun build ne correspond au canal, si l’appareil est hors du pourcentage déployé, si sa version est déjà actuelle, si la plateforme ne correspond pas ou si `min_native_version` exige un binaire plus récent.

**Distribution suspendue pour dépassement des limites (service hébergé) :** réponse `200 OK`. Une version existe, mais le compte développeur dépasse les limites de son offre après le délai de grâce. Depuis 4.2.0, le SDK expose `held` et `heldMessage`; un SDK plus ancien voit simplement « aucune mise à jour ».

```json
{
  "available": false,
  "held": true,
  "code": "BILLING_HOLD",
  "version": "2.0.0",
  "message": "An update is available. Delivery is paused until the app's developer renews their Native Update plan."
}
```

Un serveur que vous exploitez n’a pas besoin de ce cas.

**Mise à jour disponible :** réponse `200 OK` :

```json
{
  "available": true,
  "version": "1.4.0",
  "bundleId": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "downloadUrl": "https://updates.example.com/v1/bundles/42/download?signature=…&expires=…",
  "checksum": "5f3a…b8d1",
  "signature": "AbCdEf…==",
  "signatureAlgorithm": "RSA-SHA256",
  "size": 1843921,
  "mandatory": false,
  "releaseNotes": "Bug fixes for the cart page.",
  "minNativeVersion": "1.0.0",
  "expiresAt": "2026-08-05T13:04:56.000Z",
  "delta": {
    "format": "NUDELTA/1",
    "fromVersion": "1.3.0",
    "patchUrl": "https://updates.example.com/v1/delta-patches/7/download?signature=…&expires=…",
    "patchSize": 241391,
    "patchChecksum": "9f40…2c31",
    "targetChecksum": "5f3a…b8d1"
  }
}
```

Signification des champs :

- `version` (chaîne obligatoire) : version SemVer du bundle, conservée telle quelle après installation.
- `bundleId` (chaîne obligatoire) : UUID stable et unique du bundle, utilisé pour les statistiques. Le service hébergé crée des UUIDv7.
- `downloadUrl` (URL absolue obligatoire) : le SDK l’ouvre directement. Le backend hébergé signe cette route avec une durée généralement de 30 minutes ; le SDK ne renouvelle pas l’URL. Un serveur autohébergé peut choisir un autre modèle d’accès. L’URL directe d’un objet FilesHub hébergé reste publique si elle est révélée.
- `checksum` (chaîne nécessaire à la vérification) : SHA-256 en hexadécimal minuscule du ZIP. Le SDK recalcule la somme et refuse un fichier différent.
- `signature` (chaîne requise par défaut) : signature RSA-SHA256 des octets, encodée en base64. Le SDK la vérifie avec la clé publique de confiance de l’application. Un mode non signé exige une autorisation explicite en développement et reste désactivé dans les builds natifs de publication.
- `signatureAlgorithm` (chaîne requise si `signature` est fournie) : exactement `RSA-SHA256`.
- `size` (nombre obligatoire) : taille en octets, utilisée pour calculer le pourcentage de progression.
- `mandatory` (booléen facultatif) : information destinée à la politique de l’application. `sync()` natif vérifie seulement ; l’application choisit quand télécharger et appliquer. Défaut `false`.
- `releaseNotes` (chaîne facultative) : notes libres transmises à l’interface de mise à jour.
- `minNativeVersion` (chaîne facultative) : version minimale du binaire natif. Le SDK la compare à `X-App-Version` et refuse le bundle sur un binaire plus ancien.
- `expiresAt` (chaîne ISO 8601 facultative) : date d’expiration de `downloadUrl`. Le serveur applique l’expiration ; le SDK ne renouvelle pas une URL expirée.
- `delta` (objet ou `null`) : données facultatives d’un correctif `NUDELTA/1`. L’intégrité du correctif et du bundle reconstruit est contrôlée séparément ; un échec ramène au téléchargement complet.

**Erreurs :** `400 MISSING_DEVICE_ID` si `X-Device-ID` est vide, `401` si la clé manque, est révoquée ou expirée, `429` si la limite de débit est dépassée. Exemple d’enveloppe :

```json
{ "error": { "code": "MISSING_DEVICE_ID", "message": "X-Device-ID header is required" } }
```

## `GET /v1/bundles/{build}/download` signé

Diffuse le ZIP. L’authentification provient des paramètres `signature` et `expires` de l’URL, avec `app_id`, `checksum` et `device` inclus dans la signature lors de sa création. Aucun en-tête spécial n’est requis de l’appareil. Le serveur renvoie `X-Bundle-Checksum` et `Content-Length`, utilisés pour les téléchargements repris.

Une réponse `200 OK` diffuse le ZIP avec `Content-Type: application/zip` et `Content-Disposition: attachment; filename="bundle-<version>.zip"`.

`403 Forbidden` indique une signature absente, invalide ou expirée, un `app_id` signé différent de celui du build, ou une somme signée différente de l’enregistrement serveur. `404 Not Found` indique que le fichier n’est plus dans le stockage.

La route hébergée est normalement valable 30 minutes. Si vous signez vos propres URL, prévoyez une durée suffisante pour les réseaux mobiles lents ; une durée de cinq minutes peut interrompre de grands téléchargements.

## `POST /api/v1/analytics/mau`

Enregistre un appareil actif lorsque l’application revient au premier plan, avec limitation des envois. Cette information sert à mesurer les utilisateurs actifs mensuels du service hébergé.

En-têtes : `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`, `X-Bundle-Version`. Corps non requis.

```json
{ "success": true, "recorded_at": "2026-05-11T12:34:56.000Z" }
```

La réponse est `200 OK`, ou `400 MISSING_DEVICE_ID` sans identifiant d’appareil. Le SDK ignore les erreurs réseau de cette route : elles ne bloquent pas une mise à jour. Répondez rapidement, éventuellement après mise en file d’une écriture durable.

## `POST /api/v1/analytics/download`

Enregistre l’issue de chaque tentative de téléchargement.

En-têtes : `X-API-Key`, `X-Device-ID`, `X-Platform`, `X-App-Version`.

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null
}
```

- `bundle_id` : UUID obligatoire reçu dans `bundleId` de la vérification.
- `status` : `complete` ou `failed`.
- `error` : texte facultatif de 500 caractères au plus quand `status: failed`.

Réponse `200 OK` avec `{"success": true}`, ou `404 BUILD_NOT_FOUND` si l’identifiant n’appartient pas à l’application. Le service hébergé augmente `builds.downloads_count` sur un événement réussi. Un backend personnalisé peut garder son propre compteur.

## `POST /api/v1/analytics/install`

Enregistre une installation réussie, un échec ou un retour arrière.

En-têtes identiques à ceux de `/analytics/download`.

```json
{
  "bundle_id": "0193abcd-ef01-7000-8000-aaaaaaaaaaaa",
  "status": "complete",
  "error": null,
  "previous_version": "1.3.9"
}
```

- `bundle_id` : UUID obligatoire.
- `status` : `complete`, `failed` ou `rollback`.
- `error` : texte facultatif de 500 caractères au plus en cas d’échec.
- `previous_version` : chaîne facultative de 50 caractères au plus, version quittée lors d’un retour arrière.

Réponse `200 OK` avec `{"success": true}`, ou `404 BUILD_NOT_FOUND`. Le service hébergé augmente `builds.installs_count` pour `complete` et `builds.rollbacks_count` pour `rollback`.

## Enveloppe des erreurs

Les réponses d’erreur ont cette forme :

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable explanation" } }
```

`code` est une chaîne stable, comme `MISSING_DEVICE_ID`, `BUILD_NOT_FOUND`, `INVALID_API_KEY`, `RATE_LIMITED` ou `SIGNATURE_VERIFICATION_FAILED`. `message` est lisible par une personne mais peut changer ; ne l’analysez pas comme une valeur stable. Consultez les [codes d’erreur du SDK](/reference/sdk/security/error-codes) avant d’ajouter de nouveaux codes à votre backend.

## Noms des champs

Ne remplacez pas `version` par `latestVersion`, `downloadUrl` par `url` ou `checksum` par `sha256`. Le SDK attend les noms du contrat.

| Champ | Type |
|---|---|
| `available` | booléen |
| `version` | chaîne |
| `bundleId` | chaîne UUID |
| `downloadUrl` | URL absolue |
| `checksum` | SHA-256 hexadécimal |
| `signature` | RSA-SHA256 en base64 |
| `size` | nombre d’octets |
| `mandatory` | booléen |
| `releaseNotes` | chaîne |
| `minNativeVersion` | SemVer |
| `expiresAt` | date ISO 8601 |

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
