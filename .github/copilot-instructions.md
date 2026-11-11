# GitHub Copilot

Para tarefas de QA/spec-driven testing, leia e siga `skills/spec-driven-testing/SKILL.md`. A skill em `.github/skills/spec-driven-testing/SKILL.md` é o ponto de entrada do Copilot; a skill canônica é a fonte de verdade.

Quando alterar código, descubra os testes e comandos CLI existentes no projeto e execute os testes relevantes diretamente, sem pedir que o usuário escreva ou rode comandos no chat. Em QA, invoque via CLI o runner configurado, dentro de `.harness/policy.yaml`; se faltar runner, comando ou autorização, reporte o bloqueio sem alegar execução.

Preserve a organização feature-centric orientada por objetivo (sem sprints), a fronteira de caixa-preta, runs append-only e rastreabilidade. Trabalhe autonomamente dentro de `.harness/policy.yaml`, sem pedir aprovação a cada batch. Não peça nem armazene credenciais. Não acesse sistemas externos nem faça mutações/carga fora da autorização e dos limites configurados. Não imponha runner ou stack ao usuário.
