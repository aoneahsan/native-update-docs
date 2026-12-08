---
sidebar_position: 1
title: Demande d’avis — présentation
description: "L’API App Review demande le panneau natif de Google Play ou d’Apple, avec une limitation locale des requêtes et un affichage décidé par le système."
keywords: [Native Update avis, avis dans Capacitor, SKStoreReviewController, Google Play In-App Review, requestReview]
last_update:
  date: 2026-05-10
  author: Native Update team
---

# Demande d’avis — présentation

**L’API App Review de `native-update` demande l’affichage du panneau d’avis de Google Play sur Android ou de `SKStoreReviewController` sur iOS.** Le plugin vérifie d’abord ses limites locales ; le store décide ensuite si le panneau apparaît réellement. Choisissez un moment pertinent du parcours, sans réserver la demande aux personnes ayant donné un avis positif.

Consultez les [méthodes](./methods.md), `requestReview()` et `canRequestReview()`, ainsi que la [configuration](./config.md) de `AppReviewConfig`.

## Quand l’utiliser ?

| Besoin | Adapté ? | Précision |
|---|---|---|
| Demander une évaluation depuis l’application | Oui | Le panneau est natif, sans détour par le navigateur. |
| Ouvrir la page du store pour rédiger un avis | Parfois | `webReviewUrl` peut servir de solution de repli si le panneau natif n’est pas disponible. |
| Demander cinq étoiles dès le lancement | Non | Demandez un avis honnête, sans score particulier. Les limites de durée d’installation et de nombre de lancements s’appliquent aussi. |
| Demander après chaque mise à jour | Non | Le plugin et la plateforme peuvent écarter les requêtes répétées. |
| Demander après une tâche terminée | Oui | Choisissez une étape neutre accessible à tous, sans filtrage selon une note ou une réponse à un sondage. |

## Comportement des plateformes

| Aspect | Android, Google Play | iOS, `SKStoreReviewController` |
|---|---|---|
| Interface native | Panneau dans l’application | Panneau dans l’application |
| Limite de la plateforme | Google décide de l’affichage et ne publie pas de compteur accessible par l’API. | iOS décide de l’affichage ; le plugin applique aussi sa limite locale. |
| Confirmation d’affichage | Impossible à connaître par l’API. | Impossible à connaître par l’API. |
| Essai en développement | Build de test distribué par Play sur un vrai appareil. | Build de développement sur un vrai appareil ; l’OS garde la décision. |
| Solution web | Ouvrir `webReviewUrl` dans un nouvel onglet. | Ouvrir `webReviewUrl` dans un nouvel onglet. |

Le champ `shown` du résultat natif, avec l’alias de compatibilité `displayed`, signifie que la demande à la plateforme s’est terminée. Il ne prouve pas que la personne a vu un panneau.

## Limites des demandes

Le plugin natif compte ses propres requêtes et en autorise au plus trois dans une fenêtre de 365 jours. La plateforme peut refuser silencieusement l’affichage. Il faut donc lire ce compteur comme un nombre de **demandes**, pas comme un nombre de panneaux montrés.

Appelez `requestReview()` après une étape neutre, par exemple la fin d’une tâche, avec la même condition pour toutes les personnes, quel que soit leur avis.

## Délais locaux par défaut

| Réglage | Valeur | Effet |
|---|---|---|
| `minimumDaysSinceInstall` | `7` | Attendre que l’application ait été utilisée quelque temps. |
| `minimumDaysSinceLastPrompt` | `90` | Espacer les demandes locales. |
| `minimumLaunchCount` | `3` | Éviter les tout premiers lancements. |

Ces valeurs sont modifiables dans la [configuration](./config.md). [`canRequestReview()`](./methods.md#canrequestreview) renvoie `allowed: false` et `canRequest: false` si une condition native n’est pas remplie. Vérifiez ce résultat avant `requestReview()`.

## Modèle de fonctionnement

```mermaid
sequenceDiagram
    participant App as Application Capacitor
    participant SDK as SDK native-update
    participant Plat as Play / iOS
    Note over App: Tâche terminée, étape neutre
    App->>SDK: canRequestReview()
    alt Conditions remplies
        SDK-->>App: { allowed: true, canRequest: true }
        App->>SDK: requestReview()
        SDK->>Plat: demander le panneau
        Plat-->>SDK: résultat sans confirmation d’affichage
        SDK-->>App: { shown: true, displayed: true }
    else Demande limitée
        SDK-->>App: { allowed: false, canRequest: false, reason: 'minimumDaysSinceInstall' }
    end
```

## Intégration recommandée

1. Choisissez une **étape neutre** plutôt qu’un lancement, un changement de page ou un minuteur. Ne sélectionnez pas les personnes selon leur note.
2. Appelez `canRequestReview()` et lisez `allowed`, ou son alias `canRequest`. Si la réponse est négative, n’appelez pas le panneau natif.
3. Configurez `webReviewUrl` lorsque vous avez besoin d’une solution de repli sur le web ou sur un appareil dépourvu du service requis.

## Questions fréquentes

### Comment essayer le panneau ?

Sur Android, utilisez un build de test distribué par Play sur un vrai appareil. Sur iOS, utilisez un build de développement sur un vrai appareil. Une requête réussie ne confirme toujours pas l’affichage. `debugMode: true` peut ignorer les limites locales du plugin en développement, mais pas les règles de la plateforme.

### Pourquoi le panneau ne s’affiche-t-il pas ?

L’installation date peut-être de moins de 7 jours, la limite locale a été atteinte ou la plateforme a décidé de ne rien montrer. Sur Android, l’absence de Play Services peut aussi empêcher le parcours. Le résultat `shown: true` ne permet pas de distinguer ces cas à lui seul.

### Puis-je demander une note dans mon interface avant le panneau natif ?

Vous pouvez recueillir des retours séparément, mais n’utilisez ni pouces, ni score NPS, ni autre réponse de satisfaction pour décider qui reçoit la demande native. Gardez le même critère neutre pour tous.

### Les avis arrivent-ils sur la fiche du store ?

Le panneau natif correspond au parcours de publication d’avis du store. La personne peut choisir d’évaluer l’application ou de fermer la demande ; la requête de votre code ne garantit pas un avis.

### Quel rapport avec App Update ?

Aucun état partagé : App Review demande une **évaluation** du binaire actuel, App Update propose une **nouvelle version** binaire. Les deux fonctions peuvent être utilisées dans une même session si le parcours le justifie.

### Faut-il traduire le panneau ?

Non. Le système localise son interface selon la langue principale de l’appareil.

<div className="nu-author-card">
Référence de l’équipe Native Update. Les types sont définis dans <code>src/definitions.ts</code> du plugin.
</div>
