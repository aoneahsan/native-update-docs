---
sidebar_position: 1
title: Sécurité — vue d’ensemble
description: "Primitives de sécurité de native-update : getSecurityInfo, SecurityConfig, épinglage de certificats et catalogue des codes d’erreur UpdateErrorCode."
keywords: [sécurité native-update, getSecurityInfo, SecurityConfig, épinglage de certificats, sécurité Capacitor, sécurité OTA]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Sécurité — vue d’ensemble

**L’API de sécurité de `native-update` expose les réglages actifs du plugin avec `getSecurityInfo()`, permet de renforcer le transport par épinglage de certificats et fournit des codes d’erreur typés pour distinguer les échecs.** La signature des bundles et la vérification de leur somme de contrôle se configurent dans [`LiveUpdateConfig`](../live-update/config.md), car elles concernent le cycle de vie des bundles.

Cette page présente les principes. Pour les détails, consultez aussi :

- [Codes d’erreur](./error-codes.md) — le catalogue `UpdateErrorCode` et les réactions conseillées ;
- [Épinglage de certificats](./certificate-pinning.md) — les types `CertificatePinning` et `CertificatePin`, avec une méthode d’extraction des empreintes.

## Trois couches de sécurité

Chaque couche se configure indépendamment et complète les autres.

