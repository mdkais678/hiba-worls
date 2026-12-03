# A World Made for Hiba — Interactive 3D Virtual Memory Museum

A pre-birthday surprise gift from Kais to Hiba: an interactive, mobile-first 3D virtual memory museum built with React, TypeScript, and Three.js.

## Features

- **Six Connected Gallery Wings**:
  1. **Welcome Gallery** — Entrance hall featuring `"A World Made for Hiba"` and `"Welcome to Your World, Hiba ❤️"`, plus welcome portraits.
  2. **Hiba's Photo Gallery** — Sunlit white exhibition room displaying original framed portraits with engraved plaques.
  3. **Memories Gallery** — Colonnaded gallery wing with curated photo frames and museum benches.
  4. **Video Cinema** — Acoustic oak screening hall exhibiting 16 original video memories on cinema screens with interactive playback.
  5. **Special Memory Room** — Warm golden sanctuary with floral candlelight centerpiece, cherished portraits, and video memories.
  6. **Final Surprise Room** — Illuminated champagne-gold rotunda with a rotating keepsake heart sculpture and Kais's heartfelt birthday message.
- **Two Connected Characters with Physical Hand-Holding IK**:
  - **Kais** (player-controlled) and **Hiba** (hand-in-hand companion) walk, turn, accelerate, and stop together.
  - Analytical two-bone law-of-cosines inverse kinematics keeps Kais's right hand and Hiba's left hand physically clasped at all times.
- **Mobile & Desktop Controls**:
  - Lower-left touch & mouse virtual joystick.
  - Desktop `WASD` / Arrow keys + drag-to-look camera + `E` to inspect nearby exhibits.
  - Tap or click any framed photo or video screen to open the enlarged Media Viewer with playback, seek, mute, and 90° orientation controls.

## Installation & Running

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser (or mobile device on the same network).

## Production Build

```bash
npm run build
npm run preview
```

## Tests

```bash
npx --yes tsx --test src/game/museum.test.ts
```
