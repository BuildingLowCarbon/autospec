import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LangContext from '../context/LangContext';
import Statistics from './Statistics';
import loadComponents, { fetchDbSources } from '../utils/loadComponents';

vi.mock('../components/Header', () => ({ default: () => <nav>Header</nav> }));
vi.mock('../utils/loadComponents', () => ({ default: vi.fn(), fetchDbSources: vi.fn() }));

const sourceData = [{ file: 'btk', label: 'BauTeilKatalog' }, { file: 'lignum', label: 'Lignum' }];
const componentData = [
  { id: 'a', categoryId: 'foundation', __sourceFile: 'btk', gwp_kgco2e_m2: 120, structure: { systemTypeId: 'concrete' } },
  { id: 'b', categoryId: 'outer_wall', subcategoryId: 'below_ground', __sourceFile: 'lignum', gwp_kgco2e_m2: 60, structure: { systemTypeId: 'stud' } },
];
const mount = () => render(<MemoryRouter><LangContext.Provider value={{ lang: 'fr' }}><Statistics /></LangContext.Provider></MemoryRouter>);

beforeEach(() => {
  localStorage.clear();
  vi.mocked(loadComponents).mockResolvedValue(componentData);
  vi.mocked(fetchDbSources).mockResolvedValue(sourceData);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Statistics page', () => {
  it('shows budgets even when the sum of means exceeds the reference', async () => {
    localStorage.setItem('autospec-statistics-v1', JSON.stringify({ means: { foundations: '2', floors: '1' }, total: '1' }));
    const { container } = mount();
    await screen.findByText('GWP des 2 macro-composants par poste et groupe de typologies');
    expect(screen.getByText('300 %')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(container.querySelectorAll('line > title')).toHaveLength(12);
  });
  it('plots components with all ten posts, filters databases, and preserves inputs', async () => {
    const { container } = mount();
    await screen.findByText('GWP des 2 macro-composants par poste et groupe de typologies');
    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(screen.getAllByRole('spinbutton', { name: /^Moyenne —/ })).toHaveLength(10);
    fireEvent.change(screen.getByLabelText(/^Somme de référence globale/), { target: { value: '10' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Moyenne — Fondations, radiers' }), { target: { value: '2' } });
    expect(container.querySelectorAll('line > title')).toHaveLength(6);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Lignum' }));
    expect(container.querySelectorAll('circle')).toHaveLength(1);
    expect(screen.getByRole('spinbutton', { name: 'Moyenne — Fondations, radiers' })).toHaveValue(2);
    await waitFor(() => expect(JSON.parse(localStorage.getItem('autospec-statistics-v1')).selectedSources).toEqual(['btk']));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Toutes' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Toutes' }));
    expect(container.querySelectorAll('circle')).toHaveLength(0);
  });

  it('restores saved inputs and keeps an explicitly empty source selection empty', async () => {
    localStorage.setItem('autospec-statistics-v1', JSON.stringify({ selectedSources: [], means: { foundations: '2' }, total: '10', ratios: { foundations: 0.5 } }));
    const { container } = mount();
    await screen.findByText('GWP des 0 macro-composants par poste et groupe de typologies');
    expect(container.querySelectorAll('circle')).toHaveLength(0);
    expect(screen.getByRole('spinbutton', { name: 'Moyenne — Fondations, radiers' })).toHaveValue(2);
    expect(screen.getByRole('spinbutton', { name: 'Surface du poste / SRE — Fondations, radiers' })).toHaveValue(0.5);
    expect(screen.getByRole('button', { name: 'Exporter CSV' })).toBeDisabled();
  });

  it('downloads only the selected post and currently selected databases', async () => {
    const create = vi.fn(() => 'blob:test');
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    mount();
    await screen.findByText('GWP des 2 macro-composants par poste et groupe de typologies');
    fireEvent.change(screen.getByRole('combobox', { name: 'Poste' }), { target: { value: 'foundations' } });
    fireEvent.click(screen.getByRole('button', { name: 'Exporter CSV' }));
    expect(create).toHaveBeenCalledOnce();
    expect(create.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(click).toHaveBeenCalledOnce();
    expect(click.mock.instances[0].download).toBe('autospec-statistiques-foundations.csv');
    await waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:test'));
  });
});
