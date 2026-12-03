import React, { useState } from 'react';
import { Compass, Eye, Maximize2, Minimize2, Play, X } from 'lucide-react';
import type { MuseumExhibitItem } from '../data/museumMedia';
import { MUSEUM_ROOMS, type RoomDefinition } from '../game/museumLayout';

interface MuseumHUDProps {
  currentRoom: RoomDefinition;
  nearbyExhibit: MuseumExhibitItem | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenNearby: () => void;
  onJumpToRoom: (roomId: number) => void;
}

export const MuseumHUD: React.FC<MuseumHUDProps> = ({
  currentRoom,
  nearbyExhibit,
  isFullscreen,
  onToggleFullscreen,
  onOpenNearby,
  onJumpToRoom,
}) => {
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar: Room Indicator + Compact Utility Buttons */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto max-w-[215px] rounded-lg border border-[#1c1917]/12 bg-[#faf7f2]/92 px-3 py-2 shadow-sm sm:max-w-none sm:px-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-widest text-[#8b6b3e] uppercase tabular-nums sm:gap-2">
            <span className="shrink-0 whitespace-nowrap">{currentRoom.indexLabel} / 06</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden truncate sm:inline">{currentRoom.subtitle}</span>
          </div>
          <div className="font-display truncate text-base leading-tight font-semibold text-[#1c1917] sm:text-xl">
            {currentRoom.name}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            aria-label="Open museum room guide"
            className="flex h-11 items-center gap-2 rounded-lg border border-[#1c1917]/15 bg-[#faf7f2]/92 px-3.5 text-xs font-semibold text-[#1c1917] shadow-sm transition-colors hover:bg-[#f1e9dc]"
          >
            <Compass className="h-4 w-4 text-[#8b6b3e]" />
            <span className="whitespace-nowrap">Rooms</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#1c1917]/15 bg-[#faf7f2]/92 text-[#1c1917] shadow-sm transition-colors hover:bg-[#f1e9dc]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Bottom Right / Center Contextual Prompt (leaves lower-left clear for VirtualJoystick) */}
      <div className="flex items-end justify-end">
        {nearbyExhibit && (
          <button
            type="button"
            onClick={onOpenNearby}
            data-testid="nearby-exhibit-button"
            className="pointer-events-auto flex min-h-11 max-w-[230px] sm:max-w-xs items-center gap-2.5 rounded-lg border border-[#c8a25a]/60 bg-[#1c1917]/92 px-4 py-2.5 text-left text-[#faf7f2] shadow-lg transition-transform hover:scale-[1.02]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#c8a25a] text-[#1c1917]">
              {nearbyExhibit.kind === 'video' ? (
                <Play className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold">{nearbyExhibit.title}</span>
              <span className="block text-[11px] text-[#d6cbba]">
                {nearbyExhibit.kind === 'video' ? 'Tap to play video' : 'Tap to view portrait'}
              </span>
            </span>
          </button>
        )}
      </div>

      {/* Collapsible Museum Floor Plan / Room Guide Modal */}
      {guideOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#141210]/70 p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#c8a25a]/35 bg-[#fbf9f5] p-5 text-[#1c1917] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e6dfd3] pb-3">
              <div>
                <div className="text-[11px] font-semibold tracking-widest text-[#8b6b3e] uppercase">
                  Exhibition Map
                </div>
                <h2 className="font-display text-2xl font-semibold">Museum Wings</h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close room guide"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e0d7c8] bg-white text-[#1c1917] hover:bg-[#f4ebd9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {MUSEUM_ROOMS.map((room) => {
                const isActive = room.id === currentRoom.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      onJumpToRoom(room.id);
                      setGuideOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      isActive
                        ? 'border-[#b88940] bg-[#f4ebd9] text-[#1c1917]'
                        : 'border-[#e6dfd3] bg-white text-[#1c1917] hover:bg-[#f8f3ea]'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-semibold tracking-wider text-[#8b6b3e] uppercase tabular-nums">
                        Room {room.indexLabel} · {room.subtitle}
                      </div>
                      <div className="font-display text-lg font-semibold">{room.name}</div>
                    </div>
                    <span className="text-xs font-medium text-[#786c5e]">
                      {isActive ? 'Here' : 'Visit'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
