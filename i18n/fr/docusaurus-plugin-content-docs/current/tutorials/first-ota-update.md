---
sidebar_position: 1
title: Votre première mise à jour OTA
description: "Publiez un bundle web signé sur un canal de test, puis vérifiez, téléchargez, appliquez et confirmez-le sur un appareil Capacitor 9."
keywords: [tutoriel Native Update, OTA Capacitor 9, première mise à jour en direct]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Votre première mise à jour OTA

Ce tutoriel livre un changement web par voie OTA à un binaire de test. Il vous faut une application Capacitor 9 fonctionnelle, un appareil Android ou iOS de test et un compte sur le [service Native Update hébergé](https://nativeupdate.aoneahsan.com). Le serveur de mises à jour doit utiliser HTTPS. Gardez ce premier essai sur un canal de test pour vérifier tout le parcours avant une publication aux utilisateurs.

## 1. Préparer l’application et la clé de signature

Installez le plugin et synchronisez le projet natif :

```bash
yarn add native-update
npx cap sync
```

Générez une paire RSA hors du dépôt. La clé privée signe les bundles ; seule la clé publique entre dans l’application :

```bash
npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app
```

Créez une application dans le tableau de bord hébergé et copiez son UUID `app_id`. Il est distinct de l’identifiant natif défini dans `capacitor.config.ts`. Copiez sa **clé API d’application** pour les vérifications sur appareil. Créez un **jeton de gestion** distinct pour publier depuis la CLI et transmettez-le sous `NATIVE_UPDATE_TOKEN` par votre shell ou votre coffre de secrets. Ne mettez ni les jetons ni la clé privée dans le dépôt.

## 2. Initialiser une fois au démarrage

Passez les champs à plat de `PluginInitConfig`. L’URL du serveur hébergé contient `/api` ; le SDK ajoute `/v1/updates/check`.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000', // app_id du tableau de bord hébergé
  serverUrl: 'https://nativeupdatebe.aoneahsan.com/api',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'test',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
});
```

Fournissez le texte PEM de `VITE_NATIVE_UPDATE_PUBLIC_KEY` lors de la compilation. La clé API est liée à l’application ; limitez-la dans le tableau de bord aux origines ou identités d’application autorisées. Voir [Restreindre une clé API](/how-to/restrict-api-keys).

Appelez `notifyAppReady()` après le rendu réussi de l’application. Un bundle nouvellement appliqué doit confirmer un démarrage sain ; des démarrages à froid non confirmés répétés peuvent déclencher le retour arrière.

## 3. Compiler, signer, vérifier et publier

Compilez l’application web, puis lancez la CLI depuis son projet :

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.1-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.1 --channel test --wait
```

Le jeton de gestion autorise `deploy` ; la clé API de l’application autorise les vérifications sur appareil. Un contrôle local de signature réussi prouve que les clés correspondent à l’archive, mais un essai sur appareil reste nécessaire.

## 4. Parcourir la mise à jour sur appareil

Installez le binaire de test configuré sur le canal `test`. À un moment sûr dans l’interface, exécutez ce parcours explicite au premier plan :

```typescript
const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId);
}
```

Au premier rendu réussi du nouveau bundle, appelez `NativeUpdate.notifyAppReady()`. Contrôlez la version visible dans l’application et l’enregistrement d’installation dans le tableau de bord hébergé. Sur Android, examinez `adb logcat` ; sur iOS, les journaux d’appareil dans Xcode. Sur les plateformes natives, `sync()` ne fait que vérifier la disponibilité et ne remplace pas les appels de téléchargement et d’application.

Si aucune version n’est proposée, vérifiez l’identifiant, le canal, la restriction de clé API, la version native minimale et le fait que le bundle soit plus récent que la version installée. Si la signature échoue, vérifiez que la clé publique du binaire correspond à la clé privée utilisée par `bundle sign`. Gardez le canal de test séparé de la production pendant la correction.

## Étapes suivantes

- [Guide de démarrage](/getting-started/quick-start) pour les écouteurs et le moment d’application.
- [Tester les bundles avant publication](/how-to/test-bundles-locally) pour les tests de rejet et de retour arrière.
- [Méthodes Live Update](/reference/sdk/live-update/methods) pour les signatures de méthodes.

## Maintenance

L’[équipe Native Update](/about) maintient ce tutoriel.
