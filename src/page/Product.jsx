import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header';
import LangContext from '../context/LangContext';
import loadProducts from '../utils/loadProducts';
import loadMaterials from '../utils/loadMaterials';
import { calculateProductKbobIndicators, getKbobName } from '../utils/kbobIndicators';
import { localizedResourceField, resourceNumber, resourceUnit } from '../utils/resourceLocalization';
import { DetailMetric, DetailRows, DetailSection, ImpactSummary, PHYSICAL_FIELDS, physicalRows, resourceDetailText, resourceFieldLabel } from '../components/ResourceDetails';

export default function Product() {
  const { id } = useParams();
  const { lang } = useContext(LangContext);
  const [product, setProduct] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const t = resourceDetailText(lang);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    Promise.all([loadProducts(), loadMaterials()]).then(([products, mats]) => {
      if (!active) return;
      setMaterials(mats);
      setProduct(products.find((item) => String(item.id) === String(id)) || null);
    }).catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const materialById = useMemo(() => new Map(materials.map((material) => [String(material.id), material])), [materials]);
  const indicators = useMemo(() => calculateProductKbobIndicators(product, materials), [product, materials]);
  const name = localizedResourceField(product, lang) || t.unnamed;
  const description = localizedResourceField(product, lang, 'description');
  const dimensionFields = ['thickness_mm', 'width_mm', 'length_mm'];
  const dimensions = product?.dimensions && dimensionFields.some((key) => product.dimensions[key] !== null && product.dimensions[key] !== undefined)
    ? `${dimensionFields.map((key) => resourceNumber(product.dimensions[key], lang, 2)).join(' × ')} mm` : null;
  const references = product ? [
    [t.workingtitle, localizedResourceField(product, lang, 'workingtitle')],
    [resourceFieldLabel('id', lang), <code>{product.id}</code>],
    [t.unit, resourceUnit(product.unit)],
    [resourceFieldLabel('kbobId', lang), product.kbobId],
    [t.kbobName, getKbobName(product.kbobId, lang)],
    [resourceFieldLabel('siaId', lang), product.siaId],
    ...['productTypeId', 'productCategoryId', 'functionId'].map((key) => [resourceFieldLabel(key, lang), product[key]]),
    [t.dimensions, dimensions],
    [t.source, [product.source?.name || product.source?.databaseId, product.source?.externalId].filter(Boolean).join(' · ')],
  ] : [];

  const materialLink = (reference) => {
    const material = materialById.get(String(reference?.id));
    const label = localizedResourceField(material, lang) || localizedResourceField(reference, lang) || reference?.id || t.material;
    return reference?.id ? <Link to={`/material/${reference.id}`}>{label}</Link> : label;
  };

  return <>
    <Header />
    <main className="resource-page">
      <Link to="/">← {t.back}</Link>
      {loading || error || !product ? <p role="status">{loading ? t.loading : error ? t.error : t.missing}</p> : <>
        <header className="resource-heading"><div><span className="resource-kind">{t.product}</span><h1>{name}</h1>{description ? <p className="resource-description">{description}</p> : null}</div></header>
        <div className="resource-metrics">
          <DetailMetric label={t.density} value={resourceNumber(product.declaredProperties?.density_kg_m3 ?? product.calculatedProperties?.density_kg_m3, lang, 1)} unit="kg/m³" />
          <DetailMetric label={t.conductivity} value={resourceNumber(product.declaredProperties?.thermalConductivity_W_mK ?? product.calculatedProperties?.thermalConductivity_W_mK, lang, 3)} unit="W/mK" />
          <DetailMetric label={t.unit} value={resourceUnit(product.unit) || 'N/A'} />
        </div>
        <ImpactSummary indicators={indicators} lang={lang} />
        <div className="resource-columns">
          <DetailSection title={t.declared}><DetailRows rows={physicalRows(product.declaredProperties, lang, PHYSICAL_FIELDS.filter((key) => key !== 'thickness_mm'))} /></DetailSection>
          <DetailSection title={t.calculated}><DetailRows rows={physicalRows(product.calculatedProperties, lang, ['density_kg_m3', 'thermalConductivity_W_mK', 'specificHeat_Wh_kgK', 'specificHeat_J_kgK'])} /></DetailSection>
        </div>
        {product.composition?.length > 0 ? <DetailSection title={t.composition}>
          <div className="resource-table-scroll"><table className="resource-composition">
            <thead><tr><th>{t.material}</th><th>{t.role}</th><th>{t.quantity}</th></tr></thead>
            <tbody>{product.composition.map((item, index) => {
              const material = materialById.get(String(item.material?.id));
              const kbobId = material?.kbobId || item.material?.kbobId;
              return <tr key={index}>
                <td>{materialLink(item.material)}{kbobId ? <small>KBOB {kbobId} · {getKbobName(kbobId, lang) || 'N/A'}</small> : null}</td>
                <td>{t[item.role] || item.role || 'N/A'}</td>
                <td>{resourceNumber(item.quantity?.value, lang, 3)}{item.quantity?.value !== null && item.quantity?.value !== undefined ? ` ${resourceUnit(item.quantity?.unit)}` : ''}{item.fill_strategy === 'remainder_volume' ? <small>{t.remaining}</small> : null}</td>
              </tr>;
            })}</tbody>
          </table></div>
        </DetailSection> : null}
        <DetailSection title={t.references}><DetailRows rows={references} /></DetailSection>
      </>}
    </main>
  </>;
}
