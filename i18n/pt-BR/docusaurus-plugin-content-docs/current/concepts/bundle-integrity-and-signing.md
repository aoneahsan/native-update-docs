---
sidebar_position: 2
title: Integridade e assinatura dos pacotes
description: Entenda as duas camadas de integridade usadas pelo native-update em pacotes OTA — SHA-256 para integridade no transporte e assinatura RSA-SHA256 para autenticar a origem, incluindo os limites do modelo de confiança.
keywords: [integridade do pacote, assinatura de pacote ota, checksum sha-256 capacitor, assinatura rsa-sha256, cadeia de confiança native-update]
last_update:
  date: 2026-12-01
  author: Native Update team
---

# Integridade e assinatura dos pacotes

Em uma versão de lançamento configurada com uma chave pública confiável e assinatura obrigatória, o SDK confere o checksum e a assinatura RSA-SHA256 do pacote antes da instalação. Versões de desenvolvimento podem permitir explicitamente atualizações sem assinatura. Esta página explica o que cada verificação comprova e onde está o limite de confiança.

Em resumo, o checksum SHA-256 comprova que nada foi corrompido entre servidor e dispositivo; a assinatura RSA-SHA256 comprova que o pacote foi produzido por quem possui sua chave privada. Juntos, eles impedem muitos ataques à cadeia de fornecimento, mas não todos. Leia também as limitações no final.

## As duas camadas em linguagem simples

Imagine uma carta dentro de uma embalagem que mostra sinais de violação.

A carta representa o checksum SHA-256. Qualquer pessoa pode calculá-lo e verificá-lo. Se os bytes recebidos produzem o mesmo hash informado pelo servidor, eles não foram alterados no transporte. Mas qualquer pessoa também pode produzir uma nova carta e um novo hash; o checksum sozinho não prova quem enviou o conteúdo.

A embalagem representa a assinatura RSA-SHA256. Somente quem tem a chave privada pode produzi-la. O dispositivo a verifica com uma chave pública confiável fornecida pelo app, normalmente incluída no binário publicado. Se a verificação passa, os bytes foram assinados por quem possui aquela chave privada. Uma chave pública enviada junto com um pacote não confiável não estabeleceria essa confiança.

A comparação é imperfeita: na prática, a assinatura cobre os mesmos bytes que o checksum. Ainda assim, a distinção entre “integridade no transporte” e “autenticação da origem” é importante. As duas verificações falham de formas diferentes e por motivos diferentes.

## O que somente o SHA-256 protege

O SHA-256, sozinho, detecta:

**Mudanças em bits, truncamento e outros erros de transmissão.** Um segmento TCP corrompido, uma conexão sem fio instável ou um erro de gravação no disco: mudar um único bit produz outro hash. A verificação detecta isso antes que o SDK aplique um pacote incompleto.

**Troca maliciosa de pacote em uma CDN não controlada.** Se seu backend armazena pacotes em uma CDN de terceiros e alguém nessa CDN troca seu pacote por malware, o checksum do novo pacote não corresponderá ao calculado originalmente pelo backend. O SDK rejeita a troca.

**Confusão de pacotes no servidor.** Se um erro no backend fizer com que ele entregue os bytes da versão 1.4.0 enquanto os metadados indicam 1.4.1, o hash local não corresponderá e a instalação falhará com um erro claro.

A verificação do hash acompanha os dados e detecta corrupção antes da instalação. Sua duração depende do pacote e do dispositivo.

## O que o SHA-256 NÃO protege

Um invasor determinado pode trocar o pacote por malware **e** alterar o checksum informado pelo servidor. O SDK confia no servidor quando ele diz “este pacote deve produzir o hash X”. Se o invasor comprometeu o servidor a ponto de trocar o pacote, também pode trocar o checksum. SHA-256 sozinho verifica integridade, não autenticidade.

É aí que entra a assinatura.

## O que a assinatura RSA-SHA256 acrescenta

No modo em que o cliente assina, o CI calcula a assinatura dos bytes do pacote com uma chave privada mantida em seu gerenciador de segredos. O app fornece ao SDK a chave pública confiável correspondente. No modo de assinatura gerenciada pelo servidor, o serviço hospedado assina com uma chave própria, na qual o app deve confiar. Para produzir uma assinatura válida, o invasor precisa da chave privada correspondente à chave pública em que o app confia.

