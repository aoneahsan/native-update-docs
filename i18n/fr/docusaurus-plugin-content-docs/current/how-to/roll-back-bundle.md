---
sidebar_position: 3
title: Revenir sur un bundle défectueux
description: "Arrêtez la diffusion d’une version OTA défectueuse et rétablissez les appareils concernés : retour automatique après un échec au démarrage, mise en pause et réinitialisation locale."
keywords: [Native Update rollback, retour OTA, restaurer bundle Capacitor, version défectueuse, déploiement progressif]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Revenir sur un bundle défectueux

Vous avez publié la version 1.4.0, mais certains appareils ne démarrent plus. Arrêtez d’abord les nouvelles propositions de mise à jour, puis choisissez comment rétablir les appareils touchés. Modifier le déploiement progressif sur le serveur ne remplace pas un bundle déjà actif sur un appareil.

## Niveau 1 — Retour automatique après un échec au démarrage

Si le nouveau bundle empêche l’application de démarrer, le SDK revient de lui-même à une version précédente. Votre application appelle `NativeUpdate.notifyAppReady()` après son premier rendu correct. Si deux démarrages à froid avec le nouveau bundle se terminent sans cet appel, le SDK le considère comme défectueux et restaure le dernier bundle vérifié, ou celui livré dans l’application. Aucun minuteur ne confond un démarrage lent avec un échec.

Ce mécanisme est activé par défaut. Après le redémarrage de récupération, vérifiez le bundle actif :

```ts
import { NativeUpdate } from 'native-update';

// Utilisez active.version dans votre écran de récupération.
const active = await NativeUpdate.current();
```

Le retour se produit au démarrage suivant les deux démarrages non confirmés. Si l’application appelle `notifyAppReady()`, puis échoue plus tard pendant la session, ce retour automatique ne s’applique plus : le bundle a déjà été confirmé. Passez au niveau 2 ou 3.

## Niveau 2 — Arrêter la diffusion

L’arrêt de la diffusion empêche de nouveaux appareils de recevoir le bundle défectueux. Ceux qui l’utilisent déjà le conservent jusqu’à une action locale ou une version corrigée. C’est le bon choix lorsqu’une version démarre, mais casse ensuite une fonctionnalité.

### Option A — Déploiement à 0 %

Dans le tableau de bord, ouvrez **Versions**, sélectionnez la version concernée, puis **Arrêter la diffusion**. Son pourcentage de déploiement passe à `0%`. Vous pouvez aussi placer le curseur à zéro.

Le serveur ne propose plus cette version lors des nouvelles vérifications. Les appareils qui l’ont déjà téléchargée ou installée ne changent pas. Ils nécessitent une réinitialisation locale, un retour après échec au démarrage ou une version corrigée plus récente.

### Option B — Mettre la version en pause

Sur la même page, choisissez **Pause**. La version reste dans l’historique avec le statut `paused`. Les vérifications suivantes ne la proposent plus. Une pause n’annule ni un téléchargement en cours ni un bundle déjà installé.

Ne publiez pas 1.3.9 pour remplacer 1.4.0 : l’API de mise à jour refuse les versions antérieures. Publiez le correctif avec un numéro supérieur.

## Niveau 3 — Rétablir un appareil concerné

`reset()` ramène un appareil au bundle inclus dans sa version App Store ou Google Play. Utilisez-le lorsqu’une version démarre, mais casse un parcours sur certains appareils :

```ts
import { NativeUpdate } from 'native-update';

async function restoreBundledVersion() {
  await NativeUpdate.reset();
  await NativeUpdate.reload();
}
```

Proposez cette action dans un écran de récupération ou un parcours d’assistance, en indiquant clairement que l’application va se recharger. Pour rétablir un ancien bundle OTA déjà présent sur l’appareil plutôt que celui de l’application d’origine, trouvez-le avec `list()`, puis sélectionnez-le avec `set()`.

## Ce qui est enregistré

Le service hébergé compte les retours automatiques après un échec au démarrage dans les données de la version. Changer le pourcentage de diffusion ou appeler `reset()` localement sont des actions distinctes ; ne supposez pas qu’elles incrémentent ce compteur.

Le service enregistre un retour via `/api/v1/analytics/install` quand le SDK signale `status: rollback`. Un serveur personnel peut appliquer le même contrat ; consultez le [contrat API](/backend/api-contract).

## Après le retour

Corrigez le code, augmentez le numéro de version et publiez le correctif comme une nouvelle version :

```bash
# La version 1.4.0 est défectueuse et les appareils sont revenus à 1.3.9.
yarn build
npx native-update bundle create ./dist --version 1.4.1 --channel production
npx native-update bundle sign ./update-bundles/bundle-1.4.1-*.zip --key ./keys/private-*.pem
# Téléversez ensuite 1.4.1 dans le tableau de bord.
```

Gardez la version 1.4.0 en pause ou à `0%` afin de conserver son historique pour l’analyse de l’incident.

## Ce que le retour ne fait pas

- **Rétablir le code natif.** Le retour OTA ne change que JavaScript, CSS et les ressources web. Une régression native exige une nouvelle version dans le store.
- **Atteindre un appareil hors ligne.** Il ne peut pas recevoir le correctif tant qu’il n’a pas retrouvé le réseau. Modifier un pourcentage sur le serveur ne retire pas le bundle qu’il exécute.
- **Annuler des données déjà écrites.** Si la version défectueuse a enregistré des données erronées sur le serveur, le retour du bundle ne les supprime pas. Prévoyez la correction des données propre à l’incident.

## Vérification

Après la mise à `0%` ou en pause, interrogez le serveur avec un appareil de test :

```bash
curl https://your-backend.example.com/api/v1/updates/check \
  -H "X-API-Key: <test-key>" \
  -H "X-Device-ID: rollback-test-device" \
  -H "X-Current-Version: 1.3.9" \
  -H "X-Platform: android"
# → {"available":false,"message":"..."}
```

Si 1.4.0 est toujours proposée, vérifiez son statut et son pourcentage dans le tableau de bord, puis recommencez la requête.

## À lire aussi

- [`reset()` dans la référence du SDK](/reference/sdk/live-update/methods#reset) : rétablir le bundle livré dans l’application.
- [Définir une version minimale](./set-an-update-floor.md)
- [Gérer les canaux de diffusion](./manage-channels.md) : arrêter la livraison à un groupe sans toucher aux autres.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
