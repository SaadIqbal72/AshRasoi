import { getImageProps } from 'next/image';

/**
 * A full-bleed photo with one picture for phones and another for wide screens (Next "art direction").
 * The browser downloads only the one it shows. Two <Image>s with `hidden lg:block` would download both.
 * `from` is the width in px where the wide photo takes over (1024 = Tailwind lg).
 */
export function ArtPhoto({ image, imageMobile, from = 1024, priority = false, placeholder, className = '' }) {
  const common = { alt: '', fill: true, sizes: '100vw', placeholder };
  const { props: { srcSet: wide } } = getImageProps({ ...common, src: image });
  const { props: { srcSet: tall, ...rest } } = getImageProps({ ...common, src: imageMobile ?? image });
  return (
    <picture>
      <source media={`(min-width: ${from}px)`} srcSet={wide} />
      <img {...rest} srcSet={tall} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} className={className} />
    </picture>
  );
}
