import type { ClassificationRule } from "@/models";

export interface RuleListFilters {
  q?: string;
  category?: string;
  enabled?: string;
  type?: string;
}

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim().replace(/\s+/g, " ");

/** Presentation-only filtering; never evaluates or applies financial rules. */
export function filterRuleList(
  rules: ClassificationRule[],
  filters: RuleListFilters,
  categoryNames: Record<string, string>,
  subcategoryNames: Record<string, string>,
): ClassificationRule[] {
  const query = normalize(filters.q ?? "");
  return rules.filter((rule) => {
    if (filters.enabled === "active" && !rule.enabled) return false;
    if (filters.enabled === "inactive" && rule.enabled) return false;
    if (filters.category === "uncategorized" && rule.category_id) return false;
    if (filters.category && filters.category !== "uncategorized" && rule.category_id !== filters.category) return false;
    if (filters.type === "any" && rule.movement_type) return false;
    if (filters.type && filters.type !== "any" && rule.movement_type !== filters.type) return false;
    return !query || normalize([
      rule.text_pattern,
      rule.counterparty_pattern ?? "",
      rule.category_id ? categoryNames[rule.category_id] ?? "" : "",
      rule.subcategory_id ? subcategoryNames[rule.subcategory_id] ?? "" : "",
    ].join(" ")).includes(query);
  });
}