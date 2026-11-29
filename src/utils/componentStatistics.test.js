import { describe, expect, it } from 'vitest';
import {
  STATISTICS_POSTS, TBZ_BUDGETS, allocatedBudget, chartBudget, chartComponentImpact,
  statisticsCsv, statisticsJitter, statisticsPostForComponent, statisticsRecords,
} from './componentStatistics';

const component = (id, categoryId, source = 'btk', impact = 120) => ({
  id, categoryId, __sourceFile: source, gwp_kgco2e_m2: impact,
  translations: { fr: { name: `Composant ${id}` } }, structure: { systemTypeId: 'ribs_joists' },
});

describe('component statistics', () => {
  it('keeps the ten requested posts and budget years in order', () => {
    expect(STATISTICS_POSTS.map((post) => post.id)).toEqual([
      'foundations', 'underground_walls', 'underground_roofs', 'outer_walls', 'windows_doors',
      'roof_structure', 'interior_load_walls', 'floors', 'balconies', 'partitions',
    ]);
    expect(TBZ_BUDGETS.map(({ year, value }) => [year, value])).toEqual([
      [2025, 9], [2030, 8], [2035, 7], [2040, 6], [2045, 3.5], [2050, 1],
    ]);
  });

  it('distinguishes above- and below-ground walls and includes floor finishes', () => {
    expect(statisticsPostForComponent(component('a', 'outer_wall'))).toBe('outer_walls');
    expect(statisticsPostForComponent({ ...component('a', 'outer_wall'), subcategoryId: 'below_ground' })).toBe('underground_walls');
    expect(statisticsPostForComponent(component('a', 'underground_roof'))).toBe('underground_roofs');
    expect(statisticsPostForComponent(component('a', 'floor_screed'))).toBe('floors');
    expect(statisticsPostForComponent(component('a', 'floor_covering'))).toBe('floors');
    expect(statisticsPostForComponent({ ...component('a', 'inner_wall'), subcategoryId: 'non_load_bearing' })).toBe('partitions');
    expect(statisticsPostForComponent(component('a', 'unknown'))).toBeNull();
  });

  it('filters sources, maps exact typologies to families, and keeps missing GWP separate from zero', () => {
    const items = [component('a', 'foundation'), component('b', 'foundation', 'other'),
      component('c', 'foundation', 'btk', null), component('d', 'foundation', 'btk', 0)];
    const records = statisticsRecords(items, ['btk']);
    expect(records.map((record) => record.component.id)).toEqual(['a', 'c', 'd']);
    expect(records.map((record) => record.familyId)).toEqual(['timber_frame', 'timber_frame', 'timber_frame']);
    expect(records.map((record) => record.gwp)).toEqual([120, null, 0]);
    expect(statisticsRecords(items, [])).toEqual([]);
    expect(statisticsRecords([{ ...items[0], structure: {} }], ['btk'])[0].familyId).toBe('other');
  });

  it('uses the independent global sum rather than normalizing the visible posts to 100%', () => {
    const means = { foundations: '2', floors: '1' };
    expect(allocatedBudget(means, '10', 'foundations', 9)).toBe(1.8);
    expect(allocatedBudget(means, '10', 'floors', 9)).toBe(0.9);
    expect(allocatedBudget(means, '10', 'foundations', 1)).toBe(0.2);
    expect(allocatedBudget(means, '2', 'foundations', 9)).toBe(9);
    expect(allocatedBudget(means, '1', 'foundations', 9)).toBe(18);
    expect(allocatedBudget(means, '1', 'foundations', 3.5)).toBe(7);
    expect(allocatedBudget(means, '0', 'foundations', 9)).toBeNull();
    expect(allocatedBudget(means, '', 'foundations', 9)).toBeNull();
    expect(allocatedBudget({ foundations: '' }, 10, 'foundations', 9)).toBeNull();
    expect(allocatedBudget({ foundations: '0' }, 10, 'foundations', 9)).toBe(0);
  });

  it('compares components and budgets in matching units, including area ratios', () => {
    const record = { postId: 'foundations', gwp: 120 };
    const ratios = { foundations: 0.5 };
    expect(chartComponentImpact(record, 'element60', ratios)).toBe(120);
    expect(chartComponentImpact(record, 'sreAnnual', ratios)).toBe(1);
    expect(chartBudget({ foundations: 2 }, 10, 'foundations', 9, 'element60', ratios)).toBe(216);
    expect(chartBudget({ foundations: 2 }, 10, 'foundations', 9, 'sreAnnual', ratios)).toBe(1.8);
    expect(chartBudget({ foundations: 2 }, 10, 'foundations', 9, 'element60', { foundations: 0 })).toBeNull();
    expect(chartComponentImpact({ ...record, gwp: null }, 'sreAnnual', ratios)).toBeNull();
  });

  it('exports one row per component in post order, with family and exact typology', () => {
    const items = [component('floor', 'floor_assembly'), component('slab', 'foundation'), component('missing', 'foundation', 'btk', null)];
    const records = statisticsRecords(items, ['btk']);
    const csv = statisticsCsv(records, [{ file: 'btk', label: 'BauTeilKatalog' }], {});
    const lines = csv.split('\r\n');
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(lines[1]).toContain('"Fondations, radiers";"slab"');
    expect(lines[1]).toContain('"timber_frame";"Bois ossature";"ribs_joists";"Nervures / solives"');
    expect(lines[1]).toContain('"120";"1";"2"');
    expect(lines[2]).toContain(';"";"1";""');
    expect(lines[3]).toContain('"Planchers internes";"floor"');
    expect(statisticsCsv(records, [], {}, 'fr', 'floors')).not.toContain('"slab"');
  });

  it('escapes CSV strings and keeps negative impacts numeric', () => {
    const item = { ...component('a', 'foundation', 'btk', -2.5), translations: { fr: { name: '=A1;"texte"\nSuite' } } };
    const csv = statisticsCsv(statisticsRecords([item], ['btk']), [], {});
    expect(csv).toContain('"\'=A1;""texte""\nSuite"');
    expect(csv).toContain('"-2.5"');
  });

  it('uses stable, bounded offsets for points', () => {
    expect(statisticsJitter('a')).toBe(statisticsJitter('a'));
    expect(statisticsJitter('a')).toBeGreaterThanOrEqual(-0.5);
    expect(statisticsJitter('a')).toBeLessThanOrEqual(0.5);
    expect(statisticsJitter('a')).not.toBe(statisticsJitter('b'));
  });
});
