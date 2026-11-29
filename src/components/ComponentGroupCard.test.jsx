import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ComponentGroupCard from './ComponentGroupCard';
import ComponentCard from './ComponentCard';

vi.mock('./Graphic', () => ({ DEFAULT_PX_PER_MM_X: 1, ViewSVG: () => <svg /> }));
afterEach(cleanup);

const group = {
  __groupTitle: 'Structure test',
  __groupMembers: [
    { id: 'a', categoryId: 'floor_assembly', thickness_mm: 250, uValue_W_m2K: 0.15, structure: { layers: [] } },
    { id: 'b', categoryId: 'floor_assembly', thickness_mm: 600, uValue_W_m2K: 0.3, structure: { layers: [] } },
  ],
};

describe('group card ranges in the component card layout', () => {
  it('uses the short selection and ignore labels for groups', () => {
    const onIgnore = vi.fn();
    render(<ComponentGroupCard group={group} selected={false} onToggle={() => {}} onIgnore={onIgnore} />);
    expect(screen.getByRole('checkbox', { name: 'Sélectionner' })).not.toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ignore' }));
    expect(onIgnore).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Ignorer le groupe')).not.toBeInTheDocument();
  });

  it('offers Ignorer on individual cards with the correct state and action', () => {
    const onIgnore = vi.fn();
    render(<ComponentCard item={group.__groupMembers[0]} selected={false} onToggle={() => {}} ignored onIgnore={onIgnore} />);
    expect(screen.getByRole('checkbox', { name: 'Sélectionner' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ignorer' })).toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ignorer' }));
    expect(onIgnore).toHaveBeenCalledWith(false);
  });
  it('marks only the failing endpoint red and bold', () => {
    render(<ComponentGroupCard group={group} getItemFilterFailures={(item) => new Set(item.id === 'b' ? ['uValue', 'thickness'] : [])} />);
    expect(screen.getByText('600')).toHaveStyle({ color: '#c62828', fontWeight: 800 });
    expect(screen.getByText('0.300')).toHaveStyle({ color: '#c62828', fontWeight: 800 });
    expect(screen.getByText('250')).not.toHaveStyle({ color: '#c62828' });
    expect(screen.getByText('0.150')).not.toHaveStyle({ color: '#c62828' });
    expect(screen.getByText('2 variantes')).toBeInTheDocument();
  });

  it('marks both endpoints when both fail and leaves N/A without units', () => {
    render(<ComponentGroupCard group={group} getItemFilterFailures={() => new Set(['thickness'])} />);
    expect(screen.getByText('250')).toHaveStyle({ color: '#c62828' });
    expect(screen.getByText('600')).toHaveStyle({ color: '#c62828' });
    expect(screen.getAllByText('N/A').every((node) => !node.textContent.includes('kg'))).toBe(true);
  });
});
