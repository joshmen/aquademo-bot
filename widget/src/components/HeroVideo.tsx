'use client';

import { useEffect, useRef } from 'react';

const RETRY_MS = 1500;

/**
 * Video de fondo del hero.
 *
 * Los atributos `muted`/`playsInline` del JSX se serializan en el HTML del servidor,
 * pero Safari (iOS y macOS) decide si permite el autoplay leyendo las PROPIEDADES del
 * elemento, no los atributos, y lo hace antes de que React hidrate. Resultado: con
 * solo el JSX el video queda pausado. Por eso se fijan las propiedades a mano y se
 * llama a `play()` explicitamente.
 *
 * El reintento cubre el otro caso: pestaña en segundo plano, ahorro de energia o una
 * politica que rechaza el primer `play()`. Se vuelve a intentar mientras siga pausado.
 */
export function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const arm = () => {
      video.muted = true;
      video.defaultMuted = true;
      video.volume = 0;
      video.loop = true;
      video.playsInline = true;
      video.play().catch(() => {});
    };

    arm();
    const retry = window.setInterval(() => {
      if (video.paused) arm();
    }, RETRY_MS);

    return () => window.clearInterval(retry);
  }, []);

  return (
    <>
      <video
        ref={ref}
        className="hvid"
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="hscrim" />
    </>
  );
}
