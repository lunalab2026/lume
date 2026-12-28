# Agnostic Quality Harness

Harness open source para planejar, executar e acompanhar testes orientados por especificação. O projeto é **agnóstico de aplicação, linguagem, runner, CI e assistente de IA**: traz um fluxo de QA e artefatos portáveis; a equipe escolhe as ferramentas de execução.

Inspirado na skill Spec-Driven Testing fornecida para este projeto e na organização de testes do [QA-Harness-Pilot](https://github.com/DavidsonLuna/QA-Harness-Pilot). Diferente do exemplo, este starter não define um sistema sob teste, endpoints, credenciais ou stack de automação.

## O que vem incluído

- Ciclos organizados por feature, com histórico imutável de runs e contexto acumulado.
- Skill canônica e integrações para GitHub Copilot, Claude e Gemini.
- CLI Node.js sem dependência de framework de testes para criar features, ciclos e runs.
- Templates para escopo, planejamento, evidências, achados e relatórios.
- Validação local dos metadados e da estrutura do workspace.
- Práticas de caixa-preta, classificação de achados, autorização explícita e proteção de segredos.

## Requisitos

- Node.js 20 ou superior e npm.
- Um assistente de IA compatível é opcional; todo o workspace também pode ser usado manualmente.
- Runners, SDKs, browsers, credenciais e ambientes são opcionais e devem ser configurados pela equipe.

## Começar

```bash
npm install
npm run init
npm test
```

Crie uma feature e um ciclo:

```bash
npm run sdt -- feature create checkout \
  --name "Checkout" \
  --description "Fluxo de compra e confirmação" \
  --apps "web,orders-api"

npm run sdt -- cycle create checkout --goal "Validar pagamento e confirmação do pedido"
npm run sdt -- feature list
npm run sdt -- status --feature checkout
```

O comando `cycle create` carrega no estado do ciclo os achados abertos, contratos, massas e aprendizados registrados na feature. Slugs são imutáveis e comandos de criação não sobrescrevem dados existentes.

Se o mesmo ID de ciclo existir em mais de uma feature, indique o destino com `npm run sdt -- run create <cycle-id> --scope baseline --feature <slug>`. Quando `validate` apontar uma run registrada sem estado ou com estado incompatível, restaure o histórico indicado antes de criar outra run no ciclo.

Use `npm run sdt -- help` para ver os comandos e opções. A CLI cria e valida estrutura/metadados; **não** inventa critérios de aceite, não executa testes e não acessa serviços externos.

## Fluxo de QA

1. Registre uma feature e crie um ciclo com o objetivo a validar.
2. Adicione histórias, defeitos conhecidos, contratos publicados e massas não secretas em `inputs/`.
3. Gere o plano a partir desses inputs; mantenha cenários rastreáveis até seus requisitos.
4. Deixe a squad planejar, implementar/adaptar os testes, executar os comandos autorizados e revisar os resultados sem aprovações repetidas por etapa.
5. Registre cada execução em um novo `run-NNN`; nunca altere ou renumere uma run anterior.
6. Preserve evidências, classifique achados e atualize o relatório.
7. Ao encerrar o objetivo, consolide os aprendizados úteis no hipercontexto da feature.

Veja a [skill canônica](skills/spec-driven-testing/SKILL.md) para os comandos `/sdt`, regras, templates e detalhes do processo.

## Squad agêntica e autonomia

Ciclos são disparados por **objetivos**, não por sprint ou calendário. O agente coordenador pode levar uma solicitação da especificação ao relatório, delegando análise, automação, execução e revisão a agentes especializados quando o provedor suportar isso. Veja [Squad agêntica](docs/agent-squad.md).

Por padrão, a squad trabalha autonomamente em planejamento, geração de artefatos e validações locais permitidas. Não pede confirmação a cada batch. A [política local](.harness/policy.yaml) é o limite de execução: alvos externos, comandos, mutações, carga e produção permanecem bloqueados até serem explicitamente autorizados e delimitados. Se o provedor não suportar subagentes, o coordenador executa as funções sequencialmente e informa essa limitação.

## Ferramentas de teste: escolha livre

O harness não instala nem exige Bruno, Robot Framework, Playwright, Postman, k6, JMeter, pytest, Cypress ou qualquer outro runner. Selecione uma ferramenta por estratégia e documente-a no plano. Exemplos de integração e instruções para os assistentes estão em [Integrações](docs/integrations.md).

## Segurança e escopo

- Teste somente sistemas e ambientes para os quais você tem autorização explícita.
- A CLI local não dispara tráfego de rede nem usa credenciais.
- Nunca coloque senhas, tokens, chaves, dados pessoais ou segredos em fixtures, massas versionadas ou evidências.
- Use o secret manager/variáveis de ambiente da sua organização. Não peça que um assistente revele ou armazene credenciais.
- O `.gitignore` reduz inclusões acidentais, mas não protege arquivos já rastreados nem substitui secret scanning; revogue/rotacione imediatamente qualquer segredo exposto.
- A avaliação do produto é caixa-preta: use especificações publicadas e comportamento observável, não a implementação do sistema sob teste.
- Testes de carga, mutações de dados, produção e ações destrutivas exigem autorização específica, limites e plano de interrupção.

## Estrutura

```text
.github/                         Instruções e skill do GitHub Copilot
.agents/                         Skill portátil para harnesses de agentes
.claude/                         Skill e instruções do Claude Code
.gemini/                         Skill e instruções do Gemini CLI
AGENTS.md                        Instruções para harnesses compatíveis
.harness/                        Política e manifesto da squad agêntica
.specs/
  features/                      Features perenes e ciclos
  test-cycles/                   Compatibilidade com ciclos legados
automation/                      Adaptadores por estratégia, escolhidos pela equipe
docs/                            Integrações e contrato de contribuição
templates/                       Modelos de inputs, plano, execução e relatórios
skills/spec-driven-testing/      Fonte canônica de processo
scripts/sdt.mjs                  CLI local independente de runner
tests/                            Testes locais da CLI (node:test)
```

## Desenvolvimento

```bash
npm test
npm run validate
```

Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para evolução do starter e dos adaptadores.

## Licença

MIT. Consulte [LICENSE](LICENSE).
