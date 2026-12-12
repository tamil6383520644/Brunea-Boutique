// import React, { useState } from 'react';

// export const EMPTY_ADDRESS = {
//   label: 'Home',
//   line1: '',
//   line2: '',
//   city: '',
//   state: '',
//   pincode: '',
//   phone: '',
//   is_default: false,
// };

// export const formatAddress = (a) =>
//   [a.line1, a.line2, a.city, `${a.state} ${a.pincode}`.trim(), a.country]
//     .filter(Boolean)
//     .join(', ');

// const REQUIRED = ['line1', 'city', 'state', 'pincode', 'phone'];

// /** Add / edit a delivery address. onSubmit(values) should resolve true when saved. */
// export default function AddressForm({
//   initial = EMPTY_ADDRESS,
//   onSubmit,
//   onCancel,
//   submitLabel = 'Save Address',
// }) {
//   const [form, setForm] = useState({ ...EMPTY_ADDRESS, ...initial });
//   const [error, setError] = useState('');
//   const [saving, setSaving] = useState(false);

//   const set = (key) => (e) =>
//     setForm((f) => ({
//       ...f,
//       [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
//     }));

//   const submit = async (e) => {
//     e.preventDefault();
//     if (REQUIRED.some((k) => !String(form[k]).trim()))
//       return setError('Please fill in all required fields.');
//     if (!/^\d{6}$/.test(form.pincode.trim())) return setError('Pincode must be 6 digits.');
//     if (!/^[+\d][\d\s-]{9,}$/.test(form.phone.trim()))
//       return setError('Please enter a valid phone number.');
//     setError('');
//     setSaving(true);
//     await onSubmit({
//       label: form.label.trim() || 'Home',
//       line1: form.line1.trim(),
//       line2: form.line2.trim(),
//       city: form.city.trim(),
//       state: form.state.trim(),
//       pincode: form.pincode.trim(),
//       phone: form.phone.trim(),
//       is_default: form.is_default,
//     });
//     setSaving(false);
//   };

//   const field = (key, label, props = {}) => (
//     <>
//       <label className="form-label small" htmlFor={`addr-${key}`}>
//         {label}
//         {REQUIRED.includes(key) && <span className="text-danger"> *</span>}
//       </label>
//       <input
//         id={`addr-${key}`}
//         className="form-control"
//         value={form[key]}
//         onChange={set(key)}
//         {...props}
//       />
//     </>
//   );

//   return (
//     <form onSubmit={submit} noValidate>
//       <div className="row g-3">
//         <div className="col-md-4">{field('label', 'Label', { placeholder: 'Home, Office…' })}</div>
//         <div className="col-md-8">
//           {field('phone', 'Phone Number', { inputMode: 'tel', autoComplete: 'tel' })}
//         </div>
//         <div className="col-12">
//           {field('line1', 'Address Line 1', { autoComplete: 'address-line1' })}
//         </div>
//         <div className="col-12">
//           {field('line2', 'Address Line 2 (optional)', { autoComplete: 'address-line2' })}
//         </div>
//         <div className="col-md-4">
//           {field('state', 'State', { autoComplete: 'address-level1', placeholder: 'Tamil Nadu' })}
//         </div>
//         <div className="col-md-4">{field('city', 'City', { autoComplete: 'address-level2' })}</div>

//         <div className="col-md-4">
//           {field('pincode', 'Pincode', {
//             inputMode: 'numeric',
//             maxLength: 6,
//             autoComplete: 'postal-code',
//           })}
//         </div>
//         <div className="col-12">
//           <div className="form-check">
//             <input
//               className="form-check-input"
//               type="checkbox"
//               id="addr-default"
//               checked={form.is_default}
//               onChange={set('is_default')}
//             />
//             <label className="form-check-label small" htmlFor="addr-default">
//               Make this my default address
//             </label>
//           </div>
//         </div>
//       </div>
//       {error && <p className="text-danger small mt-3 mb-0">{error}</p>}
//       <div className="d-flex gap-2 mt-3">
//         <button type="submit" className="btn-boutique-primary" disabled={saving}>
//           <span>{saving ? 'Saving...' : submitLabel}</span>
//         </button>
//         {onCancel && (
//           <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
//             Cancel
//           </button>
//         )}
//       </div>
//     </form>
//   );
// }

import React, { useEffect, useState } from 'react';
import { INDIA_STATES, getDistrictsByState } from '../../data/indiaStatesDistricts';

