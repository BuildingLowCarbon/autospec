import { makeGroupCollection } from './buildingGroupSelections';
import { structureGroupSelectionId } from './buildingComponentGroups';

export const selectedMemberIds = (items) => new Set(items.flatMap((item) =>
  item.__isComponentGroup ? item.__groupMembers.map((member) => member.id) : [item.id]));

export const isItemFullySelected = (items, item) => {
  const ids = selectedMemberIds(items);
  const members = item.__isComponentGroup ? item.__groupMembers : [item];
  return members.length > 0 && members.every((member) => ids.has(member.id));
};

const withMembers = (group, members) => ({
  ...group,
  __groupMembers: members,
  __representative: [...members].sort((a, b) => (a.structure?.layers?.length || 0) - (b.structure?.layers?.length || 0))[0],
});

// Keep selection IDs: surface assignments must survive changes within a group.
export const removeSelectedMembers = (items, ids) => items.flatMap((item) => {
  if (!item.__isComponentGroup) return ids.has(item.id) ? [] : [item];
  if (item.__isGroupCollection) {
    const children = removeSelectedMembers(item.__childGroups, ids);
    return children.length ? [makeGroupCollection(children, item.id)] : [];
  }
  const members = item.__groupMembers.filter((member) => !ids.has(member.id));
  return members.length === item.__groupMembers.length ? [item] : members.length ? [withMembers(item, members)] : [];
});

export const toggleMemberSelection = (items, item) => {
  const members = item.__isComponentGroup ? item.__groupMembers : [item];
  if (isItemFullySelected(items, item)) return removeSelectedMembers(items, new Set(members.map((member) => member.id)));
  const selected = selectedMemberIds(items);
  const missing = members.filter((member) => !selected.has(member.id));
  if (!item.__isComponentGroup) return [...items, item];
  const addition = missing.length === members.length ? item : {
    ...withMembers(item, missing), id: structureGroupSelectionId(item.__groupKey, missing),
  };
  return [...items, { ...addition, __groupSelectionNumber: 1 + Math.max(0, ...items
    .filter((selectedItem) => selectedItem.__groupKey === addition.__groupKey)
    .map((selectedItem) => selectedItem.__groupSelectionNumber || 1)) }];
};
