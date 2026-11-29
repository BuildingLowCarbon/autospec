import React, { useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header';
import LangContext from '../context/LangContext';
import { useAuth } from '../context/AuthContext';
import loadMaterials from '../utils/loadMaterials';
import { getKbobIndicators, getKbobName } from '../utils/kbobIndicators';
import { localizedResourceField, resourceNumber } from '../utils/resourceLocalization';
import { DetailMetric, DetailRows, DetailSection, ImpactSummary, physicalRows, resourceDetailText, resourceFieldLabel } from '../components/ResourceDetails';

export default function Material() {
  const { id } = useParams();
  const { lang } = useContext(LangContext);
  const { user, loading: authLoading } = useAuth();
  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [authMessage, setAuthMessage] = useState(false);
  const t = resourceDetailText(lang);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    loadMaterials().then((items) => {
      if (active) setMaterial(items.find((item) => String(item.id) === String(id)) || null);
    }).catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const name = localizedResourceField(material, lang) || t.unnamed;
  const description = localizedResourceField(material, lang, 'description');
  const references = material ? [
    [t.workingtitle, localizedResourceField(material, lang, 'workingtitle')],
    [resourceFieldLabel('id', lang), <code>{material.id}</code>],
    [resourceFieldLabel('kbobId', lang), material.kbobId],
    [t.kbobName, getKbobName(material.kbobId, lang)],
    [resourceFieldLabel('siaId', lang), material.siaId],
    ...['materialTypeId', 'materialcategoryId', 'functionId'].map((key) => [resourceFieldLabel(key, lang), material[key]]),
    [t.source, [material.source?.name || material.source?.databaseId, material.source?.externalId].filter(Boolean).join(' · ')],
  ] : [];

  return <>
    <Header />
    <main className="resource-page">
      <Link to="/">← {t.back}</Link>
      {loading || error || !material ? <p role="status">{loading ? t.loading : error ? t.error : t.missing}</p> : <>
        <header className="resource-heading">
          <div><span className="resource-kind">{t.material}</span><h1>{name}</h1>{description ? <p className="resource-description">{description}</p> : null}</div>
          <div>
            {user ? <Link className="resource-edit" to={`/material-custom/${material.id}`}>{t.edit}</Link>
              : <button type="button" className="resource-edit" disabled={authLoading} onClick={() => setAuthMessage(true)}>{t.edit}</button>}
            {authMessage ? <p role="status" className="resource-auth-message">{t.login}</p> : null}
          </div>
        </header>
        <div className="resource-metrics">
          <DetailMetric label={t.density} value={resourceNumber(material.density_kg_m3, lang, 1)} unit="kg/m³" />
          <DetailMetric label={t.conductivity} value={resourceNumber(material.thermalConductivity_W_mK, lang, 3)} unit="W/mK" />
          <DetailMetric label={t.thickness} value={resourceNumber(material.thickness_mm, lang, 1)} unit="mm" />
        </div>
        <ImpactSummary indicators={getKbobIndicators(material.kbobId)} lang={lang} />
        <div className="resource-columns">
          <DetailSection title={t.properties}><DetailRows rows={physicalRows(material, lang)} /></DetailSection>
          <DetailSection title={t.references}><DetailRows rows={references} /></DetailSection>
        </div>
      </>}
    </main>
  </>;
}
