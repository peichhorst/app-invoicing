'use client';

import { useMemo, useState } from 'react';
import { Country, State } from 'country-state-city';
import { formatInvoiceAddress, type InvoiceAddress } from '@/lib/invoice-address';

const countries = Country.getAllCountries();
const addressNames: Record<keyof InvoiceAddress, string> = { street: 'address1', suite: 'address2', city: 'city', state: 'state', postalCode: 'zip', country: 'country' };
const initialAddress: InvoiceAddress = { street: '', suite: '', city: '', state: '', postalCode: '', country: 'United States' };

/** Settings-style structured address fields using the same country/state catalog, with browser autofill and manual entry. */
export default function InvoiceAddressFields({ section, label, onChange }: {
  section: 'sender' | 'client'; label: string; onChange: (formatted: string) => void;
}) {
  const [address, setAddress] = useState<InvoiceAddress>(initialAddress);
  const selectedCountry = countries.find(country => country.name.toLowerCase() === address.country.toLowerCase() || country.isoCode.toLowerCase() === address.country.toLowerCase());
  const states = useMemo(() => selectedCountry ? State.getStatesOfCountry(selectedCountry.isoCode) : [], [selectedCountry]);
  const update = (key: keyof InvoiceAddress, value: string) => {
    const next = { ...address, [key]: value };
    if (key === 'country') {
      const country = countries.find(c => c.name.toLowerCase() === value.toLowerCase() || c.isoCode.toLowerCase() === value.toLowerCase());
      if (country && selectedCountry && country.isoCode !== selectedCountry.isoCode) next.state = '';
    }
    setAddress(next); onChange(formatInvoiceAddress(next));
  };
  const input = (key: keyof InvoiceAddress, text: string, placeholder: string, token: string, list?: string) => (
    <label className="block min-w-0 text-sm font-medium text-zinc-800" htmlFor={`${section}-${key}`}>
      {text}
      <input id={`${section}-${key}`} name={addressNames[key]} autoComplete={`section-${section} ${token}`} list={list}
        placeholder={placeholder} value={address[key]} maxLength={key === 'postalCode' ? 20 : key === 'street' ? 150 : 80}
        onChange={event => update(key, event.target.value)}
        className="mt-1 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400" />
    </label>
  );
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-2 text-sm font-semibold text-zinc-800">{label}</legend>
      {input('street', 'Street address', '123 Example Street', 'address-line1')}
      {input('suite', 'Apartment, suite, etc.', 'Suite 200 (optional)', 'address-line2')}
      <div className="grid grid-cols-2 gap-3">
        {input('city', 'City', 'Springfield', 'address-level2')}
        {input('postalCode', 'ZIP / Postal code', '62701', 'postal-code')}
      </div>
      {input('state', 'State / Province', 'Select or enter state / province', 'address-level1', `${section}-states`)}
      <datalist id={`${section}-states`}>{states.map(state => <option key={state.isoCode} value={state.name}>{state.isoCode}</option>)}</datalist>
      {input('country', 'Country', 'Select or enter country', 'country-name', `${section}-countries`)}
      <datalist id={`${section}-countries`}>{countries.map(country => <option key={country.isoCode} value={country.name}>{country.isoCode}</option>)}</datalist>
    </fieldset>
  );
}
