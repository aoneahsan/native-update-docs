---
sidebar_position: 8
title: monitor — Ler as estatísticas uma vez
description: "native-update monitor lê a rota /api/stats de um backend que você opera, mostra uma vez a versão atual, o canal, os downloads, as instalações ativas e a atividade recente, e encerra."
keywords: [native-update monitor, estatísticas de publicação ota, estatísticas de atualização capacitor cli, backend próprio native-update]
last_update:
  date: 2026-12-08
  author: Native Update team
---

# `monitor` — Ler as estatísticas do seu próprio backend

**`native-update monitor` lê a rota `/api/stats` de um backend que você opera, mostra a versão atual, o canal, os downloads totais e do dia, as instalações ativas e a atividade recente, e encerra.** Rode de novo para ver números atualizados.

Quem serve essa rota é você, no formato abaixo. O serviço hospedado, o `native-update server start` e o servidor do `backend create` não têm uma rota `/api/stats`; no serviço hospedado, o painel mostra esses números e se atualiza sozinho conforme as builds e os trabalhos avançam.

O comando só lê: uma requisição HTTP `GET`, a saída no seu terminal, código de saída `0` em caso de sucesso e `1` em qualquer falha.

## Sintaxe

```bash
npx native-update monitor --server <url> [options]
```

## Opções

| Opção | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `-s, --server <url>` | **Sim** | — | URL base do backend. O comando acrescenta `/api/stats`. |
| `-k, --key <key>` | Não | — | Chave de API, enviada como `Authorization: Bearer <key>`. Necessária se o seu backend proteger `/api/stats`. |
| `-h, --help` | — | — | Mostra a ajuda e encerra. |

## Exemplos

### Um backend na sua máquina

```bash
npx native-update monitor --server http://localhost:3000
```

### Um backend de produção protegido

```bash
npx native-update monitor \
  --server https://updates.example.com \
  --key "$NATIVE_UPDATE_API_KEY"
```

O cabeçalho `Authorization: Bearer …` só é enviado quando `--key` é passado.

## O que aparece

```
📊 Update statistics — 12/8/2026, 2:35:22 PM
──────────────────────────────────────────────────

Current version:
  Latest: 1.4.0
  Channel: production

Downloads:
  Total: 12847
  Today: 1203
  Active installs: 9512

Recent activity:
  14:35:18 - downloaded (1.4.0)
  14:34:55 - applied (1.4.0)
  14:34:30 - rolled-back (1.3.9 -> 1.3.8)
```

Os números, o canal e a atividade são os que o seu backend retorna. O bloco de atividade recente só aparece quando a lista tem itens.

## Formato da resposta de `/api/stats`

Todos os campos são opcionais: uma versão ausente aparece como `N/A`, um canal ausente como `production` e um contador ausente como `0`.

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

## Por que ele lê uma vez só

Até a versão 5.0.3, o `monitor` consultava de novo a cada cinco segundos. Um temporizador chega atrasado em até um intervalo inteiro e custa a cada terminal aberto o dia todo; por isso, a partir da versão 5.0.4, o comando lê uma vez só. Se você quer números que mudam conforme as publicações acontecem, o painel hospedado lê de novo no momento em que o serviço anuncia uma mudança.

## Erros comuns

| Erro | Causa | Solução |
|---|---|---|
| `Error: --server URL is required` | Falta `--server`. | Passe a opção: `--server https://your-backend.example.com`. |
| `<url> has no /api/stats route.` | O backend respondeu 404. O serviço hospedado, o `server start` e o servidor do `backend create` não têm essa rota. | Sirva a rota no seu backend ou use o painel hospedado. |
| `Could not read the statistics: fetch failed` | Erro de rede, falha de DNS, servidor inacessível ou falha de TLS. | Confira a URL; teste com `curl` na mesma máquina. |
| `Could not read the statistics: the server answered 401` | O backend exige uma chave e `--key` está ausente ou incorreta. | Passe `--key <api-key>`. |
| `Could not read the statistics: the server answered 500` | Erro do backend. | Veja os logs do backend. |

## Observações e limitações

- **Uma rota só.** A CLI lê apenas `/api/stats`; nenhuma opção muda o caminho.
- **Sem filtros.** Para números por canal, o seu backend precisa aceitar um filtro como `/api/stats?channel=staging`; a CLI não tem a opção `--channel`.
- **Cores.** Defina `NO_COLOR=1` para uma saída sem cores.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
