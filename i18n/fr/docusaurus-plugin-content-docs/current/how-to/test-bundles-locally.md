---
sidebar_position: 6
title: Tester les bundles OTA avant publication
description: "Vérifiez localement un bundle signé, examinez ses métadonnées et testez vérification, téléchargement et application sur un canal de test."
keywords: [Native Update tests locaux, vérification bundle, canal test OTA, tests bundle Capacitor]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Tester les bundles OTA avant publication

Utilisez la CLI pour contrôler localement la signature, puis un canal de test hébergé et une application installée pour exercer le parcours sur appareil. `native-update server start` est un serveur d’inspection : sa réponse `/api/latest` ne suit **pas** le contrat `/v1/updates/check` du SDK. Pointer `serverUrl` vers lui ne permet donc pas de tester une installation OTA.

## 1. Vérifier le ZIP signé

Créez et signez un bundle à partir de la compilation web, puis vérifiez-le avec la clé publique configurée dans le binaire :

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.1 --channel test
npx native-update bundle sign ./update-bundles/bundle-1.0.1-*.zip \
  --key ~/.secrets/native-update/my-app/private-*.pem
npx native-update bundle verify ./update-bundles/bundle-1.0.1-*.signed.zip \
  --key ~/.secrets/native-update/my-app/public-*.pem
```

Un résultat positif prouve que la signature de l’archive correspond à cette clé publique. Il ne prouve pas que le JavaScript fonctionne, que le serveur sélectionne le bon bundle ou que l’appareil sait l’installer.

## 2. Examiner un dossier local de bundles

Pour consulter la liste et les routes de métadonnées proposées par la CLI :

```bash
npx native-update server start --port 5961 --dir ./update-bundles
```

Interrogez `GET /health`, `GET /api/bundles`, `GET /api/latest?channel=test` et `GET /bundles/<filename>` avec un client HTTP local. Ce serveur n’implémente ni la vérification authentifiée v5, ni le téléchargement signé lié à l’appareil. Gardez-le sur localhost ; ne l’utilisez pas comme serveur de mises à jour pour vos appareils.

## 3. Tester le parcours réel sur appareil

Publiez le bundle signé sur un **canal de test** du service hébergé ou d’un autre serveur conforme au [contrat API actuel](/backend/api-contract). Installez un binaire de test configuré avec ce canal, l’URL du serveur, l’identifiant d’application, la clé API et la clé publique de signature. Le serveur doit utiliser HTTPS.

Sur l’appareil, appelez les méthodes au premier plan dans cet ordre :

1. `checkForUpdate()` : vérifiez que le bundle de test est proposé.
2. `downloadUpdate()` : téléchargez le bundle proposé et contrôlez le résultat.
3. `applyUpdate()` : transmettez l’identifiant du bundle téléchargé choisi.
4. Lorsque l’application a rendu le nouveau bundle, appelez `notifyAppReady()` depuis son point habituel de confirmation de démarrage.

L’appel natif `sync()` ne fait que vérifier la disponibilité. Il ne télécharge, ne prépare, n’applique et ne confirme aucun bundle. Testez à la fois une mise à jour valide et le rejet d’un bundle portant une mauvaise signature. Ne mettez pas ce dernier sur un canal de production.

Sur Android, examinez `adb logcat` et l’interface de l’application ; sur iOS, les journaux d’appareil dans Xcode. Confirmez la version réellement exécutée après l’application ou le redémarrage et vérifiez, si disponible, l’enregistrement d’installation sur le serveur. Il faut un appareil pour prouver l’application native et le retour arrière ; une vérification de signature par la CLI ou un aperçu web ne suffisent pas.

## Voir aussi

- [CLI `server start`](/reference/cli/server-start)
- [Première mise à jour OTA](/tutorials/first-ota-update)
- [Méthodes Live Update](/reference/sdk/live-update/methods)

## Maintenance

L’[équipe Native Update](/about) maintient ce guide.
