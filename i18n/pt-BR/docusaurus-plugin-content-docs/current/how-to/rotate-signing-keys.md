---
sidebar_position: 2
title: Trocar as chaves de assinatura dos pacotes
description: Planeje a troca da chave de assinatura considerando a única chave pública em que cada binário instalado confia.
keywords: [native-update troca de chave, chave de assinatura ota, trocar chave rsa capacitor]
last_update:
  date: 2026-12-02
  author: Equipe Native Update
---

# Trocar as chaves de assinatura dos pacotes

Cada binário instalado confia na única chave pública RSA passada como `publicKey` a `NativeUpdate.initialize()`. O SDK não aceita uma lista de chaves públicas nem busca uma nova chave confiável no servidor. Cada pacote tem uma assinatura. **Trocar a chave de assinatura exige um novo binário do aplicativo.**

## Troca planejada

1. Gere um novo par de chaves fora do repositório:

   ```bash
   npx native-update keys generate --type rsa --size 4096 --output ~/.secrets/native-update/my-app-next
   ```

2. Continue entregando pacotes assinados com a chave privada antiga aos dispositivos com o binário antigo. Prepare um novo binário com a nova chave pública e publique-o na loja.
3. Quando o novo binário estiver disponível, assine com a nova chave privada os pacotes destinados a ele. Mantenha os dispositivos antigos e novos em grupos distintos de aplicativo, canal ou versão, para que cada grupo receba somente pacotes que consiga verificar. Confirme as regras de seleção do servidor com dispositivos de teste dos dois binários antes de publicar.
4. Proteja a chave antiga enquanto os binários antigos ainda forem usados. Retire-a somente quando esse grupo deixar de receber pacotes OTA. Um dispositivo com binário antigo não verifica um pacote assinado com a nova chave; ele precisa receber primeiro o novo binário.

Não publique um pacote assinado com a nova chave em um canal ainda usado por binários antigos. O SDK o recusará com erro de assinatura. `min_native_version` pode separar os binários elegíveis, mas verifique a seleção real de grupos e canais em um ambiente de teste.

## Chave privada comprometida

Suspenda imediatamente a entrega OTA do aplicativo ou canal afetado no servidor. Gerar uma chave nova não retira a confiança dos dispositivos instalados: eles ainda guardam a chave pública antiga. Proteja o armazenamento dos pacotes e as credenciais de envio, prepare um novo binário com a chave pública nova e só retome o OTA depois de testar o binário e a seleção feita pelo servidor. Binários antigos precisam de uma atualização pela loja para voltar a receber OTA.

Não afirme que um botão de revogação no painel muda a confiança do dispositivo; ele não altera uma chave pública já incluída no binário. Use os controles do serviço hospedado para parar de entregar pacotes afetados. Em seguida, verifique a rota de consulta e um dispositivo real. Registre qual binário confia em qual chave.

## Verifique os dois grupos

Para cada binário, assine um pacote de teste com sua chave privada correspondente e verifique-o localmente:

```bash
npx native-update bundle verify ./update-bundles/bundle-test.signed.zip \
  --key ~/.secrets/native-update/my-app-next/public-*.pem
```

Use então um canal de teste e um dispositivo com esse binário para consultar, baixar e aplicar o pacote. Confirme que um binário antigo nunca recebe um pacote assinado com a nova chave. Consulte [Testar pacotes em desenvolvimento](./test-bundles-locally.md) e [Visão geral de segurança](/reference/sdk/security/overview).

## Manutenção

A [equipe Native Update](/about) mantém este guia.
