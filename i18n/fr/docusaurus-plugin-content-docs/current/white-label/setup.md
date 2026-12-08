---
sidebar_position: 3
title: Mettre en place un déploiement en marque blanche
description: "Du paiement à la première version publiée par vos clients : licence, domaines, DNS, identité visuelle et déploiement."
keywords: [marque blanche configuration, déploiement Native Update, domaine OTA personnalisé, licence marque blanche]
last_update:
  date: 2026-11-13
  author: Native Update team
---

# Mettre en place un déploiement en marque blanche

1. **Réglez le montant indiqué sur la page des tarifs.** Effectuez un virement bancaire Wise du montant exact, puis transmettez-nous sa référence. Une fois le virement confirmé, vous recevez par e-mail votre clé de licence et son certificat. La page de confirmation indique où en est la commande ; l’e-mail fait foi.
2. **Confirmez les éléments du déploiement.** Nous vous contactons pour confirmer les domaines, le logo, le nom du produit et les couleurs. Si vous avez un logo SVG, envoyez-le dans ce format.
3. **Configurez votre DNS.** Nous vous communiquons les enregistrements nécessaires pour le tableau de bord et le domaine des mises à jour. Ils restent dans votre DNS, sous votre contrôle.
4. **Nous effectuons le déploiement.** Il contient votre clé de licence et sert le [fichier de licence](./verify.md) sur chaque domaine. Nous vous remettons l’adresse du tableau de bord.
5. **Vos clients publient leur première version.** Ils installent `native-update`, règlent `serverUrl` sur votre domaine de mises à jour et téléversent leur premier bundle signé. Le [guide de démarrage](../getting-started/quick-start.md) s’applique, en remplaçant notre serveur par le vôtre.

La période de mises à jour incluse commence le jour du paiement, et non celui de la mise en ligne du déploiement.
