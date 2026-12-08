---
sidebar_position: 5
title: bundle sign — Signer un bundle OTA avec votre clé privée
description: "native-update bundle sign crée une signature RSA-SHA256 dans un fichier JSON .sig local. La CLI téléverse sa valeur avec le bundle, puis l’appareil vérifie la signature des métadonnées de mise à jour."
keywords: [native-update bundle sign, signature RSA-SHA256 OTA, signature bundle Capacitor, fichier sig native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `bundle sign` — Signer un bundle avec votre clé privée

**`native-update bundle sign <bundlePath> --key <private-key>` signe un ZIP avec RSA-SHA256 et écrit la signature dans un fichier JSON `.sig` local.** Lors du déploiement, la CLI lit ce fichier et téléverse la valeur de signature avec le ZIP. Le backend l’enregistre dans les métadonnées du build ; l’appareil vérifie celle que lui fournit la réponse de recherche de mise à jour avec sa clé publique de confiance.

La commande agit uniquement sur des fichiers locaux et **ne communique pas avec le réseau**.

## Syntaxe

```bash
npx native-update bundle sign <bundlePath> --key <privateKey> [options]

# Alias :
npx native-update bundle sign-bundle <bundlePath> --key <privateKey> [options]
```

## Argument

| Argument | Obligatoire | Description |
|---|---|---|
| `<bundlePath>` | Oui | Chemin du ZIP produit par `bundle create`. |

## Options

| Option | Obligatoire | Valeur par défaut | Description |
|---|---|---|---|
| `-k, --key <path>` | **Oui** | — | Chemin d’une clé **privée** encodée en PEM (PKCS#8, format produit par `keys generate`). |
| `-o, --output <path>` | Non | Chemin du bundle avec `.zip` remplacé par `.signed.zip` | Chemin du bundle signé. Le fichier `.sig` est écrit à côté. |
| `-h, --help` | — | — | Affiche l’aide et quitte. |

## Exemples

### Signer avec une clé privée

```bash
npx native-update bundle sign \
  ./update-bundles/bundle-1.2.0-1715450096000.zip \
  --key ./keys/private-1715000000000.pem
```

La commande écrit :

- `./update-bundles/bundle-1.2.0-1715450096000.signed.zip` : copie identique du bundle d’entrée ;
- `./update-bundles/bundle-1.2.0-1715450096000.signed.sig` : fichier JSON de signature.

### Choisir le chemin de sortie

```bash
npx native-update bundle sign ./bundle.zip \
  --key ./keys/private.pem \
  --output ./releases/bundle-v1.2.0.zip
```

La commande écrit `./releases/bundle-v1.2.0.zip` et `./releases/bundle-v1.2.0.sig`.

### Signer dans la CI

```bash
# Une étape de déchiffrement a placé la clé privée dans ./keys/ci-private.pem
yarn build
npx native-update bundle create ./dist --version "$RELEASE_VERSION" --channel production
npx native-update bundle sign ./update-bundles/bundle-*-*.zip --key ./keys/ci-private.pem
```

## Contenu du fichier de signature

Le fichier `.sig` est un JSON écrit à côté de la copie signée :

```json
{
  "originalBundle": "bundle-1.2.0-1715450096000.zip",
  "bundleSha256": "lowercase-sha256-of-the-zip",
  "signature": "Base64SignatureBytesHere==",
  "signedAt": "2026-05-11T12:35:40.000Z",
  "algorithm": "RSA-SHA256"
}
```

La signature RSA-SHA256 porte sur les octets bruts du ZIP et est encodée en base64. Le fichier enregistre aussi la somme SHA-256 du ZIP afin que la CLI rejette une signature périmée ou non correspondante avant le téléversement. **L’appareil ne lit pas le fichier `.sig`** : il reçoit la signature dans la réponse de recherche de mise à jour et vérifie le ZIP téléchargé avec la clé publique de confiance fournie par l’application hôte.

## Erreurs courantes

| Erreur | Cause | Solution |
|---|---|---|
| `Failed to sign bundle: ENOENT, no such file or directory '<bundlePath>'` | Chemin erroné ou bundle non créé. | Exécutez d’abord `bundle create` et reprenez le chemin exact affiché. |
| `Failed to sign bundle: ENOENT, no such file or directory '<keyPath>'` | Le chemin passé à `--key` n’existe pas. | Exécutez `keys generate` ou corrigez le chemin. |
| `Failed to sign bundle: error:0909006C:PEM routines:get_name:no start line` | Le fichier de `--key` n’est pas une clé PEM adaptée. | Utilisez une clé privée PEM PKCS#8 produite par `keys generate`. |
| `Failed to sign bundle: error:0480006A:asn1 encoding routines::nested asn1 error` | Clé privée tronquée ou endommagée. | Réexportez-la ou restaurez-la depuis votre gestionnaire de secrets. |
| `Failed to sign bundle: <other>` | Erreur du système (permissions, espace disque, etc.). | Lisez le message et corrigez la cause. |

Le code de sortie vaut `1` en cas d’échec et `0` en cas de succès.

## Affichage en cas de succès

```
🔏 Signing bundle...
✅ Bundle signed successfully!

Signed Bundle:
  Bundle: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.zip
  Signature: /abs/path/update-bundles/bundle-1.2.0-1715450096000.signed.sig

Next steps:
  npx native-update deploy <signed-bundle.zip> --app <your-app> --wait
  The CLI picks up the sibling .sig and uploads its signature value.
```

## Fournir la signature dans les métadonnées du build

Gardez le fichier `.sig` à côté du ZIP signé lors de `native-update deploy`. La CLI le lit automatiquement ; vous pouvez aussi fournir son chemin avec `--signature`. Le service hébergé enregistre la valeur sur le build et la renvoie dans les métadonnées de vérification. Un backend personnalisé doit faire de même ; il n’a pas besoin de servir un fichier `.sig` distinct. Le serveur créé par [`backend create`](./backend-create.md) signe lui-même chaque téléversement et renvoie la signature dans la vérification.

Si la signature est obligatoire et que les métadonnées ne contiennent pas de signature valide, l’appareil rejette le bundle.

## Procédure conseillée

Après la signature, lancez [`bundle verify`](./bundle-verify.md) avec la clé **publique** correspondante dans la CI. Cette vérification détecte une mauvaise paire avant qu’elle n’atteigne un appareil :

```bash
npx native-update bundle sign ./bundle.zip --key ./keys/private.pem
npx native-update bundle verify ./bundle.signed.zip --key ./keys/public.pem
# Un code de sortie 0 autorise le téléversement.
```

## Remarques et limites

- **Algorithme fixe.** `RSA-SHA256` est le seul algorithme pris en charge par la version 5.x. Les clés RSA de 2 048 et 4 096 bits sont prises en charge ; les clés EC sont rejetées par les vérificateurs CLI, backend, web, Android et iOS.
- **Contenu inchangé.** Le ZIP signé est une copie octet pour octet du ZIP initial. La signature est le seul nouvel artefact.
- **Résultat reproductible.** Deux signatures du même bundle avec la même clé produisent la même valeur (RSA-SHA256 déterministe dans `crypto` de Node).

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
