---
sidebar_position: 4
title: Arquitetura
description: Um guia ilustrado das camadas do Native Update — CLI, backend, SDK, módulos nativos e armazenamento — com diagramas dos fluxos de compilação, publicação e execução.
keywords: [native-update architecture, ota system architecture, capacitor live update diagram, native-update data flow, ota trust boundaries]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Arquitetura

O `native-update` tem poucas partes — CLI, SDK, backend e armazenamento de objetos — mas os dados cruzam limites de confiança, e a ordem das comunicações importa para entender falhas. Quatro diagramas mostram a compilação, a publicação, a execução e os limites de confiança entre essas etapas.

Os diagramas usam [Mermaid](https://mermaid.js.org/) e aparecem na página quando o plugin está ativo. No Docusaurus, isso é feito com `@docusaurus/theme-mermaid`.

## Componentes {#the-components}

Cinco componentes participam. Cada um tem uma função; a separação é intencional.

A **CLI** roda na máquina de desenvolvimento e em CI. Ela empacota, assina e verifica localmente; depois publica pelo backend com um token de gerenciamento. Nunca roda no dispositivo.

O **backend** pode ser o serviço Native Update hospedado ou um servidor próprio que siga o mesmo contrato. Ele mantém os metadados das versões (pacote atual por canal), autentica dispositivos por chave de API e o painel por sessão, além de registrar dados de uso.

O **armazenamento de objetos** guarda os ZIPs brutos. O serviço hospedado usa FilesHub; um servidor próprio pode usar S3, R2 ou disco local. Downloads comuns passam por uma rota assinada do backend, de curta duração. Os objetos FilesHub hospedados são públicos: quem obtém a URL direta pode lê-los sem passar por essa rota.

O **SDK do dispositivo** reúne JavaScript e código nativo dentro do aplicativo Capacitor. Ele consulta o backend, baixa, verifica, prepara e aplica os pacotes. A camada TypeScript em `src/web.ts` roda na WebView; o Kotlin em `android/src/main/java/com/aoneahsan/nativeupdate/*.kt` roda no Android; o Swift em `ios/Plugin/*.swift`, no iOS.

O **painel** é o frontend em `website/`, usado para enviar pacotes, controlar distribuições e acompanhar dados de uso. Ele acessa o mesmo backend em `/api/dashboard/*` com autenticação Sanctum; os dispositivos consultam `/api/v1/*` com chaves de API do aplicativo.

## Compilação — antes de o pacote chegar ao dispositivo {#build-time-flow-what-happens-before-a-bundle-reaches-a-device}

```mermaid
flowchart LR
    DEV[Código-fonte]
    CI[Executor de CI]
    PKG[CLI: bundle create]
    SIGN[CLI: bundle sign]
    VERIFY[CLI: bundle verify]
    SECRETS[(Segredos de CI:<br/>chave privada)]
    OUT[Pacote assinado<br/>+ arquivo .sig<br/>+ metadata.json]

    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|código 0 se válido| OUT
```

CI compila o código-fonte web com `yarn build` e executa três comandos da CLI. `bundle create` cria ZIP, metadados e checksum SHA-256. `bundle sign` lê a chave privada do gerenciador de segredos de CI (ela não entra no repositório) e cria o `.sig`. `bundle verify` protege a publicação: se a chave pública do repositório não corresponder à privada, a verificação falha antes que um pacote defeituoso seja publicado.

O resultado são três arquivos: ZIP assinado, `.sig` e JSON de metadados. A etapa de publicação não precisa de outros arquivos vindos de CI.

## Publicação — envio autorizado de uma versão {#deploy-time-flow-what-happens-when-an-authorized-release-publishes-a-bundle}

```mermaid
sequenceDiagram
    autonumber
    participant CI as CLI de publicação
    participant BE as API do backend
    participant DB as Banco de dados<br/>(tabela de compilações)
    participant OS as Armazenamento<br/>(FilesHub/S3/Drive)
    participant DASH as Painel

    CI->>BE: Upload pela API de gerenciamento<br/>{pacote assinado, metadados, token nu_pat}
    BE->>BE: Calcula hash e valida metadados
    BE->>OS: Envia bytes do pacote,<br/>visibilidade pública
    OS-->>BE: URL e ID do armazenamento
    BE->>DB: INSERT de compilação<br/>(version, channel, storage_path,<br/>checksum, signature, is_active)
    DB-->>BE: build_id
    BE-->>CI: Upload aceito; CLI aguarda resultado
    Note over DASH: Operador abre o painel
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: SELECT builds WHERE app_id = ?
    DB-->>BE: Build rows
    BE-->>DASH: Exibe a lista de compilações
```

No upload de gerenciamento, o backend calcula o hash do artefato, valida os metadados, guarda os bytes e cria um registro de compilação. A CLI usa um token de gerenciamento; a chave de API de um dispositivo não publica compilações. Se o cliente envia uma assinatura, o backend hospedado a registra sem verificá-la com a chave pública do cliente. O aplicativo instalado a verifica antes da ativação.

Há dois pontos importantes. Primeiro, os artefatos usam objetos públicos no FilesHub. O caminho normal de download passa por uma rota assinada e temporária do backend, que autentica e registra o acesso. Uma URL direta do objeto, se divulgada, contorna essa rota; a assinatura protege a integridade, não o sigilo dos bytes. Segundo, o aplicativo verifica a assinatura antes de ativar. O backend pode assinar com sua própria chave configurada se o cliente não enviar assinatura, mas não pode verificar uma assinatura do cliente com uma chave pública embutida no aplicativo que ele não possui.

## Execução — inicialização do dispositivo {#runtime-flow-what-happens-when-a-device-launches}

Este é o caminho mais importante para a integração: as etapas entre iniciar o aplicativo e mostrar o novo pacote.

```mermaid
sequenceDiagram
    autonumber
    participant APP as Código do aplicativo
    participant SDK as native-update SDK
    participant BE as API do backend
    participant OS as Armazenamento
    participant FS as Sistema de arquivos local

    Note over APP,FS: Primeira abertura do binário instalado
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Há pacote preparado?
    FS-->>SDK: Não (primeira execução)
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET {serverUrl}/v1/updates/check<br/>{X-API-Key, X-Device-ID, X-Current-Version}
    BE-->>SDK: {available, version, bundleId,<br/>downloadUrl, checksum, signature, ...}
    SDK-->>APP: Metadados da atualização
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>BE: GET URL de download assinada
    BE->>OS: Lê o pacote armazenado
    OS-->>BE: Bytes do ZIP
    BE-->>SDK: Bytes do ZIP em fluxo
    SDK->>SDK: Verifica SHA-256; rejeita divergência
    SDK->>SDK: Verifica RSA-SHA256 se exigido<br/>com a chave pública confiável
    SDK->>FS: Verifica e grava como READY
    SDK->>BE: POST /api/v1/analytics/download<br/>{status: complete}
    SDK-->>APP: Pacote verificado
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: Agenda para a próxima abertura
    Note over APP,FS: Processo encerra; pessoa abre novamente
    APP->>SDK: NativeUpdate.initialize({...})
    SDK->>FS: Lê o caminho pendente
    FS-->>SDK: /bundles/1.4.0/
    SDK->>FS: Carrega WebView preparada<br/>de /bundles/1.4.0/
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: Troca 1.4.0 de `pending` para `verified`
    SDK->>BE: POST /api/v1/analytics/install<br/>{status: complete}
```

Neste exemplo, o pacote é preparado para a próxima inicialização a frio. A primeira inicialização consulta, baixa e verifica; a segunda aplica. `notifyAppReady()` confirma que a nova versão foi exibida. Duas inicializações a frio sem confirmação acionam a reversão. Para aplicar imediatamente, chame `applyUpdate(bundle.bundleId)` após o download; o aplicativo recarrega na sessão atual.

## Limites de confiança {#trust-boundaries}

Os limites mostram quais componentes controlam cada dado e onde um invasor poderia interferir.

```mermaid
flowchart TB
    subgraph TRUSTED[Sob seu controle]
        DEV[Máquina de desenvolvimento]
        CI[Executor de CI<br/>+ gerenciador de segredos]
        BE[Servidor de backend]
        DB[Banco de dados]
    end

    subgraph SEMI[Operado por você, exposto a invasores]
        OS[Armazenamento de objetos]
    end

    subgraph DEVICE[Dispositivo da pessoa]
        APP[WebView do aplicativo]
        NATIVE[Camada nativa do Capacitor]
    end

    subgraph HOSTILE[Ambiente não confiável]
        NET[Rede<br/>ISP, Wi-Fi, portais cativos]
    end

    DEV -->|envia código| CI
    CI -->|pacote assinado + .sig| BE
    BE -->|grava metadados| DB
    BE -->|guarda bytes| OS
    BE -->|contrato da API| NET
    OS -->|bytes pela URL assinada| NET
    NET -->|dados protegidos por HTTPS| APP
    APP -->|chamadas da ponte| NATIVE
```

O armazenamento separa o ambiente sob seu controle do ambiente exposto. URLs públicas de objetos FilesHub são legíveis quando divulgadas. A rota assinada e temporária protege o caminho normal; a assinatura permite rejeitar bytes alterados. Nenhum desses controles torna privada uma URL pública vazada.

Entre rede e dispositivo estão HTTPS e a fixação opcional de certificados. Sem fixação, quem controla a rede e possui um certificado TLS válido para seu domínio pode interceptar a comunicação. Com a [fixação de certificados](/reference/sdk/security/certificate-pinning), o SDK rejeita certificados sem um hash configurado, mesmo que sejam válidos e emitidos por outra autoridade.

Dentro do dispositivo, a ponte Capacitor liga o código WebView à camada nativa, que usa as APIs de armazenamento e rede do sistema operacional. Android usa WorkManager para verificações agendadas de disponibilidade; iOS registra Background App Refresh. Os métodos da ponte fazem parte do código confiável do aplicativo.

## Como as versões se relacionam {#how-the-pieces-version-together}

Duas versões evoluem de forma independente:

A **versão nativa do SDK** é o código do plugin compilado no último binário instalado. Alterações em Kotlin ou Swift exigem outro binário. Um pacote web pode trazer JavaScript de uma versão npm posterior, desde que continue compatível com o código nativo já instalado. Correções nativas chegam por uma nova versão do aplicativo.

A **versão do backend** muda quando você implanta seu próprio servidor ou quando o serviço hospedado é atualizado. O contrato de comunicação precisa atender a todas as versões ativas do SDK: acrescente campos, sem remover os existentes. Campos novos não lidos por SDKs antigos são inofensivos; campos ausentes de que eles dependem causam falhas.

O backend deve atender à versão de SDK mais antiga ainda em uso. Em muitos aplicativos, ela veio de uma versão da loja lançada nos últimos 6 a 12 meses; em ambientes corporativos, pode ter anos. Planeje mudanças no contrato conforme essa realidade. Veja o [Contrato da API](/backend/api-contract).

## Próximos passos {#where-to-go-next}

- [Como funcionam as atualizações OTA](./how-ota-updates-work.md) — ciclo de vida mostrado nos diagramas.
- [Modelo de segurança](./security-model.md) — ameaças cobertas pela arquitetura.
- [Backend → Contrato da API](/backend/api-contract) — formato exato entre SDK e backend.

## Manutenção {#maintained-by}

A [equipe do Native Update](/about) mantém o pacote `native-update` e esta página.
