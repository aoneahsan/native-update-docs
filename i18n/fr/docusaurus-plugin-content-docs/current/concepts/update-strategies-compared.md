---
sidebar_position: 3
title: Choisir quand appliquer une mise à jour
description: "Comparez l’application immédiate et l’installation au prochain démarrage des bundles Native Update, et comprenez le rôle des vérifications en arrière-plan."
keywords: [Native Update moment installation, OTA Capacitor prochain démarrage, applyUpdate, downloadUpdate]
last_update:
  date: 2026-12-02
  author: Native Update team
---

# Choisir quand appliquer une mise à jour

Native Update sépare la vérification, le téléchargement et l’application d’un bundle. Sur Android et iOS, `sync()` cherche une version disponible ; il ne la télécharge ni ne l’applique. Votre application choisit le moment de l’installation après que `checkForUpdate()` a signalé une mise à jour.

## Deux parcours d’installation pris en charge

| Parcours | Appels SDK après détection | Effet visible |
|---|---|---|
| Appliquer maintenant | `downloadUpdate()`, puis `applyUpdate(bundle.bundleId)` | La WebView recharge le nouveau bundle. L’état conservé uniquement en mémoire est perdu. |
| Appliquer au prochain démarrage | `downloadUpdate()`, puis `set({ ...bundle, applyOn: 'next-start' })` | La session actuelle continue ; le nouveau bundle se charge au prochain démarrage à froid. |

Pour la plupart des applications, le prochain démarrage est le choix le plus discret. Affichez la progression du téléchargement et expliquez quand le changement prendra effet. Pour une action « Mettre à jour maintenant » demandée par la personne ou un correctif urgent, appliquez le bundle dès que le téléchargement et la vérification se terminent. Enregistrez d’abord tout travail que le rechargement ferait perdre.

```typescript
import { NativeUpdate } from 'native-update';

const update = await NativeUpdate.checkForUpdate();
if (update.available) {
  const bundle = await NativeUpdate.downloadUpdate();
  await NativeUpdate.set({ ...bundle, applyOn: 'next-start' });
}
```

Pour appliquer le bundle dans la session actuelle, remplacez `set()` par `await NativeUpdate.applyUpdate(bundle.bundleId)` après avoir indiqué ce qui va se passer.

## Rôle de `updateStrategy`

Le type de configuration contient `updateStrategy`. D’anciens exemples peuvent proposer `on-app-resume` ou `manual`. Dans les implémentations Android et iOS actuelles de `sync()`, ce champ ne définit pas une politique d’installation automatique commune aux plateformes. Ne comptez pas sur lui pour télécharger, préparer ou appliquer une version. Utilisez les appels explicites ci-dessus et testez le moment choisi dans votre application.

## Vérifications en arrière-plan

`enableBackgroundUpdates()` planifie des contrôles dans les limites imposées par l’OS. Les workers Android et iOS actuels signalent la disponibilité ; ils ne téléchargent pas d’avance un bundle Live Update, même si `autoInstall` est configuré. Une vérification au démarrage ou à la reprise reste utile, suivie du téléchargement et de la décision d’application par l’application.

## Choix pratique

1. Appelez `checkForUpdate()` au démarrage ou à la reprise.
2. Si une version est disponible, affichez le message ou la progression appropriés.
3. Téléchargez-la avec `downloadUpdate()`.
4. Utilisez `set({ ...bundle, applyOn: 'next-start' })` pour une installation ultérieure, ou `applyUpdate()` lorsque le rechargement immédiat est attendu.
5. Appelez `notifyAppReady()` après le rendu réussi de la nouvelle application ; le retour arrière après échec peut alors distinguer un démarrage sain d’un plantage.

Voir [Fonctionnement des mises à jour OTA](./how-ota-updates-work.md), [Méthodes Live Update](/reference/sdk/live-update/methods) et [Présentation de Background Update](/reference/sdk/background-update/overview) pour le cycle complet.

## Maintenance

L’[équipe Native Update](/about) maintient `native-update` et cette page.
