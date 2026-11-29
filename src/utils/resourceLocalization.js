const text = (value) => typeof value === 'string' && value.trim() ? value : '';

export const localizedResourceField = (item, lang, field = 'name') => {
  for (const language of [...new Set([lang, 'fr', 'de', 'en', 'it'])]) {
    const translation = item?.translations?.[language];
    const value = field === 'workingtitle'
      ? text(translation?.workingtitle) || text(translation?.workingTitle) || text(translation?.name)
      : field === 'name' ? text(translation?.name) || text(translation?.workingtitle) || text(translation?.workingTitle)
        : text(translation?.[field]);
    if (value) return value;
  }
  return field === 'description' ? text(item?.description)
    : text(item?.[field]) || text(item?.workingtitle) || text(item?.name) || '';
};

export const resourceNumber = (value, lang, digits = 3) => {
  if (value === null || value === undefined || value === '') return 'N/A';
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString(`${lang || 'fr'}-CH`, { maximumFractionDigits: digits }) : 'N/A';
};

export const resourceUnit = (unit) => ({ m2: 'm²', m3: 'm³', kg_m3: 'kg/m³' })[unit] || unit || '';
