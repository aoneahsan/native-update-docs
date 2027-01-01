---
title: Connexion en deux étapes
description: "Activez la connexion en deux étapes, conservez dix codes de récupération, mémorisez un navigateur pendant 30 jours si vous le souhaitez et voyez les actions qui exigent toujours un code."
topics: [developers, security, two-step sign-in, 2fa]
keywords: [Native Update connexion deux étapes, 2FA, application authentification, codes récupération]
last_update:
  date: 2027-01-01
  author: Native Update team
---

# Connexion en deux étapes

**La connexion en deux étapes ajoute un code à 6 chiffres fourni par une application sur votre téléphone après la connexion Google.** Une personne ayant accès à votre compte Google ne peut alors pas publier une version, modifier un déploiement ou lire une clé. Chaque compte peut activer cette protection, quelle que soit son offre, sous **Paramètres → Sécurité**.

## L’activer {#turn-on}

1. Ouvrez **Paramètres → Sécurité**, puis choisissez **Activer la connexion en deux étapes**. Votre dernière connexion doit dater de moins de 10 minutes.
2. Scannez le QR code avec Google Authenticator, 1Password, Aegis, Authy ou toute application produisant des codes temporels à 6 chiffres. Si le scan est impossible, saisissez la clé ; le nom du compte est Native Update.
3. Saisissez le code affiché par l’application pour vérifier son fonctionnement.
4. Enregistrez les dix codes de récupération, puis confirmez les avoir gardés. Ils ne seront pas réaffichés.

À partir de la prochaine connexion, Google est suivi de l’étape **Connexion en deux étapes** : saisissez le code affiché par votre application.

## Codes de récupération {#recovery-codes}

Vous en recevez dix, sous une forme telle que `k7m2p-x9qr4`. Chacun fonctionne une fois. Si votre téléphone est perdu ou réinitialisé, un code vous permet de vous connecter, et nous vous envoyons par e-mail le nombre de codes restants. **Paramètres → Sécurité** affiche aussi ce nombre. Créez-en de nouveaux tant que vous possédez le téléphone : un code de l’application est requis, et les anciens codes cessent aussitôt de fonctionner.

Un code de récupération ne valide que la connexion au cours de laquelle il est utilisé. Il ouvre le tableau de bord et **Passer sur un nouveau téléphone**, mais ne permet pas d’afficher un secret : un jeton, une clé d’application ou le secret de signature d’un webhook exigent encore un code de l’application d’authentification. Après la perte d’un téléphone, configurez donc d’abord le nouveau.

## Mémoriser ce navigateur {#remember}

Lors de la saisie d’un code, vous pouvez cocher **Mémoriser ce navigateur pendant 30 jours**. La case est décochée par défaut. Pour votre compte seulement, ce navigateur évite ensuite la demande de code pendant 30 jours, sans prolongation automatique. **Paramètres → Sécurité → Navigateurs mémorisés** liste chacun d’eux avec **Oublier** ; **Oublier tous les navigateurs** efface la liste entière.

Un navigateur mémorisé n’équivaut pas à un code. L’affichage d’un secret exige toujours un code.

## Actions qui exigent toujours un code {#always}

Lorsque la connexion en deux étapes est active, les actions suivantes demandent une connexion datant de moins de 10 minutes **et** un code de l’application d’authentification saisi lors de cette connexion :

- créer, réafficher ou renouveler un jeton d’accès ([jetons d’accès](/developers/access-tokens#ten-minute-rule)) ;
- réafficher une clé `nu_app_` ;
- ajouter une adresse de webhook, réafficher ou renouveler son secret de signature ([webhooks](/developers/webhooks)) ;
- créer de nouveaux codes de récupération ou désactiver la connexion en deux étapes.

Pour passer sur un nouveau téléphone, le code de cette connexion peut provenir de l’application ou d’un code de récupération. Après cinq codes erronés, la saisie est suspendue 15 minutes.

## Administrateurs de la plateforme {#admins}

Les administrateurs doivent toujours utiliser la connexion en deux étapes et ne peuvent pas la désactiver. Dans le tableau de bord, l’administration s’ouvre avec un code de l’application d’authentification, et les administrateurs peuvent eux aussi [mémoriser un navigateur pendant 30 jours](#remember). Un code de récupération ouvre le compte, mais pas l’administration.

Le panneau Nova demande également un code après Google : celui de l’application d’authentification ou un code de récupération. Il propose la même case, décochée par défaut, **Mémoriser ce navigateur pendant 30 jours**. Afficher un secret ou réinitialiser la connexion en deux étapes d’une autre personne exige encore un code. Un administrateur qui n’a pas activé cette protection doit d’abord le faire dans le tableau de bord.

## Sessions et connexions {#sessions}

**Paramètres → Sécurité** affiche vos sessions actuelles, avec **Déconnecter toutes les autres sessions**, et vos dix dernières connexions, avec la méthode utilisée pour la deuxième étape. Déconnecter les autres sessions ne révoque ni les jetons d’accès, ni les connexions IA, ni les webhooks ; révoquez-les sur leurs pages respectives.

Désactiver la connexion en deux étapes supprime vos codes de récupération et navigateurs mémorisés. Réafficher une clé ne demande alors plus qu’une connexion récente.
