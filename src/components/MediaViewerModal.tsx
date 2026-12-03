import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MuseumExhibitItem } from '../data/museumMedia';

interface MediaViewerModalProps {
  exhibit: MuseumExhibitItem | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export const MediaViewerModal: React.FC<MediaViewerModalProps> = ({
  exhibit,
  onClose,
  onPrev,
  onNext,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rotationDeg, setRotationDeg] = useState(0);

  useEffect(() => {
    if (!exhibit) return;
    setRotationDeg(exhibit.defaultRotationDeg ?? 0);
    setProgress(0);
    setDuration(0);
    setIsPlaying(true);
  }, [exhibit]);

  useEffect(() => {
    if (!exhibit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onPrev();
      else if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exhibit, onClose, onPrev, onNext]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !exhibit || exhibit.kind !== 'video') return;
    vid.currentTime = 0;
    vid.muted = isMuted;
    vid
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        // Fallback to muted autoplay if browser blocks unmuted autoplay
        vid.muted = true;
        setIsMuted(true);
        vid.play().catch(() => setIsPlaying(false));
      });
  }, [exhibit]);

  if (!exhibit) return null;

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !isMuted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    if (!vid || !duration) return;
    const nextTime = (Number(e.target.value) / 100) * duration;
    vid.currentTime = nextTime;
    setProgress(Number(e.target.value));
  };

  const normalizedRot = ((rotationDeg % 360) + 360) % 360;
  const isSidewaysRot = normalizedRot === 90 || normalizedRot === 270;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={exhibit.title}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#141210]/92 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#c8a25a]/30 bg-[#fbf9f5] text-[#1c1917] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#e6dfd3] px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <div className="text-[11px] font-medium tracking-widest text-[#8b6b3e] uppercase">
              Room 0{exhibit.roomId} · {exhibit.kind === 'photo' ? 'Photograph' : 'Cinema Memory'}
            </div>
            <h2 className="font-display truncate text-xl font-semibold sm:text-2xl">
              {exhibit.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setRotationDeg((r) => (r + 90) % 360)}
              aria-label="Rotate media 90 degrees"
              title="Rotate 90°"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#dfd6c7] bg-white text-[#1c1917] transition-colors hover:bg-[#f4ebd9]"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close memory viewer"
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1c1917] text-[#faf7f2] transition-colors hover:bg-[#38312b]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Media Stage */}
        <div className="relative flex min-h-[300px] flex-1 items-center justify-center overflow-hidden bg-[#191613] p-4 sm:min-h-[420px]">
          {exhibit.kind === 'photo' ? (
            <img
              src={exhibit.src}
              alt={exhibit.title}
              referrerPolicy="no-referrer"
              className="max-h-[58vh] max-w-full rounded object-contain transition-transform duration-200"
              style={{
                transform: `rotate(${rotationDeg}deg) scale(${isSidewaysRot ? 0.84 : 1})`,
              }}
            />
          ) : (
            <video
              ref={videoRef}
              src={exhibit.src}
              playsInline
              loop
              onTimeUpdate={() => {
                const vid = videoRef.current;
                if (vid && vid.duration > 0) {
                  setDuration(vid.duration);
                  setProgress((vid.currentTime / vid.duration) * 100);
                }
              }}
              onClick={togglePlay}
              className="max-h-[58vh] max-w-full cursor-pointer rounded object-contain transition-transform duration-200"
              style={{
                transform: `rotate(${rotationDeg}deg) scale(${isSidewaysRot ? 0.82 : 1})`,
              }}
            />
          )}

          {/* Previous / Next Navigation Arrows */}
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous memory"
            className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#1c1917]/80 text-[#faf7f2] transition-colors hover:bg-[#1c1917]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next memory"
            className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#1c1917]/80 text-[#faf7f2] transition-colors hover:bg-[#1c1917]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Video Controls Bar (only for videos) */}
        {exhibit.kind === 'video' && (
          <div className="flex items-center gap-3 border-t border-[#e6dfd3] bg-[#f4efe7] px-4 py-2.5 sm:px-6">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1c1917] text-[#faf7f2] transition-colors hover:bg-[#38312b]"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={progress}
              onChange={handleSeek}
              aria-label="Seek video"
              className="h-1.5 flex-1 cursor-pointer accent-[#9a7138]"
            />

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute video' : 'Mute video'}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#d6ccbc] bg-white text-[#1c1917] transition-colors hover:bg-[#f4ebd9]"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        )}

        {/* Caption Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-[#e6dfd3] bg-[#fbf9f5] px-4 py-3 sm:px-6">
          <p className="font-display text-base italic text-[#443c35] sm:text-lg">
            {exhibit.caption}
          </p>
          <span className="shrink-0 text-xs font-medium text-[#786c5e] tabular-nums">
            Hiba&apos;s Collection
          </span>
        </div>
      </div>
    </div>
  );
};
