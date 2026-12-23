import { useRef, useState } from "react";
import type { ReviewTrackDto } from "@features/review/types/reviewTypes";
import type { HomeContent } from "../types/homeTypes";

export interface Song {
  id: string;
  content: HomeContent;
  reviewId: number;
  track?: ReviewTrackDto;
}

export function usePreview(songs: Song[]) {
  const audio = useRef<HTMLAudioElement>(null);
  const [selected, setSelected] = useState("");
  const [playingId, setPlayingId] = useState("");
  const [error, setError] = useState(false);
  const playable = songs.filter((song) => song.track?.previewUrl);
  const current = playable.find((song) => song.id === selected) ?? playable[0];
  const playing = current?.id === playingId;
  function setPlaying(value: boolean) {
    setPlayingId(value ? current.id : "");
  }

  function start(song: Song) {
    const el = audio.current;
    const url = song.track?.previewUrl;
    if (!el || !url) return;
    setSelected(song.id);
    setError(false);
    if (el.src !== url || el.error) el.src = url;
    void el.play().catch((e: unknown) => {
      if (
        el.src === url &&
        !(e instanceof DOMException && e.name === "AbortError")
      )
        setError(true);
    });
  }
  function toggle(song: Song) {
    if (song.id === current?.id && playing) audio.current?.pause();
    else start(song);
  }
  function step(delta: number, wrap = true) {
    const next = playable.indexOf(current) + delta;
    if (!playable.length || (!wrap && next >= playable.length)) return;
    start(playable[(next + playable.length) % playable.length]);
  }
  return {
    audio,
    current,
    playing,
    setPlaying,
    error,
    toggle,
    step,
    shuffle: () => {
      step(1 + Math.floor(Math.random() * (playable.length - 1)));
    },
    canSkip: playable.length > 1,
  };
}