const EMPTY_ADDRESS = {
  label: 'Home',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  phone: '',
  is_default: false,
};

const REQUIRED = ['line1', 'city', 'state', 'pincode', 'phone'];

export const formatAddress = (address) => {
  return [address.line1, address.line2, address.city, address.state, address.pincode]
    .filter(Boolean)
    .join(', ');
};

export default function AddressForm({ initialValues = EMPTY_ADDRESS, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    ...EMPTY_ADDRESS,
    ...initialValues,
  });

  const [errors, setErrors] = useState({});

  const districts = getDistrictsByState(values.state);

  useEffect(() => {
    // If selected state changes and existing district
    // is not available in the new state, clear city.
    if (values.city && values.state && !districts.includes(values.city)) {
      setValues((prev) => ({
        ...prev,
        city: '',
      }));
    }
  }, [values.state]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setValues((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Remove error when user starts correcting field
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const validate = () => {
    const newErrors = {};

    REQUIRED.forEach((fieldName) => {
      if (!values[fieldName]?.trim()) {
        newErrors[fieldName] = 'This field is required';
      }
    });

    // Pincode validation
    if (values.pincode && !/^[0-9]{6}$/.test(values.pincode)) {
      newErrors.pincode = 'Enter a valid 6-digit pincode';
    }

    // Phone validation
    if (values.phone && !/^[6-9][0-9]{9}$/.test(values.phone)) {
      newErrors.phone = 'Enter a valid 10-digit mobile number';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const success = await onSubmit(values);

    if (success) {
      setValues(EMPTY_ADDRESS);
      setErrors({});
    }
  };

  const field = (name, label, placeholder, type = 'text', extraProps = {}) => (
    <div className="mb-3">
      <label className="form-label">
        {label}
        {REQUIRED.includes(name) && <span className="text-danger"> *</span>}
      </label>

      <input
        type={type}
        name={name}
        value={values[name]}
        onChange={handleChange}
        placeholder={placeholder}
        className={`form-control ${errors[name] ? 'is-invalid' : ''}`}
        {...extraProps}
      />

      {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit}>
      {/* Address Label */}
      <div className="mb-3">
        <label className="form-label">Address Type</label>

        <select name="label" value={values.label} onChange={handleChange} className="form-select">
          <option value="Home">Home</option>
          <option value="Work">Work</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {/* Address Line 1 */}
      {field('line1', 'Address Line 1', 'House / Flat / Building')}

      {/* Address Line 2 */}
      {field('line2', 'Address Line 2', 'Street / Area / Landmark')}

      <div className="row">
        {/* STATE */}
        <div className="col-md-6 mb-3">
          <label className="form-label">
            State
            <span className="text-danger"> *</span>
          </label>

          <select
            name="state"
            value={values.state}
            onChange={handleChange}
            className={`form-select ${errors.state ? 'is-invalid' : ''}`}
          >
            <option value="">Select State / Union Territory</option>

            {INDIA_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>

          {errors.state && <div className="invalid-feedback">{errors.state}</div>}
        </div>

        {/* DISTRICT */}
        <div className="col-md-6 mb-3">
          <label className="form-label">
            District
            <span className="text-danger"> *</span>
          </label>

          <select
            name="city"
            value={values.city}
            onChange={handleChange}
            disabled={!values.state}
            className={`form-select ${errors.city ? 'is-invalid' : ''}`}
          >
            <option value="">{values.state ? 'Select District' : 'First Select State'}</option>

            {districts.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>

          {errors.city && <div className="invalid-feedback">{errors.city}</div>}
        </div>
      </div>

      <div className="row">
        {/* PINCODE */}
        <div className="col-md-6">
          {field('pincode', 'Pincode', 'Enter 6-digit pincode', 'text', {
            maxLength: 6,
            inputMode: 'numeric',
          })}
        </div>

        {/* PHONE */}
        <div className="col-md-6">
          {field('phone', 'Mobile Number', 'Enter 10-digit mobile number', 'tel', {
            maxLength: 10,
            inputMode: 'numeric',
          })}
        </div>
      </div>

      {/* Default Address */}
      <div className="form-check mb-4">
        <input
          type="checkbox"
          name="is_default"
          id="is_default"
          checked={values.is_default}
          onChange={handleChange}
          className="form-check-input"
        />

        <label htmlFor="is_default" className="form-check-label">
          Make this my default address
        </label>
      </div>

      {/* Buttons */}
      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-boutique-primary">
          Save Address
        </button>

        {onCancel && (
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
