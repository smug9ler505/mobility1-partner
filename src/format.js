// Formatting and booking-status helpers shared by the partner screens.
// The server sends money in qəpik, times in UTC and names as { az, en, ru }.

const BAKU_OFFSET_MIN = 4 * 60; // Azerbaijan is UTC+4 all year

export const money = (q) => (q == null ? '—' : `${(Math.round(q) / 100).toFixed(q % 100 === 0 ? 0 : 2)} ₼`);
export const toQepik = (manat) => Math.round(parseFloat(String(manat).replace(',', '.')) * 100);

/** Text in the chosen language from a { az, en, ru } object. */
export const tr = (json, lang = 'en') => {
  if (json == null) return '';
  if (typeof json === 'string') return json;
  return json[lang] || json.en || json.az || Object.values(json)[0] || '';
};

const parts = (iso) => {
  const d = new Date(new Date(iso).getTime() + BAKU_OFFSET_MIN * 60000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes(), wd: d.getUTCDay() };
};
const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const bakuDate = (iso) => {
  const p = parts(iso);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
};
export const bakuTime = (iso) => {
  const p = parts(iso);
  return `${pad(p.h)}:${pad(p.min)}`;
};
/** "Today", "Tomorrow" or "Fri 26 Dec" (Baku dates). */
export const dayLabel = (iso) => {
  const day = bakuDate(iso);
  const now = new Date();
  if (day === bakuDate(now)) return 'Today';
  if (day === bakuDate(new Date(now.getTime() + 86400000))) return 'Tomorrow';
  const p = parts(iso);
  return `${WEEKDAYS[p.wd]} ${p.d} ${MONTHS[p.m - 1]}`;
};
export const monthLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
export const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + delta;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
};
export const thisMonth = () => bakuDate(new Date()).slice(0, 7);

/** "50 123 45 67" → "+994501234567" */
export const toE164 = (local) => `+994${String(local).replace(/\D/g, '').replace(/^0/, '')}`;
/** "+994501234567" → "+994 50 123 45 67" */
export const prettyPhone = (e164) => {
  const m = /^\+994(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(e164 || '');
  return m ? `+994 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164 || '';
};

// ── Booking statuses (same rules as the server, partner side) ──
export const STATUS_LABEL = {
  pending: 'New request',
  confirmed: 'Confirmed',
  searching: 'Searching',
  assigned: 'Assigned to you',
  on_the_way: 'On the way',
  arrived: 'Arrived',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_partner_found: 'No partner found',
};
export const STATUS_TONE = {
  pending: 'warn',
  confirmed: 'info',
  assigned: 'info',
  on_the_way: 'active',
  arrived: 'active',
  in_progress: 'active',
  completed: 'done',
  cancelled: 'off',
  no_partner_found: 'off',
  searching: 'warn',
};

// What a partner may do next from each status (mirrors the server's transition table).
const PARTNER_NEXT = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['on_the_way', 'in_progress', 'cancelled'],
  assigned: ['on_the_way', 'cancelled'],
  on_the_way: ['arrived'],
  arrived: ['in_progress'],
  in_progress: ['completed'],
};
/** Next statuses offered as buttons, main action first. A shop job skips "on the way" unless it's at the customer's place. */
export const nextActions = (job) => {
  if (job.status === 'confirmed') return job.atCustomer ? ['on_the_way', 'cancelled'] : ['in_progress', 'cancelled'];
  return [...(PARTNER_NEXT[job.status] || [])]; // a copy, so callers can't change the table
};
export const ACTION_LABEL = {
  confirmed: 'Confirm booking',
  on_the_way: 'I’m on the way',
  arrived: 'I’ve arrived',
  in_progress: 'Start job',
  completed: 'Complete job',
  cancelled: 'Cancel job',
};

export const STAFF_ROLE_LABEL = { owner: 'Owner', manager: 'Manager', technician: 'Technician', driver: 'Driver' };
export const PARTNER_TYPE_LABEL = { shop: 'Service shop', tow: 'Evacuator / tow', driver_company: 'Designated drivers' };
export const isManager = (staff) => staff && (staff.role === 'owner' || staff.role === 'manager');
export const isOnDemand = (partner) => partner && (partner.type === 'tow' || partner.type === 'driver_company');

export const wazeUrl = (lat, lng) => `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
