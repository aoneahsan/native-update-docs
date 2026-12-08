---
sidebar_position: 3
title: API pública — Trabalhos em fila
description: "Envios retornam 202 com um ID de trabalho. Entenda o ciclo do trabalho, como saber quando ele termina sem consultar em intervalos fixos e o que acontece se o processamento falhar."
keywords: [trabalhos assíncronos native-update, 202 accepted, sinal de estado do trabalho, ci deploy wait, processamento de build ota]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# Trabalhos em fila

Enviar um pacote leva tempo: o servidor calcula seu hash, assina com a chave do app e o armazena. Manter uma requisição HTTP aberta durante esse processo pode causar timeout com pacotes grandes ou conexões lentas. Por isso, a API pública **coloca todos os envios em fila** e entrega um trabalho para você acompanhar.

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

Portanto, nunca trate 202 como uma publicação concluída. Espere o resultado do trabalho.

## Leia e depois escute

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
  "finished_at": "2026-07-16T09:00:12+00:00",
  "live": { "socket": "wss://<ref>.supabase.co/realtime/v1/websocket", "key": "sb_publishable_…",
            "topic": "u:…", "event": "signal", "kind": "jobs" }
} }
```

| Estado | Significado | Ação |
|---|---|---|
| `pending` | Na fila; ainda não iniciado | Aguarde o próximo sinal |
| `processing` | Assinatura e armazenamento em andamento | Aguarde o próximo sinal |
| `completed` | **Publicado.** `result` contém a build | Pare: sucesso |
| `failed` | Falhou após as tentativas. `error` explica o motivo | Pare: falhe a build |

`live` indica onde o serviço anuncia cada mudança deste trabalho: um tópico do Supabase Realtime Broadcast que pertence à sua conta. Entre em `realtime:<topic>` no `socket` usando a `key` (uma chave publicável que só abre tópicos públicos de sinal), leia o trabalho uma vez depois de entrar e de novo a cada `signal` com `kind: "jobs"`. A mensagem só diz “leia de novo”; a resposta é a leitura do trabalho. O processamento normalmente termina em bem menos de um minuto. Pare em `completed` ou `failed`, que são estados finais.

`live` vem como `null` quando seu token pertence a uma conta diferente da que iniciou o trabalho, ou quando o servidor não envia sinais (um backend próprio sem Realtime). Nesse caso, leia o trabalho em intervalos crescentes — 2 s, 4 s, até 30 s — com um prazo máximo, como faz o loop em shell mais abaixo.

## Em caso de falha

Um trabalho com falha tenta novamente **três vezes**, com espera progressiva (60 s e depois 300 s), para suportar uma interrupção breve no armazenamento. Se todas as tentativas falharem:

- o trabalho muda para `failed` e `error` explica por quê;
- a build recebe o estado `failed` e **nunca fica ativa**, impedindo que a versão defeituosa chegue aos dispositivos;
- quem é dono do app recebe um e-mail.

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

`--wait` entra no tópico `live` do trabalho, lê o trabalho de novo a cada sinal e retorna 0 para `completed` ou 1 para `failed`. Se a máquina de CI não alcançar o socket, o comando lê em intervalos crescentes, com o mesmo prazo de dez minutos. Sem essa opção, o comando encerra logo após a aceitação do envio, e uma publicação com falha pareceria uma build bem-sucedida.

Vai escrever seu próprio cliente em shell, sem WebSocket? Leia em intervalos crescentes e desista ao atingir um prazo:

```bash
JOB=$(curl -sf -X POST -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
  -F "file=@./bundle.zip" -F "version=1.2.0" -F "channel=production" \
  "$NU/apps/550e8400-e29b-41d4-a716-446655440000/builds" | jq -r '.data.job_id')

gap=2; deadline=$(( $(date +%s) + 600 ))
while :; do
  STATUS=$(curl -sf -H "Authorization: Bearer $NATIVE_UPDATE_TOKEN" \
    "$NU/jobs/$JOB" | jq -r '.data.status')
  case "$STATUS" in
    completed) echo "live"; break ;;
    failed)    echo "release failed"; exit 1 ;;
  esac
  [ "$(date +%s)" -ge "$deadline" ] && { echo "timed out"; exit 1; }
  sleep "$gap"; gap=$(( gap * 2 > 30 ? 30 : gap * 2 ))
done
```

Mantenha o prazo. Um trabalho que nunca termina deve falhar o pipeline, não deixá-lo preso.

## Visibilidade

Um trabalho pode ser visto por qualquer token com acesso de gerenciamento ao app, não apenas pelo token que o criou. Portanto, girar ou substituir um token não deixa uma publicação em andamento sem acesso. Um trabalho pertencente a um app fora do escopo do token responde 404, como os demais recursos fora do escopo.
