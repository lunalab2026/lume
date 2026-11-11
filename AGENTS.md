# Instruções para harnesses e agentes

Para qualquer tarefa de QA, leia e siga `skills/spec-driven-testing/SKILL.md`; ela é a fonte canônica do processo. O manifesto da squad está em `.harness/squad.yaml`, e seus limites de execução em `.harness/policy.yaml`.

Antes de iniciar uma tarefa, consulte `MEMORIA.md` para recuperar o contexto de continuidade. Ao concluir uma etapa relevante ou pausar o trabalho, atualize esse arquivo com o estado real, decisões, validações e próximos passos. Não registre segredos nem dados sensíveis.

Quando alterar código, identifique os testes e comandos CLI existentes no projeto e execute os testes relevantes diretamente pelas ferramentas disponíveis; não peça ao usuário para escrever, copiar ou rodar comandos no chat. Em ciclos de QA, invoque o runner CLI configurado na estratégia, respeitando a allowlist e a política de execução. Se o runner, o comando ou a autorização necessários não estiverem disponíveis, registre o bloqueio e não afirme que os testes foram executados.

Trabalhe por objetivos, sem sprints ou aprovações repetidas por batch. Delegue papéis especializados quando o harness suportar subagentes; caso contrário, siga sequencialmente sem alegar delegação. Mantenha um único escritor do estado compartilhado.

Respeite a caixa-preta, não solicite nem registre credenciais, preserve ciclos/runs anteriores e só execute comandos/alvos autorizados. A política do harness complementa, mas não substitui, controles de acesso e sandbox da plataforma.
