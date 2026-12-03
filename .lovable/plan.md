# Perguntas com IA no Resumo do mês

## Objetivo
Permitir que o proprietário faça perguntas em texto livre sobre o mês selecionado, com explicações de variações, desvios de orçamento e mudanças no patrimônio baseadas exclusivamente no resumo exibido.

## Implementação
- Criar um perfil determinístico do resumo no `MonthlySummaryService`, contendo somente os blocos já disponíveis na tela, sem novas consultas, fórmulas financeiras ou persistência.
- Adicionar uma função de servidor autenticada que confirme a propriedade do workspace, valide pergunta e histórico e use `openai/gpt-6.1-sol` pelo AI Gateway em streaming, consumido até o fim no servidor.
- Instruir o modelo a separar fatos de hipóteses, não inventar valores ou causas e declarar quando o resumo não permitir concluir.
- Criar hook e cartão de perguntas com respostas anteriores, acompanhamento de até seis interações, estados de envio/erro e limpeza ao trocar o mês; reutilizá-lo em Relatórios e Fechamentos pelo `MonthlySummaryReport`.
- Exibir que a IA recebe os valores e descrições já mostrados no resumo; nenhuma pergunta ou resposta será gravada.

## Verificação
- Testar o perfil enviado, inclusive mês, KPIs, patrimônio e ausência de dados fora do resumo.
- Rodar os testes relacionados e a suíte, verificar typecheck/build e testar o fluxo autenticado na tela.
- Atualizar `docs/22` e o roadmap; nenhuma migration é necessária.
