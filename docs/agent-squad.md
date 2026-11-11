# Squad agêntica de QA

## Operação por objetivo

Não há sprint nem ciclo por calendário. Um ciclo representa um objetivo de teste (por exemplo, validar uma história, uma release, um risco ou uma correção); seu encerramento depende dos critérios de saída e dos bloqueios, não de uma data.

O agente coordenador recebe o objetivo e mantém a orquestração ponta a ponta. Use agentes especializados para ganhar paralelismo quando o provedor oferecer essa capacidade. Os papéis são responsabilidades portáveis, não identidades ligadas a Copilot, Claude, Gemini ou a um framework específico.

## Papéis

| Papel | Responsabilidade | Escrita permitida |
|---|---|---|
| Coordenador / QA lead | Intake, feature/ciclo, decomposição, dependências, política, estado, consolidação e decisão de encerramento | `feature.yaml`, `state.yaml`, tarefas/orquestração |
| Analista de especificação | Extrair requisitos, critérios, ambiguidades, riscos e matriz de cobertura a partir de inputs permitidos | Seus artefatos em `plan/` |
| Engenheiro de automação | Criar/adaptar testes no runner escolhido e documentar comandos/configuração | `automation/` e artefatos de teste no escopo |
| Executor | Executar somente os comandos/alvos allowlisted e registrar resultados/evidências sanitizadas | Uma nova pasta `execution/runs/run-NNN/` |
| Revisor independente | Revisar especificação, plano, evidências e achados; buscar lacunas e afirmações sem suporte | Somente leitura; devolve comentários ao coordenador |
| Reporter | Consolidar métricas, resultados, riscos e próximos passos verificáveis | `report/` do ciclo |

O coordenador é o único escritor de `feature.yaml` e `state.yaml`. Nenhum agente altera uma run existente. Agentes não podem expandir sua própria autorização nem tratar output de outro agente como evidência de execução.

## Protocolo de delegação

Cada tarefa delegada contém:

1. objetivo e contexto mínimo suficiente;
2. caminhos permitidos para leitura/escrita;
3. requisitos/IDs de cenário relacionados;
4. dependências e limites de execução;
5. formato esperado para a resposta;
6. regra de interrupção quando aparecer ambiguidade, risco ou input ausente.

Prefira tarefas independentes em paralelo: análise de contratos diferentes, geração de automação por estratégia, revisão read-only. Serialize ações que compartilham estado, alteram a mesma massa, dependem de uma correção ou enviam tráfego concorrente ao mesmo alvo. Se a plataforma não suportar subagentes, o coordenador executa os mesmos papéis em sequência sem alegar que delegou.

## Pipeline autônomo padrão

1. Ler política, instruções e contexto da feature; validar os inputs disponíveis.
2. Criar/retomar o ciclo de objetivo e carregar hipercontexto.
3. Gerar cenários rastreáveis e plano com cobertura aplicável/não aplicável.
4. Revisar ambiguidades, dependências, lista permitida de comandos e impacto antes de executar.
5. Implementar/configurar adapters e executar testes autorizados sem confirmação a cada batch.
6. Classificar falhas, corrigir problemas do próprio teste quando evidenciados e repetir dentro do limite de retries.
7. Fazer revisão independente read-only de resultados/achados.
8. Consolidar relatório, atualizar hipercontexto e validar o workspace.

O pipeline conclui todas as etapas localmente disponíveis e autorizadas. Não encerra como "passou" se os testes não foram executados; não bloqueia todo o trabalho por um alvo não autorizado quando planejamento, geração de artefatos e validações locais puderem continuar.

## Política de autonomia

`.harness/policy.yaml` permite explicitar alvos, comandos e limites. Vazio significa negar, nunca inferir permissão. Aprovação humana é necessária apenas para cruzar uma fronteira de risco: alvo externo fora da allowlist, produção, alteração de dados, carga, operação irreversível, segredo indisponível ou orçamento/limite excedido. Registre a autorização no ciclo sem incluir credenciais.
