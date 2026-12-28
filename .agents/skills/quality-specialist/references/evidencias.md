# Registro e gates de qualidade

Em um PR pequeno, use a saída do runner e uma síntese curta. Em avaliação de release, congele a decisão esperada antes de rodar e mantenha uma cadeia que outro engenheiro possa conferir.

| Elo | O que registrar |
| --- | --- |
| Risco | Consequência observável, criticidade e origem do requisito |
| Checagem | ID estável, cenário, oráculo, camada, ambiente necessário e evidência esperada |
| Execução | Versão candidata, versões das dependências e do runner, parâmetros permitidos, tentativa, horário e status |
| Evidência | Artefato sanitizado e localização verificável, contexto para reprodução e limitações |
| Decisão | Checks obrigatórios atendidos, falhas, ausência, instabilidade, riscos residuais e responsável por exceções |

Para regressões críticas, o check passa quando a asserção observa o efeito exigido para a candidata examinada. Erro de infraestrutura, suite vazia e teste pulado mantêm a obrigação aberta. Falha seguida de passe exige triagem e preservação de ambas as tentativas. Quarentena tem motivo, responsável, prazo e mitigação quando o check protege um risco crítico.

Para reduzir tempo de CI, documente por que cada check foi selecionado com base em mudança, dependência e risco. Mantenha checks incontornáveis para invariantes críticas. Use a suíte completa como fallback quando o mapa de impacto estiver ausente ou houver alterações em infraestrutura compartilhada. Compare com execuções amplas para estimar regressões que a seleção teria perdido.

Use um gate existente no repositório quando adequado. Com Lume Verifica disponível, congele um plano de checks obrigatórios e alimente o gate com manifests produzidos pelos runners para a candidata. Execute-o com todas as tentativas relevantes do escopo. Para evals estatísticas, produza um resultado por check somente após aplicar o protocolo e o limiar definidos ao conjunto completo, vinculando métricas, amostra e configuração.
