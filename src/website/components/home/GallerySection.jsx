import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Camera } from '@/global/components/icons';
import { SectionHeading } from '@/website/components/ui/SectionHeading';

// where each photo sits in the mosaic on large screens
const SPOTS = ['lg:col-span-2 lg:row-span-2', '', '', 'lg:row-span-2', 'lg:row-span-2', 'col-span-2'];

/** A mosaic of six photos from the gallery, with a way into the full gallery. */
export function GallerySection({ photos }) {
  const pick = [...photos.filter((p) => p.tag !== 'Food').slice(0, 3), ...photos.filter((p) => p.tag === 'Food').slice(0, 3)];
  const order = [pick[0], pick[3], pick[4], pick[1], pick[5], pick[2]].filter(Boolean);
  if (order.length < 3) return null;
  return (
    <section aria-labelledby="gallery-home-title" className="bg-fade-left py-16 lg:py-28">
      <div className="site-container">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading id="gallery-home-title" title="A look inside" italic="before you visit" text="The fire, the rooms and the long tables where Lahore celebrates." />
          <Link href="/gallery" className="btn btn-outline self-start lg:self-auto"><Camera className="size-4" />See the gallery<ArrowRight className="size-4" /></Link>
        </div>
        <ul className="mt-10 grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[220px] lg:mt-14 lg:grid-cols-4 lg:gap-5">
          {order.map((p, i) => (
            <li key={p.src} className={`${SPOTS[i]} ${i === 0 ? 'col-span-2 row-span-2' : ''}`}>
              <Link href="/gallery" className="lift group relative block size-full overflow-hidden rounded-[4px]">
                <Image src={p.src} alt={p.alt} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
                <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgb(11_2_3/.85))] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                <span className="absolute inset-x-4 bottom-4 flex translate-y-3 items-center justify-between gap-3 text-sm font-semibold text-cream opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  {p.alt}<span className="rounded-full bg-gold px-2.5 py-0.5 text-[0.6875rem] text-ink">{p.tag}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
