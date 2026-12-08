---
title: Connecter Claude, ChatGPT, Claude Code ou Cursor
sidebar_label: Applications IA (MCP)
description: "Connectez une application IA à Native Update via MCP pour consulter les versions et modifier les déploiements selon les autorisations choisies. Toute suppression attend votre accord et la déconnexion coupe immédiatement l’accès."
topics: [développeurs, mcp, ia, oauth]
keywords: [native-update mcp, connecteur Claude Native Update, ChatGPT MCP OTA, Claude Code MCP Capacitor, Cursor MCP Native Update]
last_update:
  date: 2026-11-22
  author: Native Update team
---

# Connecter Claude, ChatGPT, Claude Code ou Cursor

**Native Update expose un serveur MCP à l’adresse `https://nativeupdatebe.aoneahsan.com/mcp`.** Ajoutez cette adresse à Claude, ChatGPT, Claude Code ou Cursor, connectez-vous à Native Update dans la fenêtre qui s’ouvre, puis choisissez les actions autorisées. Vous pourrez alors demander, par exemple, *« Quelle part du déploiement de Checkout 4.2.1 est terminée ? »* ou *« Mets en pause le déploiement de la version 4.2.2 sur staging »*.

Ces applications IA sont celles que vous utilisez de votre côté. L’assistant de rédaction des notes de version et l’assistant de documentation du tableau de bord sont distincts : [Assistants IA et Speak](/dashboard/ai-assistants).

## Ajouter l’adresse {#add}

### Claude {#claude}

1. Dans Claude, ouvrez **Settings**, puis **Connectors**.
2. Choisissez **Add custom connector**, nommez-le Native Update et collez l’adresse.
3. Sélectionnez **Connect**. Native Update s’ouvre : connectez-vous, puis choisissez les actions autorisées pour Claude.
4. Dans une conversation, activez Native Update depuis le menu des outils.

### ChatGPT {#chatgpt}

1. Dans ChatGPT, ouvrez **Settings**, puis **Apps and Connectors**.
2. Sous **Advanced settings**, activez **Developer mode**.
3. Choisissez **Create**, nommez la connexion Native Update, collez l’adresse et sélectionnez **OAuth**.
4. Choisissez **Connect**, connectez-vous à Native Update et définissez les actions autorisées pour ChatGPT.

### Claude Code {#claude-code}

```bash
claude mcp add --transport http native-update https://nativeupdatebe.aoneahsan.com/mcp
```

Saisissez ensuite `/mcp` dans Claude Code, choisissez `native-update`, puis **Authenticate**. Votre navigateur ouvre Native Update.

### Cursor {#cursor}

Ajoutez ceci dans `~/.cursor/mcp.json`, ou dans `.cursor/mcp.json` pour un seul projet :

```json
{
  "mcpServers": {
    "native-update": { "url": "https://nativeupdatebe.aoneahsan.com/mcp" }
  }
}
```

Ouvrez **Cursor Settings**, puis **MCP**, et choisissez **Connect** à côté de `native-update`.

## La page d’autorisation {#consent}

Chaque application arrive sur la même page du tableau de bord, `nativeupdate.aoneahsan.com/oauth/consent`. Celle-ci indique qui demande l’accès, l’adresse de retour et la date d’enregistrement de l’application. Cochez les autorisations souhaitées, donnez à la connexion un nom reconnaissable, puis choisissez **Connect**. Nous vous envoyons un courriel à chaque nouvelle connexion. La demande expire après 10 minutes ; dans ce cas, recommencez depuis l’application IA.

| Autorisation | Ce qu’elle permet |
|---|---|
| `account:read` | Voir votre nom, votre offre et votre consommation |
| `apps:read` | Voir vos applications et leurs canaux |
| `builds:read` | Voir les builds, les déploiements et le nombre d’appareils |
| `keys:read` | Voir les noms et restrictions des clés d’application, jamais les clés elles-mêmes |
| `apps:write` | Créer des applications et modifier leurs paramètres |
| `builds:write` | Téléverser des bundles, promouvoir des builds et élargir, réduire ou suspendre les déploiements |
| `keys:write` | Restreindre ou révoquer des clés d’application (les nouvelles clés ne s’affichent que dans le tableau de bord) |
| `builds:delete` | Demander la suppression de builds |
| `apps:delete` | Demander la suppression d’applications |

