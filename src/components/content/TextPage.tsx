import type { ReactNode } from 'react';

export function TextPage({ title, italic, updated, children }: { title: string; italic: string; updated: string; children: ReactNode }) {
  return (
    <section className="pt-header">
      <div className="site-container pb-24 pt-12 lg:pt-16">
        <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">{title}<span className="block italic text-gold-light">{italic}</span></h1>
        <p className="mt-4 text-sm text-mute">Last updated {updated}. Sample text, the restaurant should check it with a lawyer.</p>
        <div className="mt-10 max-w-[68ch] space-y-6 leading-7 text-blush [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-cream">{children}</div>
      </div>
    </section>
  );
}
