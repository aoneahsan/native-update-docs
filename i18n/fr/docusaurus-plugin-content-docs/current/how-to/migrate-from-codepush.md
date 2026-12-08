---
sidebar_position: 4
title: Migrer depuis CodePush
description: "Guide de migration de Microsoft CodePush (App Center) vers native-update : correspondance des concepts, coexistence temporaire et points de vigilance."
keywords: [migration CodePush, native-update vs CodePush, arrêt App Center, alternative CodePush Capacitor]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Migrer depuis CodePush

Microsoft a arrêté App Center le 31 mars 2025. Si vous utilisiez CodePush en production, ce guide vous aide à le remplacer par `native-update`. Il faut adapter les appels d’API et le backend, mais aussi comprendre le fonctionnement des signatures avant de commencer.

## À qui s’adresse ce guide ?

Il concerne les applications Capacitor ou Cordova qui utilisent `cordova-plugin-code-push` ou un de ses adaptateurs Capacitor et souhaitent conserver les mises à jour OTA. Pour `react-native-code-push`, le format des bundles diffère : la procédure de migration n’est pas la même, même si la correspondance des concepts ci-dessous reste utile.

Si vous utilisiez surtout les statistiques ou les canaux de déploiement de CodePush, lisez aussi les guides du backend et des canaux pour préparer la migration de ces fonctions.

## Correspondance des concepts

| CodePush | Équivalent `native-update` |
|---|---|
| Déploiement (`Staging` / `Production`) | Canal (`staging` / `production`). |
| Clé de déploiement | Clé API d’application, valable pour ses canaux. |
| `codePush.sync()` | `NativeUpdate.checkForUpdate()`, suivi de `downloadUpdate()` et de `set({ ...bundle, applyOn: 'next-start' })` ou `applyUpdate()`. Le `sync()` natif vérifie seulement. |
| `codePush.notifyApplicationReady()` | `NativeUpdate.notifyAppReady()`. |
| `codePush.allowRestart()` / `disallowRestart()` | Non exposés actuellement ; voir [Cycle de vie du SDK](/reference/sdk/core/lifecycle). |
| `codePush.checkForUpdate()` | `NativeUpdate.checkForUpdate()`. |
| Mise à jour obligatoire | Champ `mandatory` du bundle, défini dans le tableau de bord ou par l’API de téléversement. |
| Déploiement en pourcentage | Champ `Rollout %` de chaque build. |
| Arrêter un mauvais déploiement | Passez `Rollout %` à `0` ou désactivez `Is Active`. Les appareils ayant déjà installé le bundle exigent un retour arrière local ou une version corrective ; voir [Annuler un bundle défectueux](./roll-back-bundle.md). |
| Packages différentiels | Correctifs delta : seuls les fichiers modifiés sont transférés, avec retour au bundle complet si le correctif ne peut pas s’appliquer. |
| Signature (facultative dans CodePush) | Signature fournie par l’appelant ou clé gérée par le serveur. Configurez la vérification sur appareil avec une clé publique de confiance et `requireSignature` lorsque nécessaire. |

## Étape 1 — Préparer le backend

Choisissez un backend `native-update` ; le [contrat du backend](/backend/overview) décrit les exigences.

