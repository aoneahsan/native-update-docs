---
sidebar_position: 5
title: Modelo de seguridad
description: Amenazas, tres capas de defensa, límites y prácticas operativas de seguridad para actualizaciones OTA de native-update.
keywords: [modelo de seguridad de native-update, amenazas OTA, actualizaciones seguras, fijación de certificados]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Modelo de seguridad

Una actualización OTA entrega código que se ejecuta con los permisos de su aplicación. Por eso conviene entender tanto las defensas de `native-update` como las prácticas que requieren. Lea este modelo antes de publicar actualizaciones.

## Amenazas consideradas

**1. Observador pasivo de la red.** Puede ver el tráfico, pero no modificarlo. HTTPS protege todos los endpoints; lo gestionan URLSession en iOS, OkHttp en Android y `fetch` en la web.

**2. Atacante activo de la red.** Puede interceptar o cambiar tráfico, incluso con un certificado obtenido de una autoridad comprometida o un almacén de certificados alterado. La firma del paquete hace que los bytes sustituidos fallen la verificación salvo que también posea la clave privada. La fijación opcional de certificados comprueba los hashes SHA-256 de las claves públicas SPKI de la cadena TLS.

**3. Infraestructura comprometida.** Quien accede a una CDN, almacén de objetos o base de datos puede modificar los bytes distribuidos. La firma obligatoria protege si la clave privada permanece fuera de ese entorno. La aplicación anfitriona debe proporcionar una clave pública de confianza independiente de la respuesta de actualización. Una clave privada filtrada es un caso distinto y más grave.

La primera defensa depende de configurar HTTPS. La protección del contenido frente a las otras clases depende de exigir firmas y de usar una clave pública de confianza. La fijación de certificados añade una comprobación opcional del transporte.

## Tres capas de defensa

### 1. Transporte

Use HTTPS en producción para servidor y paquetes; el SDK lo exige para las rutas de actualización. También importa la configuración de transporte de la aplicación anfitriona. La respuesta del servicio alojado crea una URL firmada y de corta duración para descargar desde el backend. Esa ruta transmite un objeto público subyacente de FilesHub: la firma de la ruta no vuelve privado el objeto si se divulga su URL directa.

La fijación comprueba los pines SPKI `sha256/<base64>` de claves públicas de la cadena TLS validada. Puede aceptar la clave de la hoja o de una autoridad intermedia y rechazar un certificado alternativo aunque el sistema operativo confíe en él. Es opcional porque cambiar todas las claves fijadas sin solapamiento puede dejar sin conexión a binarios antiguos. Incluya un pin actual y otro de respaldo por host. La renovación del certificado hoja no exige cambiar el pin si se conserva la misma clave pública. Consulte [Fijación de certificados](/reference/sdk/security/certificate-pinning).

### 2. Integridad del contenido

En un binario de producción configurado con clave pública de confianza y firmas obligatorias, el dispositivo comprueba SHA-256 del ZIP para integridad y la firma RSA-SHA256 de esos bytes para acreditar el origen antes de aplicar. Una compilación de desarrollo puede permitir expresamente paquetes sin firma. Una suma sola no autentica el origen: quien controla bytes y metadatos puede alterar ambos. Consulte [Integridad y firma](./bundle-integrity-and-signing.md).

### 3. Seguridad en ejecución

Una entrega criptográficamente correcta aún puede romper la aplicación. `notifyAppReady()` confirma que el paquete arrancó y renderizó; el historial de paquetes permite volver a una versión comprobada. Si un paquete alcanza dos inicios en frío seguidos sin confirmación, se presume defectuoso y se revierte en el siguiente inicio. Incluso si el propio paquete rompe la llamada a `notifyAppReady()`, el mecanismo de reversión puede recuperarlo.

## Cobertura

El modelo contempla paquetes maliciosos distribuidos por redes o almacenes comprometidos, siempre que la clave privada no esté comprometida; paquetes que fallan al arrancar; intentos de instalar versiones anteriores; URL firmadas caducadas; y abuso de claves API mediante límites por clave (600 peticiones cada 15 minutos por defecto) y por ruta.

