---
sidebar_position: 1
title: Asistentes y Speak
description: "Los dos asistentes del panel: uno prepara las notas de versión a partir de lo que escribe o dice; el otro responde preguntas de configuración usando esta documentación."
keywords: [asistentes de native-update, notas de versión, asistente de documentación, Speak]
last_update:
  date: 2026-12-02
  author: Equipo de Native Update
---

# Asistentes y Speak

El panel tiene dos asistentes en la sección **Asistentes** de la barra lateral. Puede escribirles o hablarles. Para usar Native Update desde Claude, ChatGPT, Claude Code o Cursor, consulta [Aplicaciones de IA (MCP)](../developers/assistants.md).

## Redactor de notas de versión

Entra en **Panel → Asistentes → Notas de versión**.

1. Elige la aplicación y la versión. Hace falta un paquete subido; si aún no existe, la página enlaza a **Subir paquete**.
2. Describe los cambios. Puede escribir hasta 4.000 caracteres o pulsar **Speak** y contarlos en voz alta.
3. Pulsa **Redactar notas de versión**. El borrador incluye un título, un resumen de una línea y un registro de cambios. Cada entrada se clasifica como *añadido*, *modificado*, *corregido* o *seguridad*.
4. Revisa el borrador y guárdalo. Pasará a ser las notas de esa versión.

El redactor solo enumera cambios que le haya indicado; no inventa funciones.

## Asistente de documentación

En **Panel → Asistentes → Asistente de documentación**, haz una pregunta de configuración por escrito o por voz. La respuesta utiliza estas páginas e indica de cuál procede. Si la documentación no cubre la pregunta, el asistente lo dice en vez de adivinar.

## Speak

Speak transcribe su voz dos veces: una en el navegador y otra en nuestro servidor, que envía la grabación a un servicio de transcripción y no la conserva. Ambas transcripciones llegan al asistente para ayudarle a resolver una palabra mal entendida.

## Cupo y niveles

Cada borrador o respuesta consume una unidad del cupo mensual de IA de su plan. El panel indica cuánto queda y cuándo se restablece: el primer día de cada mes.

| Plan | Respuestas al mes | Nivel |
|---|---|---|
| Free | 30 | Spark: rápido y eficiente |
| Pro | 300 | Pulse: razonamiento más detallado |
| Team | 1.000 | Surge: razonamiento más profundo |

Estas son las cifras actuales. El equipo de Native Update puede cambiarlas por plan; su panel siempre muestra las vigentes.

Un borrador o una respuesta se procesa como trabajo y aparece en la [página de Trabajos](./jobs.md) mientras se ejecuta.
