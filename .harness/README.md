# Integração neutra de harness

Este diretório contém a política de execução e o manifesto de papéis da squad, independentes de provedor. A fonte canônica de processo está em `../skills/spec-driven-testing/SKILL.md`; os dados de QA ficam em `../.specs/`.

Configure explicitamente comandos e alvos antes de permitir execução externa. Listas vazias significam que nada externo foi autorizado. Uma integração pode adicionar configuração local, mas não deve tornar dados de feature/ciclo dependentes de um provedor. Veja `../docs/integrations.md` e `../docs/agent-squad.md`.

Este arquivo orienta a squad, não substitui controles de acesso, isolamento de rede ou sandbox de execução do provedor/CI.
