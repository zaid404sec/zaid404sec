const normalizePlateKey = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const excludedService = /\\b(?:interior cleaning|engine cleaning|car polishing|paint correction|ppf|film installation)\\b/i;
const washServiceName = /\\bwash\\b|\\bwax\\s*(?:&|and)\\s*shine\\b/i;

/**
 * Only car-wash service lines qualify. Products, interior/engine cleaning,
 * polishing and other detailing work never earn a wash reward.
 */
export function isQualifyingWashLine(line, serviceCatalog = []) {
  if (!line || typeof line !== 'object') return false;
  const service = (serviceCatalog || []).find(item => item?.id && item.id === line.refId);
  const kind = String(line.kind || (service ? 'service' : '')).toLowerCase();
  if (kind !== 'service') return false;

  const name = String(line.name || service?.name || '').trim();
  if (excludedService.test(name)) return false;
  const category = String(line.category || service?.category || '').trim().toLowerCase();

  // The configured service category is the clearest signal. Name fallback
  // supports legacy invoice snapshots where the category was not stored.
  return category === 'wash' || category === 'exterior wash' || washServiceName.test(name);
}

/** Supports modern line-item invoices and older one-service invoice snapshots. */
export function isQualifyingWashInvoice(invoice, serviceCatalog = []) {
  if (!invoice || typeof invoice !== 'object') return false;
  const lines = Array.isArray(invoice.lines) ? invoice.lines : [];
  if (lines.length) return lines.some(line => isQualifyingWashLine(line, serviceCatalog));

  const legacyName = String(
    invoice.serviceName || invoice.service_name || invoice.serviceType ||
    invoice.service_type || invoice.service || ''
  ).trim();
  return !excludedService.test(legacyName) && washServiceName.test(legacyName);
}

/**
 * A loyalty cycle contains four fully-paid qualifying washes followed by one
 * redeemed complimentary wash. A redeemed reward advances the cycle but does
 * not masquerade as a paid transaction. Refunds/voids do not count.
 */
export function countLoyaltyVisits({
  invoices = [],
  payments = [],
  serviceCatalog = [],
  customerId,
  vehicleId,
  vehicleNumber
} = {}) {
  if (!customerId || (!vehicleId && !vehicleNumber)) return 0;
  const registration = normalizePlateKey(vehicleNumber);
  let count = 0;

  for (const invoice of Array.isArray(invoices) ? invoices : []) {
    if (!invoice || invoice.cancelled || invoice.voided || invoice.refunded ||
        ['cancelled', 'void', 'refunded'].includes(String(invoice.status || '').toLowerCase())) continue;
    if (invoice.customerId !== customerId) continue;

    const invoiceRegistration = normalizePlateKey(invoice.vehicleNumber);
    const sameVehicle = (vehicleId && invoice.vehicleId === vehicleId) ||
      (registration && invoiceRegistration && invoiceRegistration === registration);
    if (!sameVehicle || !isQualifyingWashInvoice(invoice, serviceCatalog)) continue;

    const total = Number(invoice.grandTotal ?? invoice.total ?? 0);
    const refunded = Number(invoice.refundedAmount ?? invoice.refundAmount ?? 0);
    if (refunded > 0) continue;

    if (invoice.complimentary === true) {
      if (invoice.loyaltyFreeService === true) count++;
      continue;
    }

    if (!(total > 0)) continue;
    const paid = (Array.isArray(payments) ? payments : [])
      .filter(payment => payment?.invoiceId === invoice.id)
      .reduce((sum, payment) => sum + Number(payment?.amount || 0), 0);
    if (paid >= total - 0.009) count++;
  }
  return count;
}

export function isEligiblePrivateVehicle(vehicle, customerSegment) {
  const type = String(vehicle?.type || vehicle?.vehicleType || '').toLowerCase();
  return !!vehicle &&
    /private|\\bsuv\\b/.test(type) &&
    !/taxi|commercial|fleet/.test(type) &&
    vehicle.freeServiceEnabled !== false &&
    customerSegment?.private === true &&
    customerSegment?.taxi !== true;
}

export function loyaltyFreeWashDue(visitCount) {
  const visits = Math.max(0, Math.floor(Number(visitCount) || 0));
  return visits > 0 && visits % 5 === 4;
}
