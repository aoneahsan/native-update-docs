---
sidebar_position: 5
title: Modelo de segurança
description: Entenda as ameaças que o native-update enfrenta, suas três camadas de proteção — transporte, conteúdo e execução —, os limites do modelo e as práticas operacionais necessárias.
keywords: [modelo de segurança native-update, modelo de ameaças ota, atualizações seguras capacitor, pinagem de certificado native-update, segurança ota em três camadas]
last_update:
  date: 2026-05-11
  author: Native Update team
---

# Modelo de segurança

Atualizações OTA são alvos valiosos. Elas entregam código que usa as permissões do app nos dispositivos dos usuários. Se o caminho de entrega for comprometido, um único pacote malicioso aceito pode afetar todos os dispositivos. O `native-update` usa padrões conservadores, verificações em camadas e documenta os atalhos que não devem entrar em produção.

Esta página descreve o modelo de ameaças: do que o sistema protege, do que não protege e quais práticas operacionais pressupõe. Leia-a por inteiro antes de publicar.

## O modelo de ameaças

Há três classes relevantes de invasores em um sistema OTA. As proteções são ajustadas a cada uma.

**Classe 1: observador passivo da rede.** Alguém que observa o tráfego — um provedor de internet, operador de portal cativo ou pessoa monitorando o Wi-Fi. Pode ver os bytes transmitidos, mas não alterá-los em tempo real. A proteção é HTTPS em todos os endpoints, sem exceção em produção. O sistema operacional cuida dessa camada (`URLSession` no iOS, `OkHttp` no Android e `fetch` do navegador na web); o SDK não precisa acrescentar outra implementação.

**Classe 2: invasor ativo na rede.** Alguém que pode interceptar e alterar o tráfego — um operador de Wi-Fi hostil, quem possui um certificado TLS válido de uma autoridade comprometida ou malware que mudou os certificados do dispositivo. Pode trocar os bytes do pacote no transporte. A assinatura faz a verificação falhar, a menos que o invasor também tenha a chave de assinatura. A pinagem opcional de certificado acrescenta uma verificação TLS baseada em hashes SHA-256 das chaves públicas da cadeia de certificados (SPKI).

**Classe 3: infraestrutura comprometida.** Alguém com acesso à CDN, ao armazenamento de objetos ou ao banco de dados pode alterar os bytes entregues. A assinatura obrigatória protege contra comprometimento do armazenamento quando a chave privada fica fora da camada afetada. O app deve fornecer uma chave pública confiável independentemente da resposta de atualização. O vazamento da chave de assinatura é um caso separado e mais grave.

A proteção da Classe 1 depende da configuração HTTPS. A defesa do conteúdo contra as Classes 2 e 3 depende de assinaturas obrigatórias e de uma chave pública confiável; a pinagem de certificado é uma verificação adicional e opcional do transporte.

## As três camadas

Cada camada detecta uma classe diferente de ataque. Mesmo que uma falhe, as outras continuam atuando.

### Camada 1 — Segurança do transporte

Use HTTPS no servidor de atualização e nas URLs dos pacotes em produção. O SDK exige HTTPS para os endpoints de atualização de produção; as configurações de transporte do app também importam. A resposta de verificação hospedada cria uma URL assinada de curta duração no backend para o download. Essa rota transmite um objeto público subjacente do FilesHub. Portanto, a assinatura da rota não torna o objeto privado se sua URL direta for divulgada.

A pinagem de certificado funciona sobre o HTTPS. O SDK nativo compara pins SPKI `sha256/<base64>` configurados às chaves públicas da cadeia de certificados TLS validada. A chave do certificado final ou de uma autoridade intermediária pode corresponder. Isso pode rejeitar um certificado substituto emitido por outra autoridade, mesmo que o sistema operacional confie nele. Veja [Referência do SDK → Segurança → Pinagem de certificado](/reference/sdk/security/certificate-pinning) para configurar.

A pinagem é opcional porque girar todas as chaves fixadas sem um período de sobreposição pode impedir binários antigos de se conectarem. Mantenha um pin atual e outro de reserva para cada domínio. Fixar a chave de uma autoridade intermediária permite a renovação do certificado final; fixar a chave do certificado final reduz o limite de confiança. Planeje a sobreposição antes da rotação.

