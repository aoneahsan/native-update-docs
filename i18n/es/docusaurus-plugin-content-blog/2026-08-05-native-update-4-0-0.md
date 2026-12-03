---
slug: native-update-4-0-0
title: Native Update 4.0.0
description: "Notas de Native Update 4.0.0: entrega diferencial real, requisitos de Capacitor 8 y herramientas actuales, firmas RSA-SHA256 y configuración bloqueada."
tags: [release]
date: 2026-08-05
mdx:
  format: md
---

Native Update 4.0.0 se publicó en npm el 5 de agosto de 2026. El historial completo está en el [registro de cambios](/changelog).

<!-- truncate -->

## [4.0.0] - 2026-08-05

### Añadido

- **Entrega diferencial real.** El backend principal genera parches deterministas `NUDELTA/1` con operaciones de copia y contenido literal a partir de las tres últimas compilaciones activas compatibles. Solo guarda los parches que ocupan menos del 85 % del archivo completo de destino y los anuncia en la respuesta existente de comprobación de actualizaciones. Web, Android e iOS validan la suma de comprobación del parche y del origen, los límites de las operaciones, el tamaño de destino y la suma final. Si algo falla, usan el paquete completo firmado.
- Comprobaciones de GitHub Actions para el plugin, el sitio, el backend Laravel, Android, iOS, la CLI, los ejemplos, las dependencias, el paquete publicado y la ausencia de mapas de código fuente.
- Pruebas centradas en los cambios diferenciales de TypeScript y pruebas de reconstrucción y descarga firmada de Laravel. En ese momento, la suite del backend tenía 426 pruebas correctas y 1.253 aserciones, además de 83 pruebas del plugin Android.

### Cambios

- Se requieren Capacitor 8, Node.js 24.16 o posterior, Java 21, Android API 26 o posterior, SDK de compilación y destino Android 36, Gradle 8.14.5 y dependencias compatibles actualizadas en todas las partes del repositorio.
- El protocolo y todos los verificadores usan `RSA-SHA256` (RSASSA-PKCS1-v1_5 con SHA-256), igual que el firmante del backend. Se eliminaron afirmaciones incorrectas sobre alternativas RSA-PSS o ECDSA.
- La configuración no cambia después de la inicialización. `setUpdateUrl()` queda como método obsoleto sin efecto. Para cambiar los ajustes bloqueados, hay que llamar a `reset()` y después a `initialize()` o `configure()`.
- En Android, la configuración sensible usa una clave AES-256-GCM de Android Keystore que no se puede exportar, en lugar de EncryptedSharedPreferences, que está obsoleto. Las entradas de iOS Keychain permanecen solo en el dispositivo.
- Los endpoints que muestran secretos recuperables de claves API o tokens de acceso solo aceptan POST, tienen límite de frecuencia y auditoría, y responden con cabeceras que impiden su almacenamiento en caché. Al reemplazar el almacén de claves se valida la estructura ZIP y se sube el nuevo objeto privado antes de borrar el anterior.

### Correcciones

- Se corrigieron diferencias entre los argumentos y resultados del puente nativo, métodos omitidos en el puente de iOS, inicializaciones respondidas dos veces, instancias auxiliares de segundo plano que no funcionaban, respuestas simuladas de workers, seguimiento de cancelaciones de descarga, borrado de ZIP firmados al iniciar y comprobaciones de HTTPS, host y rutas inconsistentes.
- Los cambios de plan de suscripciones PayPal ahora usan la operación de revisión admitida por el proveedor.
- Los ejemplos publicados y los fragmentos del sitio usan el nombre real del paquete, la configuración de la versión 4, campos de manifiesto firmado, el asistente de descarga que admite parches y las API de Capacitor 8.

### Despliegue del backend necesario

- Aplica `2026_08_05_000001_create_delta_patches_table.php`, reconstruye las cachés de Laravel, reinicia PHP-FPM si OPcache lo requiere y comprueba que `/api/version` devuelve `2026.08.05.1`.
