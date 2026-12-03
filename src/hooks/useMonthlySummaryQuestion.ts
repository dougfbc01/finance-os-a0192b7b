// Orquestra a pergunta; o recorte enviado é definido pelo MonthlySummaryService.
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { askMonthlySummaryQuestionFn } from "@/lib/monthlySummary.functions";
import { MonthlySummaryService, type MonthlySummary } from "@/services/MonthlySummaryService";

interface AskArgs {
  workspaceId: string;
  summary: MonthlySummary;
  question: string;
  history: { q: string; a: string }[];
}

export function useMonthlySummaryQuestion() {
  const ask = useServerFn(askMonthlySummaryQuestionFn);
  return useMutation({
    mutationFn: (args: AskArgs) =>
      ask({
        data: {
          workspaceId: args.workspaceId,
          profile: MonthlySummaryService.aiProfile(args.summary),
          question: args.question,
          history: args.history.slice(-6),
        },
      }),
  });
}
