import { describe, expect, it } from 'vitest';
import systemsData from '../data/construction_systems.json';
import groupsData from '../data/construction_system_groups.json';
import {
  getComponentStructureGroupId,
  getComponentStructureGroupOptions,
  normalizeStructureGroupSelection,
} from './constructionSystemGroups';
import { defaultBuildingSources } from './buildingSourceDefaults';

const component = (id) => ({ structure: { systemTypeId: id } });

describe('construction system group filters', () => {
  it('offers one family for different systems and preserves category-specific availability', () => {
    const components = ['ribs', 'stud', 'hollow_box_element', 'solid_wood_panel'].map(component);
    expect(getComponentStructureGroupOptions(components)).toEqual([
      { value: 'solid_timber', label: 'Bois massif' },
      { value: 'timber_frame', label: 'Bois ossature' },
    ]);
    expect(components.filter((item) => getComponentStructureGroupId(item) === 'timber_frame')).toHaveLength(3);
  });

  it('migrates saved individual systems and supports legacy component typeId', () => {
    expect(normalizeStructureGroupSelection(['ribs', 'stud', 'concrete', 'solid_timber']))
      .toEqual(['timber_frame', 'concrete', 'solid_timber']);
    expect(getComponentStructureGroupId({ structure: { typeId: 'ribs_joists' } })).toBe('timber_frame');
    expect(getComponentStructureGroupId({})).toBeNull();
  });

  it('translates group names and keeps unknown systems available', () => {
    expect(getComponentStructureGroupOptions([component('stud')], 'en'))
      .toEqual([{ value: 'timber_frame', label: 'Timber framing' }]);
    expect(getComponentStructureGroupOptions([component('new_system')]))
      .toEqual([{ value: 'new_system', label: 'New System' }]);
  });

  it('assigns every known system to exactly one family', () => {
    const members = groupsData.groups.flatMap((group) => group.systemIds);
    expect(new Set(members).size).toBe(members.length);
    expect([...members].sort()).toEqual(systemsData.systems.map((system) => system.id).sort());
    expect(new Set(systemsData.systems.map((system) => system.id)).size).toBe(systemsData.systems.length);
  });
});

describe('My Buildings default sources', () => {
  const files = ['components_custom.json', 'components_btk_enriched.json', 'components_minergie_enriched.json',
    'components_lignum_selected.json', 'components_generated.json', 'user:personal', 'organization:example', 'community'];
  const options = files.map((value) => ({ value }));

  it('selects only the four requested system databases for projects', () => {
    expect(defaultBuildingSources(options, true)).toEqual(files.slice(1, 5));
  });

  it('keeps all sources as the default for the general Building page', () => {
    expect(defaultBuildingSources(options, false)).toEqual(files);
  });
});
