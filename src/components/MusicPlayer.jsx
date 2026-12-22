import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';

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

export const MusicPlayer = forwardRef(function MusicPlayer({ activeScreen, musicConfig }, ref) {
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
  const loadedVideoIdRef = useRef(null);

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

  // Reproduce en YouTube reutilizando el video ya cargado cuando coincide el ID
  const playTrackInYouTube = useCallback((targetTrack, forceSeek = true) => {
    const player = ytPlayerRef.current;
    if (!player || !targetTrack?.youtubeId) return;

    const start = Number(targetTrack.inicioSegundos ?? 0);
    const end = targetTrack.finSegundos ? Number(targetTrack.finSegundos) : undefined;

    try {
      setYtError(false);
      player.unMute?.();
      player.setVolume?.(90);

      if (loadedVideoIdRef.current !== targetTrack.youtubeId) {
        loadedVideoIdRef.current = targetTrack.youtubeId;
        player.loadVideoById({
          videoId: targetTrack.youtubeId,
          startSeconds: start,
          endSeconds: end,
        });
      } else if (forceSeek) {
        const currentTime = player.getCurrentTime?.() ?? 0;
        if (currentTime < start || (end && currentTime >= end)) {
          player.seekTo?.(start, true);
        }
      }

      player.playVideo?.();
    } catch {
      // Ignorar si aún está inicializando
    }
  }, []);

  // Reproduce en <audio> local si se configuró MP3
  const playTrackInAudio = useCallback(async (targetTrack) => {
    const el = audioRef.current;
    if (!el || !targetTrack?.archivoLocal) return;

    const start = Number(targetTrack.inicioSegundos ?? 0);
    if (el.getAttribute('data-src') !== targetTrack.archivoLocal) {
      el.src = targetTrack.archivoLocal;
      el.setAttribute('data-src', targetTrack.archivoLocal);
    }

    try {
      if (el.currentTime < start) {
        el.currentTime = start;
      }
    } catch {
      // Se ajustará en loadedmetadata
    }

    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  // Método imperativo para cambiar de canción DENTRO del mismo toque del usuario (clave en celulares)
  useImperativeHandle(
    ref,
    () => ({
      activateOnUserGesture(nextScreen) {
        if (!isEnabled) return;
        setHasInteracted(true);
        const target =
          nextScreen === 'unlocked'
            ? musicConfig?.carta
            : nextScreen === 'locked'
              ? musicConfig?.inicio
              : trackRef.current;

        if (!target || pausedByUserRef.current) return;

        if (target.archivoLocal && target.archivoLocal.trim()) {
          playTrackInAudio(target);
        } else {
          playTrackInYouTube(target, true);
        }
      },
    }),
    [isEnabled, musicConfig, playTrackInAudio, playTrackInYouTube]
  );

  // Inicializar YouTube API una sola vez
  useEffect(() => {
    if (!isEnabled || useLocalAudio || !track?.youtubeId) return;

    let mounted = true;
    loadYouTubeIframeApi().then((YT) => {
      if (!mounted || !YT || !ytContainerRef.current || ytPlayerRef.current) return;

      const initialTrack = trackRef.current;
      loadedVideoIdRef.current = initialTrack?.youtubeId || null;

      ytPlayerRef.current = new YT.Player(ytContainerRef.current, {
        width: '220',
        height: '124',
        videoId: initialTrack?.youtubeId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: typeof window !== 'undefined' ? window.location.origin : undefined,
          start: initialTrack?.inicioSegundos ?? 0,
          end: initialTrack?.finSegundos ?? undefined,
        },
        events: {
          onReady: (event) => {
            if (!mounted) return;
            setYtReady(true);
            const current = trackRef.current;
            if (interactedRef.current && !pausedByUserRef.current && current) {
              try {
                event.target.unMute?.();
                event.target.setVolume?.(90);
                event.target.seekTo?.(current.inicioSegundos ?? 0, true);
                event.target.playVideo?.();
              } catch {
                // Ignorar
              }
            }
          },
          onStateChange: (event) => {
            if (!mounted) return;
            const state = event.data;
            const current = trackRef.current;
            if (state === YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setIsPausedByUser(false);
              setYtError(false);
            } else if (state === YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (state === YT.PlayerState.ENDED && current && !pausedByUserRef.current) {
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

  // Respaldo por si cambia de pantalla o configuración fuera del toque directo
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

    if (
      ytReady &&
      !isPausedByUser &&
      hasInteracted &&
      loadedVideoIdRef.current !== track.youtubeId
    ) {
      playTrackInYouTube(track, true);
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

  // Desbloquear música en el primer toque en cualquier parte (sin duplicar si tocó el botón de música)
  useEffect(() => {
    if (!isEnabled || hasInteracted) return;

    const unlockOnGesture = (e) => {
      if (e.target?.closest?.('.music-pill') || e.target?.closest?.('.music-yt-box')) return;
      setHasInteracted(true);
      const current = trackRef.current;
      if (!current || pausedByUserRef.current) return;

      if (current.archivoLocal && current.archivoLocal.trim()) {
        playTrackInAudio(current);
      } else {
        playTrackInYouTube(current, true);
      }
    };

    window.addEventListener('pointerdown', unlockOnGesture, { once: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [isEnabled, hasInteracted, playTrackInAudio, playTrackInYouTube]);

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
        playTrackInYouTube(track, true);
      }
    }
  };

  if (!isEnabled || !track) return null;

  return (
    <>
      <audio
        ref={audioRef}
        preload="auto"
        playsInline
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

      <div className="music-dock">
        <button
          type="button"
          className={`music-pill ${isPlaying ? 'is-playing' : ''}`}
          onClick={handleTogglePlay}
          title={isPlaying ? 'Pausar música' : 'Reproducir música'}
        >
          <span className="music-pill-icon" aria-hidden="true">
            {isPlaying ? '🎵' : '▶️'}
          </span>
          <span className="music-pill-text">
            {ytError
              ? 'YouTube bloqueado (usa MP3 o abre en navegador)'
              : isPlaying
                ? `${track.titulo} · Sonando`
                : isPausedByUser
                  ? `${track.titulo} · Pausada`
                  : `Activar: ${track.titulo}`}
          </span>
        </button>

        {/* Visor real visible (>= 200px y opacity: 1) para que iOS/Android permitan audio de YouTube */}
        {!useLocalAudio ? (
          <div className={`music-yt-card ${isPlaying ? 'is-minimized-visual' : ''}`}>
            <div className="music-yt-box">
              <div ref={ytContainerRef} />
            </div>
            {!isPlaying && !ytError ? (
              <span className="music-yt-tip">Si no suena en celular, toca ▶ en el video</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
});
