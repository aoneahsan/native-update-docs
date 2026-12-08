---
sidebar_position: 1
title: Assistants IA et Speak
description: "Les deux assistants du tableau de bord rédigent des notes de version à partir de votre texte ou de votre voix et répondent aux questions de configuration à partir de cette documentation."
keywords: [Native Update IA, rédaction notes de version, assistant documentaire, Speak, notes OTA]
last_update:
  date: 2026-10-27
  author: Native Update team
---

# Assistants IA et Speak

Le tableau de bord comporte deux outils dans la rubrique **Assistants**. Vous pouvez écrire ou dicter votre demande. Pour travailler avec Native Update depuis Claude, ChatGPT, Claude Code ou Cursor, consultez plutôt [Applications IA (MCP)](/developers/assistants).

## Rédaction des notes de version {#release-notes-writer}

**Tableau de bord → Assistants → Notes de version.**

1. Choisissez l’application et la version. L’assistant a besoin d’un bundle déjà téléversé ; sinon, la page vous renvoie vers **Téléverser un bundle**.
2. Décrivez vos modifications : saisissez jusqu’à 4 000 caractères ou appuyez sur **Speak** pour les dicter.
3. Appuyez sur **Rédiger les notes de version**. Le brouillon contient un titre, un résumé d’une ligne et un journal des modifications. Chaque entrée porte la catégorie *ajout*, *modification*, *correction* ou *sécurité*.
4. Relisez et modifiez le brouillon, puis enregistrez-le. Il devient les notes de cette version.

L’assistant ne mentionne que les changements que vous lui avez indiqués. Il n’invente pas de fonctionnalités.

## Assistant documentaire {#docs-assistant}

**Tableau de bord → Assistants → Assistant documentaire.** Posez une question de configuration, par écrit ou à l’oral. La réponse provient de cette documentation et cite la page utilisée. Si la documentation ne traite pas la question, l’assistant le signale au lieu de deviner.

## Speak

Speak transcrit votre voix deux fois : d’abord dans le navigateur, puis sur notre serveur, qui transmet l’enregistrement à un service de transcription et ne le conserve pas. Les deux transcriptions sont envoyées ensemble à l’assistant pour compenser un mot mal entendu dans l’une d’elles.

## Quotas et niveaux

Chaque réponse compte une fois dans le quota mensuel d’IA de votre offre. Le tableau de bord affiche le solde et la date de réinitialisation, le premier jour de chaque mois.

| Offre | Réponses par mois | Niveau |
|---|---|---|
| Free | 30 | Spark — rapide et économe |
| Pro | 300 | Pulse — raisonnement plus approfondi |
| Team | 1 000 | Surge — raisonnement le plus poussé |

Ces chiffres sont ceux d’aujourd’hui. L’équipe Native Update les règle par offre et peut les modifier. Le tableau de bord affiche toujours les valeurs en vigueur.

Un brouillon ou une réponse s’exécute comme une tâche en attente ; suivez-la sur la [page des tâches](./jobs.md).