Le service hébergé sur [nativeupdate.aoneahsan.com](https://nativeupdate.aoneahsan.com) se rapproche le plus de CodePush en tant que service. Il propose une offre gratuite et des offres payantes, sans serveur à gérer de votre côté.

Vous pouvez aussi exploiter un serveur qui respecte le [contrat API](/backend/api-contract) si vous voulez contrôler vos données.

Prévoyez un canal de test distinct sur le service hébergé ou sur votre serveur. Le serveur local d’inspection de la CLI ne respecte pas le contrat v5 des appareils.

Créez une application dans le tableau de bord hébergé. Copiez l’UUID `app_id` fourni par le backend et la clé API montrée à la création. Cet identifiant est distinct du package natif de `capacitor.config.ts`.

## Étape 2 — Installer `native-update` en parallèle

```bash
yarn add native-update
npx cap sync
```

Gardez `cordova-plugin-code-push` ou votre adaptateur Capacitor pour le premier essai. Désactivez un parcours de mise à jour pendant que vous testez l’autre, puis vérifiez leur cycle de vie dans votre application avant d’élargir le déploiement.

## Étape 3 — Créer les clés de signature

Native Update peut vérifier les signatures lorsque l’application fournit une clé publique de confiance et active `requireSignature`. Le service hébergé peut signer avec une clé qu’il gère, ou vous pouvez signer avant le déploiement. Pour signer vous-même, créez une paire de clés :

```bash
npx native-update keys generate --type rsa --size 4096
```

Conservez `keys/private-*.pem` dans le gestionnaire de secrets de la CI. Fournissez la clé publique PEM dans la configuration de confiance passée à `NativeUpdate.initialize()`, puis activez `requireSignature` pour ce parcours. Si vous utilisez le fichier `native-update.config.js` généré par la CLI, importez-le dans votre code de démarrage : le SDK ne le lit pas automatiquement. Excluez `keys/private-*.pem` de Git.

La clé privée reste hors de l’application et du dépôt. La CLI écrit un fichier `.sig` local ; `deploy` en lit la valeur, que le backend insère dans les métadonnées de mise à jour. L’appareil ne lit pas le fichier `.sig`.

## Étape 4 — Adapter les appels

Deux méthodes apparaissent dans la plupart des intégrations CodePush :

```ts
// AVANT — CodePush
import codePush from 'cordova-plugin-code-push';

codePush.notifyApplicationReady();

const update = await codePush.checkForUpdate();
if (update) {
  const result = await codePush.sync(/* options */);
}
```

```ts
// APRÈS — native-update
import { NativeUpdate } from 'native-update';

await NativeUpdate.notifyAppReady();

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Le cycle change : sur appareil, la recherche ne télécharge ni n’installe dans le même appel. Examinez chaque ancien appel CodePush et choisissez quand télécharger puis appliquer. Les objets renvoyés diffèrent également ; voir [Types de Live Update](/reference/sdk/live-update/types).

### Correspondance des options de `sync`

| Option CodePush | Équivalent `native-update` |
|---|---|
| `installMode: InstallMode.IMMEDIATE` | `applyUpdate(bundle.bundleId)` après téléchargement ; l’application se recharge. |
| `installMode: InstallMode.ON_NEXT_RESTART` | `set({ ...bundle, applyOn: 'next-start' })` après téléchargement. |
| `installMode: InstallMode.ON_NEXT_RESUME` | Aucun équivalent automatique dans `sync()` natif ; appliquez depuis un gestionnaire de reprise de l’application. |
| `mandatoryInstallMode` | Champ `mandatory: true` du bundle, défini au téléversement. |
| `updateDialog` | Non fourni ; créez une interface React, Vue ou autre qui appelle `checkForUpdate()`, puis `downloadUpdate()` après confirmation. |

## Étape 5 — Construire, signer et téléverser

CodePush utilisait `code-push release ...`. Le parcours suivant crée un bundle Native Update, le signe localement et le publie avec la CLI de gestion :

```bash
yarn build
npx native-update bundle create ./dist --version 1.0.0 --channel production
npx native-update bundle sign  ./update-bundles/bundle-1.0.0-*.zip --key ./keys/private-*.pem
npx native-update deploy ./update-bundles/bundle-1.0.0-*.signed.zip \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.0.0 --wait
```

Pour la CI, consultez [Intégration CI/CD avec GitHub Actions](./ci-cd-github-actions.md), qui automatise les trois étapes et le téléversement.

## Étape 6 — Faire coexister les plugins, puis retirer CodePush

Procédez par étapes :

1. Publiez une version contenant les deux plugins. CodePush reste le parcours OTA actif ; `native-update` ne lance aucune vérification ni aucun téléchargement.
2. Sur un groupe interne de développement ou staging, activez `native-update` et suspendez CodePush pour ce groupe.
3. Observez environ une semaine les taux de crash, d’installation réussie et de retour arrière ; comparez-les à vos données CodePush.
4. Si le résultat est satisfaisant, publiez une version qui utilise `checkForUpdate()`, `downloadUpdate()`, puis `set({ ...bundle, applyOn: 'next-start' })` ou `applyUpdate()`. Retirez les appels CodePush, tout en laissant temporairement son plugin installé.
5. Après environ deux autres semaines pour couvrir les appareils mis à jour plus lentement, publiez une version qui retire le plugin CodePush.

Testez la coexistence sur vos appareils pris en charge avant de changer de groupe. Les plugins ont des API de mise à jour distinctes, mais le démarrage, le contenu de la vue web et le retour arrière dépendent de votre intégration. Mesurez le stockage pendant la transition et nettoyez les bundles inutiles avec la méthode prévue par chaque plugin.

## Points de vigilance

**Les clés de déploiement CodePush ne se transfèrent pas directement.** CodePush émettait une clé par déploiement. Native Update utilise par défaut une clé par application, valable pour tous ses canaux. Si vous avez besoin de clés par canal, ouvrez un ticket : le schéma le permet, mais l’interface du tableau de bord n’est pas encore raccordée.

**Les deux méthodes `sync()` ne font pas le même travail.** CodePush pouvait télécharger et appliquer en un seul appel. Sur Android et iOS, `native-update.sync()` vérifie seulement. Enchaînez `checkForUpdate()`, `downloadUpdate()` et `set({ ...bundle, applyOn: 'next-start' })`, ou appelez `applyUpdate()` si un rechargement immédiat convient. Examinez tous les anciens appels.

**Les deltas ont un repli vers le bundle complet.** Si le serveur conserve la version actuelle et propose un correctif `NUDELTA/1` compatible, Native Update le télécharge, le vérifie, reconstruit le nouveau bundle et vérifie celui-ci. Sinon, il télécharge le ZIP complet. Le gain dépend des différences entre versions.

**Les mises à jour obligatoires exigent un parcours dans l’application.** CodePush pouvait forcer l’installation par `sync({mandatoryInstallMode: IMMEDIATE})`. Native Update renvoie `mandatory` lors de la vérification. Votre application choisit quand télécharger et appliquer, et comment expliquer le redémarrage exigé. Le `sync()` natif ne fournit pas d’installation en un appel.

**Le navigateur suit son propre parcours de publication.** La cible web de Native Update n’installe pas de binaire natif et ne gère pas le service worker de votre site. Consultez le [guide Web](/platforms/web) avant de l’utiliser dans un build navigateur.

## Vérification

Pendant la phase de coexistence :

```bash
adb logcat | grep -E "native-update|CodePush"
# Les journaux native-update et, au début, CodePush doivent apparaître.
# À la fin du basculement, seuls ceux de native-update restent.
```

La vue Build du tableau de bord montre les téléchargements et installations du groupe de test. Si CodePush continue de distribuer des mises à jour à ce groupe, les deux parcours peuvent entrer en concurrence ; seul le code actif de votre application applique effectivement un bundle.

## Voir aussi

- [Votre première mise à jour OTA](/tutorials/first-ota-update) : parcours complet à reproduire pour chaque application.
- [Méthodes Live Update](/reference/sdk/live-update/methods) : référence pour adapter les autres appels CodePush.

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
