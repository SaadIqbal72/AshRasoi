/**
 * The base of every icon in icons/ (made by scripts/icons.mjs). It takes the same props as the Phosphor icons it replaced:
 * className, style, size (default 1em), color, mirrored and weight (regular, bold, fill or duotone).
 * The drawing is zoomed in a little (ZOOM) inside its box, so every icon reads larger without moving any layout;
 * the edges may draw just outside the box, which is why the svg does not clip.
 * It is a plain component, so it works in server and client components alike.
 * A few drawings use masks with an id; each copy gets its own id (useId), or a hidden first copy breaks the others.
 */
import { useId } from 'react';

const ZOOM = 1.2;
/** Gives every id in the drawing (and what points at it) this copy's own ending. */
const ownIds = (svg, uid) => (svg.includes('id="') ? svg.replace(/(id="|url\(#|href="#)([A-Za-z0-9_-]+)/g, `$1$2-${uid}`) : svg);

export function icon(name, w, h, regular, bold, fill) {
  const vw = w / ZOOM, vh = h / ZOOM;
  const box = `${((w - vw) / 2).toFixed(2)} ${((h - vh) / 2).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`;
  const bodies = { regular, bold: bold ?? regular, fill: fill ?? regular, duotone: fill ?? regular, light: regular, thin: regular };
  function Icon({ size = '1em', weight = 'regular', color, mirrored, style, title, alt, ...rest }) {
    const uid = useId().replace(/[^A-Za-z0-9]/g, '');
    const label = title ?? alt;
    return (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={box} width={size} height={size} focusable="false"
        aria-hidden={label || rest['aria-label'] ? undefined : true} role={label ? 'img' : undefined}
        style={{ flexShrink: 0, overflow: 'visible', ...(color ? { color } : null), ...(mirrored ? { transform: 'scaleX(-1)' } : null), ...style }}
        {...rest} dangerouslySetInnerHTML={{ __html: (label ? `<title>${String(label).replace(/</g, '&lt;')}</title>` : '') + ownIds(bodies[weight] ?? regular, uid) }} />
    );
  }
  Icon.displayName = name;
  return Icon;
}
