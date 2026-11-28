export const CATEGORY_KEYS = [
  "COMBUSTIBLE",
  "COMIDAS",
  "BEBESTIBLES",
  "PEAJES",
  "MATERIALES",
  "TRANSPORTE",
  "OTROS",
] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

type CategoryMeta = {
  label: string;
  color: string;
  soft: string;
  subCategories?: readonly string[];
};

export const CATEGORIES: Record<CategoryKey, CategoryMeta> = {
  COMBUSTIBLE: {
    label: "Combustible",
    color: "#fbbf24",
    soft: "rgba(251,191,36,0.14)",
    subCategories: ["Bencina", "Petróleo"],
  },
  COMIDAS: {
    label: "Comidas",
    color: "#fb7185",
    soft: "rgba(251,113,133,0.14)",
  },
  BEBESTIBLES: {
    label: "Bebestibles",
    color: "#22d3ee",
    soft: "rgba(34,211,238,0.14)",
  },
  PEAJES: {
    label: "Peajes",
    color: "#a78bfa",
    soft: "rgba(167,139,250,0.14)",
  },
  MATERIALES: {
    label: "Materiales",
    color: "#fb923c",
    soft: "rgba(251,146,60,0.14)",
  },
  TRANSPORTE: {
    label: "Transporte",
    color: "#38bdf8",
    soft: "rgba(56,189,248,0.14)",
  },
  OTROS: {
    label: "Otros",
    color: "#94a3b8",
    soft: "rgba(148,163,184,0.14)",
  },
};

export function isCategoryKey(value: unknown): value is CategoryKey {
  return (
    typeof value === "string" &&
    (CATEGORY_KEYS as readonly string[]).includes(value)
  );
}

export function categoryLabel(key: string): string {
  return isCategoryKey(key) ? CATEGORIES[key].label : "Otros";
}

export function categoryColor(key: string): string {
  return isCategoryKey(key) ? CATEGORIES[key].color : CATEGORIES.OTROS.color;
}
