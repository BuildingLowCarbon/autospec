import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BuildingFilterCriteria from './BuildingFilterCriteria';

afterEach(cleanup);

describe('building criterion menu', () => {
  it('shows values and toggles criteria independently', () => {
    const onChange = vi.fn();
    render(<BuildingFilterCriteria options={[
      { id: 'fire', label: 'Feu', value: 'R60' },
      { id: 'rw', label: 'Rw min.', value: '54 dB' },
    ]} enabled={(id) => id !== 'rw'} onChange={onChange} />);
    fireEvent.click(screen.getByText('Critères (1/2)'));
    expect(screen.getByRole('checkbox', { name: 'Feu : R60' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Rw min. : 54 dB' })).not.toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Feu : R60' }));
    expect(onChange).toHaveBeenCalledWith('fire', false);
  });
});
