import { describe, expect, it } from 'vitest';
import { buildingCriterionOptions, enabledBuildingFailures, isBuildingCriterionEnabled } from './buildingFilterCriteria';

const base = { thermalLimit: null, recommendedUValue: null, wallLoad: 42, fireR: 'R60', rwMin: 54, lnwMax: 48, span: 4 };

describe('optional building filter criteria', () => {
  it('enables every criterion by default, independently for each building part', () => {
    expect(isBuildingCriterionEnabled({}, 'floors', 'fire')).toBe(true);
    const saved = JSON.parse(JSON.stringify({ floors: { fire: false, span: false } }));
    expect(isBuildingCriterionEnabled(saved, 'floors', 'fire')).toBe(false);
    expect(isBuildingCriterionEnabled(saved, 'outer_walls', 'fire')).toBe(true);
    expect(isBuildingCriterionEnabled(saved, 'floors', 'rw')).toBe(true);
  });

  it('shows the actual R threshold, acoustic thresholds and required span for floors', () => {
    const options = buildingCriterionOptions({ ...base, part: 'floors' });
    expect(options.map((option) => option.id)).toEqual(['fire', 'rw', 'lnw', 'span']);
    expect(options.find((option) => option.id === 'fire').value).toBe('R60');
    expect(options.find((option) => option.id === 'rw').value).toBe('54 dB');
    expect(options.find((option) => option.id === 'span').value).toBe('4.0 m');
  });

  it('offers separate thermal thresholds and linear load for exterior walls, without floor criteria', () => {
    const options = buildingCriterionOptions({ ...base, part: 'outer_walls', thermalLimit: 0.17, recommendedUValue: 0.15 });
    expect(options.map((option) => option.id)).toEqual(['thermalLimit', 'thermalRecommended', 'linearResistance', 'fire', 'rw']);
    expect(options.find((option) => option.id === 'linearResistance').value).toBe('42.0 kN/m');
    expect(buildingCriterionOptions({ ...base, part: 'roof', thermalLimit: 0.17 }).some((option) => option.id === 'fire')).toBe(false);
  });

  it('removes only disabled criteria from filtering and red failure indicators', () => {
    const failures = new Set(['thickness', 'gwp', 'rw', 'fireR', 'fireEI', 'span:R60', 'linearResistance:R60']);
    const choices = { floors: { rw: false, fire: false, span: false } };
    expect([...enabledBuildingFailures(failures, choices, 'floors')]).toEqual(['thickness', 'gwp', 'linearResistance:R60']);
    expect(enabledBuildingFailures(failures, choices, 'outer_walls')).toEqual(failures);
  });
});