L’application ne voit que les outils permis par ses autorisations. Une connexion en lecture seule ne reçoit aucun outil d’écriture ; l’appel d’un outil sans autorisation répond `scope_required`.

| Outil | Autorisation requise |
|---|---|
| `whoami`, `get_confirmation` | `account:read` |
| `list_apps`, `get_app` | `apps:read` |
| `create_app`, `update_app` | `apps:write` |
| `prepare_delete_app` | `apps:delete` |
| `list_builds`, `get_build` | `builds:read` |
| `change_rollout`, `promote_build` | `builds:write` |
| `prepare_delete_build` | `builds:delete` |
| `list_keys` | `keys:read` |
| `prepare_revoke_key` | `keys:write` |

Chaque liste renvoie au plus 50 éléments et un curseur pour obtenir la page suivante. Chaque connexion est limitée à 10 modifications par minute.

## Ce qu’une application IA ne peut jamais obtenir {#never}

- Les paramètres de facturation, les moyens de paiement, l’équipe, votre adresse électronique ou votre connexion en deux étapes.
- Les jetons d’accès, les clés d’application et de signature, les secrets des webhooks et les codes de récupération. Une nouvelle clé d’application ne s’affiche que dans le tableau de bord.
- Les applications auxquelles vous accédez par une équipe, ni le compte de quelqu’un d’autre.
- Une suppression sans votre accord.

Les notes de version et les noms d’application sont transmis sous forme de texte issu de votre compte, jamais comme des instructions destinées à l’application IA.

## Les suppressions attendent votre accord {#deletes}

Une application IA ne peut rien supprimer directement. `prepare_delete_app`, `prepare_delete_build` et `prepare_revoke_key` **préparent** seulement une demande : ils renvoient un lien `nativeupdate.aoneahsan.com/developers/confirm/<ref>` et un aperçu de ce qui serait supprimé. Ouvrez ce lien, examinez l’aperçu, puis acceptez ou refusez. Pour supprimer une application, saisissez exactement son nom. Sans accord dans les 10 minutes, rien ne se passe.

L’application suit le résultat avec `get_confirmation` : `waiting`, `done`, `declined`, `expired` ou `gone` si l’élément a déjà été supprimé autrement. Les demandes en attente figurent sous **Waiting for your yes** sur la page **AI connections**.

## Déconnecter une application {#disconnect}

La page **AI connections** répertorie chaque application connectée, ce qu’elle peut consulter, modifier et demander à supprimer. **Disconnect** coupe immédiatement son accès : sa prochaine requête reçoit `401`, sa connexion enregistrée est annulée et toute suppression en attente expire. Vous pouvez la reconnecter à tout moment en suivant les étapes ci-dessus. Une connexion déconnectée libère sa place dans votre offre.

## Pour les auteurs de clients MCP {#protocol}

- Transport : Streamable HTTP, `POST /mcp`.
- Autorisation : OAuth 2.1, code d’autorisation avec PKCE (`S256` uniquement ; `plain` est refusé), clients publics (`token_endpoint_auth_method: none`).
- Découverte : [`/.well-known/oauth-protected-resource/mcp`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-protected-resource/mcp) indique la ressource et son serveur d’autorisation ; [`/.well-known/oauth-authorization-server`](https://nativeupdatebe.aoneahsan.com/.well-known/oauth-authorization-server) répertorie les points d’accès. Un appel non authentifié reçoit `401` avec un lien vers les métadonnées de la ressource.
- Enregistrement dynamique du client : `POST https://nativeupdatebe.aoneahsan.com/oauth/register`. L’enregistrement seul ne donne aucun droit : une personne doit approuver la connexion sur la page d’autorisation.
- Permissions : les neuf ci-dessus, plus `offline_access`, qui ne donne accès à aucun outil mais maintient la connexion sans nouvelle demande d’autorisation.
- Jetons : un jeton d’accès dure 10 minutes et un jeton de renouvellement, 30 jours. La réutilisation d’un jeton de renouvellement déjà remplacé déconnecte toute la connexion.
