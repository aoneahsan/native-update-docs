---
sidebar_position: 3
title: API pública — Trabajos en cola
description: Las cargas responden 202 con un identificador de trabajo. Consulta cómo transcurre su procesamiento, cómo comprobar el estado y qué sucede si falla.
keywords: [trabajos asíncronos de native update, respuesta 202 accepted, estado del trabajo, esperar publicación en ci, procesamiento de paquetes ota]
last_update:
  date: 2026-07-16
  author: Equipo de Native Update
---

# Trabajos en cola

Subir un paquete lleva tiempo: el servidor calcula su hash, lo firma con la clave de su aplicación y lo almacena. Mantener abierta una solicitud HTTP durante todo el proceso podría agotar el tiempo de espera con un paquete grande o una conexión lenta. Por eso la API pública **pone cada carga en cola** y devuelve un trabajo cuyo estado puede consultar.

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202 significa aceptado, no publicado

Una respuesta 202 confirma que el servidor recibió el paquete. El paquete aparece de inmediato con estado `processing`, pero **los dispositivos todavía no pueden recibirlo**: las consultas de actualización solo entregan paquetes `active`. Queda publicado cuando el trabajo llega a `completed`.

No considere una respuesta 202 como una publicación correcta. Comprueba el estado del trabajo.

## Consultar el estado

```bash
curl -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  https://nativeupdatebe.aoneahsan.com/api/public/v1/jobs/01hq2xk8…
```

```json
{ "data": {
  "id": "01hq2xk8vt9r3m4n5p6q7s8t9v",
  "type": "build.process",
  "status": "completed",
  "attempts": 1,
  "result": { "build_id": 42, "version": "1.2.0", "channel": "production",
              "status": "active", "checksum": "e3b0c442…", "file_size": 2438012 },
  "error": null,
  "queued_at": "2026-07-16T09:00:00+00:00",
  "started_at": "2026-07-16T09:00:03+00:00",
  "finished_at": "2026-07-16T09:00:12+00:00"
} }
```

| Estado | Significado | Qué hacer |
|---|---|---|
| `pending` | En cola; aún no ha comenzado | Seguir consultando |
| `processing` | Se está firmando y almacenando | Seguir consultando |
| `completed` | **Publicado.** `result` contiene el paquete | Terminar con éxito |
| `failed` | Se agotaron los reintentos; `error` indica el motivo | Terminar con error |

Consulta el estado aproximadamente cada 5 segundos. El procesamiento suele terminar en menos de un minuto; el proceso de trabajo recoge las tareas cada minuto, así que deja un margen antes de asumir que hay un problema. Detente en `completed` o `failed`: ambos estados son definitivos.

## Si falla el procesamiento

Un trabajo fallido se reintenta **3 veces** con espera crecientes (60 y después 300 segundos), suficiente para superar una interrupción breve del almacenamiento. Si fallan todos los intentos:

- el trabajo pasa a `failed` y `error` explica el motivo;
- el paquete se marca como `failed` y **nunca llega a estar activo**, por lo que los dispositivos no reciben la versión fallida;
- la persona propietaria de la aplicación recibe un correo.

Corrige la causa y vuelve a subir el paquete con la misma versión. Un paquete fallido no impide reutilizar ese número de versión.

## En CI

Usa `--wait` para que el código de salida refleje el resultado:

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

`--wait` consulta el estado hasta que el trabajo termina. El comando sale con código 0 si llega a `completed` y con código 1 si llega a `failed`. Sin esa opción, termina en cuanto se acepta la carga y una publicación fallida podría parecer una compilación correcta.

Si usa sus propias llamadas HTTP, sigue el mismo proceso:

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "publicado"; break ;;
    failed)    echo "publicación fallida"; exit 1 ;;
    *)         sleep 5 ;;
  esac
done
```

Pon un tiempo máximo al bucle. Si un trabajo nunca termina, la ejecución de CI debe fallar en vez de quedar bloqueada.

## Visibilidad

Cualquier token que pueda administrar la aplicación puede consultar sus trabajos, no solo el token que creó cada uno. Renovar o sustituir un token no deja inaccesible una publicación en curso. Un trabajo de una aplicación fuera del alcance del token devuelve 404, igual que cualquier otro recurso fuera de su alcance.
