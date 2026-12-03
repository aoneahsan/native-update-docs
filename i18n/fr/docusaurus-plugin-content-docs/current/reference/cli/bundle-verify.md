---
sidebar_position: 6
title: bundle verify — vérifier une signature
description: "Vérifiez la signature RSA-SHA256 d’un bundle OTA avec la clé publique avant de le téléverser ; la commande quitte avec le code 1 si elle est invalide."
keywords: [native-update bundle verify, vérification signature OTA, intégrité bundle Capacitor, contrôle CI]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `bundle verify` — vérifier un bundle signé

**`native-update bundle verify <bundlePath> --key <public-key>` vérifie la signature RSA-SHA256 d’un bundle avec votre clé publique.** Exécutez cette commande dans la CI avant le téléversement : si elle échoue, l’appareil rejettera aussi ce bundle. La commande lit uniquement des fichiers locaux ; elle ne fait aucun appel réseau.

## Syntaxe

```bash
npx native-update bundle verify <bundlePath> --key <publicKey>

# Alias :
npx native-update bundle verify-bundle <bundlePath> --key <publicKey>
```

## Argument

| Argument | Obligatoire | Description |
|---|---|---|
| `<bundlePath>` | Oui | Chemin du ZIP. Le fichier détaché `.sig` est recherché automatiquement avec le même nom de base. |

## Options

| Option | Obligatoire | Valeur initiale | Description |
|---|---|---|---|
| `-k, --key <path>` | Oui | — | Clé **publique** au format PEM SPKI, tel que `keys generate` le produit. |
| `-h, --help` | Non | — | Affiche l’aide. |

## Emplacement de la signature

La commande remplace `.zip` par `.sig` dans le chemin du bundle :

| Bundle | Signature attendue |
|---|---|
| `./bundle.zip` | `./bundle.sig` |
| `./releases/bundle-1.2.0.signed.zip` | `./releases/bundle-1.2.0.signed.sig` |

Si le fichier manque, la commande quitte avec `1` et affiche `No signature file found at <path>`. Aucune option ne remplace cette recherche ; renommez le fichier de signature pour qu’il corresponde.

## Exemples

### Vérifier un bundle signé

```bash
npx native-update bundle verify \
  ./update-bundles/bundle-1.2.0-1715450096000.signed.zip \
  --key ./keys/public-1715000000000.pem
```

Une signature valide affiche notamment :

```text
🔍 Verifying bundle signature...
✅ Bundle signature is VALID

Bundle Details:
  Signed at: 2026-05-11T12:35:40.000Z
  Algorithm: RSA-SHA256

This bundle can be trusted and deployed safely.
```

En cas d’échec, la sortie contient `Bundle signature is INVALID` et la commande quitte avec `1`.

### Contrôle dans la CI

```bash
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/private.pem

# Arrêter la publication si la signature ne correspond pas.
npx native-update bundle verify ./update-bundles/bundle-*-*.signed.zip --key ./keys/public.pem || exit 1
```

Ce contrôle détecte une paire de clés incohérente, des octets modifiés depuis la signature ou un fichier `.sig` absent ou associé au mauvais bundle.

## Erreurs fréquentes

| Erreur | Cause | Action |
|---|---|---|
| `No signature file found at <path>` | Aucun `.sig` correspondant. | Lancez `bundle sign` ou renommez le fichier détaché. |
| `Failed to verify bundle: ENOENT` | Chemin du ZIP incorrect. | Utilisez le chemin affiché par la création ou la signature. |
| Erreur PEM `no start line` | Le fichier fourni à `--key` n’est pas une clé publique PEM. | Passez le fichier `public-*.pem` de la bonne paire. |
| Autre erreur OpenSSL ou de fichier | Chemin, droits ou fichier erronés. | Lisez le message exact et corrigez l’entrée. |
| `Bundle signature is INVALID` | La signature ne correspond ni aux octets ni à la clé. | Vérifiez la paire de clés et que le ZIP n’a pas changé après signature. |

## Fonctionnement

1. Lire les octets bruts du ZIP en mémoire.
2. Lire le JSON du fichier `.sig` et sa valeur `signature` en base64.
3. Lire la clé publique PEM passée à `--key`.
4. Calculer la vérification `crypto.createVerify('RSA-SHA256')` sur les octets et comparer la signature.
5. Quitter avec `0` si elle est valide, `1` sinon.

Le SDK sur l’appareil vérifie les octets du bundle avec la clé publique que l’application lui fournit. Un résultat local valide prouve que cette paire correspond, à condition que l’appareil utilise bien la même clé.

## Limites

- La clé publique doit appartenir à la paire de la clé privée utilisée pour signer. Comparez les horodatages des noms `private-X.pem` et `public-X.pem`.
- La commande charge le ZIP entier en mémoire ; elle ne vérifie pas le fichier par morceaux.
- La signature couvre le ZIP entier, pas des fragments détachés.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
