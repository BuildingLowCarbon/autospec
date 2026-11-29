import React from 'react';
import { Link } from 'react-router-dom';
import {
  STATISTICS_FAMILIES, STATISTICS_POSTS, TBZ_BUDGETS, chartBudget, chartComponentImpact,
  statisticsComponentName, statisticsJitter,
} from '../utils/componentStatistics';

const format = (value) => value.toLocaleString('en-CH', { maximumFractionDigits: 3 });
const labelLines = (label) => {
  const lines = [''];
  label.split(' ').forEach((word) => {
    if (`${lines.at(-1)} ${word}`.trim().length > 28) lines.push(word);
    else lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim();
  });
  return lines;
};

export default function StatisticsChart({ records, means, total, ratios, unit, lang = 'fr', sources }) {
  const points = records.filter((record) => record.postId && chartComponentImpact(record, unit, ratios) !== null);
  const budgets = STATISTICS_POSTS.flatMap((post, row) => TBZ_BUDGETS.map((budget) => ({
    ...budget, post, row, impact: chartBudget(means, total, post.id, budget.value, unit, ratios),
  }))).filter((budget) => budget.impact !== null);
  const values = [...points.map((point) => chartComponentImpact(point, unit, ratios)), ...budgets.map((budget) => budget.impact)];
  const rawMin = Math.min(0, ...values);
  const rawMax = Math.max(unit === 'element60' ? 1 : 0.1, ...values);
  const roughStep = (rawMax - rawMin) / 6;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= roughStep);
  const min = Math.floor(rawMin / step) * step;
  const max = Math.ceil(rawMax / step) * step;
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => min + index * step);
  const width = 1250, left = 275, right = 32, top = 26, rowHeight = 62;
  const bottom = top + STATISTICS_POSTS.length * rowHeight;
  const x = (value) => left + (value - min) / (max - min) * (width - left - right);
  const y = (index) => top + rowHeight * (index + 0.5);
  const axisLabel = unit === 'element60'
    ? 'GWP du composant [kg CO₂-eq/m² d’élément (60 ans)]'
    : 'GWP rapporté à la SRE [kg CO₂-eq/(m² SRE·an)]';

  return (
    <section className="statistics-panel statistics-chart-panel">
      <h2>GWP des {points.length} macro-composants par poste et groupe de typologies</h2>
      <div className="statistics-chart-scroll">
        <svg viewBox={`0 0 ${width} ${bottom + 70}`} role="img" aria-label="GWP des composants par poste et groupe de typologies, comparé aux budgets TBZ">
          <desc>Chaque point représente un composant. Les traits noirs représentent les budgets TBZ de 2025 à 2050. Survolez un point pour ses détails et cliquez pour ouvrir le composant.</desc>
          {STATISTICS_POSTS.map((post, index) => <rect key={post.id} x={left} y={top + index * rowHeight} width={width - left - right} height={rowHeight} fill={index % 2 ? '#f7f9f8' : '#fff'} />)}
          {ticks.map((tick) => <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={top} y2={bottom} stroke="#dfe4e1" />
            <text x={x(tick)} y={bottom + 24} textAnchor="middle" className="statistics-axis-text">{format(tick)}</text>
          </g>)}
          {STATISTICS_POSTS.map((post, index) => {
            const lines = labelLines(post.label);
            const count = points.filter((point) => point.postId === post.id).length;
            return <g key={post.id}>
              <text x={left - 60} y={y(index) - (lines.length - 1) * 7} textAnchor="end" className="statistics-axis-text">
                {lines.map((line, lineIndex) => <tspan key={lineIndex} x={left - 60} dy={lineIndex ? 15 : 0}>{line}</tspan>)}
              </text>
              <text x={left - 10} y={y(index) + 4} textAnchor="end" className="statistics-count">n={count}</text>
            </g>;
          })}
          {points.map((record) => {
            const value = chartComponentImpact(record, unit, ratios);
            const family = STATISTICS_FAMILIES.find((entry) => entry.id === record.familyId);
            const row = STATISTICS_POSTS.findIndex((post) => post.id === record.postId);
            const source = sources.find((entry) => entry.file === record.component.__sourceFile)?.label || '';
            const tooltip = `${statisticsComponentName(record.component, lang)} (${record.component.id})\n${source} · ${family.label[lang] || family.label.fr}\n${format(value)} ${unit === 'element60' ? 'kg CO₂-eq/m² (60 ans)' : 'kg CO₂-eq/(m² SRE·an)'}`;
            return <Link key={`${record.component.__sourceFile}:${record.component.id}`} to={`/element/${encodeURIComponent(record.component.id)}`} aria-label={tooltip}>
              <circle cx={x(value)} cy={y(row) + statisticsJitter(`${record.component.__sourceFile}:${record.component.id}`) * 36} r={3.2} fill={family.color} fillOpacity={0.78} stroke="#fff" strokeWidth={0.5}>
                <title>{tooltip}</title>
              </circle>
            </Link>;
          })}
          {budgets.map((budget) => <line key={`${budget.post.id}:${budget.year}`} x1={x(budget.impact)} x2={x(budget.impact)} y1={y(budget.row) - 24} y2={y(budget.row) + 24} stroke="#161d19" strokeWidth={1.6} strokeDasharray={budget.dash}>
            <title>{budget.post.label} — Budget TBZ {budget.year} : {format(budget.impact)}</title>
          </line>)}
          <line x1={left} x2={width - right} y1={bottom} y2={bottom} stroke="#a1aaa5" />
          <text x={(left + width - right) / 2} y={bottom + 55} textAnchor="middle" className="statistics-axis-text">{axisLabel}</text>
        </svg>
      </div>
      <div className="statistics-legend" aria-label="Groupes de typologies">
        {STATISTICS_FAMILIES.map((family) => <span key={family.id}><i style={{ background: family.color }} />{family.label[lang] || family.label.fr}</span>)}
      </div>
      <div className="statistics-legend" aria-label="Budgets TBZ">
        {TBZ_BUDGETS.map((budget) => <span key={budget.year}><svg width="36" height="12" aria-hidden="true"><line x1="0" x2="36" y1="6" y2="6" stroke="#161d19" strokeWidth="2" strokeDasharray={budget.dash} /></svg>Budget TBZ {budget.year}</span>)}
      </div>
      <p className="statistics-note">Survolez un point pour afficher ses détails, cliquez pour ouvrir le composant. Les postes sans composant restent affichés.</p>
    </section>
  );
}
