---
sidebar_position: 3
title: Sécurité — Épinglage de certificat
description: "Référence des types CertificatePinning et CertificatePin et procédure OpenSSL pour extraire les empreintes SHA-256 SPKI du certificat TLS du serveur."
keywords: [épinglage de certificat, TLS native-update, CertificatePin, empreinte SHA-256, sécurité serveur]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Sécurité — Épinglage de certificat

**L’épinglage lie votre application à une ou plusieurs clés publiques de la chaîne de certificats TLS du serveur.** Configurez-le dans `SecurityConfig.certificatePinning` de `PluginInitConfig`. Le SDK natif compare des empreintes SPKI au format `sha256/<base64>`, et non l’empreinte du certificat complet.

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

---

## Types

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `enabled` | `boolean` | oui | Interrupteur général. `false` désactive l’épinglage même si `pins` contient des valeurs. |
| `pins` | `CertificatePin[]` | oui | Entrées par nom d’hôte. Plusieurs empreintes par hôte sont possibles et recommandées. |

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `hostname` | `string` | oui | Nom d’hôte exact, sans joker ni port. Comparé à l’hôte de chaque URL demandée. |
| `sha256` | `string[]` | oui | Empreintes SHA-256 SPKI au format `sha256/<base64>`, issues d’un certificat final ou intermédiaire de la chaîne validée. |

**Prévoyez au moins deux empreintes par hôte** : celle de la clé actuelle et une autre de secours. Sans secours, un renouvellement qui change la clé peut interrompre les mises à jour sur les anciens binaires.

---

## Extraire une empreinte SHA-256

OpenSSL permet de lire le certificat, d’extraire sa clé publique, de la hacher puis de l’encoder en base64. Lancez la commande contre votre serveur en service :

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

Ajoutez `sha256/` devant le résultat pour la configuration. Répétez l’opération avec une clé de secours : clé d’une autorité intermédiaire actuelle ou autre clé de certificat final que vous pourrez déployer.

Si la chaîne comporte plusieurs certificats, récupérez-les avec `openssl s_client -showcerts` et choisissez ceux à épingler. La **clé publique du certificat final** est la plus restrictive ; son empreinte change seulement si la clé change. Une **clé intermédiaire** tolère davantage de changements et peut survivre à une rotation de la clé finale.

---

## Exemple de configuration

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

Si une connexion échoue à ce contrôle, le SDK lance `INVALID_CERTIFICATE`. Avec `logSecurityEvents: true`, il journalise le nom d’hôte concerné, sans écrire les octets du certificat.

---

## Préparer l’exploitation

Un épinglage mal renouvelé peut interrompre les mises à jour jusqu’à l’installation d’un nouveau binaire. Pour l’éviter :

1. **Distribuez deux clés dès le départ.** Utilisez la clé finale active et une clé de secours, ou une clé intermédiaire stable et son remplacement prévu.
2. **Planifiez la rotation.** Un certificat final renouvelé peut garder sa clé ; s’il en change, la nouvelle empreinte doit déjà être dans l’application. Vérifiez la chaîne complète avant de retirer une ancienne empreinte.
3. **Publiez les nouvelles empreintes dans un binaire versionné.** Distribuez-les sur l’App Store ou le Play Store **avant** de retirer l’ancien certificat. Les binaires plus anciens continuent à fonctionner tant que leur certificat reste valable.

L’épinglage lie ainsi la rotation des certificats au calendrier des publications de l’application. Testez l’empreinte de secours et gardez un moyen de distribuer un nouveau binaire si les deux deviennent invalides.

---

## Quand ne pas utiliser l’épinglage

- **Vous ne contrôlez pas le certificat.** Si un CDN tiers renouvelle ses certificats sans calendrier prévisible, l’épinglage risque d’interrompre les mises à jour. Épinglez une clé intermédiaire stable documentée par le fournisseur, si elle existe, ou renoncez à l’épinglage.
- **Vous développez encore localement.** Épingler un certificat de développement local apporte surtout de la friction. Gardez `enabled: false` jusqu’à la disponibilité du serveur de production.
- **Votre modèle de menace n’inclut pas la compromission d’une autorité de certification.** Pour beaucoup d’applications, `enforceHttps: true` et la vérification de signature du bundle suffisent. Ajoutez l’épinglage pour un risque précis.

## Questions fréquentes

### Puis-je épingler un certificat Let’s Encrypt ?

Oui. L’empreinte couvre sa clé publique, pas sa date d’expiration. Un certificat renouvelé peut conserver la même clé ; une nouvelle clé exige une empreinte déjà livrée dans l’application. Certaines équipes épinglent plutôt une clé intermédiaire validée, avec un périmètre de confiance plus large. Examinez la chaîne réelle et votre plan de rotation.

### Un échec d’épinglage fait-il planter l’application ?

Non. L’appel réseau concerné lance `INVALID_CERTIFICATE`. Votre code peut l’intercepter et proposer, par exemple, de réessayer plus tard sans bloquer l’utilisation de l’application.

### Puis-je utiliser des URL de rapport HPKP ?

Le plugin ne prend pas en charge les rapports `report-uri` de HPKP. Activez `logSecurityEvents: true` et transmettez les journaux à votre propre surveillance.

### L’épinglage protège-t-il l’intégrité du bundle ?

L’épinglage restreint les clés publiques TLS acceptées pour la connexion au serveur. Il ne prouve pas que le serveur ou le stockage a livré le bundle que vous vouliez publier. La somme de contrôle détecte les différences par rapport aux métadonnées ; si elle est configurée, la signature vérifiée avec une clé de confiance authentifie les octets du bundle.

### Un portail captif peut-il bloquer l’épinglage ?

Oui. Un portail captif intercepte la connexion et peut faire échouer le contrôle. La personne doit d’abord accepter le portail dans son navigateur, puis relancer la vérification. Traitez ce cas comme une erreur réseau pour les nouvelles tentatives.

---

<div className="nu-author-card">
Référence vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>11 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
