---
sidebar_position: 2
title: Offres, limites et livraison des mises à jour
description: "Comportement du service Native Update hébergé lorsqu’un compte dépasse sa limite d’applications ou d’appareils actifs mensuels, avec 7 jours de délai avant la pause de livraison."
keywords: [offres Native Update, limite appareils actifs mensuels, pause mises à jour OTA, limite facturation]
last_update:
  date: 2026-10-26
  author: Native Update team
---

# Offres, limites et livraison des mises à jour

Le service hébergé Native Update propose trois offres. Free comprend toutes les fonctionnalités avec 30 applications et 5 000 appareils actifs mensuels ; Pro et Team relèvent ces limites. Les prix et limites actuels figurent sur la [page des tarifs](https://nativeupdate.aoneahsan.com/pricing). Un appareil actif mensuel est un appareil distinct ayant vérifié les mises à jour pendant le mois civil.

Cette page concerne uniquement le service hébergé. Un serveur que vous exploitez vous-même n’envoie aucun de ces états.

## Lorsqu’un compte dépasse sa limite

Une fois par jour, le service compare l’utilisation de chaque compte à ses limites d’applications et d’appareils actifs mensuels.

**Dès le premier jour de dépassement :**

- Les nouveaux téléversements, les promotions de versions et l’élargissement d’un déploiement sont refusés avec HTTP `402` et le code `PLAN_LIMIT`. Vous pouvez toujours réduire ou suspendre un déploiement.
- Les appareils continuent de recevoir la version qui leur est attribuée et toute diffusion déjà en cours.
- Vous recevez un e-mail, et la page de facturation indique la date à laquelle la livraison sera suspendue.

**Après 7 jours de dépassement :** la livraison des mises à jour est suspendue. Les appareils apprennent qu’une nouvelle version existe, mais aucun bundle n’est servi tant que vous n’avez pas changé d’offre ou retrouvé une utilisation conforme à la limite. Vos applications continuent d’exécuter le bundle qu’elles possèdent. La livraison reprend à la prochaine vérification après le retour dans les limites de l’offre.

Lorsqu’une offre payante prend fin, le compte repasse à Free. Aucune donnée n’est supprimée. Si le compte dépasse alors les limites Free, les mêmes étapes s’appliquent.

## Ce que voient les utilisateurs de votre application

Depuis la version 4.2.0 du plugin, `checkForUpdate()` et `getLatest()` signalent la pause. Vous pouvez ainsi expliquer pourquoi la mise à jour annoncée n’est pas encore arrivée :

```ts
const result = await NativeUpdate.checkForUpdate();

if (result.held) {
  // Une version plus récente (result.latestVersion) existe ; la livraison est suspendue sur le compte du développeur.
  showBanner(result.heldMessage);
}
```

`available` reste à `false` tant que la mise à jour est suspendue ; aucun téléchargement ne démarre. Les anciennes versions du plugin interprètent la même réponse comme « aucune mise à jour ». Le format de réponse figure dans le [contrat API](./api-contract.md).
