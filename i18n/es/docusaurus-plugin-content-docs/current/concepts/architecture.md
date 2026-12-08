---
sidebar_position: 4
title: Arquitectura
description: Componentes, flujos de creación, publicación y ejecución, y límites de confianza de native-update.
keywords: [arquitectura de native-update, arquitectura OTA, flujo de datos, límites de confianza]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Arquitectura

`native-update` reúne una CLI, un SDK, un backend y un almacén de objetos. Para entender los fallos importa saber cuándo se comunican y qué límite de confianza cruza cada dato. Los diagramas [Mermaid](https://mermaid.js.org/) muestran la creación, la publicación, la ejecución y esos límites.

## Componentes

**La CLI** se ejecuta en el equipo de desarrollo o en CI. Crea, firma y verifica paquetes antes de su publicación; no se ejecuta en el dispositivo.

**El backend** puede ser el servicio alojado de Native Update o su propio servidor compatible. Administra versiones y canales, autentica las claves API de los dispositivos y las sesiones del dashboard, y registra análisis.

**El almacén de objetos** guarda los ZIP. El servicio alojado utiliza FilesHub; un servidor propio puede utilizar S3, R2 o disco. La descarga habitual pasa por una ruta firmada de corta duración del backend. Los objetos alojados en FilesHub son públicos: una URL directa divulgada permite leerlos fuera de esa ruta.

**El SDK del dispositivo** combina TypeScript en la WebView (`src/web.ts`), Kotlin en Android (`android/src/main/java/com/aoneahsan/nativeupdate/*.kt`) y Swift en iOS (`ios/Plugin/*.swift`). Consulta el backend, descarga, verifica, prepara y aplica paquetes.

**El dashboard** es el frontend de `website/`. Permite subir paquetes, gestionar distribuciones y consultar análisis. Usa `/api/dashboard/*` y tokens de identidad Firebase; el SDK usa `/api/v1/*` y claves API.

## Creación: antes de llegar al dispositivo

```mermaid
flowchart LR
    DEV[Código del desarrollador]
    CI[CI]
    PKG[CLI: bundle create]
    SIGN[CLI: bundle sign]
    VERIFY[CLI: bundle verify]
    SECRETS[(Secretos de CI:<br/>clave privada)]
    OUT[ZIP firmado<br/>+ archivo .sig<br/>+ metadata.json]
    DEV -->|git push| CI
    CI -->|yarn build| PKG
    PKG -->|bundle.zip| SIGN
    SECRETS -->|private.pem| SIGN
    SIGN -->|bundle.signed.zip<br/>+ bundle.signed.sig| VERIFY
    VERIFY -->|firma válida| OUT
```

CI compila la aplicación web con `yarn build`. `bundle create` genera ZIP, metadatos y suma SHA-256. `bundle sign` toma la clave privada del gestor de secretos, fuera del repositorio, y crea `.sig`. `bundle verify` bloquea una publicación si la clave pública y la privada no coinciden. El ZIP firmado, `.sig` y `metadata.json` son los artefactos necesarios para publicar.

## Publicación autorizada

```mermaid
sequenceDiagram
    autonumber
    participant CI as CLI de publicación
    participant BE as API del backend
    participant DB as Base de datos
    participant OS as Almacén de objetos
    participant DASH as Dashboard
    CI->>BE: Subida con token nu_pat, ZIP y metadatos
    BE->>BE: Calcula hash y valida metadatos
    BE->>OS: Guarda bytes como objeto público
    OS-->>BE: URL e ID
    BE->>DB: Crea registro de versión, canal, suma y firma
    DB-->>BE: build_id
    BE-->>CI: Trabajo aceptado; la CLI espera el resultado
    DASH->>BE: GET /api/dashboard/apps/{id}/builds
    BE->>DB: Consulta versiones de la aplicación
    DB-->>BE: Registros
    BE-->>DASH: Lista de versiones
```

La CLI utiliza un token de acceso de gestión; una clave API de dispositivo no puede publicar. El backend calcula el resumen, valida metadatos, almacena los bytes y crea el registro. Si quien sube el paquete aporta una firma, el servicio alojado la registra sin verificarla con la clave pública incluida en el binario de la aplicación. El dispositivo la verifica antes de activar el paquete.

Las descargas normales pasan por una ruta de backend firmada que autentica y registra el acceso. Una URL directa de FilesHub divulgada evita esa ruta: la firma protege la autenticidad, no la confidencialidad. Si no se proporciona una firma, el backend puede firmar con su propia clave configurada; no puede verificar una firma del cliente con una clave pública del binario que desconoce.

## Ejecución en el dispositivo

```mermaid
sequenceDiagram
    autonumber
    participant APP as Código de la aplicación
    participant SDK as SDK native-update
    participant BE as API del backend
    participant OS as Almacén de objetos
    participant FS as Archivos locales
    APP->>SDK: NativeUpdate.configure({...})
    SDK->>FS: Lee el paquete preparado
    FS-->>SDK: Ninguno en el primer inicio
    APP->>SDK: NativeUpdate.notifyAppReady()
    APP->>SDK: NativeUpdate.checkForUpdate()
    SDK->>BE: GET {serverUrl}/v1/updates/check
    BE-->>SDK: Versión, URL, suma y firma
    SDK-->>APP: Metadatos de actualización
    APP->>SDK: NativeUpdate.downloadUpdate()
    SDK->>BE: GET URL firmada de descarga
    BE->>OS: Lee el ZIP
    OS-->>BE: Bytes del ZIP
    BE-->>SDK: Transmite el ZIP
    SDK->>SDK: Comprueba SHA-256 y firma RSA-SHA256
    SDK->>FS: Guarda el paquete como READY
    SDK->>BE: POST /api/v1/analytics/download
    SDK-->>APP: Paquete verificado
    APP->>SDK: NativeUpdate.set({...bundle, applyOn: 'next-start'})
    SDK->>FS: Prepara el siguiente inicio en frío
    APP->>SDK: NativeUpdate.configure({...}) en el siguiente inicio
    SDK->>FS: Carga el paquete preparado en la WebView
    APP->>SDK: NativeUpdate.notifyAppReady()
    SDK->>FS: Confirma el paquete
    SDK->>BE: POST /api/v1/analytics/install
```

El primer inicio comprueba, descarga y verifica; el siguiente aplica el paquete preparado. `notifyAppReady()` confirma que se renderizó correctamente. Dos inicios en frío sin confirmación provocan reversión. Para aplicar en la sesión actual, llame a `applyUpdate(bundle.bundleId)` después de descargar; esto recarga la aplicación.

## Límites de confianza

```mermaid
flowchart TB
    subgraph CONTROL[Su control]
      DEV[Equipo de desarrollo]
      CI[CI y gestor de secretos]
      BE[Backend]
      DB[Base de datos]
    end
    subgraph STORAGE[Expuesto a terceros]
      OS[Almacén de objetos]
    end
    subgraph DEVICE[Dispositivo]
      APP[WebView]
      NATIVE[Capa nativa Capacitor]
    end
    subgraph NETWORK[Red no confiable]
      NET[ISP, Wi-Fi y portales cautivos]
    end
    DEV --> CI
    CI -->|ZIP y firma| BE
    BE --> DB
    BE --> OS
    BE --> NET
    OS --> NET
    NET -->|HTTPS| APP
    APP -->|puente| NATIVE
```

El almacén es la frontera entre su infraestructura y los bytes expuestos. Una URL directa de un objeto público puede leerse si se divulga. La ruta firmada protege la descarga habitual; la firma permite rechazar bytes alterados, pero ninguna de las dos vuelve privado ese objeto.

HTTPS y la fijación opcional de certificados protegen la frontera de la red. Un certificado válido de otra autoridad puede rechazarse si no coincide con los pines configurados. Dentro del dispositivo, la WebView accede a archivos y servicios del sistema mediante los métodos expuestos por el puente de Capacitor; Kotlin y Swift realizan esas operaciones nativas.

## Versiones independientes

La **versión del SDK** es la del paquete npm incluido en el último binario publicado en la tienda. Actualizar npm y compilar la web no cambia el SDK ya instalado en un dispositivo. Un arreglo nativo exige un nuevo binario.

La **versión del backend** cambia cuando usted despliega su servidor o el servicio alojado publica uno nuevo. El contrato debe conservar los campos esperados por el SDK más antiguo aún en uso: campos nuevos que ignora un SDK antiguo suelen ser compatibles, pero eliminar campos que necesita lo rompe. Considere los binarios activos de los últimos 6–12 meses o más en entornos empresariales. Consulte [Contrato de API](/backend/api-contract).

## Continúe aquí

- [Cómo funcionan las actualizaciones OTA](./how-ota-updates-work.md).
- [Modelo de seguridad](./security-model.md).
- [Contrato de API](/backend/api-contract).

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
