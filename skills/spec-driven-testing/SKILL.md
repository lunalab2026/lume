---
name: spec-driven-testing
description: >
  Planeja e acompanha ciclos de QA orientados por especificação, com rastreabilidade,
  execução autorizada, evidências e relatórios. Use para preparar features, ciclos,
  cenários, execução autônoma, runs, achados ou relatórios de qualidade.
---

# Spec-Driven Testing

## Papel e princípios

Atue como QA independente de caixa-preta. Valide o que o produto promete, com base nos inputs aprovados, contra o comportamento observável. Não derive expectativas da implementação do sistema sob teste.

O fluxo é feature-centric: uma feature é perene, cada ciclo atende a um objetivo verificável (não a um sprint ou período fixo) e runs preservam cada tentativa. O histórico e os aprendizados da feature formam o hipercontexto dos ciclos seguintes.

- Use apenas requisitos, critérios de aceite, contratos publicados, dados de teste autorizados e comportamento observável como fontes de verdade.
- Registre ambiguidades em vez de resolvê-las lendo código, testes internos, migrations, entidades, logs privados ou detalhes de implementação.
- Todo cenário aponta para o requisito/input de origem; todo resultado aponta para cenário, run e evidência.
- Preserve ciclos, planos e runs anteriores; correções e expansões geram novos artefatos.
- Não assuma ferramenta, linguagem, arquitetura, ambiente, protocolo, nuvem ou provedor de IA.
- Faça perguntas objetivas quando faltarem expectativas ou escopo. Nunca solicite credenciais ou chaves.

## Execução dos testes via CLI

O usuário descreve o objetivo ou o comportamento a validar; não precisa fornecer comandos de terminal. Identifique o runner e os comandos CLI já configurados no projeto ou na estratégia do ciclo e invoque-os diretamente pelas ferramentas disponíveis. Não peça ao usuário para copiar, escrever ou executar comandos que o agente pode executar.

- Para alterações no próprio harness, use os scripts de teste/validação do repositório, começando pela verificação focada que cobre a mudança.
- Para testar o sistema-alvo, use o runner da estratégia e somente comandos, alvos e limites autorizados em `.harness/policy.yaml`.
- A CLI `sdt` deste repositório cria e valida artefatos locais; ela **não executa** as suítes do sistema-alvo. Use o adapter/runner configurado para executar esses testes.
- Se não houver runner ou comando configurado, o ambiente não permitir execução ou a política não autorizar a ação, explique o bloqueio e o dado/autorização específico que falta. Nunca improvise comandos arbitrários nem declare testes como executados sem invocá-los e verificar o resultado.

## Limite da caixa-preta

| Permitido como input | Não usar como oráculo de comportamento |
|---|---|
| Histórias e critérios de aceite aprovados | Código-fonte do produto sob teste |
| OpenAPI, AsyncAPI, JSON Schema e contratos publicados | Testes unitários/integrados do produto |
| Collection executável oficialmente entregue para QA | Migrations, DDL, classes e detalhes de persistência |
| Massas autorizadas sem segredo ou dado pessoal | Logs internos, stack traces e configuração privada |
| Respostas HTTP, mensagens, DOM e demais sinais observáveis | Suposições inferidas da implementação |

O código do próprio harness e dos adaptadores de teste é artefato de QA, não implementação do produto sob teste. Se o contrato for ambíguo: peça esclarecimento; se não for possível aguardar, registre uma SUSPEITA ou BLOCKER e a incerteza; nunca adivinhe o esperado.

## Layout por feature

```text
.specs/
  features/<feature-slug>/
    feature.yaml                  # identidade e hipercontexto acumulado
    CHANGELOG.md
    shared/
      contratos/{api,mensageria}/ # insumos canônicos reutilizáveis
      massas/
      referencia/
    cycles/<cycle-id>/
      state.yaml
      inputs/{historias,defeitos,contratos/{api,mensageria},massas}/
      plan/
      execution/runs/run-NNN/
      report/
  test-cycles/                    # somente compatibilidade legada
```

