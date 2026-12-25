export function foldText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export type HaircutFilter = {
  hairType?: string;
  size?: string;
  query?: string;
  activeOnly?: boolean;
};

export type FilterableHaircut = {
  name: string;
  hairType: string;
  size: string;
  tags: string;
  description: string;
  active: boolean;
};

export function filterHaircuts<T extends FilterableHaircut>(items: T[], filter: HaircutFilter): T[] {
  const query = filter.query ? foldText(filter.query) : "";
  return items.filter((item) => {
    if (filter.activeOnly && !item.active) return false;
    if (filter.hairType && item.hairType !== filter.hairType) return false;
    if (filter.size && item.size !== filter.size) return false;
    if (!query) return true;
    const haystack = foldText(`${item.name} ${item.tags} ${item.description} ${item.hairType}`);
    return haystack.includes(query);
  });
}
