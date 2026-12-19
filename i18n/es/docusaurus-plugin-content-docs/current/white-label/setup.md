---
sidebar_position: 3
title: Configurar una instalación de marca blanca
description: "Pasos desde el pago hasta la primera versión de sus clientes: licencia, dominios, DNS, marca y despliegue."
keywords: [configurar marca blanca, desplegar native update, dominio propio para OTA]
last_update:
  date: 2026-12-20
  author: Equipo de Native Update
---

# Configurar una instalación de marca blanca

1. **Paga desde la página de precios.** Haz una transferencia bancaria por Wise por el importe exacto y envíanos la referencia. Cuando confirmemos la transferencia, recibirá un correo con la clave y el certificado de licencia. La página de confirmación muestra el estado del pedido; el correo es el comprobante.
2. **Confirme los datos.** Le escribimos para confirmar los dominios, el logotipo, el nombre del producto y los colores. Si tiene el logotipo en SVG, envíenos ese archivo.
3. **Configure su DNS.** Le enviamos los registros para el panel y el servidor de actualizaciones. Permanecen en su DNS, bajo su control.
4. **Desplegamos el servicio.** La instalación incluye su clave de licencia y publica el [archivo de licencia](./verify.md) en cada dominio. Le damos la dirección del panel.
5. **Sus clientes empiezan.** Instalan `native-update`, apuntan `serverUrl` a su dominio de actualizaciones y suben su primer paquete firmado. El [inicio rápido](../getting-started/quick-start.md) se sigue igual, usando su servidor en lugar del nuestro.

Los meses de actualizaciones incluidos se cuentan desde el día del pago, no desde la fecha de puesta en marcha.

## Compruébelo antes de invitar a sus clientes

1. Abra el archivo de licencia en ambos dominios y [verifíquelo](./verify.md).
2. Cree un par de claves con [`keys generate`](../reference/cli/keys-generate.md). La clave privada se queda con quien firma las versiones; su despliegue no la necesita.
3. Envíe una versión a una aplicación de prueba, en un canal propio, y compruébela con [`bundle verify`](../reference/cli/bundle-verify.md).
4. [Reviértala](../how-to/roll-back-bundle.md) una vez, para que su equipo de soporte ya lo haya visto.
