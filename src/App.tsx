import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MUSEUM_EXHIBITS, type MuseumExhibitItem } from './data/museumMedia';
import { MUSEUM_ROOMS, type RoomDefinition } from './game/museumLayout';
import { MuseumEngine } from './three/MuseumEngine';
import { TitleOverlay } from './components/TitleOverlay';
import { MuseumHUD } from './components/MuseumHUD';
import { VirtualJoystick } from './components/VirtualJoystick';
import { MediaViewerModal } from './components/MediaViewerModal';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MuseumEngine | null>(null);

  const isAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [started, setStarted] = useState(isAutostart);
  const [currentRoom, setCurrentRoom] = useState<RoomDefinition>(MUSEUM_ROOMS[0]);
  const [nearbyExhibit, setNearbyExhibit] = useState<MuseumExhibitItem | null>(null);
  const [selectedExhibit, setSelectedExhibit] = useState<MuseumExhibitItem | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync game state attribute on <body>
  useEffect(() => {
    if (!started) {
      document.body.dataset.state = 'title';
    } else if (selectedExhibit) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [started, selectedExhibit]);

  const handleSelectExhibit = useCallback((exhibit: MuseumExhibitItem) => {
    setSelectedExhibit(exhibit);
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new MuseumEngine(mountEl, {
      onRoomChange: (room) => setCurrentRoom(room),
      onNearbyExhibitChange: (exhibit) => setNearbyExhibit(exhibit),
      onSelectExhibit: handleSelectExhibit,
    });
    engineRef.current = engine;
    engine.setTitleMode(!isAutostart);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleSelectExhibit, isAutostart]);

  // Sync engine title/pause states without tearing down WebGL
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setTitleMode(!started);
    engine.setPaused(Boolean(selectedExhibit));
  }, [started, selectedExhibit]);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setStarted(true);
    document.body.dataset.state = 'playing';
  }, []);

  // Keyboard shortcuts for Title Enter/Space and 'E' to inspect nearby exhibit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!started && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (started && !selectedExhibit && (e.key === 'e' || e.key === 'E') && nearbyExhibit) {
        setSelectedExhibit(nearbyExhibit);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, selectedExhibit, nearbyExhibit, handleStart]);

  // Fullscreen state listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser restrictions may disallow fullscreen inside certain embedded iframes
    }
  }, []);

  const handleJoystickChange = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystickInput(x, y);
  }, []);

  const handleJumpToRoom = useCallback((roomId: number) => {
    engineRef.current?.teleportToRoom(roomId);
  }, []);

  const handleCycleExhibit = useCallback(
    (delta: number) => {
      if (!selectedExhibit) return;
      const idx = MUSEUM_EXHIBITS.findIndex((item) => item.id === selectedExhibit.id);
      if (idx === -1) return;
      const nextIdx = (idx + delta + MUSEUM_EXHIBITS.length) % MUSEUM_EXHIBITS.length;
      setSelectedExhibit(MUSEUM_EXHIBITS[nextIdx]);
    },
    [selectedExhibit],
  );

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#f4efe7]">
      {/* Dedicated isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        data-testid="museum-canvas-mount"
        className="touch-none-surface absolute inset-0 h-full w-full"
      />

      {!started && <TitleOverlay onStart={handleStart} />}

      {started && (
        <>
          <MuseumHUD
            currentRoom={currentRoom}
            nearbyExhibit={nearbyExhibit}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onOpenNearby={() => nearbyExhibit && setSelectedExhibit(nearbyExhibit)}
            onJumpToRoom={handleJumpToRoom}
          />

          {/* Virtual Joystick pinned lower-left (hidden while modal viewer is open) */}
          {!selectedExhibit && (
            <div className="pointer-events-none fixed bottom-4 left-4 z-20 sm:bottom-6 sm:left-6">
              <VirtualJoystick onChange={handleJoystickChange} />
            </div>
          )}
        </>
      )}

      <MediaViewerModal
        exhibit={selectedExhibit}
        onClose={() => setSelectedExhibit(null)}
        onPrev={() => handleCycleExhibit(-1)}
        onNext={() => handleCycleExhibit(1)}
      />
    </main>
  );
}
