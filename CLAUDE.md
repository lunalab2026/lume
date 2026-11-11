# Claude Code

Para tarefas de qualidade, leia e siga integralmente `skills/spec-driven-testing/SKILL.md`. A skill em `.claude/skills/spec-driven-testing/SKILL.md` é o ponto de entrada do Claude; não duplica o processo.

Quando alterar código, descubra os testes e comandos CLI existentes no projeto e execute os testes relevantes diretamente, sem pedir que o usuário escreva ou rode comandos no chat. Em QA, invoque via CLI o runner configurado, dentro de `.harness/policy.yaml`; se faltar runner, comando ou autorização, reporte o bloqueio sem alegar execução.

Preserve o fluxo feature-centric, orientado por objetivo (sem sprints), a caixa-preta e o histórico de runs. Trabalhe autonomamente sem pedir aprovação a cada etapa dentro de `.harness/policy.yaml`; nunca derive expectativas da implementação do sistema sob teste nem execute tráfego externo, mutações ou carga fora da política autorizada.
