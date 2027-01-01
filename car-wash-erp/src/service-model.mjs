const SERVICE_CATEGORIES = ['Wash', 'Detailing', 'Interior', 'Cutter Polish', 'Engine Cleaning', 'Other'];
const VEHICLE_CLASSES = ['All', 'Private Car', 'Taxi', 'Commercial Vehicle', 'SUV', 'Two Wheeler', 'Other'];
const normalized = value => String(value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('en-IN');
const clone = value => JSON.parse(JSON.stringify(value));

export function normalizeServiceName(value) {
  return normalized(value);
}

export function findUnarchivedServiceNameDuplicate(name, services = [], excludeId = '') {
  const key = normalizeServiceName(name);
  if (!key) return null;
  for (const service of Array.isArray(services) ? services : []) {
    if (!service || service.archivedAt || String(service.id ?? '') === String(excludeId ?? '')) continue;
    if (normalizeServiceName(service.name) === key) return service;
  }
  return null;
}

export function serviceAppliesToVehicle(service, vehicleClass) {
  if (!service || service.archivedAt || service.active === false) return false;
  const configured = normalized(service.vehicleClass || 'All');
  const requested = normalized(vehicleClass);
  return configured === 'all' || (!!requested && configured === requested);
}

export function parseInrPriceToPaise(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(raw)) {
    throw new Error('Enter a valid service price in INR with no more than two decimal places.');
  }
  const parts = raw.split('.');
  const paise = Number(parts[0]) * 100 + Number((parts[1] || '').padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new Error('Service price must be greater than ₹0 and within the supported amount range.');
  }
  return paise;
}

export function buildNewBillServiceRecord(draft, services = [], options = {}) {
  if (!draft || typeof draft !== 'object') throw new Error('Service details are required.');
  const id = String(options.id ?? draft.id ?? '').trim();
  if (!id || id.length > 180) throw new Error('A stable service ID is required.');
  const name = String(draft.name ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!name || name.length > 120) throw new Error('Enter a service name between 1 and 120 characters.');
  const duplicate = findUnarchivedServiceNameDuplicate(name, services, id);
  if (duplicate) {
    throw new Error('An unarchived service named "' + String(duplicate.name || name) + '" already exists. Open Services & Packages to edit or reactivate it.');
  }
  const category = String(draft.category ?? '').trim();
  if (!SERVICE_CATEGORIES.includes(category)) throw new Error('Choose a valid service category.');
  const vehicleClass = String(draft.vehicleClass ?? '').trim();
  if (!VEHICLE_CLASSES.includes(vehicleClass)) throw new Error('Choose a valid vehicle class.');
  const pricePaise = parseInrPriceToPaise(draft.price);
  if (draft.priceConfirmed !== true) throw new Error('Confirm the service price before saving.');
  if (typeof draft.active !== 'boolean') throw new Error('Choose whether this service is Active or Inactive.');
  const description = String(draft.description ?? '').normalize('NFKC').trim();
  if (description.length > 500) throw new Error('Service description must be 500 characters or fewer.');
  const now = Number(options.now ?? Date.now());
  if (!Number.isSafeInteger(now) || now <= 0) throw new Error('Service creation time is invalid.');
  const record = {
    id, name, category, vehicleClass,
    price: pricePaise / 100,
    prices: { private: null, taxi: null, commercial: null, suv: null },
    taxRate: 0, sac: '', description,
    quoteRequired: false, active: draft.active,
    publicBookingEnabled: false, publicBookingName: '',
    publicBookingVehicleClass: 'All', publicBookingDurationMinutes: 30,
    consumption: [], creationSource: 'new_bill',
    createdAt: now, updatedAt: now
  };
  const createdBy = String(options.createdBy ?? '').trim();
  if (createdBy) record.createdBy = createdBy;
  return record;
}

export function snapshotServiceInvoiceLine(service, options = {}) {
  if (!service || !service.id) throw new Error('An existing service is required for the invoice line.');
  const qty = Number(options.qty);
  const rate = Number(options.rate);
  const discount = Number(options.discount ?? 0);
  const taxRate = Number(options.taxRate ?? service.taxRate ?? 0);
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(rate) || rate < 0 ||
      !Number.isFinite(discount) || discount < 0 || discount > qty * rate + 0.009 ||
      !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
    throw new Error('The selected service has an invalid quantity, price, discount or tax rate.');
  }
  return {
    kind: 'service', refId: String(service.id),
    name: String(options.name ?? service.name ?? ''),
    qty, rate, quoteRequired: options.quoteRequired === true,
    quoteAmount: options.quoteRequired === true ? rate : null,
    taxRate, sac: String(service.sac ?? ''), discount, unit: 'service',
    consumption: Array.isArray(service.consumption) ? clone(service.consumption) : []
  };
}

export const SERVICE_MODEL_VERSION = 1;
