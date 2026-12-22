---
sidebar_position: 1
title: Core — ciclo de vida
description: Referência dos métodos de ciclo de vida do native-update, com ordem de chamadas e comportamento de initialize, isInitialized, configure, reset e cleanup.
keywords: [native-update initialize, isInitialized, NativeUpdate cleanup, native-update ciclo de vida, ciclo de vida do plugin]
last_update:
  date: 2026-08-05
  author: Native Update team
---

# Core — ciclo de vida

Cinco métodos de `NativeUpdatePlugin` controlam o ciclo de vida do plugin. Os métodos das demais áreas dependem de `initialize()` ter terminado.

```typescript
import { NativeUpdate } from 'native-update';
import type { PluginInitConfig, UpdateConfig } from 'native-update';
```

| Método | Quando chamar |
|---|---|
| [`initialize(config)`](#initialize) | Uma vez ao iniciar o aplicativo, antes das demais chamadas ao plugin. |
| [`isInitialized()`](#isinitialized) | Verificações defensivas, testes e telas de diagnóstico. |
| [`configure(config)`](#configure) | Forma alternativa de configuração inicial; bloqueada depois da inicialização. |
| [`reset()`](#reset) | Limpar bundles baixados e configurações para permitir nova inicialização. |
| [`cleanup()`](#cleanup) | Liberar recursos atuais; os detalhes variam conforme a plataforma. |

---

## `initialize(config)` {#initialize}

```typescript
initialize(config: PluginInitConfig): Promise<void>
```

É a primeira chamada. Prepara o armazenamento, valida a configuração e termina quando o plugin está pronto. O agendamento em segundo plano é configurado separadamente com `enableBackgroundUpdates()`.

**Parâmetros:** veja todos os campos de `PluginInitConfig` em [Core — configuração](./config.md).

**Pode lançar:** `INVALID_CONFIG` se faltar um campo obrigatório ou um valor estiver fora do intervalo; `STORAGE_ERROR` se não conseguir acessar o espaço do aplicativo.

**Chamadas repetidas:** no Android, uma configuração idêntica é aceita, mas valores alterados são recusados após a inicialização. O iOS recusa uma segunda chamada nativa até `reset()`. Na Web, a chamada retorna se o plugin já estiver inicializado. Inicialize uma única vez no fluxo de abertura do aplicativo; use `reset()` antes de mudar intencionalmente opções bloqueadas.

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

:::warning Onde chamar
Chame `initialize()` no arquivo de entrada do aplicativo (`src/main.ts`, `src/main.tsx`, `App.vue` etc.), *antes* de montar a interface. Chamá-lo de um componente profundo faz o estado do plugin depender de qual componente renderizar primeiro.
:::

---

## `isInitialized()` {#isinitialized}

```typescript
isInitialized(): Promise<boolean>
```

Verificação assíncrona. Retorna `true` depois que `initialize()` termina. Útil em código defensivo e testes.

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

Configura e inicializa o plugin com uma das duas estruturas aceitas. O método só é válido antes da inicialização; depois, retorna `INVALID_CONFIG`, pois servidor e opções de confiança ficam imutáveis durante a sessão.

```typescript
// Style A — pass a complete UpdateConfig directly:
await NativeUpdate.configure({ liveUpdate: {
  appId: '550e8400-e29b-41d4-a716-446655440000',
  serverUrl: 'https://updates.yourdomain.com',
  apiKey: import.meta.env.VITE_NATIVE_UPDATE_API_KEY,
  channel: 'beta',
} });

// Style B — pass a full PluginInitConfig wrapped in { config: ... }:
await NativeUpdate.configure({ config: { ...everything, channel: 'beta' } });
```

Prefira `initialize()` em código novo. `setChannel()` continua sendo a opção para trocar de canal em execução. Para alterar URL do servidor, chave de API, chave pública, hosts permitidos ou política de assinatura, chame `reset()` e inicialize novamente. `setUpdateUrl()` é obsoleto e não tem efeito.

---

## `reset()` {#reset}

```typescript
reset(): Promise<void>
```

Cancela downloads ativos, exclui bundles OTA baixados e versões em cache, remove listeners, restaura a configuração padrão e marca o plugin como não inicializado. O aplicativo volta ao bundle Web incluído no binário. Depois, chame `initialize()` antes de usar métodos de atualização novamente.

```typescript
// Roll back to the binary's original bundle:
await NativeUpdate.reset();
```

---

## `cleanup()` {#cleanup}

```typescript
cleanup(): Promise<void>
```

Cancela downloads ativos sem desinicializar o plugin. Na Web, também remove bundles expirados; no Android, cancela o trabalho agendado em segundo plano; no iOS, cancela a tarefa de download ativa. Chame na limpeza de testes ou ao terminar uma sessão de atualização.

- Na limpeza após testes.
- Quando o aplicativo não precisa mais dos downloads ativos.

```typescript
afterEach(async () => {
  await NativeUpdate.cleanup();
});
```

Use `reset()` para limpar os bundles armazenados e inicializar com outras opções de servidor ou confiança.

---

## Ordem das chamadas

```mermaid
stateDiagram-v2
    state "Não inicializado" as Uninitialised
    state "Inicializado" as Initialised
    [*] --> Uninitialised
    Uninitialised --> Initialised: initialize(config)
    Initialised --> Initialised: qualquer outra chamada do plugin
    Uninitialised --> Initialised: configure(config)
    Initialised --> Initialised: cleanup()
    Initialised --> Uninitialised: reset()
```

Regras práticas:

- Não chame um método de outra área antes de `initialize()` terminar; nesse caso, recebe `NOT_CONFIGURED`.
- Mantenha um único caminho de inicialização no aplicativo. Chamadas nativas repetidas têm o comportamento específico de cada plataforma descrito acima.
- `configure()` só é aceito antes da inicialização.
- `cleanup()` preserva a inicialização; após `reset()`, é preciso inicializar novamente.

---

## Gerenciador do plugin (uso avançado) {#plugin-manager-power-user-export}

Para casos avançados, como infraestrutura de testes própria ou uso do SDK no ciclo de vida de outro framework, o pacote exporta `PluginManager` diretamente:

```typescript
import { PluginManager } from 'native-update';
```

`PluginManager` expõe operações de ciclo de vida de nível mais baixo, que a interface acima simplifica. A maioria dos aplicativos não precisa dele; aparece aqui para completar a referência.

---

<div className="nu-author-card">
Referência do ciclo de vida conferida com <code>src/definitions.ts</code> no repositório do plugin em <strong>2026-05-11</strong>. Documentação da equipe Native Update.
</div>
