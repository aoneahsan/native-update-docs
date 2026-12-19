---
sidebar_position: 4
title: Mises à jour et renouvellements
description: "Ce qui constitue une mise à jour d’un déploiement en marque blanche, sa durée de prise en charge et le fonctionnement du renouvellement."
keywords: [mises à jour marque blanche, renouvellement licence, Native Update, maintenance marque blanche]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Mises à jour et renouvellements

Une mise à jour correspond à chaque version de Native Update publiée après la vôtre : nouvelle version du plugin, du serveur ou du tableau de bord. Nous l’appliquons à votre déploiement. Vos clients obtiennent la nouvelle version du plugin lorsqu’ils mettent à jour le paquet.

- **Durée incluse.** Une licence ou un rachat du code source comprend six mois de mises à jour à compter du paiement.
- **Renouvellement.** Il ajoute 3, 6 ou 12 mois à partir de la date la plus tardive entre aujourd’hui et la fin de votre période actuelle. Renouvelez depuis la [page des mises à jour](https://nativeupdate.aoneahsan.com/white-label/updates) avec votre clé de licence et l’adresse e-mail à laquelle elle a été délivrée.
- **Sans renouvellement.** Votre déploiement continue de fonctionner avec la version déjà installée. Rien n’est désactivé.

Les tarifs de renouvellement figurent sur la page des mises à jour et proviennent de notre service de licences.

## Comment une version parvient à vos clients

| Partie | Qui l’applique | Ce que font vos clients |
| --- | --- | --- |
| Serveur et tableau de bord | Nous, sur votre déploiement | Rien |
| Plugin | Vos clients, depuis npm | Ils mettent à jour `native-update`, puis publient leur application en boutique |
| CLI | Vos clients, avec le plugin | Rien de plus : elle est livrée dans le même paquet |

Le plugin contient du code natif ; une nouvelle version ne peut donc pas voyager comme une mise à jour directe. Une application déjà installée garde le plugin avec lequel elle a été compilée jusqu’à sa prochaine version en boutique, et continue entre-temps de recevoir les mises à jour directes.
