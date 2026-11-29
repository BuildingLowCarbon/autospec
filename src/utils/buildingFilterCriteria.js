export const isBuildingCriterionEnabled = (byPart, part, criterion) => byPart?.[part]?.[criterion] !== false;

export const enabledBuildingFailures = (failures, byPart, part) => new Set([...failures].filter((key) => {
  const criterion = key.startsWith('span:') ? 'span'
    : key.startsWith('linearResistance:') ? 'linearResistance'
      : ['fireR', 'fireEI'].includes(key) ? 'fire' : key;
  return isBuildingCriterionEnabled(byPart, part, criterion);
}));

const number = (value, digits, unit) => value === null || value === undefined ? 'N/A' : `${Number(value).toFixed(digits)} ${unit}`;

export const buildingCriterionOptions = ({ part, thermalLimit, recommendedUValue, wallLoad, fireR, rwMin, lnwMax, span }) => [
  ...(thermalLimit !== null ? [{ id: 'thermalLimit', label: 'Valeur U limite', value: number(thermalLimit, 3, 'W/m²K') }] : []),
  ...(recommendedUValue !== null ? [{ id: 'thermalRecommended', label: 'Valeur U recommandée', value: number(recommendedUValue, 3, 'W/m²K') }] : []),
  ...(['outer_walls', 'interior_walls'].includes(part) ? [{ id: 'linearResistance', label: 'Charge linéique requise', value: number(wallLoad, 1, 'kN/m') }] : []),
  ...(!['roof', 'underground_roofs'].includes(part) ? [{ id: 'fire', label: 'Feu', value: fireR }] : []),
  { id: 'rw', label: 'Rw min.', value: number(rwMin, 0, 'dB') },
  ...(part === 'floors' ? [
    { id: 'lnw', label: 'Ln,w max.', value: number(lnwMax, 0, 'dB') },
    { id: 'span', label: 'Portée requise', value: number(span, 1, 'm') },
  ] : []),
];
