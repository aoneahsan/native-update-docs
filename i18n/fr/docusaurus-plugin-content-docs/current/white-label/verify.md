---
sidebar_position: 5
title: Vérifier une licence en marque blanche
description: "Chaque déploiement en marque blanche sert un fichier de licence à une adresse fixe. La licence se vérifie par sa clé ou par son domaine auprès de notre service."
keywords: [vérifier licence Native Update, fichier licence marque blanche, well-known licence json, contrôle clé licence]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# Vérifier une licence en marque blanche

Saisissez une clé de licence ou un domaine sur la [page de vérification](https://nativeupdate.aoneahsan.com/verify-license). Le contrôle est effectué par notre service de licences.

## Le fichier de licence

Chaque déploiement en marque blanche sert deux fichiers sur chacun de ses domaines :

- `/.well-known/nativeupdate-white-label-license.json`
- `/.well-known/nativeupdate-white-label-license.pdf`, le certificat public

Le JSON identifie la licence et permet de la retrouver à partir du domaine :

```json
{
  "$schema": "native-update-white-label-license",
  "product": "Native Update",
  "publicKey": "NATIVEUPDATE-WL-…",
  "client": "Your company",
  "domain": "updates.your-company.com",
  "verifyUrl": "https://nativeupdate.aoneahsan.com/verify-license?key=NATIVEUPDATE-WL-…",
  "issuedAt": "…"
}
```

Nous ajoutons les deux fichiers lors du déploiement ; vous n’avez rien à créer.

## Résultat du contrôle

| Recherche par clé | Signification |
|---|---|
| Licence active | La clé correspond à une licence en vigueur |
| Émise, installation en cours | Le paiement est confirmé ; le déploiement est en préparation |
| Révoquée | La licence ne couvre plus aucun domaine |
| Aucune licence pour cette clé | Vérifiez la clé dans l’e-mail de licence |

| Recherche par domaine | Signification |
|---|---|
| Domaine sous licence | Le domaine sert un fichier de licence valide |
| Licence d’un autre domaine | Le fichier désigne une licence qui ne couvre pas ce domaine |
| Aucun fichier de licence | Aucun fichier à l’adresse indiquée ci-dessus |
| Le domaine ne répond pas | Aucune réponse HTTPS dans le délai prévu |

Seules les données publiques sont affichées : clé, nom du client, domaines, portée de la licence et dates. Ni adresse e-mail ni tarif.

## Dans le déploiement

Le déploiement vérifie sa clé au démarrage, puis lorsqu’il revient au premier plan, sans minuterie. Si la licence est révoquée ou ne couvre pas le domaine, le tableau de bord affiche « Cette licence n’est pas active » et un lien vers la page de vérification. Aucune donnée n’est supprimée. Si notre service est inaccessible, le déploiement continue de fonctionner et vérifie à nouveau au prochain démarrage.
