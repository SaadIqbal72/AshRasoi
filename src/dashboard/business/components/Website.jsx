'use client';
import { useState } from 'react';
import Image from 'next/image';
import { ArrowSquareOut, Eye, EyeSlash, Info, Plus, Trash } from '@/global/components/icons';
import { Select } from '@/dashboard/components/Select';
import { useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { Switch } from '@/dashboard/ai/components/bits';
import { ErrorNote } from '@/dashboard/stock/components/kit';
import { btnLine, btnRed, btnSoft, card, chip, field, hint, lbl } from '@/dashboard/stock/lib/styles';
import { saveSlideAction, saveWebsitePageAction } from '@/dashboard/business/lib/actions';
import { GALLERY_TAGS } from '@/global/lib/data/site-content';

const TABS = [['slides', 'Home slides', '/'], ['about', 'About', '/about'], ['events', 'Events', '/events'], ['gallery', 'Gallery', '/gallery']];
const area = `${field} h-auto min-h-[88px] py-2.5 leading-6`;

/** Dashboard > Website: the words on the home slides and the About, Events and Gallery pages. Photos stay as they are. */
export function WebsiteEditor({ data }) {
  const [tab, setTab] = useState('slides');
  const href = TABS.find(([k]) => k === tab)[2];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Website page" className="flex flex-wrap gap-2">
          {TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={chip(tab === k)}>{l}</button>)}
        </div>
        <a href={href} target="_blank" rel="noreferrer" className={btnSoft}><ArrowSquareOut className="size-4" />Open this page</a>
      </div>
      <p className="flex items-start gap-2 text-sm text-[#5f5f66]"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />Changes show on the website as soon as you save. Leave a box empty to go back to the original words.</p>
      {tab === 'slides' ? <Slides slides={data.slides} sample={data.sample} /> : null}
      {tab === 'about' ? <PageForm key="about" page="about" start={data.content.about} sample={data.sample} Body={AboutFields} /> : null}
      {tab === 'events' ? <PageForm key="events" page="events" start={data.content.events} sample={data.sample} Body={EventsFields} /> : null}
      {tab === 'gallery' ? <PageForm key="gallery" page="gallery" start={data.content.gallery} sample={data.sample} Body={GalleryFields} /> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- small parts */

function Text({ label, value, onChange, max, long, placeholder, help }) {
  return (
    <label className="block">
      <span className={lbl}>{label}</span>
      {long
        ? <textarea value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} placeholder={placeholder} rows={3} className={area} />
        : <input value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} placeholder={placeholder} className={field} />}
      {help ? <span className={hint}>{help}</span> : null}
    </label>
  );
}

