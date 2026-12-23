// Demo mode: answers the partner API's requests on the phone with sample data, in the same
// shapes the real server returns, so the app can be shown without a server.
// Used when EXPO_PUBLIC_API_URL is empty. Nothing is saved; reloading starts over.

const H = 3600000;
const now = () => Date.now();
const iso = (ms) => new Date(ms).toISOString();
const name = (en, az = en) => ({ en, az, ru: en });

// Today 10:00 Baku = 06:00 UTC
const todayAt = (hourBaku, minute = 0) => {
  const d = new Date();
  const baku = new Date(d.getTime() + 4 * H);
  return Date.UTC(baku.getUTCFullYear(), baku.getUTCMonth(), baku.getUTCDate(), hourBaku - 4, minute);
};

let state;
let kind = 'shop'; // 'shop' | 'tow' — picked on the demo login screen
export const setDemoKind = (k) => {
  kind = k;
  state = null;
};

function seed() {
  const shop = kind === 'shop';
  const partner = shop
    ? { id: 'p1', brandName: 'Shine Car Spa', legalName: 'Shine Car Spa MMC', type: 'shop', status: 'active', commissionBps: 1500, phone: '+994501110003' }
    : { id: 'p1', brandName: 'Baku Tow Service', legalName: 'Baku Tow Service MMC', type: 'tow', status: 'active', commissionBps: 1500, phone: '+994501110004' };
  const location = shop
    ? { id: 'l1', partnerId: 'p1', name: 'Shine Car Spa — Səbail', address: 'Neftçilər pr. 104', area: 'Səbail', lat: 40.3667, lng: 49.8352, active: true }
    : { id: 'l1', partnerId: 'p1', name: 'Baku Tow Service — base', address: 'Babək pr. 22', area: 'Xətai', lat: 40.3925, lng: 49.8981, active: true };
  const me = { id: 's1', partnerId: 'p1', userId: 'u1', locationId: 'l1', role: 'owner', onDuty: false };
  const team = [
    { ...me, user: { name: 'Elvin Məmmədov', phone: '+994501234567' }, location: { name: location.name } },
    { id: 's2', partnerId: 'p1', userId: 'u2', locationId: 'l1', role: shop ? 'technician' : 'driver', onDuty: !shop, user: { name: 'Rauf Həsənov', phone: '+994551112233' }, location: { name: location.name } },
  ];
  const service = shop ? { code: 'wash', name: name('Car Wash', 'Avtoyuma') } : { code: 'tow', name: name('Evacuator', 'Evakuator') };
  const car = (make, model, plate) => ({ make, model, plate, colour: 'Black', year: 2020 });
  const cust = (n, phone) => ({ name: n, phone });
  const job = (o) => ({
    id: o.id, code: o.code, mode: o.mode || 'scheduled', status: o.status, scheduledAt: o.at ? iso(o.at) : null, createdAt: iso(now() - 2 * H),
    service, package: { name: name(o.pkg), durationMinutes: 45 }, vehicle: o.car, customer: o.cust, staff: o.staffId ? { id: o.staffId, user: { name: 'Elvin Məmmədov' } } : null,
    staffId: o.staffId || null, atCustomer: !!o.atCustomer, pickupAddress: o.pickup || null, pickupLat: o.pickup ? 40.4093 : null, pickupLng: o.pickup ? 49.8671 : null,
    dropoffAddress: o.dropoff || null, basePrice: o.price, extras: 0, benefitDiscount: 0, total: o.price, paymentMethod: o.pay || 'card', paymentStatus: o.pay === 'cash' ? 'unpaid' : 'paid',
    notes: o.notes || null, location: shop ? location : null, events: [{ status: o.status, createdAt: iso(now() - H) }], review: null,
  });
  const jobs = shop
    ? [
        job({ id: 'b1', code: 'AMK-7Q2K9X', status: 'pending', at: todayAt(15), pkg: 'Inside & Out', price: 3000, car: car('Toyota', 'Camry', '10-AB-123'), cust: cust('Aysel Quliyeva', '+994502223344'), notes: 'Please clean the child seat too.' }),
        job({ id: 'b2', code: 'AMK-4F8M2D', status: 'confirmed', at: todayAt(11), pkg: 'Exterior', price: 1500, car: car('Kia', 'Rio', '90-KL-450'), cust: cust('Murad Əliyev', '+994553334455'), pay: 'cash' }),
        job({ id: 'b3', code: 'AMK-9P3R7T', status: 'in_progress', at: todayAt(9, 30), pkg: 'Full detailing', price: 12000, car: car('BMW', 'X5', '77-ZZ-777'), cust: cust('Leyla Həsənova', '+994514445566'), staffId: 's1' }),
        job({ id: 'b4', code: 'AMK-2H6N4C', status: 'confirmed', at: todayAt(12) + 24 * H, pkg: 'Inside & Out', price: 3000, car: car('Hyundai', 'Elantra', '10-HH-321'), cust: cust('Orxan Babayev', '+994705556677') }),
        job({ id: 'b5', code: 'AMK-8V1B5Q', status: 'completed', at: todayAt(10) - 24 * H, pkg: 'Exterior', price: 1500, car: car('Toyota', 'Prius', '10-PR-100'), cust: cust('Nigar Rzayeva', '+994776667788') }),
      ]
    : [
        job({ id: 'b1', code: 'AMK-5T9W2E', mode: 'now', status: 'on_the_way', pkg: 'City Tow', price: 4000, car: car('Mercedes', 'C200', '10-MM-200'), cust: cust('Kamran Nəsirov', '+994507778899'), pickup: 'Nizami küç. 10, Səbail', dropoff: 'Usta Garage, Yasamal', staffId: 's1' }),
        job({ id: 'b2', code: 'AMK-3K7L1P', mode: 'scheduled', status: 'assigned', at: todayAt(18), pkg: 'City Tow', price: 4000, car: car('Lada', 'Niva', '10-LN-404'), cust: cust('Tural Səfərov', '+994558889900'), pickup: 'Həsən Əliyev küç. 41, Nərimanov', dropoff: 'Ganja Auto, Xətai', staffId: 's2' }),
        job({ id: 'b3', code: 'AMK-6D4G8H', mode: 'now', status: 'completed', pkg: 'City Tow', price: 4500, car: car('Ford', 'Focus', '90-FF-909'), cust: cust('Səbinə Kərimova', '+994709990011'), pickup: 'Atatürk pr. 5', dropoff: 'Shell, Tbilisi pr.' }),
      ];
  const rules = shop ? [1, 2, 3, 4, 5, 6].map((wd) => ({ id: `r${wd}`, locationId: 'l1', weekday: wd, opensAt: '09:00', closesAt: '19:00', slotMinutes: 60, capacity: 2 })) : [];
  const offerings = shop
    ? [
        { packageId: 'pk1', service: 'wash', name: name('Exterior'), basePrice: 1500, active: true, priceOverride: null },
        { packageId: 'pk2', service: 'wash', name: name('Inside & Out'), basePrice: 3000, active: true, priceOverride: 3200 },
        { packageId: 'pk3', service: 'wash', name: name('Full detailing'), basePrice: 12000, active: true, priceOverride: null },
        { packageId: 'pk4', service: 'oil', name: name('Standard oil change'), basePrice: 4800, active: false, priceOverride: null },
      ].map((o) => ({ ...o, minPrice: Math.round(o.basePrice * 0.8), maxPrice: Math.round(o.basePrice * 1.3) }))
    : [];
  return { partner, location, me, team, jobs, rules, exceptions: [], offerings, offers: [], nextOfferAt: 0 };
}

