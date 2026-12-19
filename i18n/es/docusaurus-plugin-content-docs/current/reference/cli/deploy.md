---
sidebar_position: 10
title: CLI — deploy y comandos remotos
description: Publique un bundle desde CI o su terminal con un token de acceso; gestione aplicaciones, versiones y trabajos.
keywords: [native-update deploy, ota ci deploy, native-update cli access token, promote build cli, rollout cli]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `deploy` y comandos remotos

Estos comandos usan la [API pública de gestión](/public-api/overview) y un token de acceso para publicar desde CI o una terminal. `bundle create` y `bundle sign` trabajan con archivos locales y no necesitan token.

## Autenticación

Cree un token en el panel, en **Tokens de acceso**, y guárdelo en una variable de entorno:

```bash
export NATIVE_UPDATE_TOKEN=nu_pat_…
```

Prefiera la variable a `--token`: un argumento puede quedar en el historial del shell, la lista de procesos o los registros de CI.

| Ajuste | Variable | Opción | Predeterminado |
|---|---|---|---|
| Token | `NATIVE_UPDATE_TOKEN` | `-t, --token` | Obligatorio |
| Backend | `NATIVE_UPDATE_SERVER` | `-s, --server` | `https://nativeupdatebe.aoneahsan.com` |

Configure `NATIVE_UPDATE_SERVER` solo si usa su propio servidor.

## `deploy`

```bash
npx native-update deploy <webDirOrZip> --app <app> [options]
```

Puede pasar un **directorio**, que el CLI comprime, o un `.zip` ya creado.

```bash
# Publicación habitual desde CI
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 --wait

# Distribución gradual con notas
npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 --version 1.2.0 \
  --channel production --rollout 10 --notes "Bug fixes"
```

| Opción | Predeterminado | Función |
|---|---|---|
| `-a, --app <app>` | Obligatorio | ID numérico o `app_id`, como `550e8400-e29b-41d4-a716-446655440000`. |
| `-v, --version <v>` | Versión de `./package.json` | SemVer estricto, posterior a la versión más reciente del canal. |
| `-c, --channel <c>` | `production` | `production`, `staging` o `development`. |
| `-n, --notes <text>` | Ninguno | Notas de versión. |
| `-r, --rollout <n>` | 100 | Porcentaje inicial de distribución. |
| `--min-native <v>` | Ninguno; con `--ota-tag`, `versionName` de `android/app/build.gradle` | Versión mínima del binario. |
| `--payload-type <type>` | `web_bundle` | `web_bundle` para Capacitor y React Native, `assets` para archivos leídos por Android o Flutter nativo, o `dart_aot` para un parche de [`bundle flutter-patch`](./bundle-flutter-patch.md). |
| `--runtime-keys <keys>` | Archivo `.runtime-keys` contiguo | Solo `dart_aot`: hashes de motor compatibles, separados por comas. |
| `--signature <file>` | Archivo `.sig` contiguo | Firma separada de [`bundle sign`](./bundle-sign.md); sin ella, el servidor firma con la clave guardada para la aplicación. |
| `-w, --wait` | Desactivado | Espera a que la versión esté activa. |
| `--ota-tag <prefix>` | Ninguno | Publica `<version>-<prefix><N>`; consulte [etiquetas OTA](#ota-version-tags). |
| `--native-version <v>` | `versionName` de `android/app/build.gradle` | Versión del binario para `--ota-tag`. |
| `--dry-run` | Desactivado | Muestra versión, canal y versión nativa mínima; no sube nada. |

### Etiquetas de versión OTA {#ota-version-tags}

`--ota-tag nu` publica `1.16.1-nu1`, luego `1.16.1-nu2` para otra corrección de la misma versión y `1.16.2-nu1` cuando avance el número de versión. `NativeUpdate.current()` permite mostrar si un dispositivo usa una entrega OTA a la que todavía le corresponde una publicación en la tienda.

```bash
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --wait
npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --ota-tag nu --dry-run
npx native-update ota-tag --app 550e8400-e29b-41d4-a716-446655440000
```

Una etiqueta queda **por debajo** de su versión base: `1.16.1-nu3` es anterior a `1.16.1`. Así, el binario de tienda `1.16.1` sustituye a sus versiones OTA. La versión OTA debe superar el `versionName` de los dispositivos: un teléfono en `1.16.0` no recibe `1.16.0-nu1`.

Si no indica `--version` y la versión de `package.json` no supera la nativa, el CLI usa la siguiente revisión de `versionName`: de `1.3.0` a `1.3.1-nu1`. Si indicó `--version` explícitamente, la operación se rechaza en lugar de cambiarla. La versión nativa mínima queda de forma predeterminada en `versionName`, para que un bundle no llegue a binarios antiguos sin el plugin que necesita. Estas cargas requieren la marca de servidor `2026.11.20.3` o posterior. Si firma por su cuenta, use `ota-tag` para dar la misma etiqueta a `bundle create --version` y `deploy --version`.

### Use `--wait` en CI

La carga entra en una cola. Sin `--wait`, el comando termina cuando se **acepta** el archivo, incluso si falla su procesamiento. Con `--wait`, escucha el trabajo y termina con código `1` si falla.

```yaml
# Ejemplo de paso de CI
- run: yarn build
- run: npx native-update deploy ./dist --app 550e8400-e29b-41d4-a716-446655440000 --wait
  env:
    NATIVE_UPDATE_TOKEN: ${{ secrets.NATIVE_UPDATE_TOKEN }}
```

## `token info`

Use `npx native-update token info` para comprobar permisos, vencimiento y aplicaciones accesibles antes de investigar una respuesta 404.

```bash
npx native-update token info
```

## `apps list`

`npx native-update apps list` muestra solo las aplicaciones autorizadas para ese token.

```bash
npx native-update apps list
```

## `builds`

```bash
# Listar y filtrar
npx native-update builds list 550e8400-e29b-41d4-a716-446655440000 --channel production --status active

# Promover entre canales sin copiar el bundle
npx native-update builds promote 550e8400-e29b-41d4-a716-446655440000 42 --to production

# Ampliar el porcentaje
npx native-update builds rollout 550e8400-e29b-41d4-a716-446655440000 42 --percent 25

# Pausar o reactivar
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set paused
npx native-update builds status 550e8400-e29b-41d4-a716-446655440000 42 --set active

# Eliminar: requiere builds.delete y confirmación explícita
npx native-update builds delete 550e8400-e29b-41d4-a716-446655440000 42 --yes
```

`delete` se niega a actuar sin `--yes` porque la eliminación es permanente.

## `jobs status`

```bash
npx native-update jobs status 01hq2xk8… --wait
```

Muestra un trabajo de carga. `--wait` espera el resultado y termina con `1` si falla; sirve cuando `deploy` se ejecutó sin esa opción.

## Códigos de salida

| Código | Significado |
|---|---|
| `0` | Operación correcta. |
| `1` | La API devolvió un error, falló el trabajo o se rechazó el argumento. |

Los errores muestran `code` y `message` de la API, con la acción necesaria. Un `404 APP_NOT_FOUND` suele indicar que el token no tiene acceso a esa aplicación; compruébelo con `token info` antes de concluir que la aplicación no existe.
