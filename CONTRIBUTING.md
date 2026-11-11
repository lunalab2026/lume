# Contribuindo

Obrigado por contribuir com o Agnostic Quality Harness.

## Princípios

- Preserve a neutralidade de linguagem, aplicação, runner, CI e provedor de IA.
- Mudanças no processo devem atualizar primeiro `skills/spec-driven-testing/SKILL.md`; adapte as integrações sem duplicar regras divergentes.
- Nunca adicione credenciais, dados pessoais ou alvos reais de teste.
- Não leia a implementação do sistema sob teste para inventar expectativas.
- Mantenha comandos de scaffolding idempotentes e não destrutivos.
- Não execute testes contra sistemas externos sem autorização explícita e configuração do responsável.

## Validar mudanças

```bash
npm test
npm run validate
```

Adicione testes focados para novos comportamentos da CLI. Testes devem usar diretórios temporários e não acessar a rede.

## Integrações

Uma integração de runner ou assistente deve ser opcional, documentada, desligada por padrão e substituível sem migrar os dados de `.specs/`. Adicione instruções específicas do provedor nos diretórios correspondentes e mantenha o processo canônico independente deles.
