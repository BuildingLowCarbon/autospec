const DEFAULT_PROJECT_SOURCES = new Set([
  'components_btk_enriched.json',
  'components_minergie_enriched.json',
  'components_lignum_selected.json',
  'components_generated.json',
]);

export const defaultBuildingSources = (options, projectMode) => options
  .map((option) => option.value)
  .filter((file) => !projectMode || DEFAULT_PROJECT_SOURCES.has(file));
