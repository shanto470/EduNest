import { useState } from 'react';

// Simple iframe embed. Used for free previews on the details page.
export default function YouTubeEmbed({ videoId }) {
  const [failed, setFailed] = useState(false);
  if (failed || !videoId) {
    return <div className="rounded-2xl bg-slate-100 p-6 text-center text-sm text-slate-600">This video is unavailable right now.</div>;
  }
  return (
    <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-lg">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${videoId}`}
        title="Lesson video"
        loading="lazy"
        allow="accelerometer; encrypted-media; picture-in-picture"
        allowFullScreen
        onError={() => setFailed(true)}
      />
    </div>
  );
}
