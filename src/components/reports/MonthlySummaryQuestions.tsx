import { useState } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useMonthlySummaryQuestion } from "@/hooks/useMonthlySummaryQuestion";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useAuth } from "@/hooks/useAuth";
import type { MonthlySummary } from "@/services/MonthlySummaryService";

interface Exchange {
  q: string;
  a: string;
  error?: string;
}

const SUGGESTIONS = [
  "Por que minhas despesas mudaram?",
  "O que explica a mudança no patrimônio?",
  "Quais foram os maiores desvios do orçamento?",
];

export function MonthlySummaryQuestions({ summary }: { summary: MonthlySummary }) {
  const { data: workspace } = useWorkspace();
  const { user } = useAuth();
  const ask = useMonthlySummaryQuestion();
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const workspaceId = workspace?.id;
  const isOwner = !!workspaceId && workspace?.owner_id === user?.id;
  if (workspace && user && !isOwner) return null;

  const submit = async () => {
    const q = question.trim();
    if (!workspaceId || q.length < 3 || ask.isPending) return;
    try {
      const result = await ask.mutateAsync({
        workspaceId,
        summary,
        question: q,
        history: exchanges
          .filter((x) => !x.error)
          .map(({ q: previousQ, a }) => ({ q: previousQ, a })),
      });
      if (result.answer || result.error) {
        setExchanges((current) => [
          ...current,
          {
            q,
            a: result.answer ?? "Não foi possível obter uma resposta.",
            ...(result.error ? { error: result.error } : {}),
          },
        ]);
      }
      if (result.answer && !result.error) setQuestion("");
    } catch {
      setExchanges((current) => [
        ...current,
        {
          q,
          a: "Não foi possível enviar a pergunta. Verifique sua sessão e tente novamente.",
          error: "Falha na consulta.",
        },
      ]);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4" aria-hidden="true" /> Pergunte sobre este resumo
        </CardTitle>
        <CardDescription>
          Tire dúvidas sobre {summary.monthKey}: variações, desvios e mudanças no patrimônio.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="sm"
              disabled={ask.isPending}
              onClick={() => setQuestion(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>

        {exchanges.length > 0 && (
          <div className="space-y-3" aria-live="polite">
            {exchanges.map((exchange, index) => (
              <div key={`${index}-${exchange.q}`} className="rounded-md border p-3 text-sm">
                <p className="font-medium">Você: {exchange.q}</p>
                <p className="mt-2 whitespace-pre-wrap">{exchange.a}</p>
                {exchange.error && <p className="mt-2 text-destructive">{exchange.error}</p>}
              </div>
            ))}
          </div>
        )}

        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Textarea
            aria-label="Pergunta sobre o resumo financeiro"
            value={question}
            maxLength={500}
            rows={3}
            disabled={ask.isPending || !isOwner}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ex.: por que meu resultado ficou abaixo da média dos últimos seis meses?"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              A IA recebe somente os valores e descrições deste resumo. Perguntas e respostas não
              são salvas.
            </p>
            <Button
              type="submit"
              disabled={!isOwner || ask.isPending || question.trim().length < 3}
            >
              {ask.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {ask.isPending ? "Respondendo…" : "Perguntar"}
            </Button>
          </div>
        </form>
        <p className="text-xs text-muted-foreground">
          A explicação pode indicar hipóteses, mas não comprova causas que não estejam no resumo.
        </p>
      </CardContent>
    </Card>
  );
}
