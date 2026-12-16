import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { filterRuleList, type RuleListFilters } from "@/components/rules/ruleFilters";
import { MOVEMENT_TYPE_OPTIONS } from "@/constants/enums";
import { RuleFormDialog } from "@/components/rules/RuleFormDialog";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useCategories, useSubcategories } from "@/hooks/useCategories";
import {
  useClassificationRules,
  useDeleteClassificationRule,
  useUpdateClassificationRule,
} from "@/hooks/useClassificationRules";
import { useRuleIntegrity } from "@/hooks/useRuleIntegrity";
import type { ClassificationRule } from "@/models";

type RuleStatusFilter = "all" | "conflict" | "duplicate" | "broad" | "overlap" | "unused";

interface Search extends RuleListFilters {
  status?: string;
}

const STATUS_OPTIONS: Array<{ value: RuleStatusFilter; label: string }> = [
  { value: "all", label: "Todas" },
  { value: "conflict", label: "Conflitantes" },
  { value: "duplicate", label: "Duplicadas" },
  { value: "broad", label: "Muito amplas" },
  { value: "overlap", label: "Sobrepostas" },
  { value: "unused", label: "Nunca usadas" },
];

export const Route = createFileRoute("/_authenticated/regras")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    status: typeof s["status"] === "string" ? s["status"] : undefined,
    q: typeof s["q"] === "string" ? s["q"] : undefined,
    category: typeof s["category"] === "string" ? s["category"] : undefined,
    enabled: typeof s["enabled"] === "string" ? s["enabled"] : undefined,
    type: typeof s["type"] === "string" ? s["type"] : undefined,
  }),
  head: () => ({
    meta: [
      { property: "og:title", content: "Regras de Classificação — Finance OS" },
      { property: "og:description", content: "Regras que classificam automaticamente movimentações importadas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },

      { title: "Regras de Classificação — Finance OS" },
      {
        name: "description",
        content: "Regras que classificam automaticamente movimentações importadas.",
      },
    ],
  }),
  component: RegrasPage,
});

