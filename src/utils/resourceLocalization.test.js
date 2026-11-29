import { describe, expect, it } from 'vitest';
import kbobData from '../data/KBOB_mat_db.json';
import { getKbobName, getKbobIndicators } from './kbobIndicators';
import { localizedResourceField, resourceNumber, resourceUnit } from './resourceLocalization';

describe('material and product localized display', () => {
  it('prioritizes selected-language names and working titles over raw titles', () => {
    const item = { workingtitle: 'Raw title', translations: {
      fr: { name: 'Nom français' }, de: { name: 'Deutscher Name', workingtitle: 'Deutscher Arbeitstitel' },
    } };
    expect(localizedResourceField(item, 'fr')).toBe('Nom français');
    expect(localizedResourceField(item, 'de')).toBe('Deutscher Name');
    expect(localizedResourceField(item, 'de', 'workingtitle')).toBe('Deutscher Arbeitstitel');
    expect(localizedResourceField(item, 'fr', 'workingtitle')).toBe('Nom français');
    expect(localizedResourceField(item, 'it')).toBe('Nom français');
    expect(item.workingtitle).toBe('Raw title');
  });

  it('uses available translations without displaying objects or inventing missing descriptions', () => {
    expect(localizedResourceField({ translations: { it: { name: '   ' }, en: { name: 'English' } } }, 'it')).toBe('English');
    expect(localizedResourceField({ workingtitle: 'Raw' }, 'de')).toBe('Raw');
    expect(localizedResourceField({ workingtitle: 'Raw' }, 'de', 'description')).toBe('');
    expect(localizedResourceField(null, 'fr')).toBe('');
  });

  it('looks up the linked KBOB name in the selected language with safe fallback', () => {
    const item = kbobData.find((entry) => entry.kbobId === '01.001');
    expect(getKbobName('01.001', 'fr')).toBe(item.name_fr);
    expect(getKbobName('01.001', 'de')).toBe(item.name_de);
    expect(getKbobName('01.001', 'it')).toBe(item.name_fr);
    expect(getKbobName('unknown', 'fr')).toBe('');
    expect(getKbobIndicators('01.001').gwp).toBe(item.gwp);
  });

  it('preserves zero values, handles unavailable numbers and formats units', () => {
    expect(resourceNumber(0, 'fr')).toBe('0');
    expect(resourceNumber(null, 'fr')).toBe('N/A');
    expect(resourceNumber(Infinity, 'de')).toBe('N/A');
    expect(resourceUnit('m3')).toBe('m³');
    expect(resourceUnit('kg_m3')).toBe('kg/m³');
  });
});
