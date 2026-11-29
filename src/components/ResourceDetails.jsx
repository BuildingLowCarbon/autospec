import React from 'react';
import { dashboardFieldLabel } from '../page/dashboard/dashboardI18n';
import { resourceNumber, resourceUnit } from '../utils/resourceLocalization';
import './ResourceDetails.css';

const TEXT = {
  fr: { material: 'Matériau', product: 'Produit', loading: 'Chargement…', missing: 'Cette fiche est introuvable.', error: 'Impossible de charger cette fiche.', unnamed: 'Sans nom', back: 'Retour aux composants', edit: 'Modifier / dupliquer', login: 'Connectez-vous pour accéder à cette fonction', references: 'Références', properties: 'Propriétés physiques', declared: 'Propriétés déclarées', calculated: 'Propriétés calculées', environmental: 'Impact environnemental', composition: 'Composition', workingtitle: 'Titre de travail', kbobName: 'Libellé KBOB', source: 'Source', role: 'Rôle', quantity: 'Quantité', unit: 'Unité', dimensions: 'Dimensions (épaisseur × largeur × longueur)', density: 'Masse volumique', conductivity: 'Conductivité thermique λ', thickness: 'Épaisseur', matrix: 'Matrice', reinforcement: 'Armature', filler: 'Charge', binder: 'Liant', other: 'Autre', remaining: 'Complément du volume' },
  de: { material: 'Material', product: 'Produkt', loading: 'Wird geladen…', missing: 'Dieser Eintrag wurde nicht gefunden.', error: 'Dieser Eintrag konnte nicht geladen werden.', unnamed: 'Ohne Namen', back: 'Zurück zu den Bauteilen', edit: 'Bearbeiten / duplizieren', login: 'Melden Sie sich an, um diese Funktion zu nutzen', references: 'Referenzen', properties: 'Physikalische Eigenschaften', declared: 'Deklarierte Eigenschaften', calculated: 'Berechnete Eigenschaften', environmental: 'Umweltauswirkungen', composition: 'Zusammensetzung', workingtitle: 'Arbeitstitel', kbobName: 'KBOB-Bezeichnung', source: 'Quelle', role: 'Funktion', quantity: 'Menge', unit: 'Einheit', dimensions: 'Abmessungen (Dicke × Breite × Länge)', density: 'Dichte', conductivity: 'Wärmeleitfähigkeit λ', thickness: 'Dicke', matrix: 'Matrix', reinforcement: 'Bewehrung', filler: 'Füllstoff', binder: 'Bindemittel', other: 'Andere', remaining: 'Restvolumen' },
  en: { material: 'Material', product: 'Product', loading: 'Loading…', missing: 'This item could not be found.', error: 'This item could not be loaded.', unnamed: 'Unnamed', back: 'Back to components', edit: 'Edit / duplicate', login: 'Sign in to use this feature', references: 'References', properties: 'Physical properties', declared: 'Declared properties', calculated: 'Calculated properties', environmental: 'Environmental impact', composition: 'Composition', workingtitle: 'Working title', kbobName: 'KBOB name', source: 'Source', role: 'Role', quantity: 'Quantity', unit: 'Unit', dimensions: 'Dimensions (thickness × width × length)', density: 'Density', conductivity: 'Thermal conductivity λ', thickness: 'Thickness', matrix: 'Matrix', reinforcement: 'Reinforcement', filler: 'Filler', binder: 'Binder', other: 'Other', remaining: 'Remaining volume' },
  it: { material: 'Materiale', product: 'Prodotto', loading: 'Caricamento…', missing: 'Questa scheda non è stata trovata.', error: 'Impossibile caricare questa scheda.', unnamed: 'Senza nome', back: 'Torna ai componenti', edit: 'Modifica / duplica', login: 'Accedi per utilizzare questa funzione', references: 'Riferimenti', properties: 'Proprietà fisiche', declared: 'Proprietà dichiarate', calculated: 'Proprietà calcolate', environmental: 'Impatto ambientale', composition: 'Composizione', workingtitle: 'Titolo di lavoro', kbobName: 'Nome KBOB', source: 'Fonte', role: 'Ruolo', quantity: 'Quantità', unit: 'Unità', dimensions: 'Dimensioni (spessore × larghezza × lunghezza)', density: 'Densità', conductivity: 'Conducibilità termica λ', thickness: 'Spessore', matrix: 'Matrice', reinforcement: 'Armatura', filler: 'Riempitivo', binder: 'Legante', other: 'Altro', remaining: 'Volume rimanente' },
};
export const resourceDetailText = (lang) => TEXT[lang] || TEXT.fr;

const IT_FIELDS = {
  id: 'Identificativo', kbobId: 'Identificativo KBOB', siaId: 'Identificativo SIA', materialTypeId: 'Tipo di materiale',
  materialcategoryId: 'Categoria del materiale', productTypeId: 'Tipo di prodotto', productCategoryId: 'Categoria del prodotto', functionId: 'Funzione',
  density_kg_m3: 'Densità (kg/m³)', thickness_mm: 'Spessore (mm)', thermalConductivity_W_mK: 'Conducibilità termica (W/mK)',
  specificHeat_Wh_kgK: 'Calore specifico (Wh/kgK)', specificHeat_J_kgK: 'Calore specifico (J/kgK)',
  waterVaporDiffusionResistanceCoefficientDry: 'Resistenza alla diffusione del vapore, secco',
  waterVaporDiffusionResistanceCoefficientWet: 'Resistenza alla diffusione del vapore, umido',
  fireClassification: 'Classificazione al fuoco', reactionToFire: 'Reazione al fuoco',
};
export const resourceFieldLabel = (key, lang) => (lang === 'it' && IT_FIELDS[key]) || dashboardFieldLabel(key, lang);

export const PHYSICAL_FIELDS = [
  'density_kg_m3', 'thickness_mm', 'thermalConductivity_W_mK', 'specificHeat_Wh_kgK', 'specificHeat_J_kgK',
  'waterVaporDiffusionResistanceCoefficientDry', 'waterVaporDiffusionResistanceCoefficientWet', 'fireClassification', 'reactionToFire',
];

export function DetailSection({ title, children }) {
  return <section className="resource-section"><h2>{title}</h2>{children}</section>;
}

export function DetailRows({ rows }) {
  return <dl className="resource-facts">{rows.map(([label, value], index) => <div key={`${label}:${index}`}><dt>{label}</dt><dd>{value === null || value === undefined || value === '' ? 'N/A' : value}</dd></div>)}</dl>;
}

export const physicalRows = (item, lang, fields = PHYSICAL_FIELDS) => fields.map((key) => [
  resourceFieldLabel(key, lang), typeof item?.[key] === 'number' ? resourceNumber(item[key], lang, 4) : item?.[key],
]);

export function DetailMetric({ label, value, unit }) {
  return <div className="resource-metric"><span>{label}</span><strong>{value}{value !== 'N/A' && unit ? <small> {unit}</small> : null}</strong></div>;
}

export function ImpactSummary({ indicators, lang }) {
  const t = resourceDetailText(lang);
  return <DetailSection title={t.environmental}>
    <div className="resource-metrics">{[['GWP', 'gwp'], ['GWP-pro', 'gwpPro'], ['GWP-dis', 'gwpDis']].map(([label, key]) =>
      <DetailMetric key={key} label={label} value={resourceNumber(indicators[key], lang, 4)} unit={`kg CO₂-eq/${resourceUnit(indicators.ref) || t.unit.toLowerCase()}`} />)}</div>
  </DetailSection>;
}