### Camada 2 — Integridade do conteúdo

Em uma versão de lançamento com chave pública confiável e assinatura obrigatória, o dispositivo verifica o SHA-256 dos bytes do pacote e sua assinatura RSA-SHA256 antes de aplicá-lo. Versões de desenvolvimento podem permitir explicitamente atualizações sem assinatura. Um checksum sozinho não autentica a origem: um invasor que controla os bytes e os metadados pode alterar ambos.

Veja [Integridade e assinatura dos pacotes](./bundle-integrity-and-signing.md) para saber o que cada verificação protege e quais são seus limites.

### Camada 3 — Segurança na execução

Até um pacote entregue corretamente pode derrubar o app. Esta camada protege contra código defeituoso, não contra invasores: a confirmação `notifyAppReady()`, a reversão automática após falhas e o histórico de pacotes para voltar a uma versão conhecida.

A camada pressupõe que todo pacote chame `notifyAppReady()` após iniciar. Se duas inicializações a frio seguidas terminarem sem a chamada, o pacote é considerado defeituoso e revertido na abertura seguinte. Isso significa que **um pacote que quebre o próprio `notifyAppReady()` também aciona a reversão**. Um erro do desenvolvedor, como remover a inicialização do SDK do caminho de abertura durante uma refatoração, leva o app de volta ao pacote anterior. A proteção em camadas também cobre falhas de desenvolvimento.

## O que está no escopo

O sistema protege contra:

Entrega de pacotes maliciosos por redes comprometidas (Camadas 1 e 2).

Entrega de pacotes maliciosos por CDNs ou armazenamento comprometidos (Camada 2).

Entrega de pacotes maliciosos por backends comprometidos, desde que a chave privada de assinatura também não tenha sido comprometida (Camada 2).

Pacotes defeituosos que derrubam o app na abertura (Camada 3).

Reutilização de pacotes antigos por um invasor ativo (o SDK recusa instalar um pacote com versão inferior à instalada).

A seleção de atualizações é autorizada por uma chave do app. A rota normal de download hospedada usa uma URL assinada, vinculada à build, ao app e ao checksum escolhidos, cuja validade é verificada pelo backend. O objeto subjacente do FilesHub é público: quem obtiver sua URL direta poderá lê-lo sem passar por essas verificações. A rota assinada protege o tráfego normal dos dispositivos; o checksum e a assinatura obrigatória protegem a instalação mesmo que a URL do objeto seja divulgada.

Abuso em massa de chaves de API: há limites por chave (padrão de 600 requisições a cada 15 minutos) e limites por rota como proteção adicional.

## O que fica fora do escopo

É importante conhecer os limites. O sistema **não** protege contra:

**Comprometimento da chave privada de assinatura.** Se a chave vazar do gerenciador de segredos do CI, um invasor poderá assinar pacotes aceitos pelos dispositivos. A mitigação é operacional: HSMs, acesso restrito ao CI, logs de auditoria e rotação emergencial. Veja [Como girar chaves de assinatura](/how-to/rotate-signing-keys).

**Comprometimento do acesso ao painel.** Uma sessão vazada do painel pode enviar ou ativar versões dentro das permissões da conta. No serviço hospedado, o login com Google e a [verificação em duas etapas do Native Update](/developers/two-step-sign-in) protegem a conta; ações sensíveis exigem uma confirmação adicional quando aplicável, e as ações administrativas são registradas. No seu próprio servidor, a autenticação administrativa é sua responsabilidade.

**Pacotes com código malicioso, mas legitimamente assinado.** Um desenvolvedor com acesso ao CI pode publicar código que extraia dados; a assinatura só confirma que ele veio do CI. A mitigação é revisar o código de cada versão, proteger a branch `main` e exigir revisores em PRs que alterem o conteúdo dos pacotes.

**Ataques sofisticados à cadeia de dependências.** Um pacote npm malicioso presente em `package.json` entra no pacote, é assinado e publicado normalmente. Revise o arquivo de dependências e o lockfile, use `npm audit` ou `yarn audit` e ferramentas como Socket ou Snyk. Essa análise está fora do escopo do sistema.