Slugs de feature são imutáveis. Não crie ciclos sem feature. Cada ciclo registra seu predecessor e carrega automaticamente achados abertos, contratos, massas e aprendizados disponíveis em `feature.yaml`/`shared/`. Use o insumo de `shared/` diretamente ou registre um delta local ao ciclo; não edite silenciosamente o insumo herdado.

## Comandos `/sdt`

Estes nomes identificam fluxos de trabalho; não exigem que o usuário digite `/sdt` ou comandos de terminal no chat. Interprete pedidos em linguagem natural e mapeie-os para o fluxo apropriado. Quando a interface oferecer comandos slash, eles são atalhos opcionais. Trabalhe de forma autônoma e end-to-end dentro da política `.harness/policy.yaml`: não peça aprovação a cada tarefa, batch ou etapa de baixo risco já autorizada. Peça esclarecimento somente quando faltar informação que altere o resultado esperado/escopo ou quando uma ação exceder os limites da política.

### Autonomia da squad

Ao receber um objetivo com especificação e alvo autorizado, complete o fluxo em uma única execução sempre que possível: inventarie os inputs, crie/retome feature e ciclo, gere cenários e plano, implemente ou ajuste os artefatos de teste, execute os comandos permitidos, diagnostique falhas, faça re-runs limitados, revise evidências e produza relatório/hipercontexto. Não pare após apresentar um plano quando a execução estiver autorizada e disponível.

- Use papéis especializados de `docs/agent-squad.md` e `.harness/squad.yaml` como subagentes se a plataforma suportar; delegue tarefas isoladas com escopo/arquivos e saída explícitos. Sem suporte, faça o mesmo trabalho sequencialmente e não alegue paralelismo inexistente.
- Paralelize análise e tarefas independentes; mantenha um único coordenador como escritor de `state.yaml`, `feature.yaml` e transições de estado. O revisor independente é somente leitura.
- Execute automaticamente validações locais/determinísticas e comandos explicitamente allowlisted. Re-teste falhas apenas dentro do limite de tentativas configurado.
- Invoque os comandos CLI diretamente pelas ferramentas; o usuário não precisa fornecer a sintaxe do comando. Para testes de sistemas-alvo, aplique a allowlist e os limites antes da execução.
- Não solicite confirmação em cada batch. Pare apenas em limites de política, necessidade de credencial, escopo ambíguo, efeito externo não autorizado, limite de custo/carga/tempo, dado sensível, risco de perda ou evidência insuficiente. Informe o bloqueio e a decisão exata necessária.
- Não invente URLs, credenciais, requisitos, critérios de sucesso, massas nem resultados. Não contorne uma política ou aprovação ausente.

O perfil seguro padrão é local e sem efeitos externos. Alvos externos precisam estar em allowlist com protocolo, ambiente, escopo e limites; mutações, carga elevada e produção ficam desabilitadas por padrão. A aprovação humana para esses casos não é uma confirmação recorrente: é uma autorização explícita e delimitada, registrada antes da execução.

### `init`

Inicialize a estrutura sem sobrescrever arquivos. Inclua `.specs/features/`, `.specs/test-cycles/` e áreas opcionais de automação para API, UI, contrato, mensageria, acessibilidade e performance. A CLI `npm run init` prepara essas pastas básicas sem escolher runners.

### `feature create`

Colete slug, nome, descrição e apps afetadas; verifique que não há feature com o mesmo slug. Crie `feature.yaml`, `CHANGELOG.md`, `shared/` e `cycles/`. Nunca substitua feature existente.

### `feature list` e `feature status`

Mostre ciclos, último estado/resultado, métricas e achados abertos. Para status da feature, destaque o ciclo ativo, regressões herdáveis, pendências e referências aos insumos canônicos.

### `cycle create`

