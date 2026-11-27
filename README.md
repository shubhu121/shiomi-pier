# Shiomi Pier · 05:46 AM

A 45-second Three.js short about the first bus to a fictional Japanese ferry pier. From the curb, watch the bus pass in the rain. Then ride behind the driver, walk through the folding doors and catch the ferry pulling away.

[![The first bus approaching Shiomi Pier on a wet street](film/preview.jpg)](https://github.com/shubhu121/shiomi-pier/releases/download/v1.0.0/shiomi-pier.mp4)

**[Download the film in 1080p](https://github.com/shubhu121/shiomi-pier/releases/download/v1.0.0/shiomi-pier.mp4)** · [MP4 in the repository](film/shiomi-pier.mp4)

The bus, passengers, streets and harbor are built from geometry in code. Canvas textures supply the signs and upholstery. The motion of the axles drives the steering and suspension. Web Audio synthesizes the diesel engine, wet tires, stop bell, doors and harbor sounds.

## Run the interactive ride

Use Node.js 22.12 or newer and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Drag to look around, or click the scene to reveal the player.

| Key | Action |
| --- | --- |
| Space | Pause or play |
| C | Switch between the passenger and road cameras |
| M | Turn sound on or off |
| F | Toggle fullscreen |
| R | Restart the ride |

## Render the film

Install FFmpeg with H.264 and AAC encoding support and put it on your path. From the project directory, install the capture browser and run the exporter.

```sh
npx playwright install chromium
npm run film
```

The exporter starts a local server, seeks the scene to each of its 1,350 frames, and renders the same sound graph offline at 48 kHz. It writes a 1920 × 1080, 30 fps MP4 with stereo audio to `film/shiomi-pier.mp4`. Set `FFMPEG_PATH` or `CHROMIUM_PATH` to use a specific executable.

## Test and build

```sh
npm test
npm run build
```

The tests check doorway clearance while the bus is moving and parked, and check the passenger’s path through the cabin. The production site builds to `dist/`.

The original source and film are released under the [MIT License](LICENSE).
