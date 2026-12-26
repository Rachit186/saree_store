/**
 * Pure business rules (no database, no network) so they are easy to unit-test.
 */
export const shippingConfig = () => ({
  fee: Number(process.env.SHIPPING_FEE) || 0,              // flat shipping charge in rupees (0 = free shipping)
  freeAbove: Number(process.env.FREE_SHIPPING_ABOVE) || 0, // orders at or above this amount ship free (0 = never)
});

export function shippingFor(subtotal, cfg = shippingConfig()) {
  if (!cfg.fee) return 0;
  if (cfg.freeAbove > 0 && subtotal >= cfg.freeAbove) return 0;
  return cfg.fee;
}

/** Keep only digits; drop a leading +91 / 91 / 0 so "+91 98765 43210" and "09876543210" both become 10 digits. */
export function normalizePhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
}

/** Validate + clean a delivery address (India). Returns { ok, errors, value }. */
export function validateAddress(a = {}) {
  const t = (v) => String(v ?? '').trim().slice(0, 200);
  const value = { line1: t(a.line1), city: t(a.city), state: t(a.state), pincode: t(a.pincode), phone: normalizePhone(a.phone) };
  const errors = [];
  if (value.line1.length < 5) errors.push('Please enter your full address.');
  if (value.city.length < 2) errors.push('Please enter your city.');
  if (value.state.length < 2) errors.push('Please enter your state.');
  if (!/^[1-9]\d{5}$/.test(value.pincode)) errors.push('PIN code must be 6 digits.');
  if (!/^[6-9]\d{9}$/.test(value.phone)) errors.push('Please enter a valid 10-digit mobile number.');
  return { ok: errors.length === 0, errors, value };
}
