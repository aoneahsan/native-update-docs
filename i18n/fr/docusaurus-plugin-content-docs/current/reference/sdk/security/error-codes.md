---
sidebar_position: 2
title: Sécurité — Codes d’erreur
description: "Catalogue des codes UpdateErrorCode de native-update, dont les codes émis par le SDK et les valeurs réservées pour la compatibilité en version 5.x."
keywords: [UpdateErrorCode, codes erreur native-update, NETWORK_ERROR, VERIFICATION_ERROR, SIGNATURE_ERROR]
last_update:
  date: 2026-12-03
  author: Native Update team
---

# Sécurité — Codes d’erreur

`UpdateErrorCode` recense les catégories d’erreurs du SDK. Six valeurs restent présentes pour la compatibilité, mais le SDK 5.x ne les émet pas ; elles sont signalées ci-dessous. Certaines méthodes renvoient un `UpdateError` dans leur résultat ; d’autres rejettent leur promesse. Les rejets du pont natif et les erreurs web peuvent avoir des structures JavaScript différentes : vérifiez celle d’une erreur inconnue avant de lire `code`.

```typescript
interface UpdateError {
  code: UpdateErrorCode;
  message: string;
  details?: unknown;
}
```

Interceptez les rejets comme toute autre promesse :

```typescript
import { NativeUpdate, UpdateErrorCode } from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  const code = typeof e === 'object' && e !== null && 'code' in e
    ? e.code : undefined;
  switch (code) {
    case UpdateErrorCode.NETWORK_ERROR:
      retryLater();
      break;
    case UpdateErrorCode.SIGNATURE_ERROR:
      reportUpdateFailure(e);
      break;
    default:
      logUnknown(e);
  }
}
```

## Erreurs réseau

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `NETWORK_ERROR` | `'NETWORK_ERROR'` | Échec DNS, absence d’Internet, portail captif ou échec TLS. | Réessayez avec un délai exponentiel ; laissez fonctionner l’application sans mise à jour. |
| `SERVER_ERROR` | `'SERVER_ERROR'` | Le serveur renvoie un code 5xx. | Réessayez et alertez la surveillance si cela persiste. |
| `TIMEOUT_ERROR` | `'TIMEOUT_ERROR'` | Requête ou téléchargement hors délai. | Vérifiez réseau et serveur ; ajustez `downloadTimeout` si nécessaire. |

## Erreurs de téléchargement

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `DOWNLOAD_ERROR` | `'DOWNLOAD_ERROR'` | Téléchargement interrompu, par TLS, fermeture prématurée ou longueur incohérente. | Réessayez ; consultez les journaux du serveur si cela persiste. |
| `STORAGE_ERROR` | `'STORAGE_ERROR'` | Écriture impossible dans l’espace de l’application. | Supprimez d’anciens bundles avec `delete()` et signalez le manque d’espace. |
| `SIZE_LIMIT_EXCEEDED` | `'SIZE_LIMIT_EXCEEDED'` | Bundle trop grand pour la limite configurée ou native. | Réduisez-le ; ne relevez `maxBundleSize` qu’après vérification des contraintes. |

## Erreurs de sécurité

Ces codes peuvent révéler une mauvaise configuration ou une modification malveillante ; surveillez-les.

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `VERIFICATION_ERROR` | `'VERIFICATION_ERROR'` | Vérification échouée sans étape précise identifiée. | Examinez `error.details`. |
| `CHECKSUM_ERROR` | `'CHECKSUM_ERROR'` | La somme calculée ne correspond pas. | Vérifiez le bundle, les caches et les proxys ; signez et téléversez à nouveau si nécessaire. |
| `SIGNATURE_ERROR` | `'SIGNATURE_ERROR'` | La clé publique ne valide pas la signature. | Vérifiez la paire de clés utilisée à l’initialisation et par `bundle sign`. |
| `INSECURE_URL` | `'INSECURE_URL'` | URL HTTP fournie à une méthode de téléchargement. | Utilisez HTTPS. |
| `INVALID_CERTIFICATE` | `'INVALID_CERTIFICATE'` | Certificat TLS refusé par l’épinglage ou la validation de chaîne. | Renouvelez le certificat et l’épinglage ; voir [Épinglage](./certificate-pinning.md). |
| `PATH_TRAVERSAL` | `'PATH_TRAVERSAL'` | Une entrée ZIP sort du dossier d’installation, comme `../../etc/passwd`. | Alertez votre surveillance ; le bundle est rejeté. |

