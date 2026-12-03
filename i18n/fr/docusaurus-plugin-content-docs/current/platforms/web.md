---
sidebar_position: 3
title: Guide de la plateforme Web
description: "Comportement de Native Update dans un navigateur et réception d’une nouvelle version par une application web déployée."
keywords: [Native Update web, Capacitor web, mise à jour service worker, PWA]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Guide de la plateforme Web

Dans un navigateur, le plugin utilise son implémentation web, et non le pont Android ou iOS. Vous pouvez ainsi appeler le même code applicatif pendant le développement web, mais le parcours de mise à jour diffère de l’OTA natif.

## Vérification des mises à jour

Sur le Web, `getLatest()` cherche un service worker en attente dans l’enregistrement actuel. `checkForUpdate()` renvoie ce résultat sous la forme habituelle. `sync()` demande une mise à jour de l’enregistrement, envoie `SKIP_WAITING` au worker en attente s’il existe et renvoie `UPDATE_AVAILABLE`. Il ne télécharge ni ne décompresse de ZIP natif.

Le déploiement web fournit les nouveaux fichiers du navigateur. Un service worker PWA sans cache peut prendre le contrôle des onglets ouverts lorsque la nouvelle version est prête ; l’application doit alors recharger ses données courantes sans imposer un rechargement de page. Enregistrez ce worker dans le démarrage de votre propre application web. N’interrogez pas les mises à jour avec `setInterval` et ne comptez pas sur `sync()` pour installer un bundle natif dans le navigateur.

```typescript
import { NativeUpdate } from 'native-update';

const result = await NativeUpdate.sync();
if (result.status === 'UPDATE_AVAILABLE') {
  // Le service worker de l’application prend le relais ; actualisez les données si nécessaire.
}
```

## Autres méthodes dans le navigateur

`current()`, `list()`, `set()` et `delete()` maintiennent un inventaire local des bundles pour la compatibilité du SDK. Cet inventaire ne remplace pas les fichiers web déployés. `notifyAppReady()` marque le bundle simulé actuel comme valide. `reload()` recharge la page lorsque l’application hôte l’appelle explicitement.

`getAppUpdateInfo()` n’indique aucune nouvelle version binaire de boutique sur le Web. `performImmediateUpdate()`, `startFlexibleUpdate()` et `completeFlexibleUpdate()` n’y sont pas disponibles. `requestReview()` ne peut pas afficher la fenêtre native de la boutique ; son résultat indique `shown: false` et `displayed: false`. Utilisez un lien propre à votre application si vous avez besoin d’un parcours d’avis sur le Web.

`configure({ config })` accepte la configuration du plugin. L’URL du serveur de mises à jour, lorsqu’elle est utilisée, doit être en HTTPS. Les clés sensibles ne sont pas conservées entre sessions du navigateur : transmettez-les à chaque initialisation. `getSecurityInfo()` renvoie les paramètres de sécurité, pas l’empreinte d’une clé.

## Vérifier le bon parcours

Sur le Web, compilez et servez la sortie réelle, puis vérifiez le service worker et la réponse réseau lors d’un nouveau déploiement. Pour tester le téléchargement d’un bundle Android ou iOS, la signature, l’activation et le retour arrière après un démarrage raté, utilisez une version native. La commande CLI locale `server start` sert des métadonnées à examiner ; ce n’est pas un serveur de mises à jour v5 pour les appareils.

Voir les [méthodes Live Update](/reference/sdk/live-update/methods) et la [présentation de Background Update](/reference/sdk/background-update/overview) pour les contrats propres à chaque plateforme.

## Maintenance

L’[équipe Native Update](/about) maintient `native-update` et cette page.