function RegrasPage() {
  const { data: ws } = useWorkspace();
  const wsId = ws?.id as string | undefined;
  const { data: rules = [], isLoading, isError, refetch } = useClassificationRules(wsId);
  const { data: categories = [] } = useCategories(wsId);
  const { data: subcategories = [] } = useSubcategories(wsId);
  const updateMut = useUpdateClassificationRule();
  const deleteMut = useDeleteClassificationRule();

  const search = Route.useSearch();
  const report = useRuleIntegrity(rules);
  const status = STATUS_OPTIONS.find((option) => option.value === search.status)?.value ?? "all";
  const navigate = Route.useNavigate();

  const issueRuleIds = useMemo(() => {
    const issues =
      status === "conflict"
        ? report.conflicts
        : status === "duplicate"
          ? report.duplicates
          : status === "broad"
            ? report.broad
          : status === "overlap"
            ? report.overlaps
            : status === "unused"
              ? report.unused
              : [];
    return new Set(issues.flatMap((i) => i.ruleIds));
  }, [status, report]);

  const visibleRules = useMemo(() => filterRuleList(
    status === "all" ? rules : rules.filter((r) => issueRuleIds.has(r.id)),
    search,
    Object.fromEntries(categories.map((c) => [c.id, c.name])),
    Object.fromEntries(subcategories.map((s) => [s.id, s.name])),
  ), [status, rules, issueRuleIds, search, categories, subcategories]);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ClassificationRule | null>(null);
  const [deleting, setDeleting] = useState<ClassificationRule | null>(null);

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));
  const subMap = Object.fromEntries(subcategories.map((s) => [s.id, s]));

  const handleToggle = async (r: ClassificationRule, next: boolean) => {
    try {
      await updateMut.mutateAsync({ id: r.id, input: { enabled: next } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro");
    }
  };
  const handleDelete = async (r: ClassificationRule) => {
    try {
      await deleteMut.mutateAsync(r.id);
      toast.success("Regra excluída");
      setDeleting(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro");
    }
  };

  return (
    <div className="min-w-0 w-full max-w-[calc(100vw-3rem)] space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Regras de Classificação</h1>
          <p className="text-sm text-muted-foreground">
            Padrões de texto que classificam automaticamente movimentações importadas.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          disabled={!wsId}
        >
          <Plus className="mr-1 h-4 w-4" /> Nova Regra
        </Button>
      </div>

      <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="rule-search">Buscar regras</Label>
          <Input id="rule-search" placeholder="Padrão, contraparte, categoria…" value={search.q ?? ""}
            onChange={(e) => navigate({ search: (prev) => ({ ...prev, q: e.target.value || undefined }), replace: true })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rule-category">Categoria</Label>
          <Select value={search.category ?? "all"} onValueChange={(value) => navigate({ search: (prev) => ({ ...prev, category: value === "all" ? undefined : value }) })}>
            <SelectTrigger id="rule-category"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as categorias</SelectItem>
              <SelectItem value="uncategorized">Sem categoria</SelectItem>
              {categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rule-enabled">Situação</Label>
          <Select value={search.enabled ?? "all"} onValueChange={(value) => navigate({ search: (prev) => ({ ...prev, enabled: value === "all" ? undefined : value }) })}>
            <SelectTrigger id="rule-enabled"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Ativas e inativas</SelectItem>
              <SelectItem value="active">Ativas</SelectItem>
              <SelectItem value="inactive">Inativas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rule-type">Tipo de movimentação</Label>
          <Select value={search.type ?? "all"} onValueChange={(value) => navigate({ search: (prev) => ({ ...prev, type: value === "all" ? undefined : value }) })}>
            <SelectTrigger id="rule-type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="any">Sem restrição de tipo</SelectItem>
              {MOVEMENT_TYPE_OPTIONS.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_OPTIONS.map((opt) => {
          const count =
            opt.value === "conflict"
              ? report.conflicts.length
              : opt.value === "duplicate"
                ? report.duplicates.length
                : opt.value === "broad"
                  ? report.broad.length
                : opt.value === "overlap"
                  ? report.overlaps.length
                  : opt.value === "unused"
                    ? report.unused.length
                    : rules.length;
          return (
            <Button
              key={opt.value}
              size="sm"
              variant={status === opt.value ? "default" : "outline"}
              aria-pressed={status === opt.value}
              onClick={() => navigate({ search: (prev) => ({ ...prev, status: opt.value === "all" ? undefined : opt.value }) })}
            >
              {opt.label} ({count})
            </Button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">{visibleRules.length} de {rules.length} regras</p>
        <Button variant="ghost" size="sm" disabled={!Object.values(search).some(Boolean)} onClick={() => navigate({ search: {} })}>Limpar filtros</Button>
      </div>

      {isError ? (
        <div className="space-y-2"><p>Não foi possível carregar as regras.</p><Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div>
      ) : isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : rules.length === 0 ? (
        <div className="flex min-h-[30vh] flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhuma regra cadastrada. Elas são criadas automaticamente quando você
            reclassifica uma movimentação.
          </p>
        </div>
      ) : visibleRules.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Nenhuma regra encontrada com estes filtros.</p>
          <Button className="mt-3" variant="outline" onClick={() => navigate({ search: {} })}>Mostrar todas as regras</Button>
        </div>
      ) : (
        <div className="rounded-md border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Padrão</th>
                <th className="px-3 py-2 text-left font-medium">Contraparte</th>
                <th className="px-3 py-2 text-left font-medium">Categoria</th>
                <th className="px-3 py-2 text-left font-medium">Subcategoria</th>
                <th className="px-3 py-2 text-right font-medium">Prioridade</th>
                <th className="px-3 py-2 text-right font-medium">Uso</th>
                <th className="px-3 py-2 text-center font-medium">Ativa</th>
                <th className="px-3 py-2 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visibleRules.map((r) => {
                const c = r.category_id ? catMap[r.category_id] : null;
                const s = r.subcategory_id ? subMap[r.subcategory_id] : null;
                return (
                  <tr key={r.id} className="border-t hover:bg-muted/30">
                    <td className="px-3 py-2 font-mono text-xs">{r.text_pattern}</td>
                    <td className="px-3 py-2">{r.counterparty_pattern ?? "—"}</td>
                    <td className="px-3 py-2">
                      {c ? (
                        <Badge variant="secondary" style={{ backgroundColor: c.color, color: "#fff" }}>
                          {c.name}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">{s?.name ?? "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.priority}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.match_count}</td>
                    <td className="px-3 py-2 text-center">
                      <Switch
                        checked={r.enabled}
                        aria-label={`Regra ativa: ${r.text_pattern}`}
                        disabled={updateMut.isPending}
                        onCheckedChange={(v) => handleToggle(r, v)}
                      />
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Editar regra: ${r.text_pattern}`}
                        disabled={updateMut.isPending || deleteMut.isPending}
                        onClick={() => {
                          setEditing(r);
                          setOpen(true);
                        }}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" /> Editar
                      </Button>
                      <Button variant="ghost" size="sm" className="text-destructive" aria-label={`Excluir regra: ${r.text_pattern}`} disabled={deleteMut.isPending || updateMut.isPending} onClick={() => setDeleting(r)}>
                        <Trash2 className="mr-1 h-3.5 w-3.5" /> Excluir
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(value) => { if (!value && !deleteMut.isPending) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir regra?</AlertDialogTitle>
            <AlertDialogDescription>
              A regra “{deleting?.text_pattern}” deixará de ser aplicada nas próximas importações. As movimentações já classificadas não serão alteradas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMut.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={deleteMut.isPending}
              onClick={(event) => { event.preventDefault(); if (deleting) void handleDelete(deleting); }}>
              {deleteMut.isPending ? "Excluindo…" : "Excluir regra"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {wsId && (
        <RuleFormDialog
          open={open}
          onOpenChange={setOpen}
          workspaceId={wsId}
          rule={editing}
        />
      )}
    </div>
  );
}
