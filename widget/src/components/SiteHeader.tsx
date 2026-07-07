'use client';

import { useEffect, useState } from 'react';

const ADMIN_DEMO_URL = 'https://gmt-live-exists-amenities.trycloudflare.com';

export function SiteHeader() {
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.72);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className={[
        'fixed left-0 right-0 top-0 z-40 transition-all duration-500',
        pastHero ? 'bg-white/72 shadow-sm backdrop-blur-2xl' : 'bg-white/96 shadow-md backdrop-blur-xl',
      ].join(' ')}
    >
      <div
        className={[
          'overflow-hidden bg-[#0755b8] px-4 text-center text-[12px] font-semibold tracking-[0.08em] text-white transition-all duration-500',
          pastHero ? 'max-h-0 py-0 opacity-0' : 'max-h-10 py-2 opacity-100',
        ].join(' ')}
      >
        Demo white-label para atención, cotización y seguimiento de prospectos.
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <a href="#top" className="flex items-center gap-3" aria-label="Ir al inicio">
          <div className="relative h-10 w-8 rounded-b-full rounded-t-[1.5rem] bg-gradient-to-b from-[#21c7e6] to-[#0755b8] shadow-md" />
          <div className="leading-none">
            <div className="aqua-heading text-2xl text-[#0755b8]">AquaDemo</div>
            <div className="mt-1 text-[10px] font-black uppercase tracking-[0.26em] text-slate-400">white-label</div>
          </div>
        </a>
        <div className="hidden gap-8 text-[12px] font-black uppercase tracking-[0.18em] text-slate-600 md:flex">
          <a href="#flujo" className="hover:text-[#0755b8]">Flujo</a>
          <a href="#video" className="hover:text-[#0755b8]">Video</a>
          <a href="#backoffice" className="hover:text-[#0755b8]">Backoffice</a>
          <a href="#demo" className="hover:text-[#0755b8]">Demo</a>
        </div>
        <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="retail-button bg-[#0755b8] px-5 py-3 text-[11px] font-black text-white shadow-md hover:bg-[#12bfd1]">
          Backoffice
        </a>
      </div>
      <div className={['h-2 bg-[#12bfd1] transition-opacity duration-500', pastHero ? 'opacity-40' : 'opacity-100'].join(' ')} />
    </nav>
  );
}

export { ADMIN_DEMO_URL };
