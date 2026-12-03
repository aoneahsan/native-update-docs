---
sidebar_position: 3
title: Segurança — Fixação de certificados
description: Referência dos tipos CertificatePinning e CertificatePin, com um exemplo de OpenSSL para extrair hashes SHA-256 do certificado TLS do servidor de atualização.
keywords: [certificate pinning, native-update TLS, CertificatePin, SHA-256 pin, update server pinning, MITM defence]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Segurança — Fixação de certificados

**A fixação de certificados vincula o aplicativo a uma ou mais chaves públicas da cadeia de certificados TLS do servidor.** Configure-a em `SecurityConfig.certificatePinning` dentro de `PluginInitConfig`. O SDK nativo compara hashes SPKI no formato `sha256/<base64>`, não impressões digitais do certificado completo.

```typescript
import type { CertificatePinning, CertificatePin } from 'native-update';
```

---

## Tipos {#types}

### `CertificatePinning`

```typescript
interface CertificatePinning {
  enabled: boolean;
  pins: CertificatePin[];
}
```

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `enabled` | `boolean` | Sim | Controle principal. `false` desativa a fixação mesmo com `pins` preenchido. |
| `pins` | `CertificatePin[]` | Sim | Uma entrada por nome de host fixado. Vários hashes por host são permitidos e recomendados. |

### `CertificatePin`

```typescript
interface CertificatePin {
  hostname: string;
  sha256: string[];
}
```

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `hostname` | `string` | Sim | Nome de host exato, sem curinga ou porta. Comparado ao host da URL em cada requisição. |
| `sha256` | `string[]` | Sim | Um ou mais hashes SHA-256 SPKI no formato `sha256/<base64>`, de certificados de ponta (leaf) ou intermediários da cadeia validada. |

**Fixe pelo menos dois valores por host:** a chave atual e uma reserva. Sem a reserva, a próxima renovação que trocar a chave pode interromper as atualizações de todos os aplicativos com o binário antigo.

---

## Extraia um hash SHA-256 do servidor {#extract-a-sha-256-pin-from-your-server}

Use OpenSSL para obter o certificado, extrair a chave pública, calcular seu hash e codificá-lo em Base64. Execute contra o servidor em produção:

```bash
HOST=updates.yourdomain.com
PORT=443

openssl s_client -servername "$HOST" -connect "$HOST:$PORT" </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

Acrescente `sha256/` ao início da saída para usar na configuração. Repita com uma chave pública reserva, como a de uma autoridade intermediária atual ou de outro certificado leaf que você possa implantar.

Para uma cadeia com vários certificados, examine cada um com `openssl s_client -showcerts` e escolha os hashes que deseja fixar. Fixar a **chave pública leaf** é mais restritivo; uma renovação só exige alterar o hash se a chave mudar. A **chave pública intermediária** permite mais certificados e pode sobreviver à troca da chave leaf.

---

## Exemplo de configuração {#sample-configuration}

```typescript
const certificatePinning: CertificatePinning = {
  enabled: true,
  pins: [
    {
      hostname: 'updates.yourdomain.com',
      sha256: [
        import.meta.env.VITE_UPDATE_TLS_PIN_CURRENT,
        import.meta.env.VITE_UPDATE_TLS_PIN_BACKUP,
      ],
    },
  ],
};

await NativeUpdate.initialize({
  // ...
  security: {
    enforceHttps: true,
    certificatePinning,
    logSecurityEvents: true,
  },
});
```

Se a conexão falhar na verificação, o SDK lança `INVALID_CERTIFICATE`. Com `logSecurityEvents: true`, a falha é registrada com o host, mas sem os bytes do certificado.

---

## Cuidados operacionais {#operational-checklist}

Uma implantação incorreta dos hashes pode impedir que todas as pessoas recebam atualizações até instalarem um novo binário:

1. **Inclua duas chaves públicas desde o início.** Use a chave leaf ativa e uma reserva, ou uma intermediária estável e sua substituta planejada.
2. **Planeje a rotação.** Um certificado leaf renovado pode manter a chave pública. Se a chave mudar, o hash correspondente precisa estar no aplicativo antes da troca. Confira toda a cadeia validada antes de remover um hash antigo.
3. **Distribua alterações no binário.** Publique o novo hash na próxima versão da App Store ou Play Store **antes** de desativar o certificado antigo. Os binários anteriores continuam funcionando enquanto o certificado antigo for válido.

A fixação torna a rotação de certificados parte do planejamento de versões do aplicativo. Teste o hash reserva e mantenha uma maneira de distribuir um novo binário se ambos ficarem inválidos.

---

## Quando evitar a fixação {#when-not-to-use-pinning}

- **Você não controla o certificado.** Se um CDN externo o renova de forma imprevisível, a fixação acabará falhando. Use uma intermediária estável documentada pelo provedor, se houver, ou deixe o recurso desativado.
- **O aplicativo está no início do desenvolvimento.** Fixar o certificado de desenvolvimento local traz mais atrito que proteção. Use `enabled: false` até o servidor de produção estar pronto.
- **Seu modelo de ameaça não inclui comprometimento de autoridade certificadora.** Para muitos aplicativos, `enforceHttps: true` e a verificação da assinatura dos pacotes bastam. Acrescente a fixação quando houver um motivo específico.

## Perguntas frequentes {#frequently-asked-questions}

### Posso fixar um certificado Let's Encrypt?

Sim. O hash cobre a chave pública, não a data de vencimento. Uma renovação pode preservar a chave e o hash; uma chave nova exige que o hash já esteja no aplicativo. Algumas equipes fixam uma intermediária validada, aceitando confiança mais ampla. Confira a cadeia real e o plano de rotação.

### Uma falha na verificação derruba o aplicativo?

Não. O SDK lança `INVALID_CERTIFICATE` na chamada que fez a requisição. Seu código pode capturar o erro e mostrar, por exemplo, que o servidor não pode ser verificado no momento, sem bloquear o uso do aplicativo.

### Posso usar URIs de relatório do tipo HPKP?

O plugin não implementa `report-uri` do HPKP. Use `logSecurityEvents: true` e encaminhe os registros ao seu monitoramento.

### A fixação protege a integridade do pacote?

Ela restringe as chaves públicas TLS aceitas na conexão, mas não prova que o servidor ou armazenamento entregou o pacote pretendido. O checksum detecta divergências em relação aos metadados; a assinatura verificada com uma chave confiável do aplicativo pode autenticar os bytes quando configurada.

### Um portal cativo pode interromper a fixação?

Sim. O portal intercepta a conexão, e a verificação falha. A pessoa precisa entrar no portal pelo navegador e reconectar antes da próxima consulta. No tratamento de nova tentativa, considere `INVALID_CERTIFICATE` causado pelo portal da mesma forma que `NETWORK_ERROR`.

---

<div className="nu-author-card">
Referência conferida com <code>src/definitions.ts</code> do repositório do plugin em <strong>2026-05-11</strong>. Documentada pela equipe do Native Update.
</div>