La selección de actualizaciones requiere una clave de aplicación. La descarga habitual usa una URL firmada vinculada a versión, aplicación y suma; el backend exige su caducidad configurada. Sin embargo, el objeto subyacente de FilesHub es público: quien tenga su URL directa puede leerlo sin los controles de la ruta. La ruta firmada protege el tráfico normal; la suma y la firma obligatoria protegen la integridad al instalar incluso si se divulga la URL del objeto.

## Límites

**Clave de firma robada.** Un atacante puede firmar paquetes válidos. La respuesta depende del control de acceso a CI, registros de auditoría, módulos de seguridad cuando proceda y rotación urgente. Consulte [Rotar claves](/how-to/rotate-signing-keys).

**Sesión del dashboard comprometida.** Puede subir o activar versiones según los permisos de esa cuenta. El servicio alojado usa inicio de sesión con Google, [verificación en dos pasos](/developers/two-step-sign-in), comprobación adicional para acciones sensibles y registro de acciones administrativas. Si usa su propio servidor, usted debe proteger la autenticación administrativa.

**Código malicioso firmado legítimamente.** Un colaborador con acceso a CI puede publicar código dañino que supere la firma. Revise cada versión, proteja la rama de publicación y exija aprobación de los cambios incluidos en paquetes.

**Dependencias comprometidas.** Un paquete npm malicioso entra en el ZIP y se firma normalmente. Revise archivos de bloqueo y dependencias; `yarn audit` y herramientas de análisis pueden ayudar. Esta revisión está fuera del SDK.

**Dispositivo comprometido.** Un dispositivo con jailbreak o root puede permitir modificar el binario, sustituir un paquete o acceder a claves. El uso de Keychain y Keystore supone que el aislamiento del sistema operativo funciona. Las aplicaciones que lo requieran pueden añadir controles específicos para dispositivos comprometidos.

**Canales laterales y denegación de servicio.** El SDK usa primitivas criptográficas estándar de las plataformas, pero no afirma detener ataques físicos o de inyección de fallos. El límite de peticiones no sustituye una protección frente a DDoS en la infraestructura.

## Prácticas necesarias

- Si firma el paquete localmente, guarde la clave privada en un almacén controlado como CI, fuera de repositorios, registros y mensajes. El servicio alojado también puede firmar con una clave gestionada por él cuando no se aporta firma; proteja y rote la clave privada que corresponda a la pública de su aplicación.
- Compruebe que la clave pública de confianza que aporta la aplicación corresponda a la clave privada usada para firmar. Verifique un paquete antes de publicarlo; consulte [Integrar con CI/CD](/how-to/ci-cd-github-actions).
- Llame a `notifyAppReady()` en cada inicio, después de que la aplicación pueda renderizar de forma útil.
- Separe las claves API de desarrollo y producción por entorno.
- Revise los paquetes antes de publicarlos. La clave firma los bytes que CI recibe; no evalúa su calidad.
- Revise con especial cuidado cualquier cambio de `publicKey` del binario: una clave incorrecta rompe la OTA para los dispositivos que lo instalen.

## Entornos regulados

Si necesita cumplimiento FIPS 140-2/140-3, confirme que el módulo criptográfico y la versión del sistema operativo estén dentro del alcance requerido; no basta con utilizar criptografía de plataforma. Este proyecto no afirma tener certificación SOC 2 o HIPAA. Si una auditoría depende de eventos o períodos de retención concretos, verifique los registros y controles reales del servicio alojado o use un backend propio con el rastro requerido. Un servidor compatible puede estar en una red privada para instalaciones aisladas de Internet.

## Continúe aquí

- [Integridad y firma](./bundle-integrity-and-signing.md).
- [Arquitectura](./architecture.md).
- [API de seguridad](/reference/sdk/security/overview).
- [Rotar claves de firma](/how-to/rotate-signing-keys).
- [Verificación en dos pasos](/developers/two-step-sign-in).

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
