---
sidebar_position: 1
title: Cœur — cycle de vie
description: "Référence des méthodes initialize, isInitialized, configure, reset et cleanup de native-update, avec leur ordre d’appel."
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, cycle de vie native-update]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Cœur — cycle de vie

Cinq méthodes de `NativeUpdatePlugin` gèrent le cycle de vie du plugin. Toutes les autres méthodes exigent que `initialize()` soit terminé.

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| Méthode | Quand l’appeler |
|---|---|
| [`initialize(config)`](#initialize) | Une fois au démarrage, avant tout autre appel au plugin. |
| [`isInitialized()`](#isinitialized) | Pour les vérifications défensives, les tests et les écrans de diagnostic. |
| [`configure(config)`](#configure) | Autre forme de configuration initiale, verrouillée après l’initialisation. |
| [`reset()`](#reset) | Pour effacer les bundles téléchargés et la configuration, puis autoriser une nouvelle initialisation. |
| [`cleanup()`](#cleanup) | Pour libérer les ressources en cours ; le nettoyage exact dépend de la plateforme. |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

C’est le premier appel. Il prépare le stockage, valide la configuration et se termine lorsque le plugin est prêt. La programmation en arrière-plan se configure séparément avec `enableBackgroundUpdates()`.

**Paramètres** — tous les champs de `PluginInitConfig` figurent dans [Cœur — configuration](./config.md).

**Erreurs** — `INVALID_CONFIG` si un champ requis manque ou sort des limites ; `STORAGE_ERROR` si le bac à sable de l’application est inaccessible.

**Appels répétés** — sur Android, une configuration identique est acceptée, mais des valeurs différentes sont refusées après l’initialisation. Sur iOS, un deuxième appel natif à `initialize()` est refusé jusqu’à `reset()`. Sur le Web, l’implémentation se termine simplement si elle est déjà initialisée. Appelez `initialize()` une fois au démarrage de l’application hôte ; utilisez `reset()` avant de modifier volontairement des réglages verrouillés.

```typescript
import { NativeUpdate, ChecksumAlgorithm } from 'native-update';

await NativeUpdate.initialize({
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'production',
  publicKey: import.meta.env.VITE_NATIVE_UPDATE_PUBLIC_KEY,
  requireSignature: true,
  checksumAlgorithm: ChecksumAlgorithm.SHA256,
  enableLogging: import.meta.env.DEV,
});
```

:::warning Où l’appeler
Appelez `initialize()` dans le point d’entrée de votre application (`src/main.ts`, `src/main.tsx`, `App.vue`, etc.), *avant* de monter l’interface. Un appel depuis un composant profondément imbriqué ferait dépendre l’état du plugin du premier composant affiché.
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

Cette vérification asynchrone renvoie `true` une fois `initialize()` terminé. Elle sert dans le code défensif et les tests.

```typescript
if (!(await NativeUpdate.isInitialized())) {
  console.warn('[native-update] plugin not initialised yet');
  return;
}
await NativeUpdate.sync();
```

## `configure(config)` {#configure}

```typescript
configure(config: UpdateConfig | { config: PluginInitConfig }): Promise<void>
```

Configure et initialise le plugin avec l’une des deux formes d’argument acceptées. Cette méthode ne fonctionne qu’avant l’initialisation ; ensuite, elle renvoie `INVALID_CONFIG`, car les réglages du serveur de mises à jour et de confiance restent fixes pendant la session.

```typescript
// Forme A — passer directement un UpdateConfig complet :
await NativeUpdate.configure({ liveUpdate: {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'beta',
} });

// Forme B — passer un PluginInitConfig enveloppé dans { config: ... } :
await NativeUpdate.configure({ config: { ...everything, channel: 'beta' } });
```

Préférez `initialize()` dans le nouveau code. `setChannel()` reste la méthode prise en charge pour changer de canal pendant l’exécution. Pour changer l’URL du serveur, la clé API ou publique, les hôtes autorisés ou la politique de signature, appelez `reset()`, puis réinitialisez. `setUpdateUrl()` est obsolète et n’a aucun effet.

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

Annule les téléchargements actifs, supprime les bundles OTA téléchargés et les versions en cache, retire les écouteurs, restaure la configuration par défaut et marque le plugin comme non initialisé. L’application revient au bundle Web intégré au binaire. Appelez ensuite `initialize()` avant de réutiliser les méthodes de mise à jour.

```typescript
// Revenir au bundle d’origine du binaire :
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

Annule les téléchargements actifs sans annuler l’initialisation. Sur le Web, l’implémentation supprime aussi les bundles expirés ; sur Android, elle annule les tâches programmées en arrière-plan ; sur iOS, elle annule la tâche de téléchargement active. Utilisez cette méthode après des tests ou à la fin d’une session de mise à jour.

- Après chaque test.
- Lorsque l’application n’a plus besoin des téléchargements en cours.

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

Utilisez `reset()` pour effacer les bundles stockés et réinitialiser avec d’autres réglages de confiance ou de serveur.

---

## Ordre des appels

```mermaid
stateDiagram-v2
    state "Non initialisé" as Uninitialised
    state "Initialisé" as Initialised
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: tout autre appel au plugin
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

En pratique :

- N’appelez aucune méthode de fonctionnalité avant la fin de `initialize()` : vous obtiendriez `NOT_CONFIGURED`.
- Gardez un seul chemin d’initialisation dans l’application hôte. Les appels natifs répétés ont les comportements propres à chaque plateforme décrits plus haut.
- `configure()` n’est accepté qu’avant l’initialisation.
- `cleanup()` conserve l’initialisation ; `reset()` impose de la refaire.

---

## Gestionnaire de plugin (export avancé) {#plugin-manager-power-user-export}

Pour les cas avancés — bancs de test personnalisés ou intégration du SDK dans le cycle de vie d’un autre framework — le plugin exporte directement `PluginManager` :

```typescript
import { PluginManager } from 'native-update';
```

`PluginManager` expose les mécanismes de cycle de vie de bas niveau qu’enveloppe l’interface ci-dessus. La plupart des applications n’en ont pas besoin ; cet export est documenté par souci d’exhaustivité.

---

<div className="nu-author-card">
Référence du cycle de vie vérifiée dans <code>src/definitions.ts</code> du dépôt du plugin au <strong>11 mai 2026</strong>. Documentation de l’équipe Native Update.
</div>
