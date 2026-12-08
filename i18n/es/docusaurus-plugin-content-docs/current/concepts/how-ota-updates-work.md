---
sidebar_position: 1
title: Cómo funcionan las actualizaciones OTA
description: Recorre el ciclo de una actualización OTA en Native Update, desde la creación y firma del paquete hasta su descarga, comprobación, aplicación y posible reversión.
keywords: [cómo funcionan las actualizaciones ota, ota interno de capacitor, ciclo de native update, instalación atómica de paquetes, reversión ota]
last_update:
  date: 2026-05-11
  author: Equipo de Native Update
---

# Cómo funcionan las actualizaciones OTA

Una actualización OTA sustituye los archivos web incluidos en una aplicación Capacitor —HTML, CSS, JavaScript, fuentes e imágenes— sin publicar de nuevo el contenedor nativo en la tienda. El contenedor permanece igual; cambia la capa web. Esta página explica el recorrido completo de `native-update` para que pueda entender qué ocurre si falla una descarga o un arranque.

La secuencia es fácil de enumerar y exige cuidado en cada paso: empaquetar, firmar, subir, distribuir, descargar, verificar, preparar, aplicar, comprobar el arranque y revertir si hace falta.

## Cinco componentes

Una actualización OTA depende de cinco partes:

La **CLI** se ejecuta en su equipo de compilación o en CI. Toma el directorio web ya construido, como `./dist` o `./www`, y produce un ZIP reproducible y sus datos de firma. El SDK del dispositivo no crea ese ZIP.

El **backend** puede ser el servicio alojado de Native Update o un servidor propio compatible. Recibe el paquete y una firma opcional aportada por quien lo sube, almacena los bytes y ofrece metadatos de la última versión activa. La respuesta alojada da una URL firmada y de corta duración del backend, que transmite el objeto público subyacente de FilesHub; una URL directa de ese objeto permite leerlo si se divulga.

El **SDK del dispositivo** funciona dentro de la aplicación. Consulta el backend, descarga y comprueba los paquetes, los prepara en disco, cambia el paquete activo cuando usted lo indica y comunica el resultado.

El **sistema operativo** controla el sistema de archivos y el ciclo de vida de la aplicación. Android e iOS deciden cuándo se suspende la aplicación y cuándo puede ejecutarse una tarea en segundo plano. El SDK puede solicitar una acción, pero el sistema operativo determina cuándo sucede.

La quinta parte es **la persona que usa la aplicación**. Puede cerrarla y abrirla en cualquier momento, con una conexión estable o con una red que interrumpe las descargas. La estrategia de actualización debe tolerar ambas situaciones.

## El recorrido, paso a paso

Una publicación OTA atraviesa once pasos. Cada uno tiene una condición de fallo distinta.

**Paso 1: empaquetar.** CI ejecuta `yarn build` y después `npx native-update bundle create ./dist`. La CLI recorre el directorio y rechaza errores evidentes: un directorio con `node_modules`, `.git` o `.env*` probablemente es la raíz del proyecto, no el resultado de la compilación. Genera un ZIP reproducible y un JSON con la versión, el canal, el hash SHA-256, el tamaño, la fecha y los metadatos que haya pasado con `--metadata`.

**Paso 2: firmar.** `npx native-update bundle sign --key ./keys/private.pem` firma los bytes del ZIP con RSA-SHA256 y crea un archivo `.sig` con la firma en base64 y el campo `algorithm`. La clave privada permanece en CI. Su clave pública correspondiente se incluyó en el binario de la aplicación al publicarlo en la tienda.

**Paso 3: subir.** CI envía el ZIP y su firma. El servicio alojado registra una firma aportada por el cliente sin compararla con la clave pública incluida en el binario; el dispositivo hace esa verificación. Si no se aporta firma y existe una clave de firma gestionada por el servidor, este puede firmar. Almacena los bytes en FilesHub y registra versión, canal, suma, firma y estado de distribución.

**Paso 4: consultar.** Al abrirse la aplicación, su código llama a `NativeUpdate.checkForUpdate()`. En Android, `sync()` solo consulta: no descarga ni instala. El SDK envía `GET /api/v1/updates/check` con la clave de API, un identificador cifrado del dispositivo, la versión instalada, la plataforma y la versión del contenedor nativo. El canal viaja en la cadena de consulta.

**Paso 5: decidir en el servidor.** El backend busca la última compilación activa del canal y comprueba plataforma, porcentaje de despliegue y versión nativa mínima. Si no hay una versión nueva, responde `{available: false}`. En otro caso devuelve versión, ID, suma, firma, tamaño y una URL firmada del backend, válida normalmente 30 minutos. El objeto subyacente de FilesHub es público: la caducidad de esa ruta no vuelve privado el objeto.

