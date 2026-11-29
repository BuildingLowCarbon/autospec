import React from 'react';
import ComponentPreviewViews from './ComponentPreviewViews';
import { getAcousticInsulation } from '../utils/acoustic';
import ComponentCard, { getFloorSpan, getWallLinearResistance } from './ComponentCard';

const finite = (value) => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);

function MetricRange({ items, accessor, digits, metric, failures }) {
  const values = items.map((item) => ({ item, value: finite(accessor(item)) })).filter(({ value }) => value !== null);
  if (!values.length) return <>N/A</>;
  const min = Math.min(...values.map(({ value }) => value));
  const max = Math.max(...values.map(({ value }) => value));
  const endpoint = (value) => {
    const invalid = values.some((entry) => entry.value === value && failures.get(entry.item)?.has(metric));
    return <span style={invalid ? { color: '#c62828', fontWeight: 800 } : undefined}>{value.toFixed(digits)}</span>;
  };
  return <>{endpoint(min)}{min !== max ? <>–{endpoint(max)}</> : null}</>;
}

export default function ComponentGroupCard({ group, selected, onToggle, ignored = false, onIgnore, onDetails, t = {}, lang = 'fr', getItemFilterFailures }) {
  const variants = group.__groupMembers || [];
  const representative = group.__representative || variants[0] || group;
  const failures = new Map(variants.map((item) => [item, getItemFilterFailures?.(item) ?? new Set()]));
  const definitions = [
    ['thickness', (item) => item.thickness_mm, 0],
    ['weight', (item) => item.weight_kg_m2, 0],
    ['uValue', (item) => item.uValue_W_m2K, 3],
    ['gwp', (item) => item.gwp_kgco2e_m2, 1],
    ['rw', (item) => getAcousticInsulation(item).rwCorrected, 0],
    ['lnw', (item) => getAcousticInsulation(item).lnwCorrected, 0],
    ...['R0', 'R30', 'R60'].flatMap((rating) => [
      [`span:${rating}`, (item) => getFloorSpan(item, rating), 2],
      [`linearResistance:${rating}`, (item) => getWallLinearResistance(item, rating), 1],
    ]),
  ];
  const valueOverrides = Object.fromEntries(definitions.filter(([, accessor]) => variants.some((item) => finite(accessor(item)) !== null)).map(([metric, accessor, digits]) => [metric,
    <MetricRange key={metric} items={variants} accessor={accessor} digits={digits} metric={metric} failures={failures} />,
  ]));
  const failedFire = [...new Set([...failures.values()].flatMap((set) => [...set].filter((key) => ['fireR', 'fireEI'].includes(key))))];
  return (
    <article className={`component-group-wrapper${ignored ? ' is-ignored' : ''}`}>
      <ComponentCard
        item={representative} lang={lang} selected={selected} onToggle={onToggle} onDetails={onDetails} t={t}
        titleOverride={group.__groupTitle || group.__groupFallbackName}
        subtitle={`${variants.length} variante${variants.length > 1 ? 's' : ''}`}
        valueOverrides={valueOverrides} failedFilters={failedFire}
        preview={<ComponentPreviewViews layers={representative?.structure?.layers || []} />}
        extraActions={onIgnore ? <label><input type="checkbox" checked={ignored} onChange={(event) => onIgnore(event.target.checked)} /> {t.ignore_group_label ?? 'Ignore'}</label> : null}
      />
    </article>
  );
}
