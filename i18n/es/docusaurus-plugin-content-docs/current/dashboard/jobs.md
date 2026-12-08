---
sidebar_position: 2
title: Trabajos
description: El procesamiento de paquetes, los borradores de notas de versión y las respuestas del asistente se ejecutan como trabajos. Consulta su estado, intentos y errores.
keywords: [trabajos de native-update, procesamiento de paquetes, estado de subida OTA]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Trabajos

En **Panel → Trabajos** puede seguir las tareas que tardan más que una petición normal. Así, la página no queda bloqueada mientras se ejecutan. Hay tres tipos:

- **Procesamiento de paquetes:** comprueba la suma de verificación, la firma y los parches delta de cada paquete subido.
- **Borrador de notas de versión:** un trabajo del [redactor de notas](./ai-assistants.md).
- **Respuesta del asistente de documentación:** una pregunta al [asistente de documentación](./ai-assistants.md).

Cada fila muestra el estado (*en cola*, *en curso*, *completado* o *fallido*), los intentos y un enlace a la versión relacionada. Puede filtrar por estado en la parte superior.

Cuando un trabajo falla, la fila explica el motivo. Un paquete que no supera el procesamiento no se publica: los dispositivos solo reciben versiones cuyo trabajo terminó correctamente.

También puede consultar estos trabajos desde CI mediante la API pública. Consulta [Trabajos asíncronos](../public-api/async-jobs.md).
