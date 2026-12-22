import { useEffect, useRef, useState, useCallback } from 'react';

let ytApiPromise = null;

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback();
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export function MusicPlayer({ activeScreen, musicConfig }) {
  const isEnabled = musicConfig?.activa !== false;
  const track = activeScreen === 'unlocked' ? musicConfig?.carta : musicConfig?.inicio;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [ytReady, setYtReady] = useState(false);
  const [ytError, setYtError] = useState(false);

  const ytContainerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const audioRef = useRef(null);
  const trackRef = useRef(track);
  const pausedByUserRef = useRef(isPausedByUser);
  const interactedRef = useRef(hasInteracted);

  useEffect(() => {
    trackRef.current = track;
  }, [track]);

  useEffect(() => {
    pausedByUserRef.current = isPausedByUser;
  }, [isPausedByUser]);

  useEffect(() => {
    interactedRef.current = hasInteracted;
  }, [hasInteracted]);

  const useLocalAudio = Boolean(track?.archivoLocal && track.archivoLocal.trim());

  // Inicia o cambia la pista en YouTube IFrame Player
  const playTrackInYouTube = useCallback((targetTrack) => {
    const player = ytPlayerRef.current;
    if (!player || !targetTrack?.youtubeId) return;

    try {
      setYtError(false);
      player.loadVideoById({
        videoId: targetTrack.youtubeId,
        startSeconds: targetTrack.inicioSegundos ?? 0,
        endSeconds: targetTrack.finSegundos ?? undefined,
      });
      player.unMute?.();
      player.setVolume?.(85);
      player.playVideo?.();
      setIsPlaying(true);
    } catch {
      // Ignorar si aún está inicializando
    }
  }, []);

  // Inicia o cambia la pista en <audio> local
  const playTrackInAudio = useCallback(async (targetTrack) => {
    const el = audioRef.current;
    if (!el || !targetTrack?.archivoLocal) return;

    const start = targetTrack.inicioSegundos ?? 0;
    if (el.getAttribute('data-src') !== targetTrack.archivoLocal) {
      el.src = targetTrack.archivoLocal;
      el.setAttribute('data-src', targetTrack.archivoLocal);
    }

    try {
      el.currentTime = start;
    } catch {
      // Se ajustará al cargar metadata
    }

    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  // Inicializar YouTube API una sola vez
  useEffect(() => {
    if (!isEnabled || useLocalAudio || !track?.youtubeId) return;

    let mounted = true;
    loadYouTubeIframeApi().then((YT) => {
      if (!mounted || !YT || !ytContainerRef.current || ytPlayerRef.current) return;

      ytPlayerRef.current = new YT.Player(ytContainerRef.current, {
        width: '200',
        height: '200',
        videoId: trackRef.current?.youtubeId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          start: trackRef.current?.inicioSegundos ?? 0,
          end: trackRef.current?.finSegundos ?? undefined,
        },
        events: {
          onReady: (event) => {
            if (!mounted) return;
            setYtReady(true);
            const current = trackRef.current;
            if (!pausedByUserRef.current && current) {
              try {
                event.target.seekTo(current.inicioSegundos ?? 0, true);
                event.target.setVolume(85);
                event.target.playVideo();
              } catch {
                // El navegador puede esperar un toque del usuario
              }
            }
          },
          onStateChange: (event) => {
            if (!mounted) return;
            const state = event.data;
            const current = trackRef.current;
            if (state === YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setYtError(false);
            } else if (state === YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (state === YT.PlayerState.ENDED && current && !pausedByUserRef.current) {
              // Bucle continuo al finalizar el tramo o el video
              try {
                event.target.seekTo(current.inicioSegundos ?? 0, true);
                event.target.playVideo();
              } catch {
                // Ignorar
              }
            }
          },
          onError: () => {
            if (!mounted) return;
            setYtError(true);
            setIsPlaying(false);
          },
        },
      });
    });

    return () => {
      mounted = false;
    };
  }, [isEnabled, useLocalAudio, track?.youtubeId]);

  // Cambiar de canción cuando cambia de pantalla (inicio <-> carta) o de config
  useEffect(() => {
    if (!isEnabled || !track) return;

    if (useLocalAudio) {
      if (ytPlayerRef.current?.pauseVideo) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // Ignorar
        }
      }
      if (!isPausedByUser && hasInteracted) {
        playTrackInAudio(track);
      }
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    if (ytReady && !isPausedByUser && hasInteracted) {
      playTrackInYouTube(track);
    }
  }, [
    activeScreen,
    track?.youtubeId,
    track?.archivoLocal,
    track?.inicioSegundos,
    track?.finSegundos,
    isEnabled,
    useLocalAudio,
    ytReady,
    isPausedByUser,
    hasInteracted,
    playTrackInYouTube,
    playTrackInAudio,
  ]);

  // Vigilar el tiempo exacto para repetir el intervalo [inicioSegundos, finSegundos] en bucle
  useEffect(() => {
    if (!isEnabled || isPausedByUser) return;

    const intervalId = window.setInterval(() => {
      const current = trackRef.current;
      if (!current) return;
      const start = Number(current.inicioSegundos ?? 0);
      const end = Number(current.finSegundos ?? 0);

      if (useLocalAudio) {
        const el = audioRef.current;
        if (!el || el.paused) return;
        if (end > start && el.currentTime >= end) {
          el.currentTime = start;
          el.play().catch(() => {});
        }
      } else {
        const player = ytPlayerRef.current;
        if (!player || typeof player.getCurrentTime !== 'function') return;
        try {
          const state = player.getPlayerState?.();
          if (state !== 1) return; // 1 = PLAYING
          const t = player.getCurrentTime();
          if (end > start && t >= end) {
            player.seekTo(start, true);
            player.playVideo();
          } else if (t > 0 && t < start - 1) {
            player.seekTo(start, true);
          }
        } catch {
          // Ignorar
        }
      }
    }, 300);

    return () => window.clearInterval(intervalId);
  }, [isEnabled, isPausedByUser, useLocalAudio]);

  // Capturar la primera interacción del usuario (tocar un número o hacer clic) para desbloquear el audio
  useEffect(() => {
    if (!isEnabled || hasInteracted) return;

    const unlockOnGesture = () => {
      setHasInteracted(true);
      const current = trackRef.current;
      if (!current || pausedByUserRef.current) return;

      if (current.archivoLocal && current.archivoLocal.trim()) {
        playTrackInAudio(current);
      } else if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.unMute?.();
          ytPlayerRef.current.setVolume?.(85);
          const state = ytPlayerRef.current.getPlayerState?.();
          if (state !== 1) {
            ytPlayerRef.current.seekTo?.(current.inicioSegundos ?? 0, true);
            ytPlayerRef.current.playVideo?.();
          }
        } catch {
          // Ignorar
        }
      }
    };

    window.addEventListener('pointerdown', unlockOnGesture, { once: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [isEnabled, hasInteracted, playTrackInAudio]);

  const handleTogglePlay = () => {
    setHasInteracted(true);
    if (isPlaying && !isPausedByUser) {
      setIsPausedByUser(true);
      setIsPlaying(false);
      if (useLocalAudio) {
        audioRef.current?.pause();
      } else {
        ytPlayerRef.current?.pauseVideo?.();
      }
    } else {
      setIsPausedByUser(false);
      if (useLocalAudio) {
        playTrackInAudio(track);
      } else {
        playTrackInYouTube(track);
      }
    }
  };

  if (!isEnabled || !track) return null;

  return (
    <>
      <audio
        ref={audioRef}
        preload="auto"
        onLoadedMetadata={(e) => {
          const start = trackRef.current?.inicioSegundos ?? 0;
          if (e.currentTarget.currentTime < start) {
            e.currentTarget.currentTime = start;
          }
        }}
        onEnded={(e) => {
          const start = trackRef.current?.inicioSegundos ?? 0;
          e.currentTarget.currentTime = start;
          if (!pausedByUserRef.current) {
            e.currentTarget.play().catch(() => {});
          }
        }}
      />

      <div className="yt-hidden-host" aria-hidden="true">
        <div ref={ytContainerRef} />
      </div>

      <button
        type="button"
        className={`music-pill ${isPlaying ? 'is-playing' : ''}`}
        onClick={handleTogglePlay}
        title={isPlaying ? 'Pausar música' : 'Reproducir música'}
      >
        <span className="music-pill-icon" aria-hidden="true">
          {isPlaying ? '🎵' : '🔇'}
        </span>
        <span className="music-pill-text">
          {ytError
            ? 'Audio bloqueado por YouTube (usa MP3 o desactiva bloqueador)'
            : isPlaying
              ? `${track.titulo} · Sonando`
              : isPausedByUser
                ? `${track.titulo} · Pausada`
                : `Tocar para activar música`}
        </span>
      </button>
    </>
  );
}
