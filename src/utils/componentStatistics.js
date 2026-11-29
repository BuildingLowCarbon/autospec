import systemGroups from '../data/construction_system_groups.json';
import { getComponentSubcategoryId, normalizeComponentTaxonomy } from './componentTaxonomy';
import { getComponentStructureTypeId, getComponentStructureTypeLabel } from './componentStructureType';
import { getComponentStructureGroupId } from './constructionSystemGroups';

export const STATISTICS_PERIOD = 60;
export const TBZ_BUDGETS = [
  { year: 2025, value: 9, dash: '' },
  { year: 2030, value: 8, dash: '10 4' },
  { year: 2035, value: 7, dash: '5 3' },
  { year: 2040, value: 6, dash: '10 3 2 3' },
  { year: 2045, value: 3.5, dash: '3 3' },
  { year: 2050, value: 1, dash: '1 3' },
];

export const STATISTICS_POSTS = [
  { id: 'foundations', label: 'Fondations, radiers' },
  { id: 'underground_walls', label: 'Parois extérieures souterraines' },
  { id: 'underground_roofs', label: 'Toitures souterraines' },
  { id: 'outer_walls', label: 'Parois extérieures hors terrain' },
  { id: 'windows_doors', label: 'Fenetres et portes' },
  { id: 'roof_structure', label: 'Toitures (structure porteuse)' },
  { id: 'interior_load_walls', label: 'Parois intérieures porteuse' },
  { id: 'floors', label: 'Planchers internes' },
  { id: 'balconies', label: 'Balcons, avant-toits' },
  { id: 'partitions', label: 'Parois intérieures' },
];

const COLORS = {
  concrete: '#2879d0', masonry: '#e66b31', metal_frame: '#9270b8',
  timber_frame: '#12a881', solid_timber: '#9a682c', timber_concrete: '#cd5287',
};
export const STATISTICS_FAMILIES = [
  ...systemGroups.groups.map((group) => ({ ...group, color: COLORS[group.id] })),
  { id: 'other', label: { fr: 'Autre / non renseigné', en: 'Other / unspecified' }, color: '#8b9299' },
];

export const statisticsNumber = (value) => {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const number = Number(String(value).replace(',', '.'));
  return Number.isFinite(number) ? number : null;
};

export const statisticsPostForComponent = (original) => {
  const component = normalizeComponentTaxonomy(original);
  if (component.categoryId === 'outer_wall') return getComponentSubcategoryId(component) === 'below_ground' ? 'underground_walls' : 'outer_walls';
  return ({
    foundation: 'foundations', underground_roof: 'underground_roofs',
    flat_roof_shed_roof: 'roof_structure', steep_roof: 'roof_structure',
    inner_wall: 'interior_load_walls', partition_wall: 'partitions',
    floor_assembly: 'floors', floor_screed: 'floors', floor_covering: 'floors',
    balcony: 'balconies', window: 'windows_doors', door: 'windows_doors',
    windows: 'windows_doors', windows_doors: 'windows_doors',
  })[component.categoryId] ?? null;
};

export const statisticsComponentName = (component, lang = 'fr') => component.translations?.[lang]?.name
  || component.translations?.fr?.name || component.translations?.de?.name || component.translations?.en?.name
  || component.translations?.it?.name || component.serialNo || component.id;

export const statisticsRecords = (components, sourceFiles) => {
  const sources = new Set(sourceFiles);
  return components.filter((component) => sources.has(component.__sourceFile)).map((component) => {
    const family = getComponentStructureGroupId(component);
    return {
      component, postId: statisticsPostForComponent(component),
      familyId: STATISTICS_FAMILIES.some((entry) => entry.id === family) ? family : 'other',
      gwp: statisticsNumber(component.gwp_kgco2e_m2),
    };
  });
};

export const statisticsMeanSum = (means) => STATISTICS_POSTS.reduce((sum, post) => {
  const value = statisticsNumber(means[post.id]);
  return sum + (value !== null && value >= 0 ? value : 0);
}, 0);

export const statisticsAreaRatio = (ratios, post) => {
  const value = statisticsNumber(ratios[post] ?? 1);
  return value !== null && value > 0 ? value : null;
};

export const allocatedBudget = (means, total, post, annualBudget) => {
  const denominator = statisticsNumber(total);
  const mean = statisticsNumber(means[post]);
  if (denominator === null || denominator <= 0
    || mean === null || mean < 0) return null;
  return mean / denominator * annualBudget;
};

export const chartComponentImpact = (record, unit, ratios) => {
  if (record.gwp === null) return null;
  if (unit === 'element60') return record.gwp;
  const ratio = statisticsAreaRatio(ratios, record.postId);
  return ratio === null ? null : record.gwp * ratio / STATISTICS_PERIOD;
};

export const chartBudget = (means, total, post, annualBudget, unit, ratios) => {
  const budget = allocatedBudget(means, total, post, annualBudget);
  if (budget === null || unit !== 'element60') return budget;
  const ratio = statisticsAreaRatio(ratios, post);
  return ratio === null ? null : budget * STATISTICS_PERIOD / ratio;
};

// Stable vertical offsets keep points in the same position when sources change.
export const statisticsJitter = (key) => {
  let hash = 2166136261;
  for (const character of String(key)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return ((hash >>> 0) % 1001) / 1000 - 0.5;
};

const csvCell = (value, text = false) => {
  const string = String(value ?? '');
  const safe = text && /^[\s]*[=+\-@]/.test(string) ? `'${string}` : string;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const statisticsCsv = (records, sources, ratios, lang = 'fr', postId = '') => {
  const rows = [[
    'Poste', 'ID du composant', 'Nom du composant', 'Base de données',
    'ID du groupe de typologies', 'Groupe de typologies', 'ID de la typologie', 'Typologie',
    'GWP [kg CO2-eq/m2 élément (60 ans)]', 'Surface du poste / SRE',
    'GWP [kg CO2-eq/(m2 SRE.an)]',
  ].map((value) => csvCell(value))];
  STATISTICS_POSTS.filter((post) => !postId || post.id === postId).forEach((post) => {
    records.filter((record) => record.postId === post.id).forEach((record) => {
      const family = STATISTICS_FAMILIES.find((entry) => entry.id === record.familyId);
      const systemId = getComponentStructureTypeId(record.component);
      const strings = [post.label, record.component.id, statisticsComponentName(record.component, lang),
        sources.find((source) => source.file === record.component.__sourceFile)?.label || record.component.__sourceFile,
        family.id, family.label[lang] || family.label.fr, systemId,
        systemId ? getComponentStructureTypeLabel(systemId, lang) : ''];
      rows.push([...strings.map((value) => csvCell(value, true)),
        ...[record.gwp, statisticsAreaRatio(ratios, post.id), chartComponentImpact(record, 'sreAnnual', ratios)].map((value) => csvCell(value))]);
    });
  });
  return `\uFEFF${rows.map((row) => row.join(';')).join('\r\n')}\r\n`;
};
