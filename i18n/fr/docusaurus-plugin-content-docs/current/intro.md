---
sidebar_position: 1
title: Introduction
description: "native-update est un plugin Capacitor pour les mises à jour OTA des ressources web, les vérifications de mises à jour dans les stores, les demandes d’avis et les vérifications en arrière-plan."
keywords: [Capacitor, native-update, OTA, mises à jour directes, mise à jour application, avis, alternative CodePush]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Introduction

**`native-update` est un plugin Capacitor pour diffuser des bundles web par mise à jour OTA, vérifier les nouvelles versions dans les stores, demander un avis et contrôler les mises à jour en arrière-plan.** Une mise à jour OTA peut livrer des ressources web compatibles sans reconstruire le binaire natif. Une modification du code natif exige toujours une nouvelle version dans le store. Le SDK fonctionne avec le service hébergé Native Update ou avec un serveur personnel qui suit le contrat HTTP documenté.

Le package [`native-update`](https://www.npmjs.com/package/native-update) est publié sur npm et maintenu par l’équipe Native Update. Depuis la version 4.1.2, il relève de la licence propriétaire Native Update ; les versions précédentes conservent la licence sous laquelle elles ont été publiées.

Vous n’utilisez pas Capacitor ? Le même compte, les mêmes offres et le même tableau de bord servent aussi le [SDK React Native](/frameworks/react-native), le [SDK Flutter](/frameworks/flutter) et les SDK natifs pour [Android](/frameworks/native-android) et [iOS](/frameworks/native-ios). Chaque guide indique ce qui se met à jour sur quelle plateforme.

## Fonctionnalités

| Fonction | Alternative aux | Principe |
|---|---|---|
| **Mises à jour OTA** | CodePush, EAS Update, cap-go.com | Diffusez des bundles JavaScript et de ressources aux applications installées, avec canaux, signature et retour à une version saine. |
| **Mises à jour des stores dans l’application** | Vérifications maison auprès d’`itunes.apple.com` et de Google Play | Consultez Google Play et l’App Store par une API commune. |
| **Demandes d’avis** | Intégrations maison de `SKStoreReviewController` et Play Core | Affichez le panneau d’avis natif au moment choisi, avec limitation des demandes par défaut. |
| **Vérifications en arrière-plan** | Planification maison avec WorkManager et BGTaskScheduler | Vérifiez les mises à jour selon les possibilités du système, avec notifications facultatives. |

Le package expose ces fonctions par une API publique. Certains réglages et comportements diffèrent entre Android, iOS et le web ; consultez la [référence de configuration](/reference/sdk/core/config) de votre plateforme avant une publication.

## À qui s’adresse le plugin ?

- Aux équipes Capacitor qui veulent des mises à jour OTA semblables à CodePush avec Capacitor 9, sans dépendre de l’ancien AppCenter de Microsoft.
- Aux applications Capacitor écrites en React, Vue, Angular ou JavaScript sans framework : le SDK est indépendant du framework.
- Aux équipes qui exploitent leur propre serveur de mises à jour : le contrat HTTP est documenté et la CLI crée un petit serveur Express qui le respecte.
- Aux équipes qui préfèrent un service hébergé : le même SDK se connecte au [service Native Update](https://nativeupdate.aoneahsan.com).

## Ce que le plugin ne fait pas

- **Il ne remplace pas CodePush sans adaptation.** Le contrat HTTP diffère ; consultez le [guide de migration](/how-to/migrate-from-codepush).
- **Il ne constitue pas un système complet à lui seul.** Il faut aussi un serveur : notre service hébergé ou le vôtre, suivant le contrat documenté.
- **Il n’installe pas les mises à jour binaires lui-même.** La mise à jour de l’application passe par l’App Store ou Google Play. Le SDK ne télécharge pas un APK pour l’installer à la place de l’utilisateur.
- **Il ne dispense pas de l’examen des stores.** L’OTA concerne les ressources web compatibles avec l’application installée. Les modifications natives exigent une nouvelle soumission. Vérifiez les règles en vigueur pour les fonctionnalités et le contenu que vous distribuez.

## Architecture en une minute

```mermaid
flowchart LR
    A[Votre application Capacitor] -- vérification --> B[Serveur de mises à jour]
    B -- URL du bundle --> A
    A -- téléchargement et signature --> A
    A -- rechargement WebView --> A
    C[CLI : créer / signer / publier] --> B
    D[Tableau de bord] --> B
```

1. La CLI prépare un bundle à partir du build web (`dist/`, `build/`), écarte les fichiers de développement, le signe avec votre clé privée, puis le téléverse.
2. Au lancement ou à la reprise, votre application appelle `NativeUpdate.checkForUpdate()`. Les tâches natives en arrière-plan peuvent aussi vérifier la disponibilité selon le calendrier du système, sans exécuter votre code JavaScript lorsque l’application est fermée.
3. Pour installer un bundle disponible, appelez `checkForUpdate()`, puis `downloadUpdate()` et `applyUpdate()`. Le plugin télécharge le bundle en HTTPS et vérifie sur l’appareil sa somme de contrôle et sa signature avec votre clé publique.

## Pour continuer

- **Vous commencez ?** Lisez [Installation](/getting-started/installation), puis le [démarrage rapide](/getting-started/quick-start).
- **Le plugin est déjà installé ?** Consultez les références [Live Update](/reference/sdk/live-update/overview), [App Update](/reference/sdk/app-update/overview), [App Review](/reference/sdk/app-review/overview) et [Background Updates](/reference/sdk/background-update/overview).
- **Vous choisissez un serveur ?** Commencez par la [présentation du backend](/backend/overview).

## Questions fréquentes

### `native-update` peut-il remplacer CodePush ?

Oui, pour le principe de livraison : télécharger un bundle JavaScript, le vérifier et le charger à la place du précédent. `native-update` propose ce parcours avec Capacitor 9 et un contrat HTTP documenté. La migration demande toutefois une adaptation.

### Fonctionne-t-il avec Capacitor 7 ou 6 ?

La version majeure actuelle `v5.x` demande Capacitor 9. La dépendance pair du plugin est `@capacitor/core ^9.0.0`. Pour un shell natif plus ancien, utilisez la version majeure correspondante de Native Update jusqu’à la migration. Pour Capacitor 8, utilisez `native-update@^4.4.7` (étiquette npm `capacitor8`).

native-update 4.x (Capacitor 8) ne reçoit que des correctifs de sécurité, jusqu’au 14 février 2027. Il n’y aura plus de version ensuite ; utilisez native-update 5 avec Capacitor 9.

### Quel est le prix ?

L’installation et l’utilisation du package npm dans vos applications sont gratuites sous la licence Native Update. Le [service hébergé](https://nativeupdate.aoneahsan.com) propose une offre Free et des offres payantes détaillées sur sa page de tarifs. Vous pouvez aussi utiliser un serveur personnel respectant le contrat HTTP.

### Apple et Google accepteront-ils mon application ?

Chaque store décide pour chaque application et chaque version. Le SDK est conçu pour mettre à jour les ressources web compatibles avec l’application installée, mais son utilisation ne garantit aucune approbation. Les modifications du code ou des capacités natives exigent une nouvelle version du store. Vérifiez les [règles de l’App Store](https://developer.apple.com/app-store/review/guidelines/) et les [règles Google Play](https://play.google.com/about/developer-content-policy/) pour votre cas.

### Puis-je signer les bundles ?

Oui. La version 5 exige les mises à jour signées par défaut. La CLI fournit `keys generate`, `bundle sign` et `bundle verify`. La signature utilise RSA-SHA256, avec des clés RSA de 2 048 ou 4 096 bits. L’appareil vérifie la signature avant de charger le bundle.

### Comment revenir après une mauvaise mise à jour ?

`NativeUpdate.reset()` rétablit sur l’appareil le bundle livré avec son binaire App Store ou Google Play. Désactiver une version dans le tableau de bord ou l’API empêche les nouveaux téléchargements, mais ne réinitialise pas les appareils qui l’ont déjà installée. Ceux-ci ont besoin d’un `reset()` local ou d’une version corrigée ; un retour automatique après un échec au démarrage peut aussi restaurer le dernier bundle sain.

### Où se trouve le code source ?

Native Update est un produit SaaS, pas un projet open source. Le package compilé et ses définitions de types sont publiés sur [npm](https://www.npmjs.com/package/native-update) ; le code source du produit est privé. Ce site en constitue la référence publique.

<div className="nu-author-card">
<strong>À propos de Native Update</strong>

L’équipe Native Update entretient le produit et cette documentation. Une question ou une lacune dans ces pages ? Écrivez-nous depuis la <a href="https://nativeupdate.aoneahsan.com/contact">page de contact</a>.
</div>
