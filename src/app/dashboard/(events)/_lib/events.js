/** Event stages and choices, shared by the server and the browser. */
export const STAGES = [
  { key: 'talking', label: 'Talking', hint: 'Working out the details', dot: 'bg-[#8e8e95]' },
  { key: 'quoted', label: 'Quote sent', hint: 'Waiting for a yes', dot: 'bg-[#f0a020]' },
  { key: 'booked', label: 'Booked', hint: 'Date is fixed', dot: 'bg-[#1c7549]' },
  { key: 'done', label: 'Done', hint: 'Event is over', dot: 'bg-[#1f4fa8]' },
  { key: 'lost', label: 'Lost', hint: 'Did not book', dot: 'bg-[#d92b20]' },
];
export const STAGE = Object.fromEntries(STAGES.map((s) => [s.key, s]));
export const STAGE_TONE = {
  talking: 'bg-[#f0f0f2] text-[#3a3a3e]', quoted: 'bg-[#fff1d1] text-[#855300]', booked: 'bg-[var(--color-base)] text-cream',
  done: 'bg-[#e6eefc] text-[#1f4fa8]', lost: 'bg-[#fdecea] text-[#b82118]',
};
export const KINDS = ['Birthday', 'Wedding', 'Mehndi', 'Engagement', 'Office dinner', 'Family gathering', 'Other'];
export const AREAS = ['Ground floor hall', 'First floor private room', 'Roof terrace', 'Whole restaurant'];

/** What is still to pay. */
export const balance = (e) => (e.quote == null ? null : Math.max(0, Number(e.quote) - Number(e.deposit || 0)));
