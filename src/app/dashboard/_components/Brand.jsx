import { CallBell } from '@phosphor-icons/react/dist/ssr';

/** RestoraOS logo: the call bell on a red tile. */
export function Brand({ size = 32, light = true }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="grid place-items-center rounded-[8px] bg-white" style={{ width: size, height: size }}>
        <CallBell weight="fill" className="text-dash-red" style={{ width: size * 0.62, height: size * 0.62 }} aria-hidden />
      </span>
      <span className={`text-[1.5rem] font-semibold leading-8 tracking-[-0.01em] ${light ? 'text-white' : 'text-dash-ink'}`}>RestoraOS</span>
    </span>
  );
}