class DemoError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const S = () => (state ||= seed());

function makeOffer() {
  const s = S();
  const id = `o${now()}`;
  const booking = {
    id: `b${now()}`, code: `AMK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, mode: 'now', status: 'searching', scheduledAt: null, createdAt: iso(now()),
    service: { code: 'tow', name: name('Evacuator') }, package: { name: name('City Tow'), durationMinutes: null },
    pickupAddress: 'Füzuli küç. 65, Nəsimi', pickupLat: 40.379, pickupLng: 49.848, dropoffAddress: 'Usta Garage, Yasamal', distanceKm: 6.4,
    basePrice: 4000, extras: 0, total: 4000, paymentMethod: 'card', paymentStatus: 'paid', vehicle: { make: 'Toyota', model: 'Corolla', plate: '10-TC-555' },
    customer: { name: 'Ramin Quliyev', phone: '+994503334411' }, events: [], atCustomer: false, staffId: null, staff: null, location: null,
  };
  s.offers.push({ id, bookingId: booking.id, distanceKm: 3.2, offeredAt: iso(now()), expiresAt: iso(now() + 60000), response: 'pending', booking });
}

/** Handles one API request in demo mode. */
// Demo email sign-in, set up under More → Email sign-in (kept until the app reloads).
let demoLogin = { email: null, password: null };

export async function demoRequest(method, path, body = {}) {
  await new Promise((r) => setTimeout(r, 150)); // feels like a network call
  const s = S();
  const [route, query = ''] = path.split('?');
  // Plain parsing: React Native's URLSearchParams is incomplete on phones.
  const q = Object.fromEntries(
    query
      .split('&')
      .filter(Boolean)
      .map((kv) => kv.split('=').map(decodeURIComponent))
  );
  const seg = route.split('/').filter(Boolean);
  const findJob = (id) => s.jobs.find((j) => j.id === id) || (() => { throw new DemoError('Job not found', 404); })();

  if (route === '/auth/code') return { phone: body.phone, expiresInSeconds: 300, channel: 'demo' };
  if (route === '/auth/verify') return { accessToken: 'demo', refreshToken: 'demo-refresh', user: { id: 'u1', phone: body.phone, name: 'Elvin Məmmədov', roles: ['customer', 'partner_owner'], isNew: false } };
  if (route === '/auth/logout' || route === '/auth/refresh') return { ok: true };
  if (route === '/auth/login') {
    if (!demoLogin.email || body.email.trim().toLowerCase() !== demoLogin.email || body.password !== demoLogin.password) throw new DemoError('Wrong email or password', 401);
    return { accessToken: 'demo', refreshToken: 'demo-refresh', user: { id: 'u1', phone: '+994501234567', name: 'Elvin Məmmədov', roles: ['customer', 'partner_owner'], isNew: false } };
  }
  if (route === '/me' && method === 'GET') return { id: 'u1', phone: '+994501234567', name: 'Elvin Məmmədov', loginEmail: demoLogin.email, hasPassword: !!demoLogin.password };
  if (route === '/me/login' && method === 'PUT') {
    if (demoLogin.password && !body.phoneCode && body.currentPassword !== demoLogin.password) throw new DemoError('Your current password is wrong', 400);
    if (!body.password || body.password.length < 8) throw new DemoError('Use at least 8 characters for the password', 400);
    demoLogin = { email: body.email.trim().toLowerCase(), password: body.password };
    return { loginEmail: demoLogin.email, hasPassword: true };
  }
  if (route === '/me/devices') return { ok: true };

  if (route === '/partner/me') return { staff: s.me, partner: { ...s.partner, locations: [s.location] } };
  if (route === '/partner/jobs' && method === 'GET') {
    const today = (j) => j.mode === 'now' || (j.scheduledAt && new Date(j.scheduledAt).toDateString() === new Date().toDateString());
    const active = (j) => !['completed', 'cancelled', 'no_partner_found'].includes(j.status);
    const scope = q.scope || 'active';
    const list = s.jobs.filter((j) =>
      scope === 'today' ? active(j) && today(j) : scope === 'upcoming' ? active(j) && j.scheduledAt && new Date(j.scheduledAt) > new Date(todayAt(24)) : scope === 'history' ? !active(j) : active(j)
    );
    return list.sort((a, b) => (a.scheduledAt || a.createdAt).localeCompare(b.scheduledAt || b.createdAt));
  }
  if (seg[0] === 'partner' && seg[1] === 'jobs' && seg[2] && !seg[3]) return findJob(seg[2]);
  if (seg[1] === 'jobs' && seg[3] === 'status') {
    const j = findJob(seg[2]);
    j.status = body.status;
    if (!j.staffId) Object.assign(j, { staffId: s.me.id, staff: { id: s.me.id, user: { name: 'Elvin Məmmədov' } } });
    if (body.status === 'completed' && j.paymentMethod === 'cash') j.paymentStatus = 'paid';
    j.events.push({ status: body.status, createdAt: iso(now()), note: body.note || null });
    return j;
  }
  if (seg[1] === 'jobs' && seg[3] === 'assign') {
    const j = findJob(seg[2]);
    const t = s.team.find((m) => m.id === body.staffId);
    Object.assign(j, { staffId: t.id, staff: { id: t.id, user: { name: t.user.name } } });
    return j;
  }

  if (route === '/partner/offers') {
    s.offers = s.offers.filter((o) => o.response === 'pending' && new Date(o.expiresAt) > new Date());
    // While on duty, a new job offer arrives about every 25 seconds in the demo.
    if (s.me.onDuty && !s.offers.length && now() > s.nextOfferAt) {
      makeOffer();
      s.nextOfferAt = now() + 85000;
    }
    return s.offers;
  }
  if (seg[1] === 'offers' && (seg[3] === 'accept' || seg[3] === 'decline')) {
    const o = s.offers.find((x) => x.id === seg[2]);
    if (!o || o.response !== 'pending' || new Date(o.expiresAt) < new Date()) throw new DemoError('This offer is no longer available', 409);
    o.response = seg[3] === 'accept' ? 'accepted' : 'declined';
    if (o.response === 'accepted') {
      const j = { ...o.booking, status: 'assigned', staffId: s.me.id, staff: { id: s.me.id, user: { name: 'Elvin Məmmədov' } }, events: [{ status: 'assigned', createdAt: iso(now()) }] };
      s.jobs.unshift(j);
      return { booking: j, etaMinutes: 9 }; // same shape as the server
    }
    return { ok: true };
  }
  if (route === '/partner/duty') {
    s.me.onDuty = !!body.onDuty;
    s.nextOfferAt = now() + 8000;
    return s.me;
  }
  if (route === '/partner/location') return { ok: true, activeBookingId: null };

  if (route === '/partner/locations') return [{ ...s.location, rules: s.rules, exceptions: s.exceptions }];
  if (seg[3] === 'rules') {
    s.rules = body.rules.map((r, i) => ({ ...r, id: `r${i}`, locationId: 'l1' }));
    return s.rules;
  }
  if (seg[3] === 'exceptions' && method === 'POST') {
    s.exceptions = [...s.exceptions.filter((e) => !e.date.startsWith(body.date)), { id: `e${now()}`, locationId: 'l1', date: `${body.date}T00:00:00.000Z`, closed: true, note: body.note || null }];
    return s.exceptions[s.exceptions.length - 1];
  }
  if (seg[3] === 'exceptions' && method === 'DELETE') {
    s.exceptions = s.exceptions.filter((e) => !e.date.startsWith(seg[4]));
    return { ok: true };
  }
  if (seg[3] === 'offerings' && method === 'GET') return s.offerings;
  if (seg[3] === 'offerings' && method === 'PUT') {
    for (const o of body.offerings) {
      const cur = s.offerings.find((x) => x.packageId === o.packageId);
      if (o.priceOverride != null && (o.priceOverride < cur.minPrice || o.priceOverride > cur.maxPrice)) throw new DemoError('Price is outside AMAK’s limits');
      Object.assign(cur, { active: o.active, priceOverride: o.priceOverride ?? null });
    }
    return s.offerings;
  }

  if (route === '/partner/earnings') {
    const month = q.month || new Date().toISOString().slice(0, 7);
    const done = s.jobs.filter((j) => j.status === 'completed');
    const items = done.map((j) => ({ id: j.id, code: j.code, completedAt: j.scheduledAt || j.createdAt, basePrice: j.basePrice, extras: j.extras, paymentMethod: j.paymentMethod }));
    const gross = items.reduce((a, j) => a + j.basePrice + j.extras, 0) + 184500;
    const commission = Math.round((gross * s.partner.commissionBps) / 10000);
    return {
      month, jobs: items.length + 61, gross, commission, net: gross - commission, cashCollected: 42000, items,
      payouts: [{ id: 'po1', periodStart: '2026-11-01T00:00:00Z', periodEnd: '2026-12-01T00:00:00Z', jobs: 58, gross: 171000, commission: 25650, net: 145350, status: 'paid', paidAt: '2026-12-05T10:00:00Z' }],
    };
  }

  if (route === '/partner/team' && method === 'GET') return s.team;
  if (route === '/partner/team' && method === 'POST') {
    const m = { id: `s${now()}`, partnerId: 'p1', userId: `u${now()}`, locationId: body.locationId || null, role: body.role, onDuty: false, user: { name: body.name || null, phone: body.phone }, location: body.locationId ? { name: s.location.name } : null };
    s.team.push(m);
    return m;
  }
  if (seg[1] === 'team' && method === 'DELETE') {
    s.team = s.team.filter((m) => m.id !== seg[2]);
    return { ok: true };
  }

  throw new DemoError(`Not available in demo mode: ${method} ${route}`, 404);
}
