import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ProfileForm } from '../profile-form';
import type { DonorProfile } from '@/lib/donor/api';

vi.mock('@/lib/donor/actions', () => ({
  updateDonorProfile: vi.fn(),
  requestEmailChange: vi.fn(),
  verifyEmailChange: vi.fn(),
}));

const mockProfile: DonorProfile = {
  id: 'donor-1',
  email: 'donor@example.com',
  firstName: 'Demo',
  lastName: 'Donor',
  phone: '+919876543210',
  city: 'New Delhi',
  state: 'Delhi',
  postalCode: '110016',
  addressLine1: '456 Palm Avenue',
  addressLine2: null,
  taxIdType: 'pan',
  taxIdNumberMasked: 'XXXXXX234F',
  hasTaxId: true,
  donorCode: 'SF-100',
  country: 'India',
  totalDonated: 1000,
  donationCount: 2,
  firstDonatedAt: null,
  lastDonatedAt: null,
};

describe('ProfileForm', () => {
  it('renders the responsive State select dropdown with initial value', () => {
    render(<ProfileForm profile={mockProfile} />);

    expect(screen.getByText('State')).toBeDefined();
    const trigger = screen.getByRole('combobox');
    expect(trigger).toBeDefined();
    expect(trigger.textContent).toContain('Delhi');
  });

  it('renders with placeholder when state is empty', () => {
    render(<ProfileForm profile={{ ...mockProfile, state: null }} />);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toBeDefined();
    expect(trigger.textContent).toContain('Select state');
  });

  /*
    The PAN, back on the profile (owner, 2026-11-23): optional, never pre-filled
    (the number on file is shown masked only), and removable.
  */
  describe('the PAN', () => {
    it('is optional and never pre-filled, with the number on file shown masked', () => {
      render(<ProfileForm profile={mockProfile} />);

      const field = screen.getByLabelText('Replace it with') as HTMLInputElement;
      expect(field).not.toBeRequired();
      expect(field.value).toBe('');
      expect(field).toHaveAttribute('autocomplete', 'off');
      expect(screen.getByText('XXXXXX234F')).toBeVisible();
      expect(screen.getByLabelText('Remove my PAN')).not.toBeChecked();
    });

    it('asks for a PAN, with nothing to remove, when none is on file', () => {
      render(
        <ProfileForm profile={{ ...mockProfile, hasTaxId: false, taxIdNumberMasked: null }} />,
      );

      expect(screen.getByLabelText('Your PAN')).toHaveValue('');
      expect(screen.queryByLabelText('Remove my PAN')).toBeNull();
      expect(screen.queryByText(/on file/i)).toBeNull();
    });
  });
});
