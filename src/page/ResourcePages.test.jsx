import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Material from './Material';
import Product from './Product';
import LangContext from '../context/LangContext';
import loadMaterials from '../utils/loadMaterials';
import loadProducts from '../utils/loadProducts';
import { getKbobName } from '../utils/kbobIndicators';

vi.mock('../components/Header', () => ({ default: () => <nav>Header</nav> }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock('../utils/loadMaterials', () => ({ default: vi.fn() }));
vi.mock('../utils/loadProducts', () => ({ default: vi.fn() }));

const material = {
  id: 'material', workingtitle: 'Raw material', kbobId: '01.001', density_kg_m3: 2150, thickness_mm: null,
  translations: { fr: { name: 'Matériau français', description: 'Description française' },
    de: { name: 'Deutsches Material', workingtitle: 'Arbeitstitel Material', description: 'Deutsche Beschreibung' } },
};
const product = {
  id: 'product', workingtitle: 'Raw product', kbobId: '01.002', unit: 'm3',
  translations: { fr: { name: 'Produit français' }, de: { name: 'Deutsches Produkt', workingtitle: 'Arbeitstitel Produkt' } },
  composition: [{ material: { id: 'material', workingtitle: 'Stale material reference' }, role: 'reinforcement', quantity: { value: 60, unit: 'kg_m3' } }],
};

const tree = (path, lang) => <MemoryRouter initialEntries={[path]}><LangContext.Provider value={{ lang }}><Routes>
  <Route path="/material/:id" element={<Material />} /><Route path="/product/:id" element={<Product />} />
</Routes></LangContext.Provider></MemoryRouter>;

beforeEach(() => {
  vi.mocked(loadMaterials).mockResolvedValue([material]);
  vi.mocked(loadProducts).mockResolvedValue([product]);
});
afterEach(cleanup);

describe('material and product detail pages', () => {
  it('updates the material name, description, working title and KBOB label on language change', async () => {
    const view = render(tree('/material/material', 'fr'));
    await screen.findByRole('heading', { level: 1, name: 'Matériau français' });
    expect(screen.getByText('Description française')).toBeInTheDocument();
    expect(screen.getByText(getKbobName('01.001', 'fr'))).toBeInTheDocument();
    expect(screen.queryByText('Raw material')).not.toBeInTheDocument();
    view.rerender(tree('/material/material', 'de'));
    expect(screen.getByRole('heading', { level: 1, name: 'Deutsches Material' })).toBeInTheDocument();
    expect(screen.getByText('Arbeitstitel Material')).toBeInTheDocument();
    expect(screen.getByText('Deutsche Beschreibung')).toBeInTheDocument();
    expect(screen.getByText(getKbobName('01.001', 'de'))).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Umweltauswirkungen' })).toBeInTheDocument();
  });

  it('keeps the sign-in prompt for material editing', async () => {
    render(tree('/material/material', 'fr'));
    await screen.findByRole('heading', { level: 1, name: 'Matériau français' });
    fireEvent.click(screen.getByRole('button', { name: 'Modifier / dupliquer' }));
    expect(screen.getByRole('status')).toHaveTextContent('Connectez-vous pour accéder à cette fonction');
  });

  it('localizes the product and its linked material, including KBOB names and units', async () => {
    render(tree('/product/product', 'de'));
    await screen.findByRole('heading', { level: 1, name: 'Deutsches Produkt' });
    expect(screen.getByText('Arbeitstitel Produkt')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Deutsches Material' })).toHaveAttribute('href', '/material/material');
    expect(screen.getByText('Bewehrung')).toBeInTheDocument();
    expect(screen.getByText('60 kg/m³')).toBeInTheDocument();
    expect(screen.getByText(getKbobName('01.002', 'de'))).toBeInTheDocument();
    expect(screen.queryByText('Raw product')).not.toBeInTheDocument();
    expect(screen.queryByText('Stale material reference')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Deklarierte Eigenschaften' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Berechnete Eigenschaften' })).toBeInTheDocument();
  });

  it('shows a missing-item message rather than staying in loading state', async () => {
    render(tree('/material/unknown', 'it'));
    expect(await screen.findByRole('status')).toHaveTextContent(/Caricamento|Questa scheda/);
    await screen.findByText('Questa scheda non è stata trovata.');
  });
});
