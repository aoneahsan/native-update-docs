---
title: Jetons d’accès et clés d’application
sidebar_label: Jetons d’accès
description: "Les deux types d’identifiants Native Update. Une clé nu_app_ accompagne une application et vérifie ses mises à jour ; un jeton nu_pat_ gère vos applications depuis votre serveur ou votre CI."
topics: [developers, api, access tokens, app keys, security]
keywords: [jeton nu_pat_, clé nu_app_, jeton d’accès Native Update, clé API Native Update, jeton CI OTA Capacitor]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Jetons d’accès et clés d’application

**Native Update utilise deux identifiants qui ne sont pas interchangeables.** La clé d’application (`nu_app_…`) appartient à une application et l’accompagne pour que le plugin vérifie les mises à jour. Le jeton d’accès (`nu_pat_…`) vous appartient ; il gère vos applications depuis une CI, un script ou un serveur par l’[API publique de gestion](/developers/api).

| | Clé d’application | Jeton d’accès |
|---|---|---|
| Préfixe | `nu_app_…` | `nu_pat_…` |
| Propriétaire | Une application | Vous |
| Utilisateur | Le plugin dans l’application | CI, scripts, votre serveur |
| Routes | `/api/v1/updates/check` et les autres routes de l’appareil | `/api/public/v1/*` |
| Restriction au client | Oui : [origines web, package et certificat Android, identifiant iOS](/how-to/restrict-api-keys) | Non |
| Dans une application ou un navigateur | Oui, une fois restreinte | Jamais |

## Créer un jeton d’accès {#make}

1. Dans le tableau de bord, ouvrez **Jetons d’accès** dans l’espace Développeur, puis **Nouveau jeton**.
2. Donnez-lui le nom de son lieu d’utilisation, par exemple `GitHub Actions — application de démonstration`.
3. Choisissez les applications qu’il peut gérer, ou activez **Toutes les applications** pour couvrir aussi vos futures applications.
4. Laissez les autorisations de suppression désactivées sauf si la tâche supprime réellement des données. Voir [Autorisations de suppression](#delete-permissions).
5. Copiez le jeton dans les secrets de votre CI. Un courriel confirme sa création.

La création affiche le secret. Elle exige donc une connexion datant de moins de 10 minutes et, si la [connexion en deux étapes](/developers/two-step-sign-in) est activée, un code de votre application d’authentification.

## Portée du jeton {#reach}

Un jeton donne accès aux applications **dont vous êtes propriétaire**. Les applications d’une équipe auxquelles vous participez restent hors de sa portée ; leur propriétaire doit créer son propre jeton. Une application hors de portée renvoie `404`, et non `403`, afin de ne pas révéler son existence. `GET /token` indique à un script les applications accessibles :

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/token
```

Chaque jeton peut lire, créer et modifier des applications, téléverser, publier, promouvoir et déployer progressivement des versions, créer, renouveler et restreindre des clés d’application, gérer la clé de signature et sauvegarder un keystore. La création, le renouvellement et la suppression des jetons restent réservés au tableau de bord : aucun jeton ne peut en créer un autre.

## Autorisations de suppression {#delete-permissions}

Trois autorisations sont désactivées par défaut. Un jeton de CI compromis peut donc publier une version, mais pas en effacer une :

| Autorisation | Permet |
|---|---|
| `builds.delete` | `DELETE /apps/{app}/builds/{build}` |
| `apps.delete` | `DELETE /apps/{app}`, avec ses versions et ses clés |
| `keys.delete` | `DELETE /apps/{app}/api-keys/{key}` |

Sans l’autorisation correspondante, la suppression renvoie `403` et le code `TOKEN_PERMISSION_DENIED`. `details.required_permission` indique laquelle activer.

## Réafficher un secret : la règle des 10 minutes {#ten-minute-rule}

Vous pouvez réafficher un jeton ou une clé d’application dans le tableau de bord. Native Update ne le fait que si :

- vous vous êtes connecté avec Google **dans les 10 dernières minutes** ;
- lorsque la connexion en deux étapes est active, vous avez fourni **un code de votre application d’authentification** pendant cette connexion.

Un navigateur reconnu ne remplace pas ce code. Un code de récupération permet d’entrer dans le tableau de bord, mais ne suffit pas pour réafficher un secret. Passé les 10 minutes, le tableau de bord vous demande de vous reconnecter et vous ramène directement à l’écran précédent.

La même règle couvre la création ou le renouvellement d’un jeton et l’ajout d’une adresse de webhook : ces actions affichent un nouveau secret. Si un ancien jeton a été créé avant le stockage récupérable, sa valeur ne peut pas être réaffichée ; renouvelez-le et conservez la nouvelle.

## Renouveler, révoquer ou supprimer {#rotate}

- **Renouveler** crée un nouveau secret. L’ancien cesse aussitôt de fonctionner.
- **Révoquer** désactive immédiatement le jeton en conservant sa ligne dans le tableau de bord.
- **Supprimer** efface le jeton. Un jeton révoqué ou supprimé libère sa place dans votre offre.

Le renouvellement d’une clé d’application, dans le tableau de bord ou par `POST /apps/{app}/api-keys/{key}/rotate`, renvoie la nouvelle clé dans la réponse et invalide l’ancienne immédiatement. Une clé révoquée cesse aussi de fonctionner ; les vérifications qui l’envoient reçoivent `401`. Pour changer la clé d’une application publiée sans interrompre ses vérifications, créez une deuxième clé, livrez-la dans une version du store, puis révoquez la première.
