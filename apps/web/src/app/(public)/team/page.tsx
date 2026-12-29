import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, UsersRound } from 'lucide-react';

import { Button } from '@sailent/ui';
import { BANNER_BUTTON, PageBanner } from '@/components/sections/page-banner';
import { TeamDirectory } from '@/components/team/team-directory';
import { buildMetadata } from '@/lib/seo/metadata';
import { getBannerPhotos, getTeam } from '@/lib/content';

export const metadata: Metadata = buildMetadata({
  title: 'Our team',
  description:
    'Meet our team: a dedicated group of people working together to support communities, create opportunities, and build a better tomorrow.',
  path: '/team',
});

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function TeamPage() {
  const [members, bannerPhotos] = await Promise.all([getTeam(), getBannerPhotos('team')]);
  // The directory lists everyone but Leadership, who are on About.
  const listed = members.filter((member) => member.department !== 'Leadership').length;
  return (
    <div className="pb-20">
      {/*
        The hero, as the owner's reference (2026-12-05; AGENTS.md §11 item 59),
        here rather than in the directory, so the page has its h1 even when
        nobody is listed. The photo is Admin → Page banners' (by default
        scenes of field work, not portraits of the team).
      */}
      <PageBanner
        id="team-title"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Team', path: '/team' },
        ]}
        eyebrow="Our people"
        eyebrowIcon={UsersRound}
        title={['The people behind', 'every possibility.']}
        lead="Meet the people who make the work happen, day after day."
        actions={
          <>
            {listed > 0 ? (
              <Button asChild size="lg" className={BANNER_BUTTON}>
                <a href="#team-members">
                  Meet our team
                  <ArrowDown aria-hidden="true" className="size-4" />
                </a>
              </Button>
            ) : null}
            <Button asChild size="lg" variant="outline" className={BANNER_BUTTON}>
              <Link href="/about">About us</Link>
            </Button>
          </>
        }
        photos={bannerPhotos}
      />
      <TeamDirectory initialMembers={members} />
    </div>
  );
}
