---
sidebar_position: 2
title: Integridad y firma de paquetes
description: Cómo las sumas de comprobación y las firmas RSA-SHA256 protegen los paquetes OTA, y cuáles son sus límites.
keywords: [integridad de paquetes, firma OTA, suma SHA-256, firma RSA-SHA256, cadena de confianza]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Integridad y firma de paquetes

En un binario de producción configurado con una clave pública de confianza y firmas obligatorias, el SDK comprueba la suma y la firma RSA-SHA256 antes de instalar. Una compilación de desarrollo puede permitir expresamente paquetes sin firma. La suma detecta bytes dañados o distintos de los esperados; la firma acredita quién los firmó.

## Dos capas con funciones diferentes

Una suma de comprobación se puede calcular y verificar sin secretos. Si los bytes descargados producen el valor anunciado por el servidor, el archivo coincide con esos metadatos. Sin embargo, un atacante que controle el archivo **y** los metadatos puede sustituir ambos.

La firma se crea con una clave privada y se verifica con una clave pública de confianza proporcionada por la aplicación anfitriona, normalmente incluida en el binario. Una clave pública entregada junto con un paquete no confiable no establece confianza. La firma RSA-SHA256 cubre los **bytes sin modificar del ZIP**; el algoritmo de suma de comprobación se declara por separado en los metadatos.

## Qué detecta SHA-256

- **Errores de transmisión:** un bit alterado, un archivo truncado o un fallo de almacenamiento cambia el resumen antes de que el SDK aplique el paquete.
- **Sustitución en una CDN:** si la CDN entrega otros bytes, no coincidirán con la suma que calculó el backend.
- **Confusión de versiones en el servidor:** si los metadatos anuncian 1.4.1 pero el servidor entrega el ZIP de 1.4.0, la instalación falla con una discrepancia identificable.

SHA-256 por sí solo **no acredita el origen**. Un atacante que cambie tanto el ZIP como la suma anunciada puede hacer coincidir ambos. Para comprobar el origen se necesita la firma.

## Qué añade RSA-SHA256

En el modelo de **firma del cliente**, CI firma el ZIP con una clave privada de su gestor de secretos y la aplicación proporciona la clave pública correspondiente. En el modelo de **firma gestionada por el servidor**, el servicio alojado firma con su propia clave y la aplicación debe confiar en la pública correspondiente. El SDK comprueba la firma antes de activar el paquete. En el modelo de firma del cliente, comprometer el backend, el almacén o la red no basta para falsificar un paquete: la clave privada permanece separada en CI. En el modelo de firma gestionada, comprometer el servicio de firma o su clave sí permite producir paquetes que el dispositivo aceptará; ese servicio forma parte de la frontera de confianza. Comprometer solo el almacén no basta en ninguno de los dos modelos.

La confianza se concentra en el lugar donde reside la clave privada. Protéjala con acceso restringido y auditoría; consulte [Rotar claves de firma](/how-to/rotate-signing-keys).

## Cadena de confianza

**El dispositivo** usa la clave pública de confianza proporcionada por su aplicación, normalmente incluida en el binario. No la obtiene de la misma respuesta de actualización no confiable; verifica la firma sin confiar en la red ni en los metadatos del servidor.

**CI**, en el modelo de firma del cliente, guarda la clave privada en un gestor de secretos y produce `.sig`. En el otro modelo, el servicio alojado guarda y utiliza una clave de firma distinta.

**El backend** almacena bytes y firma. Si el cliente aporta una firma separada, el servicio alojado la registra sin verificarla con la clave pública de confianza de la aplicación, porque esa clave no está registrada allí. Puede subirse una firma incorrecta, pero un dispositivo bien configurado la rechaza. Si existe una clave gestionada por el servidor y el cliente no aporta firma, el servidor puede firmar y el dispositivo debe confiar en su clave pública.

**El almacén de objetos** conserva los ZIP. La respuesta alojada ofrece una ruta firmada y de corta duración del backend que transmite el objeto de FilesHub. El objeto subyacente es público: su URL directa permite leerlo si se divulga, sin los controles ni la caducidad de la ruta. Cambiar los bytes almacenados no produce una firma válida.

**La red** transporta el ZIP. HTTPS protege el transporte y la [fijación de certificados](/reference/sdk/security/certificate-pinning) puede rechazar un certificado TLS sustituto. La firma permite al dispositivo detectar un paquete manipulado aunque falle otra defensa.

## Límites de la firma

**Clave privada comprometida.** Quien la obtiene puede firmar paquetes aceptados por los dispositivos. Restrinja el acceso a CI, audítelo, considere un módulo de seguridad de hardware y prepare una rotación urgente. Los binarios antiguos siguen confiando en su clave pública anterior hasta recibir una actualización de la tienda.

**Paquete defectuoso.** Un paquete firmado que bloquea la aplicación pasa la verificación criptográfica. `notifyAppReady()` y la reversión automática ayudan a recuperar el dispositivo. Detener una distribución no revierte por sí solo los dispositivos que ya instalaron el paquete.

**Reproducción de una versión firmada antigua.** La firma no caduca. Las comprobaciones de versión rechazan paquetes inferiores durante la selección normal. La URL firmada del backend caduca según su configuración, normalmente a los 30 minutos, pero eso no protege un objeto público de FilesHub cuya URL directa se ha divulgado. No sustituya las comprobaciones de versión y firma por esa caducidad.

**Backend y CDN comprometidos a la vez.** Un atacante puede modificar ZIP y suma; la verificación de firma aún rechaza los bytes sin la clave privada.

**Código nativo.** Los paquetes OTA no pueden incorporar código nativo compilado que el sistema operativo cargue desde los datos de la aplicación. Para cambios nativos, publique un binario mediante la tienda.

## Algoritmo

La versión 5 acepta firmas RSA-SHA256 con RSASSA-PKCS1-v1_5. RSA cuenta con soporte amplio en Node, Java, Swift y OpenSSL. La firma es determinista: firmar dos veces los mismos bytes con la misma clave produce la misma firma. Una firma RSA-4096 ocupa 512 bytes; una RSA-2048, 256 bytes, poco frente a un ZIP de varios megabytes. Use RSA-4096 para proyectos nuevos o RSA-2048 si la latencia de firma y verificación es prioritaria. No se aceptan otros algoritmos de firma en v5.

La suma SHA-256 detecta cambios en tránsito; la firma RSA-SHA256 acredita el origen. Ninguna indica si el código firmado funciona o es seguro: combine ambas con revisión, despliegue gradual, supervisión y reversión.

## Continúe aquí

- [Modelo de seguridad](./security-model.md): las tres capas de defensa.
- [Fijación de certificados](/reference/sdk/security/certificate-pinning): protección del transporte.
- [Rotar claves de firma](/how-to/rotate-signing-keys): operación y respuesta a incidentes.

## Mantenimiento

El [equipo de Native Update](/about) mantiene `native-update` y esta página.
