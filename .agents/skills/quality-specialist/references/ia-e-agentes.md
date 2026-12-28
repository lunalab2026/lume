# Avaliação de aplicações com IA e agentes

## Quatro observações que se complementam

- **Resultado do usuário.** Verifique conclusão da tarefa, correção, utilidade, abstenção e sustentação por fatos autorizados. Para RAG, meça recuperação e resposta separadamente. Inclua fonte ausente, conflitante ou desatualizada conforme a operação.
- **Chamadas e efeitos.** Confira esquema dos argumentos, os recursos selecionados, aprovação, registros de ferramentas e estado por uma observação independente. Use um simulador para operações externas. Uma resposta correta pode esconder um efeito errado, duplicado ou não autorizado. Uma trajetória alternativa pode ser válida se preserva os mesmos efeitos e restrições.
- **Orquestração.** Teste cancelamento, interrupção e retomada, timeout de ferramenta, resultado parcial, limites de custo e delegação. Em sistemas multiagente, verifique concorrência sobre o mesmo recurso, propagação de estado e a autoridade do agente que confirma a operação. Use uma fixture inerte de entrada externa para validar separação entre dados e instruções.
- **Operação.** Separe determinismo por replay, integração real em sandbox e avaliação online quando autorizada. Replay prova o comportamento do código sob os registros disponíveis. Exercite com provedores reais quando variabilidade, disponibilidade ou interpretação do modelo forem essenciais.

## Protocolo comparável

1. Fixe versões do conjunto, rubrica, avaliador, app, modelo, prompt, índice, ferramentas, limites e ambiente. Use grupos por criticidade e por recurso afetado. Separe casos de calibração, regressões conhecidas e conjunto de avaliação reservado para evitar otimização sobre as respostas esperadas.
2. Prefira asserções determinísticas para invariantes, JSON, chamadas e efeitos. Use rubrica humana para critérios subjetivos. Se usar um juiz por modelo, calibre contra amostra humana, cegue identidade de baseline/candidata, alterne posição quando comparar pares e registre desacordo e versão.
3. Para desempenho estocástico, compare baseline e candidata nos mesmos casos e protocolo. Declare número de casos, repetições, critério de amostragem, tolerância e regra de incerteza antes do teste. Calcule incerteza respeitando a unidade amostral, pois tentativas repetidas do mesmo caso são correlacionadas. Amostra insuficiente fica inconclusiva. Invariantes críticas de efeito indevido são verificadas por caso.
4. Mostre contagens e deltas por grupo, as piores regressões, custo e latência quando relevantes, e exemplos com links para evidências autorizadas. Atualize a suíte com casos de incidentes sanitizados. Preserve origem e uma referência revisada ao oráculo. Use traces como material observado e evite persistir prompts ou dados brutos sensíveis.
