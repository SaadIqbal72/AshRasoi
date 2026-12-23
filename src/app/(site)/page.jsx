import { HeroCarousel } from '@/components/home/HeroCarousel';
import { InfoStrip } from '@/components/home/InfoStrip';
import { LiveTablesSection } from '@/components/home/LiveTablesSection';
import { SignatureDishes } from '@/components/home/SignatureDishes';
import { MenuPreview } from '@/components/home/MenuPreview';
import { OurStory } from '@/components/home/OurStory';
import { EventsTeaser } from '@/components/home/EventsTeaser';
import { GuestReview } from '@/components/home/GuestReview';
import { Branches } from '@/components/home/Branches';
import { FinalCall } from '@/components/home/FinalCall';
import { getHomeData } from '@/lib/data';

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
