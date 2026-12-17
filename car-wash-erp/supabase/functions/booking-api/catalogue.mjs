const vehicleTypes = ['Private Car', 'Private SUV', 'Taxi', 'Commercial Transport / Traveller'];

const legacyPublicBookingRules = [
  { key: 'regular wash 5 seater', name: 'Regular Wash', vehicleClass: 'Private Car', durationMinutes: 30 },
  { key: 'regular big car', name: 'Regular Wash', vehicleClass: 'Private SUV', durationMinutes: 30 },
  { key: 'foam wash small car', name: 'Foam Wash', vehicleClass: 'Private Car', durationMinutes: 30 },
  { key: 'foam wash big car', name: 'Foam Wash', vehicleClass: 'Private SUV', durationMinutes: 30 },
  { key: 'wax and shine small car', name: 'Wax & Shine', vehicleClass: 'Private Car', durationMinutes: 60 },
  { key: 'wax and shine big car', name: 'Wax & Shine', vehicleClass: 'Private SUV', durationMinutes: 60 },
  { key: 'outer washing car', name: 'Outside Wash', vehicleClass: 'All', durationMinutes: 30 }
];

function normalizeServiceKey(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Maps one saved service row to its public-booking metadata.
 * Inactive, enquiry-only and explicitly disabled services must never create
 * appointment slots, even if an old row retains a public display setting.
 */
function bookingMetaForService(row) {
  if (!row || row.active === false || row.quoteRequired === true || row.publicBookingEnabled === false) return null;

  if (row.publicBookingEnabled === true) {
    const name = String(row.publicBookingName || row.name || '').trim();
    const vehicleClass = String(row.publicBookingVehicleClass || 'All');
    const durationMinutes = Number(row.publicBookingDurationMinutes || 30);

    if (!name || !['All', ...vehicleTypes].includes(vehicleClass) ||
        !Number.isInteger(durationMinutes) || durationMinutes < 15 ||
        durationMinutes > 240 || durationMinutes % 15 !== 0) {
      return null;
    }
    return { name, vehicleClass, durationMinutes };
  }

  const key = normalizeServiceKey(row.name);
  const legacy = legacyPublicBookingRules.find(rule => rule.key === key);
  return legacy ? { name: legacy.name, vehicleClass: legacy.vehicleClass, durationMinutes: legacy.durationMinutes } : null;
}

function safePrice(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function priceForBookingVehicle(row, meta, vehicleType) {
  const prices = row?.prices && typeof row.prices === 'object' ? row.prices : {};
  const key = vehicleType === 'Private SUV' ? 'suv' :
    vehicleType === 'Taxi' ? 'taxi' :
    vehicleType === 'Commercial Transport / Traveller' ? 'commercial' : 'private';
  const explicit = safePrice(prices[key]);

  if (vehicleType === 'Taxi' || vehicleType === 'Commercial Transport / Traveller') {
    // Taxi/commercial eligibility is opt-in per category. An "All" base price
    // must not silently expose non-regular private services to fleet vehicles.
    if (explicit !== null) return explicit;
    if (meta.vehicleClass === vehicleType) return safePrice(row.price);
    return null;
  }

  if (meta.vehicleClass !== 'All' && meta.vehicleClass !== vehicleType) return null;
  return explicit !== null ? explicit : safePrice(row.price);
}

function buildBookingCatalogue(serviceRows) {
  const grouped = new Map();

  for (const row of Array.isArray(serviceRows) ? serviceRows : []) {
    const meta = bookingMetaForService(row);
    if (!meta) continue;

    let group = grouped.get(meta.name);
    if (!group) {
      group = {
        name: meta.name,
        duration_minutes: meta.durationMinutes,
        prices: {},
        priorities: {}
      };
      grouped.set(meta.name, group);
    }

    if (group.duration_minutes !== meta.durationMinutes) {
      throw new Error('The public booking duration is inconsistent for ' + meta.name + '. Update its service records to use one duration.');
    }

    for (const vehicleType of vehicleTypes) {
      const price = priceForBookingVehicle(row, meta, vehicleType);
      if (price === null) continue;

      group.prices[vehicleType] = group.prices[vehicleType] || {};
      group.priorities[vehicleType] = group.priorities[vehicleType] || {};
      const priority = meta.vehicleClass === vehicleType ? 2 : meta.vehicleClass === 'All' ? 1 : 0;

      if (group.priorities[vehicleType][meta.name] === undefined ||
          priority > group.priorities[vehicleType][meta.name]) {
        group.prices[vehicleType][meta.name] = price;
        group.priorities[vehicleType][meta.name] = priority;
      }
    }
  }

  const services = Array.from(grouped.values()).map(({ name, duration_minutes }) => ({ name, duration_minutes }));
  const priceGuide = {};

  for (const vehicleType of vehicleTypes) {
    const prices = {};
    for (const [name, group] of grouped.entries()) {
      const value = group.prices[vehicleType]?.[name];
      if (value !== undefined) prices[name] = value;
    }
    if (Object.keys(prices).length) priceGuide[vehicleType] = prices;
  }

  if (!services.length) throw new Error('Online booking services have not been configured by the Owner.');
  return { services, price_guide: priceGuide };
}

export { vehicleTypes, buildBookingCatalogue };