Essa garantia é mais forte que “o servidor diz que estes bytes estão corretos”. Com assinatura pelo cliente, uma CDN, um operador de armazenamento, o backend ou a rede comprometidos não conseguem falsificar um pacote sem a chave privada separada. Com assinatura gerenciada pelo servidor, o comprometimento do serviço de assinatura ou da chave dele pode gerar pacotes aceitos pelo dispositivo; o servidor faz parte do limite de confiança da assinatura.

O limite de confiança acompanha a chave privada. Na assinatura pelo cliente, ela pode ficar no gerenciador de segredos do CI, separado do backend hospedado. Na assinatura pelo servidor, o limite inclui o serviço de assinatura hospedado. Comprometer apenas o armazenamento não basta para falsificar uma assinatura válida em nenhum dos modos.

## A cadeia de confiança em detalhes

Cinco entidades participam da cadeia de confiança. Cada uma conhece algo que as outras talvez não conheçam.

O **dispositivo** usa a chave pública confiável fornecida pela configuração do app, normalmente incluída no binário publicado. Ele não aceita essa chave da mesma resposta de atualização não confiável que descreve o pacote. Ele verifica se a assinatura foi produzida pela chave privada correspondente.

No modo de assinatura pelo cliente, o **CI** obtém a chave privada pelo gerenciador de segredos da equipe, assina cada pacote e gera o arquivo `.sig` separado. No modo gerenciado pelo servidor, o serviço hospedado guarda e usa uma chave de assinatura diferente.

O **backend** guarda os bytes do pacote e a assinatura. Quando o cliente fornece uma assinatura separada, o serviço hospedado a registra sem verificá-la com a chave pública confiável do app: essa chave é fornecida pelo próprio app e não está registrada no serviço hospedado. Portanto, é possível enviar uma assinatura inválida, mas um dispositivo configurado corretamente a rejeita. Se o app tem uma chave de assinatura gerenciada pelo servidor e o cliente não fornece uma assinatura, o servidor pode assinar o pacote; nesse modo, os dispositivos devem confiar na chave correspondente do servidor.

A **CDN ou o armazenamento de objetos** guarda os bytes do pacote. A resposta de verificação do serviço hospedado fornece ao dispositivo uma rota assinada de curta duração no backend, que transmite o objeto do FilesHub. O objeto de atualização subjacente no FilesHub é público: se a URL direta for divulgada, poderá ser lida sem passar pela validade ou pelo controle de acesso da rota do backend. O armazenamento não precisa da chave privada; alterar apenas seus bytes não produz um pacote aceito por um dispositivo que exige verificação de assinatura.

A **rede** (quem estiver entre dispositivo e CDN, como provedores de internet, operadores de Wi-Fi, portais cativos e intermediários governamentais) transporta os bytes do pacote. Sem pinagem de certificado, um intermediário malicioso pode tentar trocar os bytes, mas a assinatura falha no dispositivo. Com pinagem de certificado (veja [Referência do SDK → Segurança → Pinagem de certificado](/reference/sdk/security/certificate-pinning)), a tentativa é barrada antes de os bytes chegarem ao SDK.

O modelo funciona enquanto a chave privada em que o app confia permanecer sob controle, esteja ela no CI ou no serviço de assinatura hospedado. A rotação de chaves e a resposta a vazamentos protegem esse limite. Veja [Como fazer: girar chaves de assinatura](/how-to/rotate-signing-keys).

## O que a assinatura NÃO protege

Esta é a parte que mais vale ler com atenção. O modelo de assinatura impede muitos ataques, mas não resolve os casos abaixo.

**Comprometimento da própria chave privada.** Se alguém extrair sua chave privada, poderá assinar pacotes aceitos pelos dispositivos. O modelo pressupõe que a chave seja secreta. A mitigação é operacional: guardar a chave em um módulo de segurança de hardware (HSM), restringir o acesso no CI, auditar registros de acesso e planejar a rotação emergencial. [Girar chaves de assinatura](/how-to/rotate-signing-keys) explica o caminho de revogação emergencial.

**Pacotes com defeitos.** Um pacote assinado que derruba o app na abertura passa pela verificação: a assinatura atesta a origem, não a correção do código. O dispositivo pode reverter após chamadas ausentes de `notifyAppReady()`, e o painel pode interromper novas entregas. Interromper as entregas não reverte os dispositivos que já instalaram o pacote. A assinatura não resolve esse problema.

