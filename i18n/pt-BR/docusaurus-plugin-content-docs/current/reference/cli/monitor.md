---
sidebar_position: 8
title: monitor — Acompanhar estatísticas da publicação
description: native-update monitor consulta /api/stats do backend a cada cinco segundos e mostra no terminal a versão atual, canal, downloads e atividade recente durante uma distribuição.
keywords: [native-update monitor, painel de publicação ota, estatísticas de atualização capacitor cli, painel de terminal native-update]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# `monitor` — Acompanhar estatísticas pelo terminal

**`native-update monitor` consulta `/api/stats` do seu backend a cada cinco segundos e mostra um pequeno painel no terminal com versão atual, canal, downloads totais e do dia, instalações ativas e atividade recente.** Ajuda a acompanhar uma distribuição em tempo real sem abrir o navegador.

O comando é somente leitura e não altera dados: faz requisições HTTP `GET`, mostra o resultado no terminal e encerra com `Ctrl+C`.

## Sintaxe

```bash
npx native-update monitor --server <url> [options]
```

## Opções

| Opção | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `-s, --server <url>` | **Sim** | — | URL base do backend. O comando acrescenta `/api/stats` e consulta a cada cinco segundos. |
| `-k, --key <key>` | Não | — | Chave de API, enviada como `Authorization: Bearer <key>`. Necessária se o backend proteger `/api/stats`. |
| `-h, --help` | — | — | Mostra a ajuda e encerra. |

## Exemplos

### Acompanhar um servidor de desenvolvimento local

```bash
npx native-update monitor --server http://localhost:3000
```

(Observação: o servidor de desenvolvimento iniciado por `native-update server start` **não** implementa `/api/stats`. O comando `monitor` foi feito para backends reais. Um backend de produção compatível com o contrato deve expor esse endpoint.)

### Acompanhar um backend de produção autenticado

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

O cabeçalho `Authorization: Bearer …` só é enviado quando `--key` é passado.

## Aparência do painel

O terminal é limpo a cada consulta bem-sucedida e mostra algo assim:

```
📊 Update Monitor - 14:35:22
──────────────────────────────────────────────────

Current Version:
  Latest: 1.4.0
  Channel: production

Download Statistics:
  Total Downloads: 12,847
  Downloads Today: 1,203
  Active Installs: 9,512

Recent Activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)

Press Ctrl+C to stop
⠋ Updating...
```

Números, canal e atividades vêm da resposta de `/api/stats` do seu backend.

## Formato esperado da resposta `/api/stats`

A CLI é tolerante: todos os campos são opcionais. Campos ausentes aparecem como `N/A` ou `0`. Retorne um JSON neste formato:

```json
{
  "latestVersion": "1.4.0",
  "channel": "production",
  "totalDownloads": 12847,
  "downloadsToday": 1203,
  "activeInstalls": 9512,
  "recentActivity": [
    { "time": "14:35:18", "action": "downloaded",  "version": "1.4.0" },
    { "time": "14:34:55", "action": "applied",     "version": "1.4.0" },
    { "time": "14:34:30", "action": "rolled-back", "version": "1.3.9 -> 1.3.8" }
  ]
}
```

Um backend de produção que implementa o contrato de atualização também deve implementar esse endpoint.

## Consultas, novas tentativas e falhas

- **Intervalo de consulta:** cinco segundos (5.000 ms), atualmente não configurável.
- **Primeira consulta imediata:** o painel aparece em cerca de um segundo em um servidor saudável.
- **Tolerância a falhas:** cinco falhas consecutivas antes de encerrar. A mensagem é `Failed to fetch stats (N/5): <reason>`.
- **Encerramento por falha:** após cinco falhas consecutivas, a CLI mostra `Giving up after 5 consecutive failures.` e retorna 1. Uma resposta bem-sucedida zera a contagem, permitindo recuperar-se de falhas breves da rede.
- **Sinais:** `SIGINT` (Ctrl+C) e `SIGTERM` são tratados. A CLI encerra a animação e o intervalo normalmente antes de retornar 0.

## Erros comuns

| Erro | Causa | Correção |
|---|---|---|
| `Error: --server URL is required` | `--server` foi omitido. | Passe `--server https://your-backend.example.com`. |
| `Failed to fetch stats (N/5): fetch failed` | Erro de rede, DNS, servidor inacessível ou falha TLS. | Confira a URL e a conexão; use `curl` no mesmo computador para investigar. |
| `Failed to fetch stats (N/5): Server returned 401` | O backend exige autenticação, mas `--key` está ausente ou inválida. | Passe `--key <api-key>` e confira o formato da chave no backend. |
| `Failed to fetch stats (N/5): Server returned 404` | O backend não expõe `/api/stats`. | Implemente o endpoint ou não use `monitor` nesse backend. |
| `Failed to fetch stats (N/5): Server returned 500` | Erro do backend. | Examine os logs do backend. |
| `Giving up after 5 consecutive failures.` | Cinco falhas seguidas. | Corrija a causa e execute `monitor` novamente. |

## Observações e limitações

- **Consultas periódicas, não transmissão contínua.** A CLI consulta a cada cinco segundos, sem assinar webhooks ou SSE. As estatísticas podem estar até cinco segundos desatualizadas.
- **Um endpoint.** A CLI busca apenas `/api/stats`. Não há opção para alterar o caminho.
- **Sem filtros.** Para estatísticas de um canal específico, o backend deve implementar o filtro (por exemplo, `/api/stats?channel=staging`); você precisaria executar duas instâncias de `monitor` ou alterar o backend. Uma contribuição com `--channel` pode ser considerada.
- **Sem modo específico para daltonismo.** O painel usa `chalk` com cores padrão. Defina `NO_COLOR=1` para remover as cores.
- **Sem modo sem interface.** O painel usa `console.clear()` entre consultas: adequado a um terminal interativo, pouco adequado à agregação de logs. Para enviar logs, consulte `/api/stats` com `curl` por um cron.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
