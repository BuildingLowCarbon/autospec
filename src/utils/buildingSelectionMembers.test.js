import { describe, expect, it } from 'vitest';
import { isItemFullySelected, toggleMemberSelection, removeSelectedMembers } from './buildingSelectionMembers';
import { makeGroupCollection, serializeGroupSelection } from './buildingGroupSelections';

const a = { id: 'a' }, b = { id: 'b' }, c = { id: 'c' };
const group = { id: 'saved-group', __isComponentGroup: true, __groupKey: 'structure', __groupMembers: [a, b] };

describe('grouped and separate component selections', () => {
  it('deselects ignored or bulk-cleared members across mixed selections, keeping unrelated surfaces', () => {
    const mixed = [a, { ...group, id: 'surface-selection', __groupMembers: [b, c] }];
    const remaining = removeSelectedMembers(mixed, new Set(['a', 'b']));
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe('surface-selection');
    expect(remaining[0].__groupMembers).toEqual([c]);
  });
  it('checks every member of a selected group without changing its surface assignment ID', () => {
    const items = [group];
    expect(isItemFullySelected(items, a)).toBe(true);
    expect(isItemFullySelected(items, b)).toBe(true);
    expect(isItemFullySelected(items, group)).toBe(true);
    expect(items[0]).toBe(group);
  });

  it('removes only one variant and keeps the group selection ID for its surface', () => {
    const next = toggleMemberSelection([group], a);
    expect(next[0].id).toBe('saved-group');
    expect(next[0].__groupMembers).toEqual([b]);
    expect(isItemFullySelected(next, group)).toBe(false);
    expect(isItemFullySelected(next, a)).toBe(false);
    expect(isItemFullySelected(next, b)).toBe(true);
    expect(serializeGroupSelection(next[0]).memberIds).toEqual(['b']);
    const restored = toggleMemberSelection(next, a);
    expect(isItemFullySelected(restored, group)).toBe(true);
  });

  it('checks a group only when all individually selected variants are present', () => {
    expect(isItemFullySelected([a], group)).toBe(false);
    expect(isItemFullySelected([a, b], group)).toBe(true);
    expect(toggleMemberSelection([a, b, c], group)).toEqual([c]);
  });

  it('selects only missing members to avoid counting the same variant twice', () => {
    const next = toggleMemberSelection([a], group);
    expect(next).toHaveLength(2);
    expect(next[1].__groupMembers).toEqual([b]);
    expect(isItemFullySelected(next, group)).toBe(true);
  });

  it('handles variants inside collections while preserving their surface ID', () => {
    const collection = makeGroupCollection([group], 'collection');
    const next = toggleMemberSelection([collection], a);
    expect(next[0].id).toBe('collection');
    expect(next[0].__groupMembers).toEqual([b]);
    expect(isItemFullySelected(next, group)).toBe(false);
    expect(toggleMemberSelection(next, b)).toEqual([]);
  });
});