**Comprometimento do dispositivo do usuário.** Um iPhone com jailbreak ou Android com root pode permitir alterações normalmente bloqueadas pelo sistema, como mudar a chave pública no binário, trocar um pacote verificado no disco ou capturar chaves. O uso de keychain e keystore pelo SDK pressupõe um dispositivo sem jailbreak ou root. Em apps em que isso importa, como os de finanças e saúde, combine `native-update` com detecção de jailbreak ou root e recuse a execução quando detectados.

**Ataques de canal lateral à verificação.** O SDK usa APIs criptográficas da plataforma, mas o projeto não afirma ter passado por auditoria de canal lateral nem ser resistente a injeção de falhas. Avalie as exigências de dispositivo, sistema operacional e gerenciamento de chaves do seu modelo de ameaças.

**Negação de serviço.** O sistema tem limites de requisições, mas não proteção contra DDoS. Um invasor persistente pode inundar o endpoint de verificação com tráfego inútil; esse problema cabe à Cloudflare, ao AWS Shield ou à sua CDN.

## Premissas operacionais

O modelo só funciona se você seguir algumas práticas:

Para pacotes assinados pelo cliente, mantenha a chave privada em um armazenamento de segredos controlado, como o CI, fora do repositório, dos logs e das mensagens. O serviço hospedado também pode guardar uma chave de assinatura gerenciada pelo servidor para pacotes enviados sem assinatura do cliente. Proteja e gire a chave privada correspondente à chave pública em que o app confia.

A chave pública confiável fornecida pelo app deve corresponder à chave usada para assinar os pacotes. Verifique um pacote assinado com essa chave antes de publicar; veja [Integrar ao CI/CD](/how-to/ci-cd-github-actions).

Chame `notifyAppReady()` no caminho de inicialização do app, em toda abertura, antes de trechos que possam falhar. Se pular a chamada, a reversão automática ocorrerá após cada instalação e os usuários não receberão as atualizações.

Use chaves de API separadas por ambiente: chaves de desenvolvimento para builds de desenvolvimento e chaves de produção para builds de produção. Uma chave de desenvolvimento incluída em uma versão de produção da App Store vira uma credencial de produção exposta.

Revise os pacotes antes de publicá-los. A mesma disciplina de revisão aplicada a versões da loja vale para versões OTA. A chave de assinatura assina o que você mandar assinar.

Revise com atenção especial alterações em `publicKey`. Configurar a chave pública incorretamente em uma nova versão da loja quebra OTA para todos os dispositivos que a instalarem.

Se alguma dessas premissas falhar, o modelo falha junto. Ele reúne padrões cuidadosos que, quando seguidos, protegem contra ameaças realistas.

## Uma observação sobre setores regulados

Apps de finanças, saúde ou governo costumam ter requisitos formais além deste modelo:

**Requisitos para módulos criptográficos.** O projeto não afirma ter validação FIPS. Se sua implantação a exigir, verifique separadamente o sistema operacional, a implementação criptográfica e a configuração exatos.

**Trilhas de auditoria.** O projeto não afirma ter certificação SOC 2 ou HIPAA. Se uma auditoria depender de eventos ou períodos de retenção específicos, confira os registros e controles reais do serviço hospedado antes de confiar neles ou opere seu próprio backend com a trilha exigida.

**Implantações sem acesso à internet pública.** Alguns ambientes regulados proíbem que dispositivos acessem a internet. Um servidor próprio que implemente o contrato pode operar em uma rede privada; para o SDK, `serverUrl` pode apontar tanto para `https://updates.example.com` quanto para `https://internal.example.lan`.

## Próximos passos

- [Integridade e assinatura dos pacotes](./bundle-integrity-and-signing.md) — análise das duas camadas de integridade.
- [Arquitetura](./architecture.md) — diagramas dos limites de confiança.
- [Referência do SDK → Segurança → Visão geral](/reference/sdk/security/overview) — API em execução para consultar a segurança no dispositivo.
- [Como girar chaves de assinatura](/how-to/rotate-signing-keys) — prática operacional necessária ao modelo.
- [Verificação em duas etapas](/developers/two-step-sign-in) — o código solicitado após o Google para proteger sua conta e as ações que ainda exigem confirmação.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
