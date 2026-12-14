import { useCallback, useEffect, useRef, useState } from 'react';

export interface QuranTrack {
  id: string;
  reciter: string;
  title: string;
  src: string;
}

export const QURAN_TRACKS: QuranTrack[] = [
  {
    id: 'dosari',
    reciter: 'الشيخ ياسر الدوسري',
    title: 'سورة النور كاملة — ليالي رمضان ١٤٤٢ هـ',
    src: '/assets/aistudio/________________________________________________________________________1442____Surah_An-Noor_bee77760.mp3',
  },
  {
    id: 'minshawi',
    reciter: 'الشيخ محمد صديق المنشاوي',
    title: 'تلاوة خاشعة — صوت من السماء',
    src: '/assets/aistudio/_____________________________________________1__df37dedd.mp3',
  },
];

const QURAN_VOL_KEY = 'tawla-quran-vol-v1';

function loadInitialQuranVolume(): number {
  try {
    const raw = localStorage.getItem(QURAN_VOL_KEY);
    if (raw !== null) {
      const n = parseInt(raw, 10);
      if (!Number.isNaN(n)) return Math.max(0, Math.min(100, n));
    }
  } catch {
    // Ignore storage read error
  }
  return 70;
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function useQuranPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [volume, setVolumeState] = useState<number>(loadInitialQuranVolume);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loop, setLoopState] = useState(false);

  const ensureAudio = useCallback((): HTMLAudioElement => {
    if (audioRef.current) return audioRef.current;

    const audio = new Audio();
    audio.preload = 'none';
    audio.volume = Math.max(0, Math.min(1, volume / 100));
    audio.loop = loop;

    audio.addEventListener('loadstart', () => {
      setIsLoading(true);
      setErrorMsg('');
    });
    audio.addEventListener('waiting', () => {
      setIsLoading(true);
    });
    audio.addEventListener('canplay', () => {
      setIsLoading(false);
    });
    audio.addEventListener('playing', () => {
      setIsLoading(false);
      setIsPlaying(true);
      setErrorMsg('');
    });
    audio.addEventListener('pause', () => {
      setIsPlaying(false);
    });
    audio.addEventListener('ended', () => {
      setIsPlaying(false);
    });
    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime || 0);
    });
    audio.addEventListener('loadedmetadata', () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    });
    audio.addEventListener('durationchange', () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    });
    audio.addEventListener('error', () => {
      if (!audio.getAttribute('src')) return;
      setIsLoading(false);
      setIsPlaying(false);
      setErrorMsg('تعذّر تحميل التلاوة حالياً، تأكد من الاتصال وحاول مجدداً.');
    });

    audioRef.current = audio;
    return audio;
  }, [loop, volume]);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(next)));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped / 100;
    }
    try {
      localStorage.setItem(QURAN_VOL_KEY, String(clamped));
    } catch {
      // Ignore storage write error
    }
  }, []);

  const toggleLoop = useCallback(() => {
    setLoopState((prev) => {
      const next = !prev;
      if (audioRef.current) audioRef.current.loop = next;
      return next;
    });
  }, []);

  const selectTrack = useCallback(
    (trackId: string) => {
      const track = QURAN_TRACKS.find((t) => t.id === trackId);
      if (!track) return;

      const audio = ensureAudio();

      if (activeTrackId === trackId && audio.getAttribute('src')) {
        if (audio.paused) {
          setIsLoading(true);
          void audio.play().catch(() => {
            setIsLoading(false);
            setIsPlaying(false);
          });
        } else {
          audio.pause();
        }
        return;
      }

      audio.pause();
      setCurrentTime(0);
      setDuration(0);
      setErrorMsg('');
      setActiveTrackId(trackId);
      setIsLoading(true);
      audio.src = track.src;
      audio.volume = Math.max(0, Math.min(1, volume / 100));
      audio.loop = loop;
      void audio.play().catch(() => {
        setIsLoading(false);
        setIsPlaying(false);
      });
    },
    [activeTrackId, ensureAudio, loop, volume]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !activeTrackId || !audio.getAttribute('src')) {
      selectTrack(QURAN_TRACKS[0].id);
      return;
    }
    if (audio.paused) {
      setIsLoading(true);
      void audio.play().catch(() => {
        setIsLoading(false);
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [activeTrackId, selectTrack]);

  const stopTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setActiveTrackId(null);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setErrorMsg('');
  }, []);

  const seek = useCallback((nextTime: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.max(0, Math.min(audio.duration, nextTime));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        audioRef.current = null;
      }
    };
  }, []);

  return {
    tracks: QURAN_TRACKS,
    activeTrackId,
    isPlaying,
    isLoading,
    errorMsg,
    volume,
    currentTime,
    duration,
    loop,
    selectTrack,
    togglePlayPause,
    stopTrack,
    seek,
    setVolume,
    toggleLoop,
  };
}
