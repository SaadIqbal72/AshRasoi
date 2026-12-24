'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowsLeftRight, Armchair, Camera, Clock, Crosshair, MapPin, PencilSimple, Phone, Plus, Receipt, Storefront, UsersThree } from '@/global/components/icons';
import { createClient } from '@/global/lib/supabase/client';
import { rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { Switch, barRed } from '@/dashboard/ai/components/bits';
import { chooseBranchAction } from '@/dashboard/auth/lib/actions';
import { ErrorNote, Sheet } from '@/dashboard/stock/components/kit';
import { btnLine, btnRed, btnSoft, card, field, hint, lbl } from '@/dashboard/stock/lib/styles';
import { branchPhotoAction, saveBranchAction } from '@/dashboard/business/lib/actions';

const NEW = 'branches:new';
export function AddBranchButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(NEW))} className={barRed}><Plus weight="bold" className="size-4" aria-hidden />Add branch</button>;
}

/** Every branch as a card: photo, today and the last 30 days, the floor and the team. */
export function BranchBoard({ data }) {
  const [open, setOpen] = useState(null); // a branch, or {} for a new one
  useEffect(() => {
    const o = () => setOpen({});
    window.addEventListener(NEW, o);
    return () => window.removeEventListener(NEW, o);
  }, []);
  const max = Math.max(1, ...data.branches.map((b) => b.month));

  return (
    <>
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {data.branches.map((b) => {
          const here = b.id === data.current;
          return (
            <article key={b.id} className={`${card} flex flex-col overflow-hidden ${here ? 'ring-2 ring-[var(--color-base)]' : ''}`} aria-label={b.name}>
              <div className="relative h-40 bg-[#f0f0f2]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.image ? <img src={b.image} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-[#8e8e95]"><Storefront className="size-10" aria-hidden /></span>}
                <span className="absolute left-3 top-3 flex gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${b.open ? 'bg-[#e3f4eb] text-[#1c7549]' : 'bg-white text-[#5f5f66]'}`}>{b.open ? 'Open' : 'Closed'}</span>
                  {here ? <span className="rounded-full bg-[var(--color-base)] px-2.5 py-1 text-xs font-semibold text-cream shadow-sm">You are here</span> : null}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-2xl leading-tight text-[var(--color-base)]">{b.name}</h2>
                <ul className="mt-2 space-y-1 text-sm text-[#3a3a3e]">
                  {b.address ? <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-[#8e8e95]" aria-hidden />{b.lat != null ? <a href={`https://www.google.com/maps?q=${b.lat},${b.lng}`} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-gold">{b.address}</a> : b.address}</li> : null}
                  {b.hours ? <li className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0 text-[#8e8e95]" aria-hidden />{b.hours}</li> : null}
                  {b.phone ? <li className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-[#8e8e95]" aria-hidden /><a href={`tel:${b.phone}`} className="transition-colors hover:text-gold">{b.phone}</a></li> : null}
                </ul>

                <dl className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-[10px] bg-[#f8f8f9] px-3 py-2.5"><dt className="text-xs text-[#5f5f66]">Today</dt><dd className="font-semibold">{rs(b.today)}</dd><dd className="text-xs text-[#8e8e95]">{b.ordersToday} {b.ordersToday === 1 ? 'order' : 'orders'}</dd></div>
                  <div className="rounded-[10px] bg-[#f8f8f9] px-3 py-2.5"><dt className="text-xs text-[#5f5f66]">Last 30 days</dt><dd className="font-semibold">{rs(b.month)}</dd><dd className="text-xs text-[#8e8e95]">{b.ordersMonth.toLocaleString('en-PK')} orders</dd></div>
                </dl>
                <div className="mt-3 h-1.5 rounded-full bg-[#f0f0f2]" role="img" aria-label={`${b.name} made ${Math.round((b.month / max) * 100)}% of the best branch's sales in 30 days`}><div className="chart-x h-full rounded-full bg-[#d92b20]" style={{ width: `${b.month ? Math.max(2, (b.month / max) * 100) : 0}%` }} /></div>

                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#3a3a3e]">
                  <li className="inline-flex items-center gap-1.5"><Armchair className="size-4 text-[#8e8e95]" aria-hidden />{b.tables ? `${b.busy} of ${b.tables} tables in use` : 'No tables yet'}</li>
                  <li className="inline-flex items-center gap-1.5"><UsersThree className="size-4 text-[#8e8e95]" aria-hidden />{b.staff} staff, {b.onShift} on shift</li>
                </ul>

                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  {here ? <span className="inline-flex h-9 items-center gap-1.5 px-1 text-sm font-medium text-[#5f5f66]"><Receipt className="size-4" aria-hidden />Working here now</span> : (
                    <form action={chooseBranchAction}>
                      <input type="hidden" name="branch" value={b.id} /><input type="hidden" name="next" value="/dashboard" />
                      <button type="submit" className={btnSoft}><ArrowsLeftRight className="size-4" aria-hidden />Switch to {b.name}</button>
                    </form>
                  )}
                  {data.canEdit ? <button type="button" onClick={() => setOpen(b)} className={`${btnSoft} ml-auto`}><PencilSimple className="size-4" aria-hidden />Change</button> : null}
                </div>
              </div>
            </article>
          );
        })}
        {data.canEdit ? (
          <button type="button" onClick={() => setOpen({})} className="grid min-h-64 place-items-center rounded-[12px] border-2 border-dashed border-[#d5d5da] p-6 text-center text-[#5f5f66] hover:border-[var(--color-base)] hover:text-[var(--color-base)]">
            <span><Plus className="mx-auto size-8" aria-hidden /><span className="mt-2 block font-semibold">Add a branch</span><span className="block text-sm">Another place under the same name and menu</span></span>
          </button>
        ) : null}
      </div>
      {open ? <BranchSheet branch={open.id ? open : null} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function BranchSheet({ branch, onClose }) {
  const { act, toast } = useAct();
  const [v, setV] = useState(() => ({
    name: branch?.name ?? '', address: branch?.address ?? '', phone: branch?.phone ?? '', hours: branch?.hours ?? '', open: branch?.open ?? true,
    lat: branch?.lat ?? '', lng: branch?.lng ?? '',
  }));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(branch?.image ?? null);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const pickRef = useRef(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  useEffect(() => () => { if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview); }, [preview]);

  const choose = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return setErr('Use a JPG, PNG or WebP photo');
    if (f.size > 5 * 1024 * 1024) return setErr('The photo is bigger than 5 MB');
    setErr(''); setFile(f); setPreview(URL.createObjectURL(f));
  };
  const locate = () => {
    if (!navigator.geolocation) return setErr('This browser cannot find your location');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); setV((x) => ({ ...x, lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) })); },
      () => { setLocating(false); setErr('Could not get your location. Type it in, or allow location for this site.'); },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    let image = branch?.image ?? null;
    if (file) {
      const u = await branchPhotoAction(file.type, file.size);
      if (!u.ok) { setSaving(false); return setErr(u.error); }
      const up = await createClient().storage.from('menu-images').uploadToSignedUrl(u.data.path, u.data.token, file, { contentType: file.type });
      if (up.error) { setSaving(false); return setErr('The photo could not be uploaded. Please try again.'); }
      image = u.data.url;
    }
    const r = await act('save', () => saveBranchAction(branch?.id ?? null, { ...v, image }), branch ? 'Branch saved' : 'Branch added');
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };

  return (
    <Sheet title={branch ? `Change ${branch.name}` : 'Add a branch'} sub={branch ? 'What guests see on the website and receipts' : 'It starts with no tables or staff; add those next'} icon={Storefront} onClose={onClose} onSubmit={save} wide
      footer={<>
        <button type="button" onClick={onClose} className={btnLine}>Cancel</button>
        <button type="submit" disabled={saving} className={btnRed}>{saving ? 'Saving…' : branch ? 'Save branch' : 'Add branch'}</button>
      </>}>
      <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
        <div>
          <span className={lbl}>Photo</span>
          <button type="button" onClick={() => pickRef.current?.click()} className="relative block aspect-[4/3] w-full overflow-hidden rounded-[12px] bg-[#f5f5f6] ring-1 ring-[#e6e6e9] hover:ring-[#1f1f1f]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-[#8e8e95]"><Storefront className="size-10" aria-hidden /></span>}
            <span className="absolute bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow"><Camera className="size-4" aria-hidden />{preview ? 'Change photo' : 'Add a photo'}</span>
          </button>
          <input ref={pickRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} className="sr-only" aria-label="Branch photo" />
          <span className={hint}>JPG, PNG or WebP, up to 5 MB. A wide photo of the front or the hall works best.</span>
        </div>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className={lbl}>Branch name</span><input required minLength={2} maxLength={60} value={v.name} onChange={set('name')} placeholder="Model Town" className={field} /></label>
            <label className="block"><span className={lbl}>Phone</span><input type="tel" inputMode="tel" maxLength={30} value={v.phone} onChange={set('phone')} placeholder="042 3500 0000" className={field} /></label>
          </div>
          <label className="block"><span className={lbl}>Address</span><input required minLength={4} maxLength={160} value={v.address} onChange={set('address')} placeholder="12 Main Boulevard, Model Town, Lahore" className={field} /></label>
          <label className="block"><span className={lbl}>Opening hours</span><input maxLength={80} value={v.hours} onChange={set('hours')} placeholder="Every day, 1:00 PM to 1:00 AM" className={field} /></label>
          <div>
            <span className={lbl}>Map position <span className="font-normal text-[#8e8e95]">(for delivery distance and directions)</span></span>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <input inputMode="decimal" value={v.lat} onChange={set('lat')} placeholder="Latitude, 31.5161" aria-label="Latitude" className={field} />
              <input inputMode="decimal" value={v.lng} onChange={set('lng')} placeholder="Longitude, 74.3511" aria-label="Longitude" className={field} />
              <button type="button" onClick={locate} disabled={locating} className={btnLine}><Crosshair className="size-4" aria-hidden />{locating ? 'Finding…' : 'I am here'}</button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-[10px] bg-[#f8f8f9] px-4 py-3">
            <span><span className="block text-sm font-semibold">Open for orders</span><span className="block text-xs text-[#5f5f66]">When off, the branch shows as closed to guests.</span></span>
            <Switch on={v.open} onChange={(on) => setV((x) => ({ ...x, open: on }))} label="Open for orders" />
          </div>
          <ErrorNote>{err}</ErrorNote>
        </div>
      </div>
      {toast}
    </Sheet>
  );
}
