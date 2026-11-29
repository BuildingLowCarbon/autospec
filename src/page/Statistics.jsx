import React, { useContext, useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import StatisticsChart from '../components/StatisticsChart';
import LangContext from '../context/LangContext';
import loadComponents, { fetchDbSources } from '../utils/loadComponents';
import {
  STATISTICS_POSTS, TBZ_BUDGETS, allocatedBudget, statisticsAreaRatio, statisticsCsv,
  statisticsMeanSum, statisticsNumber, statisticsRecords,
} from '../utils/componentStatistics';
import './Statistics.css';

const STORAGE_KEY = 'autospec-statistics-v1';
const readSettings = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || {}; } catch { return {}; }
};
const display = (value) => value === null ? '—' : value.toLocaleString('en-CH', { maximumFractionDigits: 3 });

export default function Statistics() {
  const { lang } = useContext(LangContext);
  const [initial] = useState(readSettings);
  const [components, setComponents] = useState([]);
  const [sources, setSources] = useState([]);
  const [selectedSources, setSelectedSources] = useState(initial.selectedSources ?? []);
  const [means, setMeans] = useState(initial.means ?? {});
  const [total, setTotal] = useState(initial.total ?? '');
  const [ratios, setRatios] = useState(initial.ratios ?? {});
  const [unit, setUnit] = useState(initial.unit === 'sreAnnual' ? 'sreAnnual' : 'element60');
  const [exportPost, setExportPost] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([loadComponents(), fetchDbSources()]).then(([items, databases]) => {
      if (!active) return;
      setComponents(items);
      setSources(databases);
      setSelectedSources(Array.isArray(initial.selectedSources)
        ? initial.selectedSources.filter((file) => databases.some((source) => source.file === file))
        : databases.map((source) => source.file));
    }).catch((err) => { if (active) setError(err.message || 'Impossible de charger les composants.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initial]);

  useEffect(() => {
    if (loading || error) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ selectedSources, means, total, ratios, unit })); } catch { /* Optional browser storage. */ }
  }, [error, loading, means, ratios, selectedSources, total, unit]);

  const records = useMemo(() => statisticsRecords(components, selectedSources), [components, selectedSources]);
  const assigned = useMemo(() => records.filter((record) => record.postId), [records]);
  const missingGwp = assigned.filter((record) => record.gwp === null).length;
  const sum = statisticsMeanSum(means);
  const denominator = statisticsNumber(total);
  const invalidTotal = denominator !== null && denominator <= 0;
  const invalidRatios = STATISTICS_POSTS.some((post) => statisticsAreaRatio(ratios, post.id) === null);

  const toggleSource = (file) => setSelectedSources((current) => current.includes(file) ? current.filter((id) => id !== file) : [...current, file]);
  const exportCsv = () => {
    const csv = statisticsCsv(assigned, sources, ratios, lang, exportPost);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `autospec-statistiques-${exportPost || 'tous-les-postes'}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return <>
    <Header />
    <main className="statistics-page">
      <h1>Statistiques</h1>
      <p>Impacts carbone des composants par poste et groupe de typologies, comparés aux budgets TBZ.</p>
      <section className="statistics-panel">
        <h2>Bases de données</h2>
        <div className="statistics-sources">
          <label><input type="checkbox" disabled={!sources.length} checked={sources.length > 0 && selectedSources.length === sources.length} onChange={(event) => setSelectedSources(event.target.checked ? sources.map((source) => source.file) : [])} /> Toutes</label>
          {sources.map((source) => <label key={source.file}><input type="checkbox" checked={selectedSources.includes(source.file)} onChange={() => toggleSource(source.file)} /> {source.label}</label>)}
        </div>
        {loading ? <p role="status">Chargement des composants…</p> : <p className="statistics-note">{assigned.length} composants rattachés aux postes · {missingGwp} sans valeur GWP{records.length > assigned.length ? ` · ${records.length - assigned.length} hors des dix postes` : ''}. Les valeurs GWP manquantes restent vides dans le CSV et ne sont pas tracées.</p>}
        {error ? <p role="alert">{error}</p> : null}
        <div className="statistics-settings"><label>Unité du graphique<select value={unit} onChange={(event) => setUnit(event.target.value)}>
          <option value="element60">kg CO₂-eq/m² d’élément (60 ans)</option>
          <option value="sreAnnual">kg CO₂-eq/(m² SRE·an)</option>
        </select></label></div>
      </section>

      {!loading ? <StatisticsChart records={assigned} means={means} total={total} ratios={ratios} unit={unit} lang={lang} sources={sources} /> : null}

      <section className="statistics-panel">
        <h2>Moyennes de référence et budgets par poste</h2>
        <p>Budget annuel du poste = moyenne du poste ÷ somme de référence globale × budget TBZ de l’année.</p>
        <p className="statistics-note">Saisissez les moyennes et la somme globale dans la même unité : elles servent à répartir le budget entre les postes. La somme globale peut inclure des postes supplémentaires. Ces références ne sont pas recalculées lorsque vous changez les bases affichées.</p>
        <div className="statistics-settings">
          <label>Somme de référence globale<input type="number" min="0" step="any" value={total} onChange={(event) => setTotal(event.target.value)} placeholder="À renseigner" /><span>Même unité que les moyennes</span></label>
          <div>Somme des dix postes : <strong>{display(sum)}</strong><br />Part du budget attribuée : <strong>{denominator > 0 ? `${display(sum / denominator * 100)} %` : '—'}</strong></div>
        </div>
        {invalidTotal ? <p role="alert">La référence doit être strictement positive pour effectuer la division.</p> : null}
        {denominator === null ? <p className="statistics-note">Renseignez la somme globale et les moyennes pour afficher les traits de budget. Une moyenne laissée vide ne produit aucun trait pour ce poste.</p> : null}
        {invalidRatios ? <p role="alert">Chaque rapport de surface doit être strictement positif pour convertir le budget et le GWP dans la même unité.</p> : null}
        <div className="statistics-table-scroll"><table className="statistics-table">
          <caption>Budgets en kg CO₂-eq/(m² SRE·an). Les totaux TBZ annuels figurent dans les en-têtes.</caption>
          <thead><tr><th>Poste</th><th>Moyenne de référence</th><th>Surface du poste / SRE</th><th>Part du budget</th>{TBZ_BUDGETS.map((budget) => <th key={budget.year}>{budget.year}<small>Budget TBZ : {budget.value}</small></th>)}</tr></thead>
          <tbody>{STATISTICS_POSTS.map((post) => {
            const mean = statisticsNumber(means[post.id]);
            const share = allocatedBudget(means, total, post.id, 100);
            return <tr key={post.id}>
              <th scope="row">{post.label}</th>
              <td><input aria-label={`Moyenne — ${post.label}`} type="number" min="0" step="any" value={means[post.id] ?? ''} onChange={(event) => setMeans((current) => ({ ...current, [post.id]: event.target.value }))} placeholder="À renseigner" />{mean !== null && mean < 0 ? <span role="alert">Valeur positive ou nulle requise</span> : null}</td>
              <td><input aria-label={`Surface du poste / SRE — ${post.label}`} type="number" min="0.001" step="any" value={ratios[post.id] ?? 1} onChange={(event) => setRatios((current) => ({ ...current, [post.id]: event.target.value }))} /></td>
              <td>{share === null ? '—' : `${display(share)} %`}</td>
              {TBZ_BUDGETS.map((budget) => <td key={budget.year}>{display(allocatedBudget(means, total, post.id, budget.value))}</td>)}
            </tr>;
          })}</tbody>
        </table></div>
        <p className="statistics-note">Pour le graphique sur 60 ans : budget du poste × 60 ÷ (surface du poste / SRE). Pour le graphique annuel : GWP du composant × (surface du poste / SRE) ÷ 60. Le rapport vaut 1 par défaut ; adaptez-le à vos hypothèses de bâtiment.</p>
        <p className="statistics-note">Vos saisies et le choix des bases sont conservés dans ce navigateur. Les chapes et revêtements de sol sont rattachés aux planchers internes.</p>
      </section>

      <section className="statistics-panel">
        <h2>Exporter les composants</h2>
        <div className="statistics-export">
          <label>Poste<select value={exportPost} onChange={(event) => setExportPost(event.target.value)}><option value="">Tous les postes, dans l’ordre du graphique</option>{STATISTICS_POSTS.map((post) => <option key={post.id} value={post.id}>{post.label}</option>)}</select></label>
          <button type="button" onClick={exportCsv} disabled={loading || !assigned.some((record) => !exportPost || record.postId === exportPost)}>Exporter CSV</button>
        </div>
        <p className="statistics-note">Un composant par ligne, trié par poste, avec sa base, sa typologie, son groupe et ses impacts. Export UTF-8, séparateur point-virgule et nombres avec un point décimal.</p>
      </section>
    </main>
  </>;
}
