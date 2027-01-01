---
sidebar_position: 4.5
title: "Définir une version minimale"
description: "Définissez la version la plus ancienne que chaque plateforme de votre application accepte encore. En dessous, l’application se met d’abord à jour seule, affiche ensuite un avis et, en mode blocage, s’arrête jusqu’à la mise à jour."
keywords: [version minimale application, forcer mise à jour capacitor, version minimale, écran de mise à jour obligatoire, native-update floor]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# Définir une version minimale

Certains appareils ne se mettent jamais à jour. La mise à jour du store attend le Wi-Fi, une mise à jour en direct échoue sans cesse, ou personne n’ouvre le store. La version minimale est faite pour ces appareils : c’est la version la plus ancienne que chaque plateforme de votre application accepte encore.

C’est la dernière couche. Les mises à jour en direct et la mise à jour intégrée de Play passent d’abord, et la version minimale n’agit que sur un appareil qu’elles ont laissé en arrière. Rien ne change pour une application tant que vous n’en définissez pas.

## Ce que fait un appareil sous la version minimale

| Quand | Ce qui se passe |
|---|---|
| Premier démarrage sous la version minimale | L’appareil se met à jour seul : mise à jour immédiate de Play sur Android, et vérification d’une mise à jour en direct. Il dispose de 10 minutes ; ensuite, votre application affiche l’avis. |
| Chaque démarrage suivant | Il réessaie, et l’avis indique combien de démarrages il reste. |
| Le troisième de ces démarrages | Il vous envoie un rapport d’appareil en retard avec son journal de mise à jour. En mode blocage, votre application affiche aussi un plein écran avec un seul bouton, Mettre à jour. |
| Après la mise à jour | Il envoie un signal de rétablissement, et son rapport affiche Mis à jour. |

Revenir dans l’application ne compte jamais comme un démarrage. La version minimale est lue au démarrage et au retour, uniquement quand l’appareil est en ligne, et jamais sur une minuterie. Une extension de navigateur compte des jours au lieu des démarrages, 7 par défaut. Une application web n’est jamais sous la version minimale, car elle se met à jour seule.

## 1. Dessinez l’avis et le blocage

Le plugin décide ; votre application dessine. `checkUpdateFloor()` renvoie un verdict, et vos écrans gardent vos mots et vos couleurs.

```ts
import { NativeUpdate } from 'native-update';

// Listen first: every check, the end of the first run's wait and a dismissed notice arrive here.
await NativeUpdate.addListener('updateFloorChanged', (status) => {
  // status.verdict: 'allow' | 'wait' | 'notice' | 'block'
  if (status.verdict === 'block') showUpdateRequired(status); // full screen, role="alertdialog", no close, no back
  else if (status.verdict === 'notice' && !status.noticeDismissed) showNotice(status.startsLeft);
});

// After the first paint of each cold start, and on resume. Never on a timer; a resume never counts as a start.
await NativeUpdate.checkUpdateFloor({ trigger: 'cold-start' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void NativeUpdate.checkUpdateFloor({ trigger: 'resume' });
});

// The notice's and the block's one action: opens the store page.
await NativeUpdate.updateFloorNow();
// The notice's second action: hides it until the next start.
await NativeUpdate.dismissUpdateFloorNotice();
```

### Applications de bureau et extensions de navigateur {#desktop-and-extensions}

Les applications Tauri et les extensions de navigateur ont leur propre paquet, [`native-update-client`](https://www.npmjs.com/package/native-update-client). Il se passe de Capacitor, lit la version minimale au bon moment et vous indique quoi afficher.

```ts
import { createExtensionFloor } from 'native-update-client/extension'; // Tauri: createTauriFloor, 'native-update-client/tauri'

const floor = createExtensionFloor({
  serverUrl: 'https://api.nativeupdate.com/api',
  apiKey: 'nu_app_…',
  browser: chrome,
  storePage: 'https://chromewebstore.google.com/detail/your-extension-id',
});

floor.watch((view) => {
  if (view.kind === 'block') showUpdateRequired(view, () => floor.updateNow());
  else if (view.kind === 'notice') showNotice(view, () => floor.dismissNotice());
  else hideBoth();
});
```

La configuration pour Tauri et toutes les options se trouvent dans le [README du paquet](https://www.npmjs.com/package/native-update-client).

## 2. Définissez la version minimale

Dans le tableau de bord, ouvrez l’application, puis **Version minimale** → **Définir une version minimale**. Saisissez la version minimale. Le code de version est suggéré d’après le deuxième nombre de la version : `1.16.0` donne `16` ; modifiez-le si vos codes suivent une autre règle.

Commencez par **Observer et signaler**. Un appareil en retard affiche alors un avis et envoie son journal, et rien n’est bloqué. Passez à **Observer et bloquer** quand une ancienne version doit s’arrêter. Depuis un terminal ou la CI :

```bash
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --min-version 1.16.0
npx native-update floor set 550e8400-e29b-41d4-a716-446655440000 --platform android --mode block
```

## 3. Lisez les rapports des appareils en retard

**Appareils en retard** liste les appareils toujours sous la version minimale une fois leurs démarrages épuisés. Chaque rapport contient les 50 dernières tentatives de mise à jour de l’appareil avec leurs résultats, les versions, le système et le modèle. Un appareil est une étiquette anonyme : aucun nom, compte ni emplacement n’est envoyé. Vous recevez au plus un e-mail par jour et par application.

## Avant d’activer le mode blocage

- Publiez d’abord la nouvelle version. Une version minimale supérieure à votre dernière publication arrête des appareils qui n’ont rien à installer.
- Le mode blocage a besoin d’une page de store, car l’unique bouton de l’écran l’ouvre. Sur Android, vous pouvez la laisser vide : la fiche Play de l’application est utilisée.
- C’est votre application qui applique le blocage : c’est un outil d’assistance, pas une barrière de sécurité. Gardez sur votre serveur les contrôles qui protègent les données.

## Quelles applications en disposent

| Application | Ce qu’il vous faut |
|---|---|
| Capacitor 9 | `native-update` 5.1.0 ou plus récent |
| Tauri et extensions de navigateur | `native-update-client` 1.0.0 ou plus récent |
| Flutter, React Native et iOS natif | SDK 1.4.0 ou plus récent |
| Android natif | SDK 1.3.0 ou plus récent |
| Web | Rien : une application web se met à jour seule |

Une application Capacitor 8 l’obtient en passant à `native-update` 5 avec Capacitor 9.

## À lire aussi

- [Revenir sur un bundle défectueux](./roll-back-bundle.md)
- [Flutter](/frameworks/flutter#update-floor) · [React Native](/frameworks/react-native#update-floor) · [Android natif](/frameworks/native-android#update-floor) · [iOS natif](/frameworks/native-ios#update-floor)

## Maintenance

L’[équipe Native Update](/about) entretient `native-update` et cette page.
