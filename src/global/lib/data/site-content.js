/**
 * Website wording the owner can change on Dashboard > Website (About, Events and Gallery).
 * SITE_DEFAULTS is the wording written for the site; mergeSiteContent lays what was saved on top.
 * A field left empty keeps the default, so the website never shows a blank where text belongs.
 * Shared by the website pages and the dashboard editor; no server-only code here.
 */
import { gallery } from './static';

export const SITE_DEFAULTS = {
  about: {
    // {since} becomes the year below
    intro: 'Ash Rasoi started on a street corner in Lahore in {since}. We still cook the same way: charcoal, whole spices and no shortcuts.',
    since: '1998',
    // the first fact's value is worked out from "since" when left empty
    facts: [
      { value: '', label: 'Years on charcoal' },
      { value: '3', label: 'Kitchens in Lahore' },
      { value: '180', label: 'Guests in the long hall' },
      { value: '0', label: 'Gas grills, ever' },
    ],
    storyText: 'The menu grew, the rooms grew, but the fire never changed. Here is how we got here.',
    years: [
      { year: '1998', title: 'The corner', text: 'One clay oven, four stools and a karahi that people crossed the city for. Ustad Rafiq lit the first fire himself.' },
      { year: '2009', title: 'The first room', text: 'We moved inside in Gulberg and kept the kitchen open, so you can still watch the flames while you wait.' },
      { year: '2016', title: 'A second kitchen', text: 'DHA Phase 5 opened with a terrace and the long hall, now home to weddings and big family nights.' },
      { year: 'Today', title: 'Three kitchens, one fire', text: 'Gulberg, DHA Phase 5 and Johar Town. Book a table on the live map, or let Bell order for you.' },
    ],
    chefName: 'Ustad Rafiq',
    chefText: 'He lit our first oven and he still tastes every pot before service. He hires for patience, because spice needs time and charcoal does not wait.',
    chefQuote: 'If the naan is late, I am the one who burned it.',
    values: [
      { title: 'Real charcoal', text: 'Never gas for grills, karahi or bread. The smoke is the seasoning, and you can taste it.' },
      { title: 'Bought that morning', text: 'Tomatoes, chillies and herbs come from the Lahore market before sunrise, every day.' },
      { title: 'Halal, always', text: 'One trusted butcher supplies all three kitchens, so every plate meets the same standard.' },
      { title: 'Cooked to order', text: 'Nothing waits under a lamp. Your karahi goes on the fire when you order it.' },
    ],
  },
  events: {
    intro: 'From twelve cousins to a hundred and eighty guests, in our rooms or at your place.',
    packs: [
      { title: 'Weddings', size: 'Up to 180', text: 'The whole hall, your own menu and a kitchen that stays until the last guest.' },
      { title: 'Private dinners', size: '12 to 40', text: 'A closed side of the room with one long table and one waiter.' },
      { title: 'Birthdays', size: '10 to 60', text: 'The terrace under the lights. Bring the cake, we bring the candles.' },
      { title: 'Company lunches', size: '20 to 90', text: 'Set menus, one bill and a start time we keep.' },
    ],
    caterText: 'The same charcoal grill, set up in your garden, office or hall. We bring the cooks, the plates and take everything back.',
    caterPoints: ['Live karahi and tandoor counter', 'From 30 guests, anywhere in Lahore', 'Book at least five days before'],
    planText: 'A date and a number of guests is enough. We send you a menu and one clear price.',
  },
  gallery: {
    intro: 'Plates, rooms, long nights and the people who cook. Tap a photo to see it full size.',
    // one entry per photo, matched by its file; only the caption, the tag and hiding can change
    photos: gallery.map((p) => ({ src: p.src, alt: p.alt, tag: p.tag, hidden: false })),
  },
};

export const GALLERY_TAGS = ['Food', 'Rooms', 'Events', 'Kitchen'];

/** Limits shared by the editor (maxLength) and the save action (trim). */
export const LIMITS = { short: 40, title: 60, line: 120, text: 400 };

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const pick = (saved, fallback) => str(saved) || fallback;
/** Same length as the defaults: row i keeps its default for every field left empty. */
const rows = (saved, defaults) => defaults.map((d, i) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === 'string' ? pick(saved?.[i]?.[k], v) : v])));

/** What the website shows: the saved wording on top of the defaults. */
export function mergeSiteContent(saved = {}) {
  const D = SITE_DEFAULTS, a = saved?.about ?? {}, e = saved?.events ?? {}, g = saved?.gallery ?? {};
  const since = pick(a.since, D.about.since);
  const facts = rows(a.facts, D.about.facts);
  if (!str(a.facts?.[0]?.value)) facts[0].value = /^\d{4}$/.test(since) ? `${new Date().getFullYear() - Number(since)}+` : '';
  // the timeline can be longer or shorter than the default; rows with no title and no text are dropped
  const years = Array.isArray(a.years) && a.years.some((y) => str(y?.title) || str(y?.text))
    ? a.years.filter((y) => str(y?.title) || str(y?.text)).map((y) => ({ year: str(y.year), title: str(y.title), text: str(y.text) }))
    : D.about.years;
  const savedPhotos = new Map((Array.isArray(g.photos) ? g.photos : []).map((p) => [p?.src, p]));
  return {
    about: {
      intro: pick(a.intro, D.about.intro).replaceAll('{since}', since), since, facts, storyText: pick(a.storyText, D.about.storyText), years,
      chefName: pick(a.chefName, D.about.chefName), chefText: pick(a.chefText, D.about.chefText), chefQuote: pick(a.chefQuote, D.about.chefQuote),
      values: rows(a.values, D.about.values),
    },
    events: {
      intro: pick(e.intro, D.events.intro), packs: rows(e.packs, D.events.packs), caterText: pick(e.caterText, D.events.caterText),
      caterPoints: D.events.caterPoints.map((p, i) => pick(e.caterPoints?.[i], p)), planText: pick(e.planText, D.events.planText),
    },
    gallery: {
      intro: pick(g.intro, D.gallery.intro),
      photos: D.gallery.photos.map((p) => {
        const s = savedPhotos.get(p.src);
        return { ...p, alt: pick(s?.alt, p.alt), tag: GALLERY_TAGS.includes(s?.tag) ? s.tag : p.tag, hidden: s?.hidden === true };
      }),
    },
  };
}

/** Gallery photos as the website shows them: the saved caption and tag, hidden ones left out, with each photo's shape. */
export const visiblePhotos = (content) => {
  const ratio = new Map(gallery.map((p) => [p.src, p.ratio]));
  return content.gallery.photos.filter((p) => !p.hidden).map(({ hidden, ...p }) => ({ ...p, ratio: ratio.get(p.src) ?? 1 }));
};