**Reutilização de um pacote antigo assinado.** Um invasor pode guardar um pacote antigo e oferecê-lo depois; a assinatura ainda será válida. O SDK não tem validade embutida para assinaturas. As verificações de versão rejeitam um pacote mais antigo na seleção normal de atualização. A URL assinada de download do backend hospedado expira após o prazo configurado, normalmente 30 minutos, mas isso não protege a URL pública direta de um objeto FilesHub que tenha sido divulgada. Não trate o prazo da URL como substituto da verificação de versão e assinatura.

**CDN comprometida, mas armazenamento íntegro.** Se a CDN entregar bytes de outro pacote, o SDK detecta a troca por divergência do SHA-256. Se a CDN **e** o checksum informado pelo backend estiverem comprometidos, a verificação da assinatura ainda detecta a troca, pois os bytes não correspondem à sua chave pública. As camadas de proteção são intencionais.

**Chave antiga vazada e ainda confiável.** Se uma chave privada vazar, os dispositivos com binários publicados **antes** da rotação continuarão confiando nela. Não há como enviar a esses dispositivos uma ordem “revogue esta chave pública” sem atualizar o binário pela loja. A mitigação é publicar rapidamente o binário com a chave nova; veja a seção de revogação emergencial em [Girar chaves de assinatura](/how-to/rotate-signing-keys).

**Injeção de código nativo.** Pacotes OTA não podem conter código nativo compilado (o sandbox do iOS impede isso; o Android não carrega bibliotecas nativas dos dados do app). A assinatura não altera essa restrição, que pertence ao sistema operacional. Não tente incluir um `.dylib` ou `.so` no pacote; a instalação falhará quando o sistema recusar o carregamento. Para alterar código nativo, publique um novo binário pela loja.

## Escolha do algoritmo

Hoje, o plugin usa RSA-SHA256 por três motivos:

RSA-SHA256 é compatível com as implementações de Node, Android, iOS e OpenSSL usadas pelo projeto. Outro algoritmo exigiria suporte tanto no assinador quanto em cada verificador no dispositivo.

As assinaturas RSA-SHA256 são determinísticas. Assinar o mesmo pacote duas vezes com a mesma chave produz a mesma assinatura. Isso torna as builds do CI reproduzíveis e permite conferir a etapa de assinatura (assine duas vezes e compare os bytes). Esquemas probabilísticos, como ECDSA, exigiriam verificar cada assinatura com a chave pública, não comparar seus bytes.

O tamanho adicional da assinatura é insignificante. Uma assinatura RSA-4096 tem 512 bytes; uma RSA-2048 tem 256 bytes. Ambas são minúsculas diante de um ZIP de pacote, normalmente com vários megabytes. O tamanho só importaria em situações de largura de banda extremamente limitada, que não são o caso das atualizações OTA móveis.

O v5 não aceita outros algoritmos de assinatura. Use RSA-4096 em projetos novos ou RSA-2048 quando a latência de assinatura e verificação pesar mais; ambos usam RSASSA-PKCS1-v1_5 com SHA-256.

## O que lembrar

Três pontos merecem ficar claros:

O hash SHA-256 comprova a integridade no transporte. A assinatura RSA-SHA256 comprova a autenticidade da origem. Nenhum deles é suficiente sozinho; juntos, cobrem o modelo realista de ameaças a pacotes OTA.

Todo o modelo de confiança depende de manter a chave privada de assinatura sob controle. Restrinja o acesso, monitore o uso e planeje a rotação conforme o local em que a chave é guardada.

A assinatura ajuda o dispositivo a rejeitar bytes que não foram assinados por quem possui sua chave privada. Ela não indica se o código assinado é seguro ou funciona corretamente. Combine assinatura com reversão, monitoramento e distribuição gradual para detectar versões defeituosas.

## Próximos passos

- [Modelo de segurança](./security-model.md) — a arquitetura completa de segurança em três camadas.
- [Referência do SDK → Segurança → Pinagem de certificado](/reference/sdk/security/certificate-pinning) — acrescenta integridade na camada de transporte à integridade do pacote.
- [Girar chaves de assinatura sem quebrar pacotes ativos](/how-to/rotate-signing-keys) — os procedimentos de gerenciamento de chaves.

## Mantido por

A [equipe Native Update](/about) mantém o `native-update` e esta página.
