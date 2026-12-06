"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/** Shows YouTube's thumbnail; loads the privacy-enhanced player only when asked. */
export function VideoFacade({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="video-frame">
      {play ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <button type="button" className="video-play" onClick={() => setPlay(true)} aria-label={`Play video: ${title}`}>
            <span>
              <Play size={20} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            </span>
          </button>
        </>
      )}
    </div>
  );
}