**Paso 6: descargar.** Tras una respuesta positiva, su código llama a `NativeUpdate.downloadUpdate()`. El SDK sigue la URL firmada del backend, que transmite el ZIP al almacenamiento local, y emite eventos de progreso. La consulta firmada vincula versión, aplicación y suma; cambiar esos valores falla la comprobación. Planifique la recuperación de conexiones interrumpidas y vuelva a intentarlo en un momento apropiado.

**Paso 7: comprobar integridad.** El SDK calcula SHA-256 sobre el ZIP descargado y lo compara con el hash recibido. Si los bytes no coinciden, rechaza el paquete y elimina la descarga parcial.

**Paso 8: comprobar la firma.** Cuando exige firmas, el SDK usa una clave pública de confianza proporcionada por la aplicación para verificar la firma RSA-SHA256 de los bytes descargados. Un fallo rechaza el paquete. Nunca tome la clave de confianza de la misma respuesta no confiable que anuncia el paquete.

**Paso 9: preparar.** El SDK descomprime el ZIP verificado en un directorio nuevo bajo `<sandbox>/native-update/bundles/<version>/`. La aplicación en ejecución sigue usando el paquete anterior. Su código decide cuándo aplicar el nuevo.

**Paso 10: aplicar.** `NativeUpdate.applyUpdate(bundle.bundleId)` cambia al paquete verificado y vuelve a cargar la aplicación ahora. Si eso interrumpiría una tarea, use `NativeUpdate.set({ ...bundle, applyOn: 'next-start' })`; el paquete se abrirá en el siguiente inicio en frío. El cambio es atómico: una ejecución lee el paquete nuevo o el anterior, nunca una mezcla.

**Paso 11: confirmar o revertir.** Cuando el paquete nuevo haya arrancado correctamente, su código llama a `NativeUpdate.notifyAppReady()`. En un paquete preparado con `applyOn: 'next-start'`, dos inicios en frío sin esa confirmación hacen que el SDK vuelva al último paquete verificado en el siguiente inicio. Llame a la confirmación cuando esté lista la parte de la aplicación necesaria para un arranque sano.

Además de este recorrido, el SDK gestiona porcentajes de despliegue, cambios de canal, programación de tareas en segundo plano y descargas interrumpidas. El sistema operativo controla cuándo ejecuta el trabajo de segundo plano.

## Por qué no basta con descargar un archivo

Podría preguntar por qué no descargar un nuevo `bundle.js` y ejecutarlo con `eval()`. Hay tres motivos.

**Integridad.** Sin comprobar el hash y la firma, un almacenamiento comprometido o una conexión manipulada podría sustituir el paquete. El código OTA funciona con los permisos de su aplicación. Con una clave pública dentro de la aplicación, alterar solo el servidor de distribución no basta para hacer pasar otro paquete por uno firmado.

**Aplicación atómica.** Si sustituyera los archivos uno por uno, un arranque podría leer parte de la versión nueva y parte de la anterior. Preparar el paquete completo antes de cambiar evita esa mezcla. Durante el cambio hay dos copias en disco durante un tiempo breve.

**Reversión.** El servidor no sabe de forma inmediata si la nueva versión arrancó bien en cada dispositivo. `notifyAppReady()` es la confirmación local. Si un paquete preparado falla dos arranques completos antes de confirmarse, el SDK vuelve al anterior en el siguiente inicio.

## Diferencia frente a publicar una nueva versión web

En un navegador, subir nuevos archivos a un CDN permite que se descarguen en la siguiente carga. En Capacitor, los archivos web se incluyen en el sistema de archivos de la aplicación publicada. Sin OTA, una modificación de esos archivos requiere otra publicación en la tienda.

Una actualización OTA puede descargarse antes del momento de aplicación. Si prepara el paquete para el siguiente arranque, la persona no tiene que esperar una descarga en ese arranque. La aplicación también conserva el paquete anterior para poder volver a él si el nuevo falla.

## Seguir leyendo

- [Integridad y firma de paquetes](./bundle-integrity-and-signing.md): qué protegen SHA-256 y RSA-SHA256.
- [Estrategias de actualización](./update-strategies-compared.md): inmediata, en segundo plano o manual.
- [Arquitectura](./architecture.md): cómo se relacionan los cinco componentes.
- [Modelo de seguridad](./security-model.md): amenazas y límites de protección.
- [Gestión de errores](./error-handling-philosophy.md): por qué los fallos de métricas no bloquean una instalación, pero los de firma sí.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
