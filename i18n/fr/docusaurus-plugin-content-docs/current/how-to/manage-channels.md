---
sidebar_position: 1
title: Gérer les canaux de diffusion
description: "Acheminez des versions différentes vers les appareils de production, de préproduction, de bêta et de test sans modifier le code de l’application."
keywords: [canaux native-update, canaux OTA, Capacitor préproduction bêta, setChannel, version canary]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Gérer les canaux de diffusion

Vous voulez proposer des bundles différents à vos ingénieurs, à l’équipe de recette et aux personnes qui utilisent la version stable, sans reconstruire l’application. Les canaux servent à cela. Ce guide suppose que vous avez déjà suivi [Votre première mise à jour OTA](/tutorials/first-ota-update).

## Principe

Un canal est une étiquette inscrite sur une version. Chaque appareil consulte un canal à un instant donné. `/api/v1/updates/check` renvoie la version active la plus récente de ce canal, sans passer dans un autre. Un appareil en `staging` ne récupère donc pas par erreur une version de `production`.

Aucun nom n’est imposé. Voici une convention utile :

| Canal | Appareils concernés | Rythme |
|---|---|---|
| `production` | Tous les utilisateurs | Versions stables uniquement. |
| `staging` | Équipe de recette | Versions candidates avant promotion. |
| `beta` | Volontaires inscrits à la bêta | Chaque semaine ou fonctionnalité. |
| `canary` | Ingénieurs et testeurs internes | Chaque compilation. |

Le plugin traite ces noms comme de simples chaînes : choisissez ceux qui conviennent à votre équipe.

## Étape 1 — Déclarer les canaux de l’application

Dans le tableau de bord, ouvrez l’application et modifiez son champ `channels`, un tableau JSON des noms autorisés. Sa valeur initiale est `["production"]` :

```json
["production", "staging", "beta", "canary"]
```

La liste contrôle les téléversements : le formulaire de nouvelle version en tire ses choix. Un appareil peut demander n’importe quel nom de canal ; si aucune version active ne lui correspond, la réponse contient `available: false`.

## Étape 2 — Étiqueter le bundle à la création

La commande `bundle create` accepte `--channel` ; sa valeur par défaut est `production` :

```bash
npx native-update bundle create ./dist --version 1.4.0-rc.1 --channel staging
```

Le nom entre dans les métadonnées JSON du bundle. Lors du téléversement, le serveur classe la version dans le bon canal et le tableau de bord l’affiche dans son historique.

## Étape 3 — Changer le canal d’un appareil

`setChannel()` déplace l’appareil vers un autre canal :

```ts
import { NativeUpdate } from 'native-update';

await NativeUpdate.setChannel('beta');
const update = await NativeUpdate.checkForUpdate(); // consulte beta
```

Le choix persiste après fermeture de l’application. S’il n’existe aucune version active plus récente sur `beta`, `update.available` vaut `false` et le bundle actif reste en place. La vérification seule n’installe rien : téléchargez et appliquez la version au moment où le rechargement est acceptable.

## Étape 4 — Ajouter le choix dans l’application

La plupart des applications réservent ce réglage aux personnes internes :

```ts
// Réglages → Développeur, réservé aux rôles prévus.
const channels = ['production', 'staging', 'beta', 'canary'];

async function switchChannel(channel: string) {
  await NativeUpdate.setChannel(channel);
  const update = await NativeUpdate.checkForUpdate();
  if (!update.available) return;

  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.applyUpdate(bundle.bundleId); // recharge l’application
}
```

Pour une application grand public, un indicateur côté serveur peut décider du canal sans afficher de sélecteur. Votre code doit malgré tout transmettre cette valeur à `setChannel()`.

## Étape 5 — Promouvoir une version

Deux méthodes existent :

- **Téléverser de nouveau.** Recréez le bundle avec `--channel production`, signez-le et téléversez-le. La date des métadonnées change, ce qui peut modifier la trace de contrôle.
- **Promouvoir dans le tableau de bord.** Le service hébergé fournit une action de promotion qui réutilise les mêmes octets de bundle dans le canal cible. Elle évite une reconstruction.

## Erreurs fréquentes

**Un appareil reste sur le mauvais canal.** `setChannel('production')` modifie le canal, mais ne retire pas aussitôt le bundle actif. S’il n’y a aucune version de production admissible, appelez `NativeUpdate.reset()` pour revenir au bundle livré dans l’application, puis vérifiez les mises à jour de `production`.

**La clé et le canal ne correspondent pas.** Certains serveurs limitent une clé API à quelques canaux. Le service hébergé ne le fait pas par défaut. Si votre serveur le fait, une clé réservée à `production` ne peut pas vérifier `staging`. Voir les [exigences du contrat API](/backend/api-contract#api-key-requirements).

**Une faute de casse.** `Beta` et `beta` sont deux chaînes différentes. Gardez des noms en minuscules dans la configuration, la CLI, le tableau de bord et le SDK.

## Vérifier

Après avoir placé un appareil de test sur `staging`, inspectez ses journaux :

```bash
adb logcat | grep native-update    # Android
# Sur iOS, filtrez les journaux dans Console.app.

# Recherchez channel=staging et la version candidate attendue.
```

Si la requête affiche encore `channel=production`, vérifiez que vous avez attendu `setChannel()` avec `await` et qu’aucune erreur n’a interrompu l’enregistrement.

## À lire aussi

- [Revenir sur un bundle défectueux](./roll-back-bundle.md) : limiter l’effet à un canal.
- [Référence de `setChannel()`](/reference/sdk/live-update/methods#setchannel) : signature complète.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
