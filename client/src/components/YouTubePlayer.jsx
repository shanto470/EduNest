import { useEffect, useRef, useState } from 'react';

// Loads the YouTube IFrame API once and shares the promise.
let apiPromise;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

// Responsive 16:9 player using the privacy-friendly youtube-nocookie domain.
// `onEnded` fires when the video finishes (used to auto-complete the lesson).
export default function YouTubePlayer({ videoId, onEnded }) {
  const holder = useRef(null);
  const endedRef = useRef(onEnded);
  endedRef.current = onEnded;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let player;
    let cancelled = false;
    setFailed(false);
    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      if (!YT) return setFailed(true); // API blocked: show the plain iframe fallback below
      player = new YT.Player(holder.current, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        playerVars: { rel: 0, modestbranding: 1 },
        events: {
          onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED) endedRef.current?.(); },
          onError: () => setFailed(true), // private, removed, or embedding disabled
        },
      });
    });
    return () => { cancelled = true; try { player?.destroy(); } catch { /* ignore */ } };
  }, [videoId]);

  if (failed) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-slate-100 p-6 text-center text-sm text-slate-600">
        This video is unavailable right now. It may be private or removed. Please tell your instructor.
      </div>
    );
  }
  return (
    <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-lg">
      <div ref={holder} className="h-full w-full [&>iframe]:h-full [&>iframe]:w-full" />
    </div>
  );
}
