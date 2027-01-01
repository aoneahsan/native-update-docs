---
title: Entrada em duas etapas
description: Ative a entrada em duas etapas na sua conta Native Update, guarde dez códigos de recuperação e, se quiser, lembre um navegador por trinta dias. Conheça as ações que ainda pedem um código no painel e no Nova.
topics: [desenvolvedores, segurança, entrada em duas etapas, 2fa]
keywords: [native-update entrada em duas etapas, native-update 2fa, aplicativo autenticador native update, códigos de recuperação, lembrar navegador]
last_update:
  date: 2027-01-01
  author: Equipe Native Update
---

# Entrada em duas etapas

**A entrada em duas etapas pede um código de seis dígitos de um aplicativo no seu telefone após o acesso com Google.** Mesmo que alguém entre na sua conta Google, não poderá publicar uma versão, mudar um lançamento gradual ou ler uma chave. Toda conta pode ativar esse recurso, em qualquer plano, em **Configurações → Segurança** no painel.

## Como ativar {#turn-on}

1. Abra **Configurações → Segurança** e escolha **Ativar entrada em duas etapas**. Você precisa ter entrado nos últimos dez minutos.
2. Leia o QR code com Google Authenticator, 1Password, Aegis, Authy ou outro aplicativo que gere códigos temporários de seis dígitos. Não consegue ler o código? Digite a chave; o nome da conta será Native Update.
3. Digite o código mostrado agora pelo aplicativo para confirmar que funciona.
4. Guarde os dez códigos de recuperação e marque que os salvou. Eles não aparecem novamente.

No próximo acesso, depois do Google você verá **Entrada em duas etapas** para informar o código do aplicativo.

## Códigos de recuperação {#recovery-codes}

Você recebe dez códigos no formato `k7m2p-x9qr4`. Cada um funciona uma vez. Se perder ou redefinir o telefone, um deles permite entrar no lugar do código do aplicativo; enviamos por e-mail a quantidade restante. **Configurações → Segurança** mostra essa contagem. Gere novos códigos enquanto ainda tem o telefone: isso exige um código do aplicativo e invalida imediatamente os anteriores.

Um código de recuperação autoriza somente aquele acesso. Ele abre o painel e a opção **Mudar para um novo telefone**, mas não revela segredos: exibir um token, uma chave de aplicativo ou o segredo de assinatura de um webhook ainda exige um código do autenticador. Por isso, se perder o telefone, configure o novo primeiro.

## Lembrar este navegador {#remember}

Ao digitar um código, você pode marcar **Lembrar este navegador por 30 dias**. A opção começa desmarcada. Depois disso, esse navegador dispensa o código apenas para a sua conta até os trinta dias terminarem; o prazo não se renova no meio. Em **Configurações → Segurança → Navegadores lembrados**, use **Esquecer** para um navegador ou **Esquecer todos os navegadores**.

Um navegador lembrado não substitui um código. Ações que exibem segredos ainda pedem um.

## Ações que sempre pedem um código {#always}

Com a entrada em duas etapas ativa, estas ações exigem acesso feito nos últimos dez minutos **e** um código do autenticador informado nesse acesso:

- criar, exibir novamente ou renovar um token de acesso ([tokens de acesso](/developers/access-tokens#ten-minute-rule));
- exibir novamente uma chave `nu_app_`;
- adicionar um endereço de webhook ou exibir ou renovar seu segredo de assinatura ([webhooks](/developers/webhooks));
- gerar novos códigos de recuperação e desativar a entrada em duas etapas.

Para mudar para outro telefone, vale um código do autenticador ou de recuperação usado nesse acesso. Cinco códigos incorretos suspendem novas tentativas por 15 minutos.

## Administradores da plataforma {#admins}

Administradores da plataforma sempre usam a entrada em duas etapas e não podem desativá-la. No painel, a área administrativa abre com um código do autenticador, e administradores também podem [lembrar um navegador por 30 dias](#remember). Um código de recuperação abre a conta, mas não a área administrativa.

O painel Nova também pede. Depois do Google, solicita um código do autenticador ou de recuperação e oferece a mesma opção desmarcada **Lembrar este navegador por 30 dias**. Exibir um segredo ou redefinir a entrada em duas etapas de outra pessoa ainda pede um código. Um administrador que ainda não configurou o recurso deve ativá-lo primeiro no painel.

## Sessões e acessos {#sessions}

**Configurações → Segurança** lista suas sessões atuais, com **Sair de todos os outros lugares**, e os últimos dez acessos com o método usado na segunda etapa. Encerrar outras sessões não altera tokens de acesso, conexões de IA nem webhooks; revogue cada um na página correspondente.

Desativar a entrada em duas etapas remove os códigos de recuperação e os navegadores lembrados. Depois disso, exibir novamente uma chave exige apenas um acesso recente.
