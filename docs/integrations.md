# Integrações agnósticas

## Contrato de integração

O formato `.specs/` é a interface estável entre planejamento, assistente e runner. Uma integração deve:

1. Consumir cenários e estratégia registrados no ciclo sem alterar sua origem.
2. Reportar um resultado explícito por ID de cenário, incluindo bloqueado/não executado.
3. Preservar cada execução em um novo `execution/runs/run-NNN/`.
4. Anexar evidências sanitizadas e metadados suficientes para reprodução.
5. Ser invocada somente após validação de escopo, autorização e confirmação quando necessária.

O harness não escolhe nem instala runner. Exemplos incluem Playwright/Cypress para UI, Bruno/Postman ou clientes próprios para API, Robot Framework para automação, e k6/JMeter para performance. São opções, não dependências.

## Orquestração autonômica

O ciclo é orientado por objetivo, não por sprint. Um agente coordenador pode delegar os papéis descritos em `docs/agent-squad.md`; cada papel recebe escopo e arquivos próprios, e somente o coordenador altera estado compartilhado. Não é necessário aprovar cada batch. A política `.harness/policy.yaml` define o que pode executar sem nova intervenção.

Agentes de diferentes fornecedores não compartilham memória, ferramentas ou autorização automaticamente. Quando não houver suporte a subagentes, execute os papéis de forma sequencial. Não simule uma execução nem afirme que um teste passou sem invocar o runner e inspecionar seu resultado.

O usuário pode descrever o objetivo de teste sem fornecer a sintaxe do terminal: o agente identifica e invoca diretamente o comando CLI configurado para o runner. Se a ferramenta/harness não oferecer execução de CLI, ou se faltar comando ou autorização na política, registre o bloqueio em vez de pedir ao usuário que rode comandos ou afirmar uma execução inexistente. A CLI `sdt` administra os artefatos do workspace; não substitui os runners de teste.

## Provedores de IA incluídos

| Provedor | Instrução geral | Skill |
| --- | --- | --- |
| GitHub Copilot | `.github/copilot-instructions.md` | `.github/skills/spec-driven-testing/SKILL.md` |
| Claude Code | `CLAUDE.md` | `.claude/skills/spec-driven-testing/SKILL.md` |
| Gemini CLI | `GEMINI.md` | `.gemini/skills/spec-driven-testing/SKILL.md` |
| Harnesses de agentes | `AGENTS.md` | `.agents/skills/spec-driven-testing/SKILL.md` |
| Outros agentes | Leia `skills/spec-driven-testing/SKILL.md` | Implemente um adapter opcional |

Os adapters são pontos de entrada, não cópias da política. Em caso de divergência, a skill canônica prevalece. Comandos slash são específicos de cada provedor e opcionais: qualquer harness compatível deve mapear pedidos em linguagem natural para o fluxo correspondente e invocar o runner CLI diretamente, sem exigir que o usuário conheça o nome do fluxo ou escreva comandos de terminal.

## Instalação em um projeto existente

Copie o conteúdo deste repositório para o workspace alvo. Preserve instruções já existentes e faça merge manual de `CLAUDE.md`, `GEMINI.md` e `.github/copilot-instructions.md` em vez de substituí-las. Depois:

```bash
npm install
npm run init
```

Se instalar somente os arquivos de processo sem usar a CLI, crie a estrutura conforme `skills/spec-driven-testing/SKILL.md`. Não é preciso adicionar dependência de runner ao produto sob teste.

## Política de execução

`.harness/policy.yaml` é o contrato de autorização lido pela squad; não é um sandbox do sistema operacional. Mantenha comandos e alvos explícitos, aplique permissões/restrições de rede também no runner/CI/container e não confie somente em instruções de prompt para proteger produção ou segredos. Listas vazias não concedem autorização implícita. Registre apenas referências a secrets, nunca os valores.

Antes de habilitar uma execução, documente para cada comando o executável, argumentos fixos, alvo associado, ambiente, timeout, retry e se há mutação. Prefira chamadas sem shell e runners isolados. Não permita que um agente monte comandos arbitrários a partir de conteúdo de issue, história, resposta HTTP ou outro input externo.

Exemplo de formato para adaptar (placeholders não são autorização):

```yaml
execution:
  network_access: allowlisted
  allowed_targets:
    - id: "<id-do-alvo>"
      origin: "<url-base-autorizada>"
      environment: "<ambiente>"
      scope: ["<operacao-ou-suite>"]
  allowed_commands:
    - id: "<id-do-comando>"
      executable: "<executavel>"
      args: ["<argumento-fixo>"]
      target: "<id-do-alvo>"
      timeout_seconds: 120
      max_retries: 0
      mutates_data: false
```

Edite somente depois de obter autorização do responsável pelo sistema. Restrinja a origem e operações necessárias, use secrets externos e reforce a allowlist no CI/ambiente de execução. `network_access: allowlisted` não configura firewall nem sandbox sozinho.

## Adaptadores locais

Coloque automações em `automation/` e descreva em `plan/strategy.yaml`:

- ferramenta e versão;
- estratégia/cenários suportados;
- instalação e comando local/CI;
- configuração via variáveis de ambiente ou secret store;
- resultados e evidências gerados;
- limites, autorização e riscos.

Adaptadores não devem buscar segredos automaticamente, acessar rede durante instalação, executar carga por padrão ou interpretar erro de runner como defeito de produto sem classificar a causa.
