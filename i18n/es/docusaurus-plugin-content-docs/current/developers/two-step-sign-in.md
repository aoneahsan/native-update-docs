---
title: Inicio de sesión en dos pasos
description: Protege su cuenta de Native Update con códigos de un autenticador, códigos de recuperación y la opción de recordar un navegador durante treinta días.
topics: [desarrolladores, seguridad, inicio de sesión en dos pasos, 2fa]
keywords: [inicio de sesión en dos pasos native update, autenticador native update, códigos de recuperación, recordar navegador]
last_update:
  date: 2027-01-01
  author: Equipo de Native Update
---

# Inicio de sesión en dos pasos

**Después de Google, el inicio de sesión en dos pasos pide un código de seis dígitos de una aplicación en su teléfono.** Si alguien accede a su cuenta de Google, aún no podrá publicar una versión, cambiar un despliegue ni ver una clave. Cualquier cuenta puede activarlo, sin importar su plan, en **Ajustes → Seguridad**.

## Activarlo {#turn-on}

1. En **Ajustes → Seguridad**, elige **Activar inicio de sesión en dos pasos**. Debe haberte identificado en los últimos diez minutos.
2. Escanea el código QR con Google Authenticator, 1Password, Aegis, Authy o cualquier aplicación que genere códigos temporales de seis dígitos. Si no puede escanearlo, introduce la clave manualmente; el nombre de la cuenta es Native Update.
3. Introduce el código que muestra la aplicación para comprobar que funciona.
4. Guarda los diez códigos de recuperación y confirma que lo ha hecho. No se mostrarán otra vez.

En el próximo acceso, después de Google aparecerá **Inicio de sesión en dos pasos**. Introduce el código de su aplicación.

## Códigos de recuperación {#recovery-codes}

Recibe diez códigos como `k7m2p-x9qr4`, cada uno de un solo uso. Si pierde el teléfono o lo restablece, puede entrar con uno de ellos. Le enviaremos un correo con los códigos que quedan. **Ajustes → Seguridad** muestra la cantidad; cree códigos nuevos mientras conserve el teléfono. Para hacerlo se necesita un código del autenticador y los anteriores dejan de funcionar de inmediato.

Un código de recuperación autoriza solo ese inicio de sesión. Abre el panel y permite **Cambiar de teléfono**, pero no muestra secretos: para ver un token, una clave de aplicación o el secreto de firma de un webhook todavía necesita un código del autenticador. Si perdió el teléfono, configura primero el nuevo.

## Recordar este navegador {#remember}

Al introducir un código puede marcar **Recordar este navegador durante 30 días**. La opción está desmarcada de forma predeterminada. Durante esos treinta días, ese navegador omite el código solo para su cuenta; el plazo no se renueva automáticamente. En **Ajustes → Seguridad → Navegadores recordados** puede usar **Olvidar** en cada navegador o **Olvidar todos los navegadores**.

Un navegador recordado no sustituye al código cuando necesita ver un secreto.

## Acciones que siempre piden un código {#always}

Con el segundo paso activado, estas acciones requieren un inicio de sesión de los últimos diez minutos **y** un código del autenticador introducido durante ese acceso:

- crear, volver a mostrar o rotar un token de acceso ([tokens de acceso](/developers/access-tokens#ten-minute-rule));
- volver a mostrar una clave `nu_app_`;
- añadir la dirección de un webhook, o mostrar o renovar su secreto de firma ([webhooks](/developers/webhooks));
- crear códigos de recuperación nuevos o desactivar el inicio de sesión en dos pasos.

Para cambiar de teléfono puede usar el código del autenticador o un código de recuperación durante ese acceso. Tras cinco códigos incorrectos, la entrada se suspende durante quince minutos.

## Administradores de la plataforma {#admins}

Los administradores deben usar el segundo paso y no pueden desactivarlo. En el panel, el área de administración se abre con un código del autenticador, y los administradores también pueden [recordar un navegador durante 30 días](#remember). Un código de recuperación abre la cuenta, pero no el área de administración.

El panel Nova también lo solicita. Después de Google, pide un código del autenticador o uno de recuperación y ofrece la misma opción, desmarcada, de **Recordar este navegador durante 30 días**. Para mostrar un secreto o restablecer el segundo paso de otra persona vuelve a pedir un código. Si un administrador todavía no lo ha configurado, primero debe activarlo en el panel principal.

## Sesiones e inicios de sesión {#sessions}

**Ajustes → Seguridad** muestra sus sesiones actuales, la opción **Cerrar las demás sesiones** y los últimos diez accesos con el método usado en el segundo paso. Cerrar otras sesiones no revoca tokens de acceso, conexiones de IA ni webhooks; revócalos en sus páginas correspondientes.

Al desactivar el segundo paso se eliminan los códigos de recuperación y los navegadores recordados. A partir de entonces, para volver a mostrar una clave solo se necesita un inicio de sesión reciente.
