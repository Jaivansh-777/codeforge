'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import BitSwitches from '@/components/BitSwitches';
import FlyingKeyboard from '@/components/FlyingKeyboard';
import Logo from '@/components/Logo';
import PairScene from '@/components/PairScene';
import PrintingHero, { type HeroHandle } from '@/components/PrintingHero';
import StickyNotes from '@/components/StickyNotes';
import ThemeToggle from '@/components/ThemeToggle';
import { BRAND, REPO_URL } from '@/lib/brand';
import { newRoomId } from '@/lib/session';

const panel = 'grid items-center gap-8 overflow-hidden rounded-[28px] px-6 py-10 sm:rounded-[40px] sm:px-12 sm:py-12 lg:grid-cols-2 lg:gap-12 lg:px-16';
const title = 'display text-[clamp(2.8rem,5.4vw,5.2rem)]';
const copy = 'mt-6 max-w-[44ch] text-lg leading-relaxed';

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
        <StickyNotes onRun={r => { hero.current?.run(r.language, r.code); top(); }} />
        {/* Order: run it alone, run it together, open the full editor, convert it, then play.
            Panels share one half-and-half grid and swap sides. */}
        <div className="mx-auto grid max-w-[1440px] gap-4 px-3 sm:gap-6 sm:px-8">
          <section className={`${panel} bg-cobalt text-paper`}>
            <div className="lg:order-2 lg:pr-6">
              <h2 className={title}>Stuck?<br />Send a link.</h2>
              <p className={copy}>Everyone in a room types in the same file and sees the same output. There&apos;s a chat and a whiteboard too. The host runs the code, and can lock the room or stop guests from editing.</p>
              <button type="button" onClick={room} className="btn btn-lg t-butter mt-8">Start a room</button>
            </div>
            <PairScene />
          </section>
          <section className={`${panel} !pb-0 bg-tomato text-[#1d1814] lg:!pr-0`}>
            <div className="lg:pb-12">
              <h2 className={title}>Need more<br />space to code?</h2>
              <p className={copy}>The full editor has real code completion, a box for program input and panes you can resize. Your code stays saved in your browser, one file for each language.</p>
              <Link href="/compiler" className="btn btn-ink btn-lg mt-8">Open the editor</Link>
            </div>
            <div className="h-[230px] self-end overflow-hidden rounded-t-2xl border-[3px] border-b-0 border-[#1d1814] sm:h-[420px] lg:h-[400px] lg:rounded-tr-none lg:border-r-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/editor.webp" width={1200} height={760} loading="lazy" alt="The CodeForge editor with a program on the left and its output on the right" className="h-full w-full object-cover object-left-top" />
            </div>
          </section>
          <section className={`${panel} bg-butter text-[#1d1814]`}>
            <div className="lg:order-2 lg:pr-6">
              <h2 className={title}>Flip a switch,<br />get a number.</h2>
              <p className={copy}>Eight bits make one byte. It starts at 65, which is also a capital A. Paste a longer one into the converter.</p>
              <Link href="/compiler?lang=binary" className="btn btn-ink btn-lg mt-8">Binary converter</Link>
            </div>
            <BitSwitches />
          </section>
        </div>
        <div className="h-4 sm:h-6" />
        <FlyingKeyboard onPrint={t => { hero.current?.print(t); top(); }} onLanguage={id => { hero.current?.load(id); top(); }} />
      </main>
      <footer className="overflow-hidden pt-16 sm:pt-24">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-6 px-5 sm:px-8">
          <p className="display text-[clamp(1.8rem,3vw,2.8rem)]">Go on, break something.</p>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href="/compiler" className={link}>Compiler</Link>
            <button type="button" onClick={room} className={link}>Start a room</button>
            <Link href="/compiler?lang=binary" className={link}>Binary converter</Link>
            <a href={REPO_URL} className={link}>GitHub</a>
          </nav>
        </div>
        <p aria-hidden="true" className="display mt-8 whitespace-nowrap text-center text-[22.6vw] !leading-[0.8] text-tomato">{BRAND}</p>
      </footer>
    </div>
  );
}
