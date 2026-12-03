---
slug: native-update-4-0-0
title: Native Update 4.0.0
description: "Notes de version 4.0.0 : correctifs différentiels, Capacitor 8, signatures RSA-SHA256 et configuration verrouillée."
tags: [release]
date: 2026-08-05
mdx:
  format: md
---

Native Update 4.0.0 a été publié sur npm le 5 août 2026. L’historique complet se trouve dans le [journal des versions](/changelog).

<!-- truncate -->

## [4.0.0] — 5 août 2026

### Ajouts

- **Livraison différentielle réelle.** Le serveur de référence génère des correctifs déterministes `NUDELTA/1` composés d’opérations de copie et de données littérales à partir des trois dernières versions actives compatibles. Il ne conserve que les correctifs inférieurs à 85 % de l’archive cible complète et les annonce dans la réponse de vérification existante. Le Web, Android et iOS contrôlent la somme de vérification du correctif, celle de la source, les limites des opérations, la taille cible et sa somme finale. Tout échec déclenche un retour au bundle complet signé.
- Contrôles GitHub Actions actifs à cette date pour le plugin, le site, le serveur Laravel, Android, iOS, la CLI et les exemples, ainsi que les dépendances, les fichiers publiés et l’absence de source maps.
- Tests TypeScript ciblés pour les correctifs différentiels et tests Laravel de reconstruction et de téléchargement signé ; la suite serveur compte alors 426 tests réussis (1 253 assertions), et le plugin Android 83 tests.

### Modifications

- Versions minimales : Capacitor 8, Node.js 24.16+, Java 21, Android API 26+, SDK Android de compilation et cible 36, Gradle 8.14.5, ainsi que des dépendances prises en charge et à jour dans chaque module du monorepo.
- Normalisation du protocole et des vérificateurs sur `RSA-SHA256` (RSASSA-PKCS1-v1_5 avec SHA-256), comme le signataire du serveur. Suppression des affirmations de prise en charge de RSA-PSS et ECDSA.
- Configuration immuable après l’initialisation. `setUpdateUrl()` reste une ancienne méthode sans effet ; pour modifier les paramètres verrouillés, appelez `reset()` puis `initialize()` ou `configure()` avec la nouvelle configuration.
- La configuration sensible Android utilise désormais une clé AES-256-GCM non exportable du Keystore Android, à la place de l’ancienne bibliothèque EncryptedSharedPreferences. Les entrées du trousseau iOS restent liées à l’appareil.
- Les routes révélant des secrets de clé API ou de jeton d’accès récupérables n’acceptent que POST, limitent le débit, sont auditées et renvoient des en-têtes interdisant la mise en cache. Le remplacement d’un keystore valide la structure ZIP et téléverse le nouvel objet privé avant de supprimer l’ancien.

### Corrections

- Harmonisation des arguments et résultats du pont natif, ajout de méthodes manquantes au pont iOS, correction de doubles résolutions lors de l’initialisation, des instances auxiliaires de tâches en arrière-plan non fonctionnelles, de réponses fictives des workers, du suivi d’annulation des téléchargements, de la suppression de ZIP signés au démarrage et des contrôles incohérents HTTPS, hôte et chemin.
- Les changements d’offre pour les abonnements PayPal utilisent désormais l’opération de révision prise en charge par le fournisseur.
- Les exemples publiés et les extraits marketing emploient le vrai nom du paquet, la configuration v4, les champs du manifeste signé, l’assistant de téléchargement compatible avec les correctifs différentiels et les API Capacitor 8.

### Déploiement serveur nécessaire

- Appliquer `2026_08_05_000001_create_delta_patches_table.php`, reconstruire les caches Laravel, redémarrer PHP-FPM si OPcache le nécessite et vérifier que `/api/version` renvoie `2026.08.05.1`.