| Couche | Protection | Configuration |
|---|---|---|
| **Transport** (HTTPS, épinglage de certificats) | Attaques sur la connexion : interception, détournement DNS, Wi-Fi malveillant | [`SecurityConfig.enforceHttps`](#enforcehttps), [`SecurityConfig.certificatePinning`](#certificatepinning) |
| **Intégrité du bundle** (sommes de contrôle) | Écart entre les octets téléchargés et la somme de contrôle annoncée dans les métadonnées | [`LiveUpdateConfig.checksumAlgorithm`](../live-update/config.md#checksumalgorithm) |
| **Authenticité du bundle** (signatures) | Vérification avec la clé publique approuvée par l’application hôte | [`LiveUpdateConfig.requireSignature`](../live-update/config.md#requiresignature) et `publicKey` |

Une somme de contrôle révèle un écart avec les métadonnées reçues du backend ; elle ne prouve pas, à elle seule, qui a choisi les octets. Lorsque la vérification de signature est activée, une signature valide rattache le bundle à la clé privée correspondant à la clé publique de confiance de l’application. Si le serveur gère la clé de signature, il fait partie de cette chaîne de confiance.

## Résultat de `getSecurityInfo()`

```typescript
getSecurityInfo(): Promise<SecurityInfo>
```

Cet appel permet d’inspecter les réglages de sécurité déclarés par le plugin. Pour évaluer votre intégration, vérifiez aussi les paramètres d’initialisation effectifs et le résultat d’une vérification sur appareil : cette réponse seule ne prouve pas que chaque téléchargement a été vérifié.

```typescript
interface SecurityInfo {
  enforceHttps: boolean;
  certificatePinning: CertificatePinning;
  validateInputs: boolean;
  secureStorage: boolean;
}
```

| Champ | Type | Description |
|---|---|---|
| `enforceHttps` | `boolean` | `true` si les URL HTTP sont refusées. |
| `certificatePinning` | [`CertificatePinning`](./certificate-pinning.md) | Configuration des empreintes ; `enabled: false` si l’option est désactivée. |
| `validateInputs` | `boolean` | Signale le réglage de validation des entrées, actuellement `true` par défaut. Cela ne garantit pas que chaque valeur fournie par l’appelant a été contrôlée. |
| `secureStorage` | `boolean` | Signale la capacité native de stockage sécurisé. Sur Android, l’assistant chiffre les valeurs avec une clé AES-GCM d’AndroidKeyStore avant de les stocker dans des préférences privées ; sur iOS, un assistant utilise le trousseau. Tous les états du SDK ne passent pas nécessairement par ces assistants. |

```typescript
const security = await NativeUpdate.getSecurityInfo();

if (!security.enforceHttps) {
  console.warn('[security] HTTPS not enforced — production should set enforceHttps: true');
}
if (!security.certificatePinning.enabled) {
  console.info('[security] Certificate pinning not configured');
}
```

---

## `SecurityConfig`

Passez cette configuration sous la clé `security` de `PluginInitConfig`.

```typescript
interface SecurityConfig {
  enforceHttps?: boolean;
  certificatePinning?: CertificatePinning;
  validateInputs?: boolean;
  secureStorage?: boolean;     // obsolète — toujours true depuis la v2
  logSecurityEvents?: boolean;
}
```

### `enforceHttps`

| | |
|---|---|
| Type | `boolean` |
| Valeur par défaut | `true` |

Toutes les URL de serveur, de bundle et de correctif doivent utiliser HTTPS. La valeur `false` est refusée ; pendant le développement, utilisez un point de terminaison TLS local de confiance ou un tunnel.

```typescript
security: { enforceHttps: true }
```

### `certificatePinning`

| | |
|---|---|
| Type | [`CertificatePinning`](./certificate-pinning.md) |
| Valeur par défaut | `{ enabled: false, pins: [] }` |

Avec `enabled: true`, le SDK natif compare les empreintes `sha256/<base64>` des clés publiques (SPKI) de la chaîne de certificats TLS validée avec `pins`. Consultez [Épinglage de certificats](./certificate-pinning.md) pour l’extraction et la rotation.

### `validateInputs`

| | |
|---|---|
| Type | `boolean` |
| Valeur par défaut | `true` |

Le gestionnaire de sécurité natif valide les URL et les chemins ; le traitement des bundles contrôle aussi les entrées de l’archive et les limites de taille. `getSecurityInfo()` indique actuellement `true` pour ce champ. Vérifiez le chemin de données qui vous concerne : ce drapeau ne prouve pas que tous les arguments transmis au pont natif sont validés.

### `secureStorage` *(obsolète)*

| | |
|---|---|
| Type | `boolean` |
| Valeur par défaut | `true` (toujours) |

Ce réglage est obsolète depuis la v2. Il ne peut pas désactiver l’assistant natif de stockage sécurisé :

- **Android** — les valeurs écrites par cet assistant sont chiffrées en AES-GCM avec une clé AndroidKeyStore, puis stockées dans des `SharedPreferences` privées.
- **iOS** — les valeurs écrites par cet assistant utilisent le trousseau ; le plugin conserve aussi des états de bundle non secrets dans `UserDefaults`.
- **Web** — examinez séparément la configuration et le stockage de l’application hôte. Ce drapeau natif ne décrit pas la persistance dans le navigateur.

La valeur `false` est ignorée.

### `logSecurityEvents`

| | |
|---|---|
| Type | `boolean` |
| Valeur par défaut | `false` |

Lorsque cette option est activée, les gestionnaires natifs peuvent produire des diagnostics locaux pour certains échecs de validation. Elle n’envoie aucune télémétrie à votre service de surveillance et ne garantit pas un événement pour chaque incident de sécurité. Veillez à ne pas enregistrer de clés API ni de secrets de bundle.

---

## Configuration conseillée en production

```typescript
const security: SecurityConfig = {
  enforceHttps: true,
  certificatePinning: { enabled: false, pins: [] },
  validateInputs: true,         // toujours activé ; indiqué pour plus de clarté
  logSecurityEvents: false,
};
```

Et dans `LiveUpdateConfig` :

```typescript
liveUpdate: {
  // ...
  requireSignature: true,                   // refuse les bundles non signés
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  allowedHosts: ['updates.yourdomain.com'], // protection supplémentaire
}
```

## Menaces et protections

| Menace | Protection |
|---|---|
| Interception du téléchargement | HTTPS ; épinglage facultatif si vous pouvez gérer la rotation des empreintes. |
| Certificat frauduleux émis par une autorité compromise | Un épinglage correctement configuré restreint les clés TLS acceptées. |
| Serveur compromis distribuant un bundle malveillant | La vérification d’un bundle signé par l’appelant peut le refuser si la clé de signature reste hors du serveur ; une clé gérée par le serveur n’offre pas cette séparation. |
| Téléchargement incomplet ou altéré | Vérification de la somme de contrôle, toujours active. |
| Traversée de chemin dans une entrée ZIP | Assainissement systématique de l’archive ; erreur `PATH_TRAVERSAL`. |
| Bundle trop volumineux | Limite `maxBundleSize` ; erreur `SIZE_LIMIT_EXCEEDED`. |
| URL HTTP dans la configuration | `enforceHttps` la refuse avec `INSECURE_URL`. |
| Clé de signature compromise | Rotation de la clé, nouvelle signature des bundles et diffusion de la nouvelle `publicKey` dans le prochain binaire. |
| Réutilisation d’un ancien bundle vulnérable | Côté serveur : refuser de distribuer une version antérieure. Sur le Web, le gestionnaire compare la version active et la version la plus récente déjà appliquée sur le canal, conservée localement. Il n’existe pas de réglage `LiveUpdateConfig.allowDowngrade`. |

## Questions fréquentes

### Puis-je désactiver temporairement la vérification des signatures pour un correctif urgent ?

Nous le déconseillons. La protection apportée par la signature dépend de sa vérification systématique. Si votre chaîne de signature CI est en panne, réparez-la au lieu de contourner la vérification sur les appareils.

### Comment renouveler la clé de signature sans bloquer les anciennes versions ?

La configuration actuelle accepte une seule clé publique de signature des bundles OTA. Pour changer de clé, publiez un nouveau binaire qui contient la nouvelle clé et continuez de signer les versions destinées aux anciens binaires avec leur clé actuelle jusqu’à leur migration. La procédure complète figure dans [Renouveler les clés de signature](/how-to/rotate-signing-keys).

### Le renouvellement du certificat risque-t-il de bloquer l’application ?

Seulement si aucune empreinte SPKI configurée ne correspond à la chaîne validée. Un certificat de feuille renouvelé peut conserver la même clé publique ; l’empreinte d’une autorité intermédiaire peut aussi survivre à ce renouvellement. Intégrez au moins une empreinte de secours dans le binaire et préparez la rotation avant de retirer l’ancienne clé.

### Que se passe-t-il si l’horloge de l’utilisateur est très incorrecte ?

La vérification des signatures et des sommes de contrôle ne dépend pas de l’heure. La validation des certificats TLS en dépend : si l’horloge présente des années d’écart, la connexion HTTPS échouera. Le SDK ne masque pas ce problème ; l’utilisateur doit régler son horloge.

### Les bundles sont-ils chiffrés sur l’appareil ?

Les archives sont conservées dans le répertoire de données isolé de l’application (stockage interne Android ou conteneur iOS), chiffré au repos par défaut sur les versions modernes des systèmes (iOS 8 et suivants ; Android 7 et suivants avec Direct Boot). Le SDK n’ajoute pas une couche de chiffrement supplémentaire : une personne capable de lire ces données a déjà franchi l’isolation du système.

### Où vont les événements de `logSecurityEvents` ?

Vers le journal configuré par `enableLogging`. Le SDK n’envoie pas ces données à un tiers. À vous de relier le journal à votre propre outil de surveillance, par exemple Sentry ou votre backend.

---

<div className="nu-author-card">
Pages de référence rédigées par l’équipe Native Update. Source de référence : <code>src/definitions.ts</code> dans le dépôt du plugin. Une incohérence ? <a href="https://nativeupdate.aoneahsan.com/contact">Signalez-la-nous</a>.
</div>
