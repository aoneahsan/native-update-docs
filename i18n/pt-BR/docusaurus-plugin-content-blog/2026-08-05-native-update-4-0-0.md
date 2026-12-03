---
slug: native-update-4-0-0
title: Native Update 4.0.0
description: "Notas da versão Native Update 4.0.0: entrega delta real, requisitos de Capacitor 8 e das ferramentas, assinaturas RSA-SHA256 e configuração bloqueada."
tags: [release]
date: 2026-08-05
mdx:
  format: md
---

Native Update 4.0.0 foi publicado no npm em 5 de agosto de 2026. Consulte o histórico completo no [changelog](/changelog).

<!-- truncate -->

## [4.0.0] - 2026-08-05

### Adições

- **Entrega delta real.** O backend principal gera patches determinísticos `NUDELTA/1` de cópia e dados literais a partir das três últimas versões ativas compatíveis. Ele só armazena patches menores que 85% do arquivo completo de destino e os oferece na resposta de consulta existente. Web, Android e iOS verificam checksum do patch, checksum da origem, limites das operações, tamanho do destino e checksum final; qualquer falha leva ao pacote completo assinado.
- As verificações por GitHub Actions então ativas cobriam plugin, site, backend Laravel, Android, iOS, CLI, exemplos, dependências, inspeção do pacote publicado e ausência de source maps.
- Testes TypeScript específicos para delta e testes Laravel de reconstrução e download assinado; a suíte do backend passou a ter 426 testes aprovados, com 1.253 verificações, além de 83 testes do plugin Android.

### Alterações

- Passou a exigir Capacitor 8, Node.js 24.16 ou superior, Java 21, Android API 26 ou superior, SDK de compilação e destino Android 36, Gradle 8.14.5 e dependências compatíveis atualizadas em todas as partes do monorepositório.
- O protocolo e todos os verificadores foram padronizados em `RSA-SHA256` (RSASSA-PKCS1-v1_5 com SHA-256), em conformidade com o assinador do backend. Foram removidas afirmações incorretas de suporte alternativo a RSA-PSS e ECDSA.
- A configuração tornou-se imutável após a inicialização. `setUpdateUrl()` continuou como operação obsoleta sem efeito; para mudar opções bloqueadas, é preciso chamar `reset()` e depois `initialize()` ou `configure()` novamente.
- A configuração sensível no Android passou a usar uma chave AES-256-GCM não exportável do Android Keystore no lugar de EncryptedSharedPreferences, que foi descontinuado. As entradas do Keychain no iOS passaram a ficar restritas ao dispositivo.
- Rotas que revelam segredos recuperáveis de chaves API e tokens de acesso passaram a aceitar apenas POST, com limite de chamadas, auditoria e cabeçalhos `no-store`. A substituição do keystore passou a validar a estrutura do ZIP e enviar o novo objeto privado antes de remover o anterior.

### Correções

- Foram corrigidos formatos divergentes de argumentos e respostas das pontes nativas, métodos ausentes na ponte iOS, inicializações resolvidas duas vezes, instâncias de auxiliares de segundo plano que não funcionavam, respostas simuladas dos workers, acompanhamento do cancelamento de download, exclusão de ZIPs assinados na abertura e verificações inconsistentes de HTTPS, host e caminho.
- Mudanças de plano de assinatura PayPal passaram a usar a operação de revisão suportada pelo fornecedor.
- Os exemplos publicados e trechos do site passaram a usar o nome real do pacote, o formato de configuração da versão 4, campos do manifesto assinado, o auxiliar de download com suporte a delta e APIs do Capacitor 8.

### Implantação do backend necessária

- Aplicar `2026_08_05_000001_create_delta_patches_table.php`, reconstruir os caches do Laravel, reiniciar PHP-FPM quando necessário por causa do OPcache e verificar que `/api/version` retorna `2026.08.05.1`.
