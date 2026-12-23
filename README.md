# Space Atlas

An interactive 3D observatory with the Sun, all eight planets, and a distant fictional black hole. Explore the moving planetary system, fly to any body, and inspect its data.

## Run locally

Install Node.js 18 or newer, then run

    npm start

Open http://127.0.0.1:4173 in a browser with WebGL 2 support. No package installation is required. To use another port, set the \`PORT\` environment variable before starting the server.

To run the data tests

    npm test

The app is also a static site. For GitHub Pages, publish the repository root from the desired branch in **Settings → Pages**. Relative asset paths support project sites.

## Explore

- Select a body in the browser or click it in the 3D scene to fly closer.
- Drag to orbit, scroll to zoom, or pinch on a touch screen.
- Pause, change the simulation speed, and toggle orbit paths or labels in the bottom controls.
- Use **Space** to pause, **Home** to return to the overview, **/** to search, and **+** or **−** to zoom.
- Open the help button for the field guide.

## Scientific scope

Planetary diameters, average distances, orbital periods, eccentricities and inclinations are approximate values from NASA's fact sheets. The orbital path calculation solves Kepler's equation for each planet. The initial phases and orientations are illustrative, so the display is not a live ephemeris.

Sizes and orbital distances are nonlinearly compressed for visibility. Time is also compressed to make the outer planets move during a visit. Planet textures are procedural illustrations. The black hole is a fictional ten-solar-mass example placed beyond Neptune in the scene. Its disk and bright ring are artistic approximations, with no relativistic ray tracing. It does not represent a known black hole in or near the Solar System.

## Sources

- [NASA/NSSDCA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) for planetary values.
- [NASA Planet Sizes and Locations](https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/) for the planet order and context.
- [NASA Black Hole with Accretion Disk Visualization](https://science.nasa.gov/svs/black-hole-with-accretion-disk-visualization/) for the visual interpretation of a disk and gravitationally bent light.
- [Three.js documentation](https://threejs.org/docs/) for the rendering framework.

## Project layout

    index.html           Interface shell
    styles.css           Responsive observatory interface
    src/data.mjs         Planet data and orbital calculations
    src/scene.mjs        Three.js scene, shaders and camera
    src/main.mjs         Interaction and interface
    server.mjs           Local static server
    test/                Node.js data tests
    vendor/three/        Three.js r180 and its MIT license

Three.js is included locally under the MIT license in \`vendor/three/LICENSE\`.
