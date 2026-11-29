import React from 'react';

export default function BuildingFilterCriteria({ options, enabled, onChange }) {
  return (
    <details className="building-filter-criteria">
      <summary>Critères ({options.filter((option) => enabled(option.id)).length}/{options.length})</summary>
      <div className="building-filter-criteria-menu">
        {options.map((option) => <label key={option.id}>
          <input type="checkbox" checked={enabled(option.id)} onChange={(event) => onChange(option.id, event.target.checked)} />
          <span>{option.label} : <strong>{option.value}</strong></span>
        </label>)}
      </div>
    </details>
  );
}
