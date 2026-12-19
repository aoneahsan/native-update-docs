---
sidebar_position: 3
title: "Como preparar uma implantação white-label"
description: "Do pagamento ao primeiro lançamento dos seus clientes: email da licença, domínios, DNS, identidade visual, implantação e arquivo da licença."
keywords: [configuração white-label, implantação Native Update, domínio próprio servidor ota, integração white-label]
last_update:
  date: 2026-12-20
  author: Native Update team
---

# Como preparar uma implantação white-label

1. **Pague na página de preços.** Faça a transferência bancária via Wise pelo valor exato e envie o comprovante ou a referência. Depois da confirmação, você recebe por email a chave da licença e o certificado. A página de agradecimento mostra o andamento; o email é o registro.
2. **Confirme os detalhes.** Entramos em contato para confirmar os domínios, o logotipo, o nome do produto e as cores. Se tiver o logotipo em SVG, envie esse arquivo.
3. **Configure o DNS.** Enviamos os registros dos domínios do painel e das atualizações. Eles ficam no seu DNS, sob seu controle.
4. **Fazemos a implantação.** Ela inclui sua chave da licença e disponibiliza o [arquivo da licença](./verify.md) em cada domínio. Você recebe o endereço do painel.
5. **Seus clientes começam a usar.** Eles instalam `native-update`, definem `serverUrl` com o seu domínio de atualizações e enviam o primeiro pacote assinado. O [guia de início rápido](../getting-started/quick-start.md) continua válido, usando o seu servidor no lugar do nosso.

Os meses de atualizações incluídos começam na data do pagamento, não na data em que a implantação entra no ar.

## Confira antes de convidar os clientes

1. Abra o arquivo de licença nos dois domínios e [verifique-o](./verify.md).
2. Crie um par de chaves com [`keys generate`](../reference/cli/keys-generate.md). A chave privada fica com quem assina as versões; a sua implantação não precisa dela.
3. Envie uma versão a um aplicativo de teste, em um canal só dele, e confira com [`bundle verify`](../reference/cli/bundle-verify.md).
4. [Reverta](../how-to/roll-back-bundle.md) uma vez, para que sua equipe de suporte já tenha visto acontecer.
