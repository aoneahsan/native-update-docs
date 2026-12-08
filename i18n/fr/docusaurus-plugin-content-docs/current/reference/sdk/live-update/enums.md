---
sidebar_position: 4
title: Live Update — Énumérations
description: "Référence des énumérations de Live Update : UpdateStrategy, UpdateMode, ChecksumAlgorithm, SyncStatus, BundleStatus et codes d’erreur associés."
keywords: [énumérations native-update, UpdateStrategy, UpdateMode, BundleStatus, SyncStatus, ChecksumAlgorithm]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Live Update — Énumérations

Cette page indique chaque énumération utilisée par Live Update et sa valeur transmise (la chaîne effectivement envoyée et enregistrée par le SDK). Les énumérations existent aussi à l’exécution après compilation TypeScript :

```typescript
import {
  UpdateStrategy,
  UpdateMode,
  ChecksumAlgorithm,
  SyncStatus,
  BundleStatus,
  UpdateErrorCode,
} from 'native-update';
```

---

## `UpdateStrategy`

La configuration accepte ces stratégies, mais `sync()` sur Android et iOS se limite à vérifier les mises à jour. Ces valeurs ne téléchargent ni n’appliquent automatiquement un bundle natif. Après un téléchargement explicite, choisissez le moment de l’installation avec `applyUpdate()` ou `set({ ...bundle, applyOn: 'next-start' })`.

| Membre | Valeur transmise | Comportement |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | Valeur acceptée ; ne fait pas installer un bundle par `sync()` natif. |
| `BACKGROUND` | `'background'` | Valeur acceptée ; n’applique pas seule un bundle natif à la reprise. |
| `MANUAL` | `'manual'` | Valeur acceptée ; l’application native doit toujours télécharger et appliquer explicitement. |

---

## `UpdateMode`

Utilisé par [`SyncOptions.updateMode`](./types.md#syncoptions) pour compatibilité. Sur Android et iOS, `sync()` n’applique aucun bundle, quelle que soit cette valeur.

| Membre | Valeur transmise | Comportement |
|---|---|---|
| `IMMEDIATE` | `'immediate'` | `sync()` natif n’applique rien ; appelez `applyUpdate()` après le téléchargement. |
| `ON_NEXT_RESTART` | `'on_next_restart'` | `sync()` natif ne prépare rien ; utilisez `set({ ...bundle, applyOn: 'next-start' })`. |
| `ON_NEXT_RESUME` | `'on_next_resume'` | Ne planifie aucune application native ; ajoutez un gestionnaire de reprise si nécessaire. |

---

## `ChecksumAlgorithm`

Algorithme de hachage utilisé pour vérifier l’intégrité du bundle. Réglez [`LiveUpdateConfig.checksumAlgorithm`](./config.md#checksumalgorithm) en accord avec les métadonnées du bundle. La signature est un contrôle RSA-SHA256 distinct sur les octets bruts du ZIP.

| Membre | Valeur transmise | Remarques |
|---|---|---|
| `SHA256` | `'SHA-256'` | Valeur par défaut. Empreinte d’environ 32 octets, rapide sur les appareils. |
| `SHA512` | `'SHA-512'` | Empreinte d’environ 64 octets. Vérification potentiellement plus lente sur d’anciens appareils ; à choisir si votre politique de sécurité l’exige. |

---

## `SyncStatus`

Renvoyé dans [`SyncResult.status`](./types.md#syncresult). Utilisez-le pour décider quoi faire après `sync()`.

| Membre | Valeur transmise | Signification |
|---|---|---|
| `UP_TO_DATE` | `'UP_TO_DATE'` | Le serveur n’annonce aucun bundle plus récent sur le canal. |
| `UPDATE_AVAILABLE` | `'UPDATE_AVAILABLE'` | Une mise à jour existe. Sur Android et iOS, `sync()` renvoie cet état sans la télécharger. |
| `UPDATE_INSTALLED` | `'UPDATE_INSTALLED'` | Un parcours de plateforme qui le prend en charge a téléchargé et appliqué un bundle. `sync()` sur Android et iOS ne renvoie pas cet état. |
| `ERROR` | `'ERROR'` | La synchronisation a échoué ; `result.error` contient l’`UpdateError` typée. |

---

## `BundleStatus`

État d’un bundle sur l’appareil, disponible dans [`BundleInfo.status`](./types.md#bundleinfo) et dans les événements [`updateStateChanged`](./events.md#updatestatechanged).

| Membre | Valeur transmise | Signification |
|---|---|---|
| `PENDING` | `'PENDING'` | Le serveur l’a annoncé, mais le téléchargement n’a pas commencé. |
| `DOWNLOADING` | `'DOWNLOADING'` | Les octets sont en cours de transfert. |
| `READY` | `'READY'` | Téléchargé et vérifié ; l’application choisit quand l’appliquer. |
| `ACTIVE` | `'ACTIVE'` | La vue web exécute actuellement ce bundle. Un seul bundle est `ACTIVE` à la fois. |
| `FAILED` | `'FAILED'` | Vérification échouée, téléchargement annulé ou retour à la version précédente. |

---

## `UpdateErrorCode` (codes Live Update) {#updateerrorcode}

`UpdateErrorCode` est partagé par tout le plugin. Voici les codes les plus utiles pour Live Update ; la [référence des codes d’erreur](../security/error-codes.md) contient le catalogue complet.

### Réseau

| Code | Valeur transmise | Situation |
|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | Échec DNS, absence de connexion ou portail captif. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | Le serveur a répondu avec un code 5xx. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Le délai maximal est dépassé ; ajustez `DownloadOptions.timeout`. |

### Téléchargement

| Code | Valeur transmise | Situation |
|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Échec général du téléchargement (TLS, fermeture prématurée). |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | Écriture impossible dans l’espace de l’application (disque plein, autorisation). |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | Le bundle dépasse `maxBundleSize` ou la limite de la plateforme. |

### Sécurité

| Code | Valeur transmise | Situation |
|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Échec général de vérification, qui couvre les deux cas suivants. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | La somme calculée diffère de celle attendue. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | La clé publique ne valide pas la signature RSA-SHA256 du ZIP brut. |
| `INSECURE_URL` | `'INSECURE_URL'` | Une méthode de téléchargement reçoit une URL HTTP plutôt que HTTPS. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | Le certificat TLS échoue à l’épinglage ou à la validation de chaîne. |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | Une entrée ZIP sort du dossier d’installation, par exemple `../../etc/passwd`. |

### Installation

| Code | Valeur transmise | Situation |
|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Le bundle ne peut pas être mis en place. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Le retour à la version précédente échoue ; une réinstallation peut être nécessaire. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | La version déclarée du bundle diffère de celle annoncée par le serveur. |

### Configuration

| Code | Valeur transmise | Situation |
|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | Champ obligatoire manquant dans [`LiveUpdateConfig`](./config.md). |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Méthode appelée avant la fin de `initialize()`. |

---

<div className="nu-author-card">
Valeurs vérifiées dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>10 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
