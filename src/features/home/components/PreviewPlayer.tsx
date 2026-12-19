import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiMusic, FiShuffle, FiRepeat, FiArrowUpRight } from "react-icons/fi";
import {
  IoPlay,
  IoPause,
  IoPlaySkipBack,
  IoPlaySkipForward,
} from "react-icons/io5";
import type { ReviewTrackDto } from "@features/review/types/reviewTypes";
import type { usePreview } from "../hooks/usePreview";
import "./playlist.css";

export function Artwork({
  track,
  large = false,
}: {
  track?: ReviewTrackDto;
  large?: boolean;
}) {
  const [broken, setBroken] = useState("");
  const image = track?.artworkUrl100;
  const url =
    large && image && !broken
      ? image.replace("/100x100bb.", "/400x400bb.")
      : image;
  return url && broken !== image ? (
    <img
      className="size-full object-cover"
      src={url}
      alt=""
      onError={() => setBroken(url)}
    />
  ) : (
    <span className="grid size-full place-items-center bg-indigo-100 text-primary">
      <FiMusic size={24} />
    </span>
  );
}

function clock(value: number) {
  return (
    Math.floor(value / 60) +
    ":" +
    String(Math.floor(value % 60)).padStart(2, "0")
  );
}

export function PreviewPlayer({
  player,
}: {
  player: ReturnType<typeof usePreview>;
}) {
  const { audio, current, playing, setPlaying, error, step, toggle, canSkip } =
    player;
  const [repeat, setRepeat] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const preview = current?.track?.previewUrl;
  useEffect(() => {
    // 곡 전환 시 이미 재생을 시작한 음원을 다시 로드하지 않는다.
    const el = audio.current;
    if (el && preview && el.src !== preview) el.src = preview;
  }, [audio, preview]);
  if (!current) return null;
  const { content, track } = current;
  const progress = duration ? (time / duration) * 100 : 0;
  return (
    <section
      aria-label="미리듣기 플레이어"
      className="scene-player relative isolate overflow-clip rounded-3xl bg-[#161420] p-5 text-white shadow-[0_14px_36px_-18px_#20143685] md:sticky md:top-20 md:p-6 xl:p-8"
    >
      {track?.artworkUrl100 && (
        <img
          src={track.artworkUrl100}
          alt=""
          className="absolute inset-0 -z-20 size-full scale-125 object-cover opacity-50 blur-3xl"
        />
      )}
      <div className="absolute inset-0 -z-10 scene-light" />
      <div className="mb-5 flex items-center justify-between gap-2 text-xs font-bold text-white/90">
        <span className="flex shrink-0 items-center gap-2 text-[10px] tracking-[.18em] text-violet-200 sm:text-[11px]">
          <span
            className="scene-bars"
            data-playing={playing}
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>{" "}
          {playing ? "NOW PLAYING" : "PREVIEW"}
        </span>
        <Link
          className="flex min-w-0 max-w-[48%] items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-inset ring-white/10 transition hover:bg-white/20"
          to={`/content/${content.contentId}`}
        >
          <span className="truncate">{content.title}</span>
          <FiArrowUpRight className="shrink-0" />
        </Link>
      </div>
      <div className="flex items-center gap-4 md:my-7 md:block">
        <div className="relative w-[39%] max-w-44 shrink-0 md:mx-auto md:w-[92%] md:max-w-[330px]">
          <div
            className="scene-disc"
            data-playing={playing}
            aria-hidden="true"
          />
          <div className="relative aspect-square w-[70%] overflow-hidden rounded-md shadow-[0_14px_30px_#0007] ring-1 ring-white/15 md:rounded-lg">
            <Artwork key={current.id} track={track} large />
          </div>
        </div>
        <div aria-live="polite" className="min-w-0 md:mt-7 md:text-center">
          <h2
            title={track?.trackName}
            className="line-clamp-2 break-words text-lg font-extrabold leading-tight tracking-tight sm:text-xl lg:text-2xl"
          >
            {track?.trackName}
          </h2>
          <p className="mt-1.5 truncate text-[13px] text-white/70 sm:text-sm">
            {track?.artistName}
          </p>
        </div>
      </div>
      <audio
        ref={audio}
        preload="metadata"
        loop={repeat}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadStart={() => {
          setTime(0);
          setDuration(0);
        }}
        onLoadedMetadata={(e) =>
          setDuration(
            Number.isFinite(e.currentTarget.duration)
              ? e.currentTarget.duration
              : 0,
          )
        }
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          step(1, false);
        }}
      />
      <input
        type="range"
        aria-label="미리듣기 재생 위치"
        aria-valuetext={clock(time)}
        className="scene-seek mt-4 w-full md:mt-0"
        style={{
          backgroundImage: `linear-gradient(to right,#d6bcff ${progress}%,#ffffff40 ${progress}%)`,
        }}
        min={0}
        max={duration}
        disabled={!duration}
        step={0.1}
        value={Math.min(time, duration)}
        onChange={(e) => {
          if (audio.current)
            audio.current.currentTime = e.currentTarget.valueAsNumber;
          setTime(e.currentTarget.valueAsNumber);
        }}
      />
      <div className="flex justify-between text-[11px] font-semibold tabular-nums text-white/70">
        <span>{clock(time)}</span>
        <span>{duration ? clock(duration) : "–:––"}</span>
      </div>
      <div className="mt-1 flex items-center justify-between md:mt-3">
        <button
          aria-label="무작위 곡 재생"
          disabled={!canSkip}
          onClick={player.shuffle}
        >
          <FiShuffle size={18} />
        </button>
        <button
          aria-label="이전 곡"
          disabled={!canSkip}
          onClick={() => step(-1)}
        >
          <IoPlaySkipBack size={22} />
        </button>
        <button
          className="size-12 bg-white text-slate-950 shadow-lg sm:size-14"
          aria-label={playing ? "일시정지" : "미리듣기 재생"}
          onClick={() => toggle(current)}
        >
          {playing ? (
            <IoPause size={26} />
          ) : (
            <IoPlay className="ml-1" size={26} />
          )}
        </button>
        <button
          aria-label="다음 곡"
          disabled={!canSkip}
          onClick={() => step(1)}
        >
          <IoPlaySkipForward size={22} />
        </button>
        <button
          aria-label="한 곡 반복"
          aria-pressed={repeat}
          onClick={() => setRepeat(!repeat)}
        >
          <FiRepeat size={18} />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-center text-sm">
          재생하지 못했어요. 다시 재생해 주세요.
        </p>
      )}
    </section>
  );
}
