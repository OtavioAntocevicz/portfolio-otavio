import type { ContentListRow } from '../types/cms.ts'

/** Categorias do bloco "Ecossistema em destaque" (editável no CMS). */
export type ShowcaseCategoryDef = {
  listId: string
  id: string
  labelPt: string
  labelEn: string
  itemsPt: string[]
  itemsEn: string[]
}

export const SHOWCASE_CATEGORY_DEFS: ShowcaseCategoryDef[] = [
  {
    listId: 'showcase_ai',
    id: 'ai',
    labelPt: 'IA & automação',
    labelEn: 'AI & automation',
    itemsPt: ['Claude (agentes e skills)', 'MCP', 'n8n', 'Gemini AI'],
    itemsEn: ['Claude (agents & skills)', 'MCP', 'n8n', 'Gemini AI'],
  },
  {
    listId: 'showcase_design',
    id: 'design',
    labelPt: 'UI / Design',
    labelEn: 'UI / Design',
    itemsPt: ['Design de lojas e landing pages do e-commerce', 'Design system', 'Protótipos'],
    itemsEn: ['E-commerce store and landing page design', 'Design system', 'Prototypes'],
  },
]

export function getDefaultShowcaseLists(): ContentListRow[] {
  return SHOWCASE_CATEGORY_DEFS.map((def) => ({
    id: def.listId,
    label_pt: def.labelPt,
    label_en: def.labelEn,
    items_pt: def.itemsPt,
    items_en: def.itemsEn,
  }))
}

export type ShowcaseCategoryView = {
  id: string
  label: string
  items: string[]
}

export function resolveShowcaseCategories(
  lists: ContentListRow[],
  lng: 'pt' | 'en',
): ShowcaseCategoryView[] {
  const isEn = lng === 'en'
  return SHOWCASE_CATEGORY_DEFS.map((def) => {
    const row = lists.find((l) => l.id === def.listId)
    const label = isEn
      ? row?.label_en || def.labelEn
      : row?.label_pt || def.labelPt
    const items = isEn
      ? row?.items_en?.length
        ? row.items_en
        : def.itemsEn
      : row?.items_pt?.length
        ? row.items_pt
        : def.itemsPt
    return { id: def.id, label, items }
  })
}

export function mergeMarqueeSkills(base: string[], extraItems: string[]) {
  const extra = extraItems
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of [...base, ...extra]) {
    const key = item.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}