## Erreurs d’installation

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `INSTALL_ERROR` | `'INSTALL_ERROR'` | Impossible de placer le bundle. | Réessayez ; si l’échec persiste, ouvrez un ticket avec `error.details`. |
| `ROLLBACK_ERROR` | `'ROLLBACK_ERROR'` | Retour à la version précédente échoué. | Une réinstallation depuis le store peut être nécessaire ; expliquez-la à la personne. |
| `VERSION_MISMATCH` | `'VERSION_MISMATCH'` | La version du bundle diffère de celle du serveur. | Vérifiez les métadonnées et la CI. |

## Erreurs d’autorisation

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `PERMISSION_DENIED` | `'PERMISSION_DENIED'` | Code réservé ; non émis par le SDK 5.x. | Examinez directement l’erreur de la plateforme. |

## Erreurs App Update

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `UPDATE_NOT_AVAILABLE` | `'UPDATE_NOT_AVAILABLE'` | `completeFlexibleUpdate()` est appelé avant que Play signale une mise à jour téléchargée, ou un bundle est demandé alors qu’aucun n’est disponible. | Attendez `appUpdateReady` ou recherchez d’abord un bundle OTA plus récent. |
| `UPDATE_IN_PROGRESS` | `'UPDATE_IN_PROGRESS'` | Code réservé ; non émis par le SDK 5.x. | Examinez plutôt `info.installStatus`. |
| `UPDATE_CANCELLED` | `'UPDATE_CANCELLED'` | Code réservé ; non émis par le SDK 5.x. | Traitez directement le résultat d’annulation de Play. |
| `PLATFORM_NOT_SUPPORTED` | `'PLATFORM_NOT_SUPPORTED'` | Méthode réservée à Android appelée sur iOS/web ou fonctionnalité absente sans GMS. | Vérifiez `Capacitor.getPlatform()` et les capacités de `getAppUpdateInfo()`. |

## Erreurs App Review

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `REVIEW_NOT_SUPPORTED` | `'REVIEW_NOT_SUPPORTED'` | Code réservé ; non émis par le SDK 5.x. | Vérifiez `canRequestReview()` et le motif retourné. |
| `QUOTA_EXCEEDED` | `'QUOTA_EXCEEDED'` | Code réservé ; non émis par le SDK 5.x. | Vérifiez le résultat de la demande d’avis ; Play ne fournit aucun décompte du quota. |
| `CONDITIONS_NOT_MET` | `'CONDITIONS_NOT_MET'` | Code réservé ; non émis par le SDK 5.x. | Vérifiez `canRequestReview()` et le motif retourné. |

## Erreurs de configuration

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `INVALID_CONFIG` | `'INVALID_CONFIG'` | Champ manquant ou valeur hors plage. | Lisez `error.message` pour identifier le champ. |
| `NOT_CONFIGURED` | `'NOT_CONFIGURED'` | Appel avant la fin de `initialize()`. | Attendez l’initialisation ; utilisez `isInitialized()` si nécessaire. |

## Erreur non classée

| Code | Valeur | Situation | Action |
|---|---|---|---|
| `UNKNOWN_ERROR` | `'UNKNOWN_ERROR'` | Échec non classable. | Consignez `error.details` et ouvrez un ticket. |

## Classes d’erreur

Le plugin exporte aussi des classes pour les tests `instanceof` :

```typescript
import {
  NativeUpdateError,        // classe de base
  ConfigurationError,       // INVALID_CONFIG, NOT_CONFIGURED
  DownloadError,            // DOWNLOAD_ERROR, NETWORK_ERROR, TIMEOUT_ERROR, STORAGE_ERROR
  ValidationError,          // CHECKSUM_ERROR, SIGNATURE_ERROR, VERIFICATION_ERROR, PATH_TRAVERSAL, VERSION_MISMATCH
  StorageError,             // STORAGE_ERROR, SIZE_LIMIT_EXCEEDED
  UpdateErrorClass,         // alias de compatibilité
} from 'native-update';

try {
  await NativeUpdate.sync();
} catch (e) {
  if (e instanceof ValidationError) {
    // signature, somme ou chemin invalide : alerter
  } else if (e instanceof DownloadError) {
    // réseau : réessayer
  }
}
```

Ces classes aident sur le web. Un rejet du pont natif peut arriver sous un autre type d’objet JavaScript : vérifiez sa structure et conservez l’erreur originale.

---

<div className="nu-author-card">
Catalogue vérifié dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>3 décembre 2026</strong>. Documentation de l’équipe Native Update.
</div>
