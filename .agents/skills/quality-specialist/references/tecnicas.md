# Seleção de técnicas por risco

Combine as técnicas que capturam falhas distintas. Para requisitos especializados, use as normas, SLOs e contratos aplicáveis ao projeto como fonte dos limites.

| Necessidade | Verificação de maior sinal | Armadilha que muda a decisão |
| --- | --- | --- |
| Regra de negócio, cálculo, parser | Unitário com limites, tabela de decisões ou teste baseado em propriedades com exemplos reduzidos | Bater a própria implementação com uma cópia da fórmula. Use invariantes ou resultados independentes |
| Integração com banco, fila ou serviço | Dependência descartável representativa, contrato do consumidor e verificação real do provedor | Mock aceita algo que o provedor rejeita. Exercite timeout, duplicidade, ordem e commit parcial quando relevantes |
| API pública, SDK ou protocolo | Contrato, compatibilidade de schemas e cliente anterior em ambiente representativo | Validade do schema cobre pouco se paginação, status, semântica ou evolução quebram consumidores |
| Funcional, regressão e E2E | Jornada mínima com identidade, autorização funcional, resultado final e persistência visível | Tela com mensagem de sucesso apesar do efeito ausente. Verifique estado e efeito verificado por outra fronteira |
| Interface web, mobile, desktop | Matriz de plataformas guiada por usuários, estados, dispositivos e interações | Viewport emulado cobre layout. Sensores, permissões e ciclo de vida pedem dispositivo ou emulador apropriado |
| Visual, acessibilidade e localização | Captura estável, teclado e foco, análise automática e checagem assistiva nas jornadas críticas | Passe automatizado não encerra conformidade. Exercite zoom, leitura, ordenação, RTL e formatação quando aplicáveis |
| Performance, escala e custo | Perfil de trabalho representativo, baseline comparável, percentis, volume, erros e saturação | Média e execução curta ocultam cauda e vazamentos. Separe aquecimento e defina rampas e interrupção autorizadas |
| Concorrência e resiliência | Ordem controlada, tempo virtual quando útil, falhas de dependência simuladas e invariantes após recuperação | Um teste verde com sleeps pode ignorar a disputa. Verifique deduplicação, diferentes ordens e efeitos parciais |
| Dados, ETL e analytics | Reconciliação com fonte, distribuição, partições, atraso, duplicidade e invariantes de domínio | Contagem igual pode ocultar troca de chaves. Compare propriedades por segmento e teste reprocessamento |
| Migração, atualização, backup e restauração | Cópia sintética representativa, versão anterior, ensaio de restauração e verificação pós-mudança | Backup ou rollback disponível pode ser inutilizável. Valide retomada, integridade e perda dentro da janela aceitável |
| Privacidade e controles defensivos | Inspeção de configuração, revisão estática, fixtures sintéticas e verificação de limites de acesso esperados | Logs, filas e exportações podem expor campos removidos da UI. Use identidades e dados de teste no ambiente autorizado |
| Efetividade e manutenção da suíte | Propriedades, mutação em escopo e análise por risco das sobreviventes, quarentena rastreada se necessária | Cobertura de linhas mede execução. Asserções fracas e mutantes equivalentes precisam de investigação |
| Exploração, aceite e usabilidade | Sessão com objetivo, público, dados e limite de tempo, seguida de achados reproduzíveis | Uma impressão sem passos ou efeito observado não sustenta correção. Separe heurística, fato e expectativa |
| Alvo especializado ou sistema físico | Contrato operacional, simulador calibrado e camada real autorizada quando indispensável | Simulação não demonstra desempenho fora da fidelidade que mediu. Cite a lacuna e quem pode validá-la |

Em desempenho ou dados estatísticos, informe o desenho da amostra e as condições que afetam a repetibilidade. Para dúvidas de segurança, restrinja a atuação a engenharia defensiva e validação de controles autorizados, respeitando os limites do ambiente.
