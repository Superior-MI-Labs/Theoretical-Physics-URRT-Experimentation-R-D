# Theoretical Physics — URRT Experimentation R&D

Primordial is an interactive, dependency-free research laboratory exploring whether minimal field interactions can generate persistent organization. This is a speculative research program, not established physics.

**Public laboratory (GitHub Pages): [Open Primordial / URRT](https://superior-mi-labs.github.io/Theoretical-Physics-URRT-Experimentation-R-D/)**

Pages publishes using the repository's GitHub Actions workflow; enable GitHub Actions as the Pages source in Settings → Pages if necessary. For offline use, serve [index.html](index.html) locally over HTTP. See [RESEARCH.md](RESEARCH.md) for experiment assumptions, controls, limitations, roadmap and publishing instructions.

The original experiments are preserved under experiments/; raw numerical records are in results/.

For embedding experiments into other websites or Nexus, see [EMBEDDING.md](EMBEDDING.md).

## Black hole lensing (013)
The Quill & Sky’s URRT v7.3 simulation is hosted as a responsive, standalone React/Three.js experiment. It is a speculative illustration, not a calibrated physics simulation. Its equations and controls are retained; hosting adapts the UI, live brightness control, and line-buffer capacity. For local development, run `npm install` and `npm run build:black-hole` before serving the repository over HTTP or running `node tests/site.cjs`. Pages builds the bundle automatically; no external CDN is needed at runtime.
