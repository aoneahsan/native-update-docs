---
sidebar_position: 3
title: API pública — Trabalhos em fila
description: Envios retornam 202 com um ID de trabalho. Entenda o ciclo do trabalho, como consultar seu estado e o que acontece se o processamento falhar.
keywords: [trabalhos assíncronos native-update, 202 accepted, consultar estado do trabalho, ci deploy wait, processamento de build ota]
last_update:
  date: 2026-07-16
  author: Native Update team
---

# Trabalhos em fila

Enviar um pacote leva tempo: o servidor calcula seu hash, assina com a chave do app e o armazena. Manter uma requisição HTTP aberta durante esse processo pode causar timeout com pacotes grandes ou conexões lentas. Por isso, a API pública **coloca todos os envios em fila** e entrega um trabalho cujo estado você pode consultar.

```
POST /apps/{app}/builds   →  202 Accepted
                             { job_id, status_url, build: { status: "processing" } }
                                     │
                                     ▼
GET /jobs/{job_id}        →  pending → processing → completed
                                                  └→ failed
```

## 202 significa aceito, não publicado

Este é o ponto principal. O status 202 indica que o servidor recebeu o pacote. A build já existe com estado `processing`, mas **os dispositivos ainda não a recebem**: as verificações de atualização entregam somente builds `active`. Ela fica disponível quando o trabalho retorna `completed`.

Portanto, nunca trate 202 como uma publicação concluída. Consulte o trabalho.

## Consulte o estado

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

| Estado | Significado | Ação |
|---|---|---|
| `pending` | Na fila; ainda não iniciado | Continue consultando |
| `processing` | Assinatura e armazenamento em andamento | Continue consultando |
| `completed` | **Publicado.** `result` contém a build | Pare: sucesso |
| `failed` | Falhou após as tentativas. `error` explica o motivo | Pare: falhe a build |

Consulte a cada cerca de cinco segundos. O processamento em si normalmente leva bem menos de um minuto; o worker busca trabalhos a cada minuto, então espere um pouco antes de concluir que há um problema. Pare em `completed` ou `failed`, que são estados finais.

## Em caso de falha

Um trabalho com falha tenta novamente **três vezes**, com espera progressiva (60 s e depois 300 s), para suportar uma interrupção breve no armazenamento. Se todas as tentativas falharem:

- o trabalho muda para `failed` e `error` explica por quê;
- a build recebe o estado `failed` e **nunca fica ativa**, impedindo que a versão defeituosa chegue aos dispositivos;
- o proprietário do app recebe um e-mail.

Corrija a causa e envie novamente com a mesma versão: uma build com falha não bloqueia o número de versão.

## No CI

Use `--wait` e confira o código de saída:

```bash
export NATIVE_UPDATE_TOKEN=${{ secrets.NATIVE_UPDATE_TOKEN }}

npx native-update deploy ./dist \
  --app 550e8400-e29b-41d4-a716-446655440000 \
  --version 1.2.0 \
  --wait
```

`--wait` consulta o trabalho até o fim e retorna 0 para `completed` ou 1 para `failed`. Sem essa opção, o comando encerra logo após a aceitação do envio, e uma publicação com falha pareceria uma build bem-sucedida.

Vai fazer a integração por conta própria? Siga o mesmo padrão:

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
    *)         sleep 5 ;;
  esac
done
```

Defina um prazo máximo para o loop. Um trabalho que nunca termina deve falhar o pipeline, não deixá-lo preso.

## Visibilidade

Um trabalho pode ser visto por qualquer token com acesso de gerenciamento ao app, não apenas pelo token que o criou. Portanto, girar ou substituir um token não deixa uma publicação em andamento sem acesso. Um trabalho pertencente a um app fora do escopo do token responde 404, como os demais recursos fora do escopo.
