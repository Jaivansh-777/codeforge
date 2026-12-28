'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import BitSwitches from '@/components/BitSwitches';
import FlyingKeyboard from '@/components/FlyingKeyboard';
import Logo from '@/components/Logo';
import PairScene from '@/components/PairScene';
import PrintingHero, { type HeroHandle } from '@/components/PrintingHero';
import ThemeToggle from '@/components/ThemeToggle';
import { REPO_URL } from '@/lib/brand';
import { newRoomId } from '@/lib/session';

const row = 'mx-auto grid max-w-[1440px] items-center gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-6 lg:py-24';
const title = 'display text-[clamp(2.8rem,5.4vw,5.2rem)]';
const copy = 'mt-6 max-w-[44ch] text-lg leading-relaxed text-mute';

export default function LandingPage() {
  const router = useRouter();
  const room = () => router.push(`/room/${newRoomId()}`);
  const hero = useRef<HeroHandle>(null);
  const top = () => window.scrollTo({ top: 0 });
  const link = 'label rounded text-sm underline-offset-4 hover:underline';
  return (
    <div className="overflow-x-clip bg-page text-ink">
      <header className="mx-auto flex h-[84px] max-w-[1440px] items-center gap-6 px-5 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="ml-auto flex items-center gap-3 sm:gap-6">
          <a href={REPO_URL} className={`${link} hidden sm:block`}>GitHub</a>
          <Link href="/compiler?lang=binary" className={`${link} hidden sm:block`}>Binary converter</Link>
          <ThemeToggle className="btn btn-line h-11 w-11 px-0" />
          <button type="button" onClick={room} className="btn btn-line h-11 px-5">Start a room</button>
        </nav>
      </header>
      <main>
        <PrintingHero ref={hero} />
        {/* Order: run it alone, run it together, convert it, then play and go back up to the printer.
            Every scene shares one half-and-half grid and swaps sides. */}
        <section className={row}>
          <div className="lg:order-2 lg:pl-10">
            <h2 className={title}>Stuck?<br />Send a link.</h2>
            <p className={copy}>Everyone in a room types in the same file and sees the same output. There&apos;s a chat and a whiteboard too. The host runs the code, and can lock the room or stop guests from editing.</p>
            <button type="button" onClick={room} className="btn btn-primary btn-lg mt-8">Start a room</button>
          </div>
          <PairScene />
        </section>
        <section className={row}>
          <div>
            <h2 className={title}>Flip a switch,<br />get a number.</h2>
            <p className={copy}>Eight bits make one byte. It starts at 65, which is also a capital A. Paste a longer one into the converter.</p>
            <Link href="/compiler?lang=binary" className="btn btn-line btn-lg mt-8">Binary converter</Link>
          </div>
          <BitSwitches />
        </section>
        <FlyingKeyboard onPrint={t => { hero.current?.print(t); top(); }} onLanguage={id => { hero.current?.load(id); top(); }} />
      </main>
      <footer className="border-t-2 border-line">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-7 gap-y-4 px-5 py-8 sm:px-8">
          <Logo tone="ink" />
          <Link href="/compiler" className={link}>Compiler</Link>
          <Link href="/compiler?lang=binary" className={link}>Binary converter</Link>
          <a href={REPO_URL} className={link}>GitHub</a>
        </div>
      </footer>
    </div>
  );
}
