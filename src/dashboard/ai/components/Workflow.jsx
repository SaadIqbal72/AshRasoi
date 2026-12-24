'use client';
import { useState } from 'react';
import { Select as DashSelect } from '@/dashboard/components/Select';
import { ArrowSquareOut, Brain, CalendarBlank, CalendarCheck, ChatCircleDots, CheckCircle, Confetti, Database, FloppyDisk, Globe, Headset, Lifebuoy, Minus, PaperPlaneTilt, Play, Plus, QrCode, Receipt, Star, BookOpen, Timer, WhatsappLogo, XCircle, PlugsConnected } from '@/global/components/icons';
import { saveSettingsAction, switchAction, testMessageAction } from '@/dashboard/ai/lib/actions';
import { Modal, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { BellFace, Switch, barGhost, barRed, card, secs, time } from './bits';

/* ---------- the steps on the board ---------- */
const TRIGGERS = [['whatsapp', 'WhatsApp', 'New message', WhatsappLogo, 'green'], ['website', 'Website chat', 'New message', Globe], ['qr', 'QR menu', 'Guest asks Bell', QrCode]];
const OUTS = [['alert', 'Alert staff', 'Manager gets a message', Headset, 'grey'], ['person', 'Needs a person?', 'Complaint or allergy', Lifebuoy], ['send', 'Send reply', 'In the same chat', PaperPlaneTilt]];
const TOOLS = [['model', 'Chat model', Brain, 'gold'], ['memory', 'Guest memory', Database, 'gold'], ['tables', 'Check free tables', CalendarBlank], ['book', 'Book a table', CalendarCheck], ['event', 'Create event request', Confetti], ['ratings', 'Read meal ratings', Star], ['menu', 'Search the menu', BookOpen]];
const AFTER = [['paid', 'Bill is paid', 'From the till', Receipt], ['wait', 'Wait 2 hours', 'Then go on', Timer, 'grey'], ['ask', 'Ask to rate', '1 to 5 stars', ChatCircleDots], ['save', 'Save the rating', 'Low score alerts you', FloppyDisk]];
const ABOUT = {
  whatsapp: 'Starts Bell when a guest writes on WhatsApp. Set up in n8n with the WhatsApp Business account.',
  website: 'Starts Bell when a guest writes in the chat on the website (/chat).',
  qr: 'Starts Bell when a guest at a table asks from the QR menu.',
  alert: 'Sends the manager a message when Bell needs a person.', person: 'Bell passes complaints, allergies and big parties to staff.',
  send: 'Sends Bell’s answer back to the same chat.', model: 'The language model Bell thinks with. Chosen in n8n.',
  memory: 'Keeps the last messages of each guest, so Bell remembers the chat.', tables: 'Reads the live tables before Bell promises a time.',
  book: 'Saves the booking in Reservations.', event: 'Creates an event enquiry for the events team.', ratings: 'Reads what guests rated each dish.',
  menu: 'Looks up prices, spice level and portions. Skips dishes switched off on Meal ratings.',
  paid: 'Starts when the bill is paid at the till.', wait: 'Waits two hours after the bill.', ask: 'Asks the guest to rate their dishes.', save: 'Saves the stars. A low score alerts the manager.',
};
const tone = { green: 'bg-[#e3f4eb] text-[#1c7549]', grey: 'bg-[#f0f0f2] text-[#3a3a3e]', gold: 'bg-[#fbf3e1] text-[#8a6a12]' };

function Node({ id, title, text, icon: I, t, pick, on, className = '', style }) {
  return (
    <button type="button" onClick={() => pick(id)} aria-pressed={on} style={style}
      className={`flex items-center gap-3 rounded-[10px] bg-white px-3 text-left shadow-[0_1px_2px_rgb(0_0_0/.04)] transition-shadow ${on ? 'ring-2 ring-[#d92b20]' : 'ring-1 ring-[#e6e6e9] hover:ring-[#d5d5da]'} ${className}`}>
      <span className={`grid size-9 shrink-0 place-items-center rounded-[8px] ${tone[t] ?? 'bg-[#fdecea] text-[#d92b20]'}`}><I className="size-5" aria-hidden /></span>
      <span className="min-w-0"><span className="block text-sm font-semibold text-[#1f1f1f]">{title}</span><span className="block truncate text-xs text-[#5f5f66]">{text}</span></span>
    </button>
  );
}

/** The board: guest messages come in on the left, Bell in the middle picks tools, answers go out on the right. */
function Board({ sel, pick }) {
  const [zoom, setZoom] = useState(100);
  const W = 820, H = 410, toolX = (i) => 58 + i * 117;
  const red = '#d92b20', grey = '#b4b4ba';
  return (
    <section aria-label="Workflow" className={`${card} relative overflow-hidden bg-[radial-gradient(#e6e6e9_1px,transparent_1px)] [background-size:16px_16px]`}>
      <div className="overflow-auto p-5">
        <h2 className="text-sm font-semibold">When a guest writes</h2>
        <div className="relative mt-4" style={{ width: W * zoom / 100, height: H * zoom / 100 }}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${zoom / 100})` }}>
            <svg width={W} height={H} className="absolute inset-0" aria-hidden fill="none">
              {[31, 111, 191].map((y, i) => <path key={i} d={`M190 ${y} C 235 ${y}, 235 110, 270 110`} stroke={red} strokeWidth="1.6" />)}
              <path d="M515 110 H 570" stroke={red} strokeWidth="1.6" />
              <path d="M685 62 V 80 M685 142 V 160" stroke={red} strokeWidth="1.6" />
              {TOOLS.map((_, i) => { const sx = 300 + i * 32; return <path key={i} d={`M${sx} 160 C ${sx} 220, ${toolX(i)} 220, ${toolX(i)} 270`} stroke={grey} strokeWidth="1.4" />; })}
            </svg>
            {TRIGGERS.map(([id, title, text, I, t], i) => <Node key={id} id={id} title={title} text={text} icon={I} t={t} pick={pick} on={sel === id} className="absolute h-[62px] w-[190px]" style={{ left: 0, top: i * 80 }} />)}
            <button type="button" onClick={() => pick('bell')} aria-pressed={sel === 'bell'} className={`absolute flex h-[100px] w-[245px] items-center gap-3 rounded-[12px] bg-white px-4 text-left ${sel === 'bell' ? 'ring-2 ring-[#d92b20]' : 'ring-1 ring-[#e6e6e9]'}`} style={{ left: 270, top: 60 }}>
              <BellFace size={48} /><span><span className="block text-lg font-semibold">Bell</span><span className="block text-xs text-[#5f5f66]">AI Agent, chooses a tool</span></span>
            </button>
            {OUTS.map(([id, title, text, I, t], i) => <Node key={id} id={id} title={title} text={text} icon={I} t={t} pick={pick} on={sel === id} className="absolute h-[62px] w-[230px]" style={{ left: 570, top: i * 80 }} />)}
            {TOOLS.map(([id, title, I, t], i) => (
              <button key={id} type="button" onClick={() => pick(id)} aria-pressed={sel === id} className="absolute flex w-[110px] flex-col items-center gap-2 text-center" style={{ left: toolX(i) - 55, top: 270 }}>
                <span className={`grid size-14 place-items-center rounded-full ${t === 'gold' ? 'bg-[#fbf3e1] text-[#8a6a12]' : 'bg-white text-[#d92b20]'} ${sel === id ? 'ring-2 ring-[#d92b20]' : 'ring-1 ring-[#e6e6e9]'}`}><I className="size-6" aria-hidden /></span>
                <span className="text-xs text-[#3a3a3e]">{title}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="my-6 border-t border-[#e6e6e9]" />
        <h2 className="text-sm font-semibold">After a guest pays</h2>
        <ol className="mt-4 flex flex-wrap items-center gap-y-3">
          {AFTER.map(([id, title, text, I, t], i) => (
            <li key={id} className="flex items-center">
              {i ? <span aria-hidden className="h-px w-6 bg-[#d92b20]" /> : null}
              <Node id={id} title={title} text={text} icon={I} t={t} pick={pick} on={sel === id} className="h-[62px] w-[175px]" />
            </li>
          ))}
        </ol>
      </div>
      <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-[8px] bg-white px-2 py-1 text-sm ring-1 ring-[#e6e6e9]">
        <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(60, z - 10))} className="grid size-8 place-items-center rounded hover:bg-[#f5f5f6]"><Minus className="size-4" /></button>
        <span className="w-12 text-center">{zoom}%</span>
        <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(140, z + 10))} className="grid size-8 place-items-center rounded hover:bg-[#f5f5f6]"><Plus className="size-4" /></button>
      </div>
    </section>
  );
}

const field = 'w-full rounded-[8px] border border-[#d5d5da] bg-white px-3 text-sm text-[#1f1f1f] outline-none focus:border-[var(--color-base)] focus:ring-2 focus:ring-[var(--color-base)]/15 disabled:bg-[#f5f5f6]';
function Select({ value, onChange, options, disabled, id }) {
  return (
    <DashSelect id={id} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={`${field} h-11`}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</DashSelect>
  );
}

function BellPanel({ settings, canEdit }) {
  const [v, setV] = useState({ instructions: settings.instructions, languages: settings.languages, memory: String(settings.memory), openingLine: settings.openingLine });
  const { busy, act, toast } = useAct();
  const set = (k) => (x) => setV((s) => ({ ...s, [k]: typeof x === 'string' ? x : x.target.value }));
  const langs = ['Urdu and English', 'English', 'Urdu'];
  const mems = ['10', '20', '50'];
  return (
    <form onSubmit={(e) => { e.preventDefault(); act('save', () => saveSettingsAction(v), 'Saved. Bell uses it from the next message'); }} className="space-y-4">
      <div><label htmlFor="b-ins" className="mb-1.5 block text-sm font-medium">Instructions</label><textarea id="b-ins" rows={5} value={v.instructions} onChange={set('instructions')} disabled={!canEdit} maxLength={2000} className={`${field} py-2.5 leading-6`} /></div>
      <div><label htmlFor="b-lang" className="mb-1.5 block text-sm font-medium">Languages</label><Select id="b-lang" value={v.languages} onChange={set('languages')} disabled={!canEdit} options={(langs.includes(v.languages) ? langs : [v.languages, ...langs]).map((l) => [l, l])} /></div>
      <div><label htmlFor="b-mem" className="mb-1.5 block text-sm font-medium">Remembers</label><Select id="b-mem" value={v.memory} onChange={set('memory')} disabled={!canEdit} options={(mems.includes(v.memory) ? mems : [v.memory, ...mems]).map((m) => [m, `Last ${m} messages`])} /></div>
      <div><label htmlFor="b-open" className="mb-1.5 block text-sm font-medium">Opening line</label><input id="b-open" value={v.openingLine} onChange={set('openingLine')} disabled={!canEdit} maxLength={160} className={`${field} h-11`} /></div>
      <button disabled={!canEdit || busy === 'save'} title={canEdit ? undefined : 'Only owners and managers'} className="h-12 w-full rounded-[8px] bg-[#d92b20] text-sm font-semibold text-white hover:bg-[#b82118] disabled:opacity-60">{busy === 'save' ? 'Saving…' : 'Save changes'}</button>
      {toast}
    </form>
  );
}

const ALL = Object.fromEntries([...TRIGGERS, ...OUTS, ...AFTER].map(([id, title, , I]) => [id, [title, I]]).concat(TOOLS.map(([id, title, I]) => [id, [title, I]])));

export function WorkflowScreen({ data, canEdit, n8nUrl }) {
  const [sel, setSel] = useState('bell');
  const [title, Icon] = ALL[sel] ?? ['Bell', null];
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Board sel={sel} pick={setSel} />
      <div className="space-y-5">
        <section aria-label="Selected step" className={`${card} p-5`}>
          <div className="flex items-center gap-3 border-b border-[#e6e6e9] pb-4">
            {sel === 'bell' ? <BellFace size={44} /> : <span className="grid size-11 place-items-center rounded-full bg-[#fdecea] text-[#d92b20]"><Icon className="size-5" aria-hidden /></span>}
            <div><p className="text-lg font-semibold">{sel === 'bell' ? 'Bell' : title}</p><p className="text-xs text-[#5f5f66]">Selected step</p></div>
          </div>
          <div className="pt-4">
            {sel === 'bell' ? <BellPanel settings={data.settings} canEdit={canEdit} /> : (
              <>
                <p className="text-sm text-[#3a3a3e]">{ABOUT[sel]}</p>
                {n8nUrl ? <a href={n8nUrl} target="_blank" rel="noreferrer" className="mt-4 flex h-10 items-center justify-center gap-2 rounded-[8px] text-sm font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]"><ArrowSquareOut className="size-4" />Change it in n8n</a> : <p className="mt-3 text-xs text-[#8e8e95]">This step is set up in n8n.</p>}
              </>
            )}
          </div>
        </section>
        <section aria-labelledby="runs" className={`${card} p-5`}>
          <h2 id="runs" className="text-lg font-semibold">Last runs</h2>
          {data.runs.length ? (
            <ul className="mt-3 space-y-3 text-sm">
              {data.runs.map((r, i) => <li key={i} className="flex items-center gap-2">{r.ok ? <CheckCircle className="size-5 text-[#1c7549]" aria-label="Worked" /> : <XCircle className="size-5 text-[#b82118]" aria-label="Failed" />}<span className="flex-1">{r.title}</span><span className="text-xs text-[#5f5f66]">{secs(r.ms)}</span></li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-[#5f5f66]">No runs yet today.</p>}
        </section>
      </div>
    </div>
  );
}

/** Connected to n8n, today's numbers and the Active switch. */
export function StatusStrip({ data, canEdit, connected }) {
  const [active, setActive] = useState(!data.settings.paused);
  const { act, toast } = useAct();
  const flip = async (v) => { setActive(v); const r = await act('active', () => switchAction('paused', !v), v ? 'Bell is answering' : 'Bell is paused'); if (!r?.ok) setActive(!v); };
  const s = data.stats, last = data.lastRun;
  const ago = last?.at ? Math.max(0, Math.round((Date.now() - new Date(last.at).getTime()) / 60000)) : null;
  return (
    <section className={`${card} flex flex-wrap items-center gap-x-8 gap-y-4 p-5`}>
      <span className={`grid size-11 place-items-center rounded-[8px] ${connected ? 'bg-[#e3f4eb] text-[#1c7549]' : 'bg-[#fff1d1] text-[#855300]'}`}><PlugsConnected className="size-6" aria-hidden /></span>
      <div className="min-w-[200px] flex-1"><p className="text-lg font-semibold">{connected ? 'Connected to n8n' : 'Built-in answers'}</p><p className="text-sm text-[#5f5f66]">{last ? `Last run ${ago < 1 ? 'just now' : ago < 60 ? `${ago} min ago` : `at ${time(last.at)}`}${last.guest ? `, ${last.guest.toLowerCase().startsWith('guest') ? last.guest.toLowerCase() : `guest ${last.guest}`}` : ''}` : connected ? 'No runs yet' : 'Add N8N_BELL_WEBHOOK_URL to connect the real agent'}</p></div>
      <dl className="flex gap-8"><div><dt className="text-xs text-[#5f5f66]">Runs today</dt><dd className="text-xl font-semibold">{s.runs}</dd></div><div><dt className="text-xs text-[#5f5f66]">Worked</dt><dd className="text-xl font-semibold">{s.worked == null ? '—' : `${s.worked}%`}</dd></div><div><dt className="text-xs text-[#5f5f66]">Average time</dt><dd className="text-xl font-semibold">{secs(s.avgMs)}</dd></div></dl>
      <label className="flex items-center gap-3 text-sm">Active<Switch on={active} onChange={flip} label="Bell is active" disabled={!canEdit} /></label>
      {toast}
    </section>
  );
}

/** Test with a message and Open in n8n, for the top bar. */
export function WorkflowButtons({ n8nUrl }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('Table for 3 tonight around 9?');
  const [reply, setReply] = useState(null);
  const { busy, act } = useAct();
  const send = async (e) => { e.preventDefault(); setReply(null); const r = await act('test', () => testMessageAction(text)); setReply(r?.ok ? r.data : { error: r?.error }); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={barGhost}><Play className="size-4" />Test with a message</button>
      {n8nUrl ? <a href={n8nUrl} target="_blank" rel="noreferrer" className={barRed}><ArrowSquareOut className="size-4" />Open in n8n</a>
        : <span title="Add N8N_EDITOR_URL to link the workflow" className={`${barRed} cursor-not-allowed opacity-60`}><ArrowSquareOut className="size-4" />Open in n8n</span>}
      {open ? (
        <Modal onClose={() => setOpen(false)} label="Test Bell">
          <form onSubmit={send} className="rounded-[12px] bg-white p-6 text-[#1f1f1f]">
            <h2 className="text-xl font-semibold">Test with a message</h2>
            <p className="mt-1 text-sm text-[#5f5f66]">Write like a guest. This chat is not saved.</p>
            <div className="mt-4 flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label="Message" className={`${field} h-11 flex-1`} /><button disabled={busy === 'test' || !text.trim()} className="h-11 rounded-[8px] bg-[#d92b20] px-4 text-sm font-semibold text-white disabled:opacity-60">{busy === 'test' ? 'Asking…' : 'Send'}</button></div>
            {reply ? (reply.error ? <p role="alert" className="mt-4 rounded-[8px] bg-[#fdecea] px-3 py-2.5 text-sm text-[#b82118]">{reply.error}</p> : (
              <div className="mt-4 flex items-end gap-2"><BellFace size={28} /><p className="rounded-[10px] bg-[#f5f5f6] px-4 py-2.5 text-sm ring-1 ring-[#e6e6e9]">{reply.text}<span className="mt-1 block text-xs text-[#8e8e95]">{reply.via === 'n8n' ? 'From n8n' : 'Built-in'}, {secs(reply.ms)}</span></p></div>
            )) : null}
          </form>
        </Modal>
      ) : null}
    </>
  );
}
