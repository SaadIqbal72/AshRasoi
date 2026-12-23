import 'server-only';
/** Sample mode for events: a few enquiries and parties being planned. In memory, same shapes as dash_events. */
import { events as PACKAGES } from '@/global/lib/data/static';

const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2));
const day = (d, h = 20) => { const x = new Date(Date.now() + d * 86_400_000); return new Date(`${x.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' })}T${String(h).padStart(2, '0')}:00:00+05:00`).toISOString(); };
const plus = (iso, hours) => (iso ? new Date(new Date(iso).getTime() + hours * 3600_000).toISOString() : null);
const pkg = (id) => PACKAGES.find((p) => p.id === id);

function event(o) {
  const p = pkg(o.packageId);
  return { id: uid(), branchId: null, branch: 'Gulberg', enquiryId: null, packageId: null, area: '', quote: null, deposit: 0, notes: '', createdAt: day(-5), updatedAt: day(-1), ...o, package: p?.title ?? null, endsAt: plus(o.startsAt, o.hours ?? 3) };
}

function seed() {
  const s = { no: 520, events: [], enquiries: [] };
  s.events.push(event({ no: 512, name: 'Rabia Siddiqui', phone: '0300 456 7890', kind: 'Mehndi', startsAt: day(9, 19), hours: 5, guests: 150, area: 'Whole restaurant', packageId: 'weddings', quote: 675000, deposit: 200000, stage: 'booked', notes: 'Stage for the dholki, marigold flowers. Menu: karahi, biryani, kebab platter.' }));
  s.events.push(event({ no: 515, name: 'Zameen Tech (Omar)', phone: '0321 888 1212', kind: 'Office dinner', startsAt: day(4, 20), hours: 3, guests: 32, area: 'First floor private room', packageId: 'private', quote: 96000, deposit: 30000, stage: 'booked' }));
  s.events.push(event({ no: 517, name: 'Fatima Noor', phone: '0333 121 3434', kind: 'Birthday', startsAt: day(2, 21), hours: 3, guests: 18, area: 'Roof terrace', packageId: 'private', quote: 54000, deposit: 0, stage: 'quoted', notes: 'Wants a cake table and fairy lights.' }));
  s.events.push(event({ no: 518, name: 'Malik family', phone: '0345 676 8989', kind: 'Engagement', startsAt: day(21, 20), hours: 4, guests: 80, area: 'Ground floor hall', stage: 'talking', notes: 'Asked for a vegetarian corner. Call back on Friday.' }));
  s.events.push(event({ no: 509, name: 'Imran Shah', phone: '0302 909 1010', kind: 'Birthday', startsAt: day(-3, 20), hours: 3, guests: 24, area: 'First floor private room', packageId: 'private', quote: 72000, deposit: 72000, stage: 'done' }));
  s.enquiries.push({ id: uid(), name: 'Saima Akhtar', phone: '0300 343 5656', message: 'Walima for about 200 people. Do you do outside catering too?', details: { type: 'Wedding', branch: 'gulberg', date: day(30).slice(0, 10), guests: '200' }, branch: 'Gulberg', at: new Date(Date.now() - 3 * 3600_000).toISOString() });
  s.enquiries.push({ id: uid(), name: 'Danish Iqbal', phone: '0322 101 2020', message: 'Team lunch, Friday, around 25 people.', details: { type: 'Office dinner', branch: 'gulberg', date: day(6).slice(0, 10), guests: '25' }, branch: 'Gulberg', at: new Date(Date.now() - 26 * 3600_000).toISOString() });
  return s;
}
const store = () => (globalThis.__dashEvents ??= seed());

export function sampleEvents(from, to) {
  const s = store();
  const f = from ? new Date(from).getTime() : null, t = to ? new Date(to).getTime() : null;
  const events = s.events.filter((e) => (f != null
    ? e.startsAt && new Date(e.startsAt).getTime() >= f && new Date(e.startsAt).getTime() < t && e.stage !== 'lost'
    : ['talking', 'quoted', 'booked'].includes(e.stage) || Date.now() - new Date(e.updatedAt).getTime() < 30 * 86_400_000));
  return {
    enquiries: s.enquiries,
    events: [...events].sort((a, b) => (a.startsAt ?? '9').localeCompare(b.startsAt ?? '9')),
    packages: PACKAGES.map((p) => ({ id: p.id, title: p.title })),
  };
}

export function sampleEventSave(id, enquiryId, p) {
  const s = store();
  if (p.stage === 'booked' && (!p.startsAt || !p.guests)) throw new Error('Add the date and the number of guests before you book it');
  if (p.stage === 'quoted' && p.quote == null) throw new Error('Write the price you quoted');
  const fields = { name: p.name, phone: p.phone, kind: p.kind || 'Other', startsAt: p.startsAt, hours: p.hours, guests: p.guests, area: p.area, packageId: pkg(p.packageId) ? p.packageId : null, quote: p.quote, deposit: p.deposit ?? 0, notes: p.notes, stage: p.stage, updatedAt: new Date().toISOString() };
  if (!id) {
    const e = event({ no: ++s.no, enquiryId: enquiryId || null, createdAt: new Date().toISOString(), ...fields });
    s.events.push(e);
    if (enquiryId) s.enquiries = s.enquiries.filter((m) => m.id !== enquiryId);
    return e;
  }
  const i = s.events.findIndex((e) => e.id === id);
  if (i < 0) throw new Error('Event not found');
  s.events[i] = event({ ...s.events[i], ...fields });
  return s.events[i];
}

export function sampleEnquiryDone(id) {
  const s = store();
  s.enquiries = s.enquiries.filter((m) => m.id !== id);
}
