---
slug: native-update-5-2-3
title: Native Update 5.2.3
description: "Notes de version 5.2.3, avec 5.2.0 à 5.2.2 : mises à jour iOS refaites, Swift Package Manager, un bundle par plateforme et des projets d’exemple."
date: 2026-12-22
mdx:
  format: md
---

Native Update 5.2.0 a été publié sur npm le 18 décembre 2026, et la version 5.2.3 a suivi le 22 décembre. Si vous utilisez une version 5.2 antérieure, installez la 5.2.3 : elle contient tous les correctifs ci-dessous. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [5.2.3] - 2026-12-22

### Ajouté

- **Des projets d’exemple prêts à lancer.** Une application Capacitor et le serveur Express qui lui fournit ses mises à jour sont publics sur [native-update-examples](https://github.com/aoneahsan/native-update-examples). Le lien du dépôt sur npm y mène désormais.
- La section Licence du README précise ce que couvre l’offre gratuite : toutes les fonctionnalités, 30 applications et 5 000 utilisateurs actifs par mois.

### Modifié

- Compilé avec Rollup 5. Les points d’entrée et l’API du paquet sont les mêmes qu’en 5.2.2.

## [5.2.2] - 2026-12-22

### Corrigé

- **Web : `checkForUpdate()` ne lève plus d’erreur lors d’une première visite.** Un navigateur où rien n’est encore installé reçoit une réponse au lieu d’une erreur.
- **Une URL de téléchargement refusée par le plugin est signalée comme refusée,** avec son propre code d’erreur, et non comme une panne réseau.
- **L’installation par Swift Package Manager fonctionne de nouveau.** Dans 5.2.0 et 5.2.1, `Package.swift` pointait vers le dossier de notre application d’exemple ; il pointe de nouveau vers le plugin.

### Ajouté

- **[`native-update deploy --platform android|ios|all`](/reference/cli/deploy).** Une même application Native Update peut désormais contenir un bundle distinct pour chaque plateforme, ce qu’exigent les bundles Hermes de React Native. La valeur par défaut reste `all`.

### Sécurité

- Le service derrière le plugin a reçu une série de correctifs le 2026-12-20 : les adresses de webhook IPv6 tunnelisées sont refusées, la suppression du compte et le téléchargement des keystores exigent une connexion récente, et un autre compte ne peut plus savoir quels identifiants d’application existent. Rien à changer dans votre application.

## [5.2.1] - 2026-12-19

### Corrigé

- **iOS : les vérifications en arrière-plan fonctionnent après un redémarrage de l’application par iOS.** Les réglages, l’URL du serveur et la clé sont conservés sur l’appareil : une vérification n’a plus besoin que le code web s’exécute d’abord. Ajoutez `NativeUpdateBackgroundTask.register()` à votre AppDelegate.
- **iOS et Android : une version annulée par un retour arrière n’est plus proposée à cet appareil.** Un build corrigé est proposé comme d’habitude.
- **iOS : le mode d’arrière-plan est `fetch`.** Les guides précédents citaient un mode qui n’existe pas chez Apple. Vérifiez votre `Info.plist`.

## [5.2.0] - 2026-12-18

### Ajouté

- **Les mises à jour en direct sur iOS ont été refaites et éprouvées** sur le simulateur iPhone 17 (iOS 26). Elles suivent les mêmes règles que sur Android. Un bundle signé s’applique et survit à un démarrage à froid, et le bundle actif est servi avant le chargement de la première page : les fichiers intégrés n’apparaissent donc jamais furtivement. Deux démarrages à froid non confirmés provoquent un retour arrière, un échec d’intégrité le provoque immédiatement, un nouveau build de l’App Store retire les anciens bundles, et `notifyAppReady()` supprime tout sauf le bundle actif et sa cible de retour arrière. Les bundles passent dans Application Support, hors sauvegarde ; ceux de la version 5.1.0 et des précédentes sont migrés au premier démarrage.
- **[Swift Package Manager](/platforms/ios).** Le package contient un `Package.swift`, que `npx cap add ios` utilise avec Capacitor 9. CocoaPods (`NativeUpdate.podspec`) fonctionne toujours.
- **Manifeste de confidentialité.** Le plugin iOS déclare son utilisation d’UserDefaults et des horodatages de fichiers (`PrivacyInfo.xcprivacy`), comme l’exige App Store Connect.
- **SDK iOS natif.** `NativeUpdateSDK` 1.4.0, un package Swift publié depuis son propre dépôt public ([aoneahsan/native-update-ios](https://github.com/aoneahsan/native-update-ios)), apporte aux applications Swift natives les mises à jour signées des ressources, les correctifs delta et la version minimale (`sdk/ios/README.md`). React Native (`native-update-react-native` 1.4.0) fonctionne désormais sur iOS avec le même noyau Swift.

### Modifié

- Sur iOS, `configure()` avec les mêmes réglages après une application aboutit au lieu d’être refusé, comme sur Android, si bien que le code de démarrage du nouveau bundle s’exécute. Une configuration différente reste refusée jusqu’à `reset()`.
- Sur iOS, `requestReview()` utilise `AppStore.requestReview(in:)` et répond `shown`/`displayed` et `allowed`/`canRequest`, les mêmes clés que sur Android.
- Sur iOS, `getAppUpdateInfo()` répond `updateAvailable: false` quand l’application ne figure pas dans la boutique du pays de l’appareil, au lieu d’échouer. `openAppStore()` n’accepte qu’un identifiant App Store numérique et ouvre directement `apps.apple.com`.
- Les vérifications en arrière-plan sur iOS ne sont enregistrées que si l’`Info.plist` de l’application autorise l’identifiant de la tâche : une entrée manquante ne fait plus planter l’application au lancement.

### Corrigé

- Les erreurs iOS parviennent désormais à JavaScript avec les bons `code` et `message`. Auparavant, les deux étaient intervertis dans les appels de mise à jour de l’App Store.
- Sur iOS, `getLatest()` est rejeté avec `NETWORK_ERROR` quand le serveur est injoignable, comme sur Android (ISSUE-14).
