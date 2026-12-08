---
sidebar_position: 2
title: Page des tâches
description: "Suivez le traitement des bundles, les brouillons de notes de version et les réponses de l’assistant documentaire, avec leur état, leurs tentatives et leurs erreurs."
keywords: [Native Update tâches, traitement bundle, téléversement en attente, échec téléversement OTA]
last_update:
  date: 2026-10-27
  author: Native Update team
---

# Page des tâches

Dans **Tableau de bord → Tâches**, les opérations longues s’exécutent en arrière-plan sans bloquer la page. Vous y trouverez trois types de tâches :

- **Traitement des bundles** : contrôle de la somme de vérification, de la signature et des correctifs différentiels pour chaque bundle téléversé.
- **Brouillon de notes de version** : exécution de l’[assistant de rédaction des notes de version](./ai-assistants.md#release-notes-writer).
- **Réponse de l’assistant documentaire** : question adressée à l’[assistant documentaire](./ai-assistants.md#docs-assistant).

Chaque ligne indique son état (*en attente*, *en cours*, *réussie* ou *échouée*), le nombre de tentatives et un lien vers la version concernée. Le filtre d’état se trouve en haut de la page.

La raison d’un échec apparaît sur la ligne. Un bundle dont le traitement a échoué n’est jamais publié : les appareils ne reçoivent que les versions dont la tâche a réussi.

Ces mêmes tâches sont consultables depuis votre intégration continue par l’API publique. Voir les [tâches asynchrones](../public-api/async-jobs.md).
