import { HeroCarousel } from '@/website/components/home/HeroCarousel';
import { InfoStrip } from '@/website/components/home/InfoStrip';
import { LiveTablesSection } from '@/website/components/home/LiveTablesSection';
import { SignatureDishes } from '@/website/components/home/SignatureDishes';
import { MenuPreview } from '@/website/components/home/MenuPreview';
import { OurStory } from '@/website/components/home/OurStory';
import { EventsTeaser } from '@/website/components/home/EventsTeaser';
import { GuestReview } from '@/website/components/home/GuestReview';
import { Branches } from '@/website/components/home/Branches';
import { FinalCall } from '@/website/components/home/FinalCall';
import { getHomeData } from '@/website/lib/data';

// The live map changes all the time, so this page is rendered on every visit.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const d = await getHomeData();
  return (
    <>
        <HeroCarousel slides={d.slides} />
        <InfoStrip tablesFree={d.live.tablesFree} />
        <LiveTablesSection live={d.live} />
        <SignatureDishes dishes={d.signature} />
        <MenuPreview groups={d.menu} />
        <OurStory />
        <EventsTeaser events={d.events} />
        <GuestReview review={d.review} />
        <Branches branches={d.branches} />
        <FinalCall phone={d.site.phone} />
    </>
  );
}