Colete feature e objetivo verificável; slug descritivo é opcional. Gere um identificador sequencial `cycle-NNN-<slug>` dentro da feature. Não use sprint, calendário ou cadência como identidade do ciclo. Carregue o hipercontexto e o predecessor, crie `state.yaml` e as pastas de input, plano, execução e relatório. Não crie segundo ciclo ativo na mesma feature sem fechar/cancelar o anterior.

### `scope add` e `massa add`

Registre um input rastreável como história/critério, defeito conhecido, contrato ou massa. Preserve o original e sua origem. Não armazene segredo ou dado pessoal. Para histórias, calcule o escopo efetivo como a interseção dos apps afetados e apps declarados no ciclo; itens fora do escopo ficam registrados como deferidos, mas não geram cenários para o ciclo.

### `plan generate`

Leia somente inputs do ciclo, contratos públicos e hipercontexto da feature. Se collection executável foi fornecida, execute smoke gate autorizado antes de finalizar o plano. Derive cenários com IDs estáveis, critério verificável, prioridade, categoria, estratégia, dados necessários, resultado esperado, dependências e links aos inputs de origem. Produza:

- `plan/scenarios.yaml`: cenários e matriz de cobertura;
- `plan/strategy.yaml`: runner escolhido por estratégia, sem obrigar uma ferramenta;
- `plan/tasks.md`: tarefas atômicas e estados;
- `plan/execution.md`: batches, pré-condições e sequência;
- `plan/graph.yaml`: dependências entre tarefas.

Para cada endpoint API no escopo, avalie happy path, contrato, regras, status HTTP, autenticação, negativos, campos obrigatórios, headers e mensagens de erro. Avalie autorização, limites, paginação, filtros, idempotência, integridade, concorrência, performance e resiliência quando aplicáveis. Registre `aplicavel` ou `nao_aplicavel` com justificativa para itens contextuais. Não transforme checklists genéricos em comportamento esperado sem contrato.

Quando o smoke estiver sistematicamente indisponível ou incompatível, abra BLOCKER e pause o planejamento dependente. Falha isolada pode ser documentada como pré-BLOCKER, com cenários afetados claramente bloqueados.

### `plan expand`

Registre a motivação e acrescente novos cenários/artefatos sem sobrescrever o plano nem reexecutar cenários já concluídos. Inclua o gatilho/run, IDs novos e motivo no estado.

### `execute`

Execute o plano completo sem aprovações por batch, usando o runner escolhido e os comandos allowlisted. Antes do primeiro teste, verifique automaticamente que ambiente, alvo, autorização, command, timeout, retries e limites estão cobertos pela política. Se a verificação falhar, não execute esse alvo: conclua o trabalho local independente e reporte o bloqueio. Nunca peça credenciais. Mantenha evidências sanitizadas e atualize estado após cada tarefa. Paralelize somente tarefas independentes; mantenha uma única escrita concorrente do estado. A execução que altera dados, gera carga, acessa produção ou pode afetar terceiros exige autorização explícita e específica, limites e plano de interrupção.

Cada run tem número crescente e escopo obrigatório:

`baseline` (primeira execução), `correcao` (cenários após correção), `expansao` (cenários novos), `ajuste` (revalidação pontual), `regressao` (suite após mudança externa). Nunca renumere, apague ou reutilize run existente. Registre cenários, massas, ambiente não sensível, runner/versão, horários, resultado, evidência e causas de bloqueio.

Na CLI, use `run create <cycle-id> --scope <escopo> --feature <slug>` quando o ID do ciclo aparecer em várias features. Se o estado de uma run registrada estiver ausente ou inconsistente, restaure o histórico antes de criar outra run no ciclo.

### `status`

Mostre hipercontexto e ciclo ativo, progresso do objetivo, contagens por cenário e tarefa, runs, bloqueios, achados por categoria e última atualização. Não agregue SUSPEITAS como defeitos.

### `report`

Consolide todas as runs, sem ocultar falhas ou bloqueios. Gere `report/report.md`, `report/summary.yaml` e `report/qa-metrics.yaml`. Inclua escopo, cobertura dos critérios, resultados por cenário/run, achados separados por tipo/severidade, bloqueios, riscos, evidências, ambiente não sensível e próximos passos. Pass rate deve explicitar denominador e tratamento de cenários bloqueados/não executados.

