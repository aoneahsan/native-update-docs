---
sidebar_position: 4
title: Actualizaciones y renovaciones
description: Qué actualizaciones recibe una instalación de marca blanca, cuánto tiempo se incluyen y cómo ampliar ese período.
keywords: [actualizaciones de marca blanca, renovación de licencia, mantenimiento de native-update]
last_update:
  date: 2026-12-20
  author: Equipo de Native Update
---

# Actualizaciones y renovaciones

Una actualización es cualquier versión de Native Update posterior a la que recibió su instalación: nuevas versiones del plugin, del servidor o del panel. Nosotros las aplicamos a su instalación. Sus clientes reciben una versión nueva del plugin cuando actualizan el paquete de su aplicación.

- **Incluidas:** la licencia y la compra del código fuente incluyen seis meses de actualizaciones desde la fecha de pago.
- **Renovaciones:** añaden 3, 6 o 12 meses, contados desde la fecha más tardía entre hoy y el fin del período actual. Puede renovar desde la [página de actualizaciones](https://nativeupdate.aoneahsan.com/white-label/updates) con la clave de licencia y el correo al que se emitió.
- **Sin renovar:** su instalación sigue funcionando con la versión que ya tiene. No se desactiva.

Los precios de renovación aparecen en la página de actualizaciones y proceden del servicio de licencias.

## Cómo llega una versión a sus clientes

| Parte | Quién la aplica | Qué hacen sus clientes |
| --- | --- | --- |
| Servidor y panel | Nosotros, en su despliegue | Nada |
| Plugin | Sus clientes, desde npm | Actualizan `native-update` y publican su aplicación en la tienda |
| CLI | Sus clientes, con el plugin | Nada más: viene en el mismo paquete |

El plugin contiene código nativo, así que una versión nueva no puede viajar como actualización en vivo. Una aplicación ya instalada conserva el plugin con el que se compiló hasta su próxima versión en la tienda, y mientras tanto sigue recibiendo actualizaciones en vivo.
