---
sidebar_position: 3
title: keys generate — créer une paire de clés
description: "Créez une paire RSA-2048 ou RSA-4096 pour signer les bundles OTA. La clé privée reçoit des droits limités ; la clé publique sert à la vérification dans l’application."
keywords: [native-update keys generate, clés signature OTA, RSA 4096 Capacitor, clé privée Native Update]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# `keys generate` — créer une paire de clés de signature

**`native-update keys generate` écrit une nouvelle paire de clés RSA sur disque.** La chaîne de build utilise la clé privée avec [`bundle sign`](./bundle-sign.md). L’application dispose de la clé publique correspondante pour vérifier le bundle avant de le charger.

Exécutez la commande lors de la mise en place du projet, puis lorsqu’une rotation est nécessaire.

## Syntaxe

```bash
npx native-update keys generate [options]
```

## Options

| Option | Valeur initiale | Effet |
|---|---|---|
| `-o, --output <dir>` | `./keys` | Dossier de sortie, créé récursivement s’il manque. |
| `-t, --type <type>` | `rsa` | Algorithme ; seul `rsa` est accepté. |
| `-s, --size <size>` | `2048` | Taille du module RSA : `2048` ou `4096`. |
| `-h, --help` | — | Affiche l’aide et termine la commande. |

## Fichiers produits

Chaque nom comprend un horodatage Unix en millisecondes, afin qu’une nouvelle exécution n’écrase pas l’ancienne :

| Fichier | Format | Droits | Usage |
|---|---|---|---|
| `private-<timestamp>.pem` | PEM PKCS#8 | `chmod 600` | **Secret.** Signe les bundles avec `bundle sign --key`. Ne le commettez jamais. |
| `public-<timestamp>.pem` | PEM SPKI | droits par défaut | Public. À fournir à l’application pour vérifier les bundles. |

La CLI applique automatiquement `chmod 0o600` à la clé privée. Sous Windows, cette opération n’apporte pas de protection : utilisez des ACL NTFS ou un gestionnaire de secrets.

## Choisir une taille

| Choix | Usage | Contrepartie |
|---|---|---|
| `rsa --size 4096` | Recommandation pour une nouvelle application de production. | Signature d’environ 512 octets et calcul plus lent. |
| `rsa --size 2048` | Valeur initiale de la commande, adaptée à de nombreuses applications. | Signature plus rapide, marge cryptographique moins grande. |

En cas d’hésitation, choisissez `4096`. Ses 256 octets supplémentaires restent modestes face à un bundle JavaScript de plusieurs mégaoctets.

## Exemples

### Paire RSA 2048 par défaut

```bash
npx native-update keys generate
```

La commande produit par exemple `./keys/private-1715450000000.pem` et `./keys/public-1715450000000.pem` ; l’horodatage varie. Elle affiche les deux chemins et les consignes de sécurité.

### Paire RSA 4096

```bash
npx native-update keys generate --type rsa --size 4096
```

La génération peut prendre quelques secondes.

### Dossier personnel

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

Conservez la clé privée hors du dépôt. Lors d’une version, passez ce chemin à `bundle sign --key`.

## Installer la clé publique

Après la génération, insérez le contenu du fichier public dans la configuration de l’application :

```js
// native-update.config.js
export default {
  // …
  publicKey: `-----BEGIN PUBLIC KEY-----
… collez ici le contenu de public-<timestamp>.pem …
-----END PUBLIC KEY-----`,
};
```

Si vous avez utilisé `./keys` dans le projet, excluez les clés privées du suivi Git :

```bash
echo "keys/private-*.pem" >> .gitignore
```

En production, la clé privée peut vivre dans un gestionnaire de secrets, une variable réservée à la CI ou un fichier chiffré déverrouillé juste avant la signature.

## Erreurs fréquentes

| Erreur | Cause | Action |
|---|---|---|
| `RSA key size must be 2048 or 4096` | Taille non admise, par exemple `1024`. | Utilisez `2048` ou `4096`. |
| `Only RSA keys are supported by the RSA-SHA256 bundle contract` | Algorithme autre que RSA. | Passez `--type rsa`. |
| `Failed to generate keys: EACCES …` | Dossier non modifiable. | Choisissez un autre `--output` ou corrigez ses droits. |

La commande quitte avec le code `1` en cas d’erreur, `0` autrement.

## Rotation

Ne changez pas une clé à la légère. Les applications déjà installées utilisent la clé publique de leur binaire ; une nouvelle clé privée rend les nouvelles signatures incompatibles avec ces anciennes versions. Deux cas justifient une rotation :

1. **La clé privée est compromise.** Créez une paire, publiez un nouveau binaire avec la nouvelle clé publique et prévoyez que les anciens binaires ne recevront plus d’OTA avant leur mise à jour par le store.
2. **L’algorithme doit changer.** Les anciens binaires ne peuvent pas vérifier la nouvelle signature ; coordonnez la rotation avec une version du store.

Accepter simultanément plusieurs clés publiques faciliterait la transition. Si votre version du SDK ne propose pas cette possibilité et qu’elle vous est nécessaire, signalez ce besoin à l’équipe.

## Ce que la commande ne fait pas

- Elle ne téléverse pas la clé publique. Vous l’installez dans la configuration de l’application.
- Elle ne teste pas la paire par une signature complète. Faites un essai avec `bundle sign` et `bundle verify`.
- Elle ne chiffre pas la clé privée par mot de passe. Protégez le fichier PKCS#8 au niveau du système et de votre gestionnaire de secrets.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
