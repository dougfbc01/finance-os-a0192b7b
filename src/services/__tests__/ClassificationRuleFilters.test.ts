import { describe, expect, it } from "vitest";
import { filterRuleList } from "@/components/rules/ruleFilters";
import { MovementType } from "@/constants/enums";
import type { ClassificationRule } from "@/models";

const rule = (input: Partial<ClassificationRule>): ClassificationRule => ({
  id: "a", workspace_id: "w", text_pattern: "ônibus   escolar", counterparty_pattern: "José",
  movement_type: MovementType.EXPENSE, direction: null, account_id: null, card_id: null,
  category_id: "c", subcategory_id: "s", priority: 100, enabled: true, match_count: 0,
  last_matched_at: null, created_at: "", updated_at: "", deleted_at: null, ...input,
});
const rules = [rule({}), rule({ id: "b", text_pattern: "salario", counterparty_pattern: null,
  category_id: null, subcategory_id: null, enabled: false, movement_type: null })];
const categories = { c: "Educação" };
const subcategories = { s: "Transporte escolar" };

describe("Filtros da lista de regras", () => {
  it.each(["ONIBUS ESCOLAR", " jose ", "educacao", "transporte escolar"])("busca normalizada em campos relacionados: %s", (q) => {
    expect(filterRuleList(rules, { q }, categories, subcategories).map((r) => r.id)).toEqual(["a"]);
  });
  it("combina pesquisa, categoria, situação e tipo sem alterar a lista original", () => {
    expect(filterRuleList(rules, { q: "escolar", category: "c", enabled: "active", type: MovementType.EXPENSE }, categories, subcategories).map((r) => r.id)).toEqual(["a"]);
    expect(filterRuleList(rules, { q: "escolar", enabled: "inactive" }, categories, subcategories)).toEqual([]);
    expect(rules).toHaveLength(2);
  });
  it("encontra regras inativas, sem categoria e sem restrição de tipo", () => {
    expect(filterRuleList(rules, { category: "uncategorized", enabled: "inactive", type: "any" }, categories, subcategories).map((r) => r.id)).toEqual(["b"]);
  });
  it("limpar filtros mostra todas as regras", () => {
    expect(filterRuleList(rules, {}, categories, subcategories)).toEqual(rules);
  });
});