function Section({ title, text, children }) {
  return (
    <section className={`${card} p-5`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {text ? <p className="mt-0.5 text-sm text-[#5f5f66]">{text}</p> : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

/** One page's wording, saved together. */
function PageForm({ page, start, sample, Body }) {
  const { act, toast } = useAct();
  const [v, setV] = useState(start);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(start);
  const set = (path, value) => setV((old) => {
    const next = structuredClone(old);
    let o = next; for (const k of path.slice(0, -1)) o = o[k];
    o[path.at(-1)] = value;
    return next;
  });
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    const r = await act('save', () => saveWebsitePageAction(page, v), 'Saved. The website shows it now.');
    setSaving(false);
    if (!r?.ok) setErr(r?.error ?? 'Something went wrong');
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <Body v={v} set={set} setV={setV} />
      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-end gap-3 border-t border-[#e6e6e9] bg-[#f8f8f9]/95 px-5 py-3 backdrop-blur lg:-mx-6 lg:px-6">
        <ErrorNote>{err}</ErrorNote>
        {sample ? <span className="text-sm text-[#5f5f66]">Sample mode: saving works once the database is connected.</span> : null}
        {dirty ? <button type="button" onClick={() => setV(start)} className={btnLine}>Undo changes</button> : null}
        <button type="submit" disabled={saving || !dirty} className={btnRed}>{saving ? 'Saving…' : 'Save page'}</button>
      </div>
      {toast}
    </form>
  );
}

/* ---------------------------------------------------------------- pages */

function AboutFields({ v, set, setV }) {
  const addYear = () => setV((o) => ({ ...o, years: [...o.years, { year: '', title: '', text: '' }] }));
  const dropYear = (i) => setV((o) => ({ ...o, years: o.years.filter((_, j) => j !== i) }));
  return (
    <>
      <Section title="Top of the page">
        <Text label="Opening words" long max={400} value={v.intro} onChange={(x) => set(['intro'], x)} />
        <div className="max-w-[200px]"><Text label="Open since (year)" max={10} value={v.since} onChange={(x) => set(['since'], x)} help="Used for the years on charcoal and the chef's badge." /></div>
      </Section>
      <Section title="Four numbers" text="The strip under the top photo. Each keeps its icon.">
        <div className="grid gap-4 sm:grid-cols-2">
          {v.facts.map((f, i) => (
            <div key={i} className="grid grid-cols-[110px_1fr] gap-3">
              <Text label="Number" max={12} value={f.value} onChange={(x) => set(['facts', i, 'value'], x)} placeholder={i === 0 ? 'Auto' : ''} />
              <Text label="What it counts" max={40} value={f.label} onChange={(x) => set(['facts', i, 'label'], x)} />
            </div>
          ))}
        </div>
        <span className={hint}>Leave the first number empty and it counts the years from the opening year by itself.</span>
      </Section>
      <Section title="Our story" text="The timeline. Add or remove years.">
        <Text label="Words above the timeline" long max={400} value={v.storyText} onChange={(x) => set(['storyText'], x)} />
        <ol className="space-y-3">
          {v.years.map((y, i) => (
            <li key={i} className="grid gap-3 rounded-[10px] bg-[#f8f8f9] p-3 sm:grid-cols-[110px_1fr_auto]">
              <Text label="Year" max={12} value={y.year} onChange={(x) => set(['years', i, 'year'], x)} />
              <div className="space-y-3">
                <Text label="Title" max={60} value={y.title} onChange={(x) => set(['years', i, 'title'], x)} />
                <Text label="What happened" long max={400} value={y.text} onChange={(x) => set(['years', i, 'text'], x)} />
              </div>
              <button type="button" onClick={() => dropYear(i)} aria-label={`Remove ${y.year || 'this year'}`} title="Remove" className="grid size-9 place-items-center self-start rounded-[8px] text-[#b82118] ring-1 ring-[#e6e6e9] hover:bg-[#fdecea] sm:mt-7"><Trash className="size-4" /></button>
            </li>
          ))}
        </ol>
        {v.years.length < 12 ? <button type="button" onClick={addYear} className={btnSoft}><Plus className="size-4" />Add a year</button> : null}
      </Section>
      <Section title="The chef">
        <div className="max-w-sm"><Text label="Name" max={60} value={v.chefName} onChange={(x) => set(['chefName'], x)} /></div>
        <Text label="About them" long max={400} value={v.chefText} onChange={(x) => set(['chefText'], x)} />
        <Text label="Their words (quote)" max={200} value={v.chefQuote} onChange={(x) => set(['chefQuote'], x)} />
      </Section>
      <Section title="What we stand for" text="Four cards. Each keeps its icon.">
        <div className="grid gap-4 sm:grid-cols-2">
          {v.values.map((x, i) => (
            <div key={i} className="space-y-3 rounded-[10px] bg-[#f8f8f9] p-3">
              <Text label={`Card ${i + 1} title`} max={40} value={x.title} onChange={(y) => set(['values', i, 'title'], y)} />
              <Text label="Words" long max={240} value={x.text} onChange={(y) => set(['values', i, 'text'], y)} />
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function EventsFields({ v, set }) {
  return (
    <>
      <Section title="Top of the page">
        <Text label="Opening words" long max={400} value={v.intro} onChange={(x) => set(['intro'], x)} />
      </Section>
      <Section title="Kinds of events" text="Four cards. Each keeps its photo.">
        <div className="grid gap-4 sm:grid-cols-2">
          {v.packs.map((p, i) => (
            <div key={i} className="space-y-3 rounded-[10px] bg-[#f8f8f9] p-3">
              <div className="grid grid-cols-[1fr_120px] gap-3">
                <Text label="Name" max={40} value={p.title} onChange={(x) => set(['packs', i, 'title'], x)} />
                <Text label="Guests" max={20} value={p.size} onChange={(x) => set(['packs', i, 'size'], x)} />
              </div>
              <Text label="Words" long max={240} value={p.text} onChange={(x) => set(['packs', i, 'text'], x)} />
            </div>
          ))}
        </div>
      </Section>
      <Section title="Catering" text="The 'We also come to you' part.">
        <Text label="Words" long max={400} value={v.caterText} onChange={(x) => set(['caterText'], x)} />
        <div className="grid gap-3 sm:grid-cols-3">
          {v.caterPoints.map((p, i) => <Text key={i} label={`Point ${i + 1}`} max={80} value={p} onChange={(x) => set(['caterPoints', i], x)} />)}
        </div>
      </Section>
      <Section title="Plan an event" text="Next to the enquiry form.">
        <Text label="Words" long max={400} value={v.planText} onChange={(x) => set(['planText'], x)} />
      </Section>
    </>
  );
}

function GalleryFields({ v, set }) {
  const shown = v.photos.filter((p) => !p.hidden).length;
  return (
    <>
      <Section title="Top of the page">
        <Text label="Words under the heading" long max={400} value={v.intro} onChange={(x) => set(['intro'], x)} />
      </Section>
      <Section title="Photos" text={`${shown} of ${v.photos.length} showing. Change a caption or a tag, or hide a photo. The home page shows the first six.`}>
        <ul className="grid gap-3 md:grid-cols-2">
          {v.photos.map((p, i) => (
            <li key={p.src} className={`flex gap-3 rounded-[10px] p-3 ring-1 ring-[#e6e6e9] ${p.hidden ? 'bg-[#f5f5f6]' : 'bg-white'}`}>
              <span className={`relative size-20 shrink-0 overflow-hidden rounded-[8px] ${p.hidden ? 'opacity-40 grayscale' : ''}`}><Image src={p.src} alt="" fill sizes="80px" className="object-cover" /></span>
              <div className="min-w-0 flex-1 space-y-2">
                <input value={p.alt} onChange={(e) => set(['photos', i, 'alt'], e.target.value)} maxLength={80} aria-label="Caption" className={`${field} h-10`} />
                <div className="flex items-center gap-2">
                  <Select value={p.tag} onChange={(e) => set(['photos', i, 'tag'], e.target.value)} aria-label="Tag" className={`${field} h-10 w-auto`}>{GALLERY_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}</Select>
                  <span className="ml-auto flex items-center gap-2 text-xs text-[#5f5f66]">{p.hidden ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}{p.hidden ? 'Hidden' : 'Showing'}
                    <Switch on={!p.hidden} onChange={(on) => set(['photos', i, 'hidden'], !on)} label={`Show ${p.alt}`} /></span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

/* ---------------------------------------------------------------- home slides */

function Slides({ slides, sample }) {
  if (!slides.length) return <p className={`${card} p-5 text-sm text-[#5f5f66]`}>There are no home slides yet.</p>;
  const showing = slides.filter((s) => s.published).length;
  return (
    <div className="space-y-4">
      <p className="text-sm text-[#5f5f66]">{showing} of {slides.length} slides showing. The photo and where each button goes stay the same.</p>
      {slides.map((s, i) => <SlideForm key={s.id} s={s} n={i + 1} sample={sample} lastShowing={s.published && showing === 1} />)}
    </div>
  );
}

const slideStart = (s) => ({ tab: s.tab, eyebrow: s.eyebrow, title: s.title, titleItalic: s.titleItalic, text: s.text, primaryLabel: s.primaryLabel, secondaryLabel: s.secondaryLabel, published: s.published });

function SlideForm({ s, n, sample, lastShowing }) {
  const { act, toast } = useAct();
  const start = slideStart(s);
  const [v, setV] = useState(start);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(start);
  const f = (k) => (x) => setV((o) => ({ ...o, [k]: x }));
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    const r = await act(`slide-${s.id}`, () => saveSlideAction(s.id, v), `Slide ${n} saved`);
    setSaving(false);
    if (!r?.ok) setErr(r?.error ?? 'Something went wrong');
  };
  return (
    <form onSubmit={save} className={`${card} grid gap-5 p-5 lg:grid-cols-[220px_1fr]`}>
      <div className="space-y-3">
        <span className={`relative block aspect-[4/3] overflow-hidden rounded-[10px] bg-[#f0f0f2] ${v.published ? '' : 'opacity-40 grayscale'}`}>{s.image ? <Image src={s.image} alt="" fill sizes="220px" className="object-cover" /> : null}</span>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span><span className="block font-semibold">Slide {n}</span><span className="block text-xs text-[#5f5f66]">{v.published ? 'Showing on the home page' : 'Hidden'}</span></span>
          <Switch on={v.published} onChange={f('published')} label={`Show slide ${n}`} disabled={lastShowing && v.published} />
        </div>
        {lastShowing ? <span className={hint}>The last slide showing cannot be hidden.</span> : null}
      </div>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Text label="Tab name" max={30} value={v.tab} onChange={f('tab')} help="The small tab under the slides." />
          <Text label="Small line above the title" max={60} value={v.eyebrow} onChange={f('eyebrow')} />
          <Text label="Title" max={60} value={v.title} onChange={f('title')} />
          <Text label="Title, second line (gold)" max={60} value={v.titleItalic} onChange={f('titleItalic')} />
        </div>
        <Text label="Words" long max={240} value={v.text} onChange={f('text')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Text label="Gold button" max={30} value={v.primaryLabel} onChange={f('primaryLabel')} />
          <Text label="Second link" max={30} value={v.secondaryLabel} onChange={f('secondaryLabel')} help="Leave empty to hide it." />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <ErrorNote>{err}</ErrorNote>
          {sample ? <span className="text-sm text-[#5f5f66]">Sample mode: saving works once the database is connected.</span> : null}
          {dirty ? <button type="button" onClick={() => setV(start)} className={btnLine}>Undo</button> : null}
          <button type="submit" disabled={saving || !dirty} className={btnRed}>{saving ? 'Saving…' : 'Save slide'}</button>
        </div>
      </div>
      {toast}
    </form>
  );
}
