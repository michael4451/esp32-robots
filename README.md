# Load Path to Logic

An offline web app that teaches a structural engineer to build small robots and machines with the ESP32: 56 lessons, 10 full builds, 16 labs and calculators, and a reference section with an English and Hebrew glossary.

There is no build step and there are no dependencies. Everything is plain HTML, CSS and JavaScript.

## Publish on GitHub Pages

1. Create a repository and push this folder to its `main` branch.
2. In the repository, open Settings → Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
3. Open the published address once while online. The app stores itself for offline use and can be installed.

## Change it

- Lessons: `js/content/lessons-*.js`. Builds: `js/content/projects-*.js`. Glossary, parts, faults: `js/content/reference.js`.
- Preview: `node tools/serve.js`, then open http://localhost:8123.
- Check links, wiring tables and offline file list: `node tools/check.js`.
- **After every change, raise `VERSION` in `sw.js`.** Installed copies update only when it changes.

## Status of the firmware

The Arduino programs target ESP32 core 3.x. They have been reviewed by reading, and pins are checked against the wiring tables, but they have not been compiled or run on hardware. Compile each one in Arduino IDE before wiring.