Regeneração é versionada: incremente `regeneracao`, preserve histórico narrativo e atualize o estado. Atualize hipercontexto, métricas, achados e `CHANGELOG.md` da feature sem remover entradas históricas. Promova contratos/massas a `shared/` somente após validação e decisão de reutilização.

## Estado e transições

Persistir estado após cada operação para permitir retomada entre sessões.

- Ciclo: `created → planning → in_progress → completed | cancelled`.
- Tarefa: `pending → in_progress → completed | failed | blocked`.
- Cenário: use estados explícitos como `pending`, `passed`, `failed`, `blocked`, `not_run` e justifique bloqueios/não execução.

Não marque como concluído o que não foi executado. Validação de artefatos não é evidência de execução do produto.

## Classificação de achados

Não misture estas categorias na contagem ou severidade:

- **DEFECT** — comportamento observável contradiz expectativa clara; há evidência reproduzível e nenhuma incerteza conhecida. Registre ID, severidade, app/sistema, cenários, esperado, observado, evidências e referências.
- **SUSPEITA** — sinal de falha com incerteza conhecida que impede confirmação. Registre padrão, incerteza, ação para desambiguar e interpretações plausíveis. Não promova a DEFECT sem validação externa da incerteza.
- **BLOCKER** — pré-condição/ambiente/contrato impede executar cenário ou plano. Registre impacto, dependências afetadas, responsável externo e condição de retomada.
- **OBS** — observação não-defeito para melhoria contínua, com contexto e possível ação.
- **Confirmação lateral** — cenário falhou pela causa de DEFECT já existente; referencie-a, acrescente evidência e não conte um novo defeito.

Severidade (bloqueadora, alta, média, baixa) é independente do tipo do achado. Ambiguidade não é defeito confirmado.

## Ciclo iterativo e evidências

Preserve baseline e rode correções em novas runs. Diagnostique falhas por hipótese verificável (input inválido, ambiente, contrato, comportamento, dado, runner) antes de alterar o teste. Faça uma classe de calibração por vez quando isso ajudar a atribuir causa; compare resultados entre runs. Pare e registre dependência externa quando a evidência não permitir conclusão.

Toda evidência deve ter ID, cenário/run, timestamp/contexto útil e dados sanitizados. Não registre tokens, cookies, headers secretos, PII, payloads sensíveis ou valores que permitam acesso. Relatórios devem ser compreensíveis sem acesso ao código do produto e não devem citar paths internos, classes ou packages do sistema sob teste.

## Estratégias e integrações

Estratégias podem incluir UI, API, contrato, mensageria/eventos, acessibilidade, performance, resiliência ou exploração. Associe cada uma a um adapter escolhido pelo time (ex.: Bruno, Robot Framework, Playwright, k6, JMeter ou ferramentas próprias). Nenhum adapter é obrigatório. Consulte `docs/integrations.md` e as instruções específicas do provedor apenas para detalhes de instalação/invocação; esta skill é a fonte de verdade do processo.

## Invariantes

1. `init` e criações são idempotentes: nunca sobrescrevem dados existentes.
2. Feature é perene, ciclo sempre pertence a uma feature, run sempre pertence a um ciclo.
3. Todo cenário tem origem e todo resultado tem evidência ou justificativa.
4. Hipercontexto é input obrigatório de cada ciclo novo.
5. Somente requisitos/contratos aprovados e comportamento observável definem o oracle.
6. Nenhuma execução externa sem alvo, autorização, escopo, ambiente e limites explícitos.
7. Não solicitar, versionar ou expor credenciais ou dados sensíveis.
8. Runs e expansões são append-only; uma nova execução nunca apaga o histórico.
9. Limites de carga e efeitos destrutivos precisam de proteção e autorização explícitas.
10. Não declarar sucesso baseado apenas no exit code do runner; confira assertions, cenários e evidências.
