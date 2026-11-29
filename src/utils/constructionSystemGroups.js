import groupsData from '../data/construction_system_groups.json';
import { getComponentStructureTypeId, getComponentStructureTypeLabel } from './componentStructureType';

const groups = groupsData.groups;
const groupBySystem = new Map(groups.flatMap((group) => group.systemIds.map((id) => [id, group.id])));
const groupsById = new Map(groups.map((group) => [group.id, group]));

export const getConstructionSystemGroupId = (systemId) => groupBySystem.get(systemId) ?? systemId;

export const getComponentStructureGroupId = (component) =>
  getConstructionSystemGroupId(getComponentStructureTypeId(component));

// Saved filters previously contained individual system IDs. Keep their families selected.
export const normalizeStructureGroupSelection = (selection) =>
  [...new Set((selection ?? []).map(getConstructionSystemGroupId).filter(Boolean))];

export const getComponentStructureGroupOptions = (components, lang = 'fr') =>
  [...new Set((components ?? []).map(getComponentStructureGroupId).filter(Boolean))]
    .map((id) => {
      const labels = groupsById.get(id)?.label;
      return { value: id, label: labels?.[lang] ?? labels?.fr ?? getComponentStructureTypeLabel(id, lang) };
    })
    .sort((a, b) => a.label.localeCompare(b.label, lang, { sensitivity: 'base' }));
