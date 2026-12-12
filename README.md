# Theoretical Physics — URRT Experimentation R&D

Primordial is an interactive, dependency-free research laboratory exploring whether minimal field interactions can generate persistent organization. This is a speculative research program, not established physics.

**Public laboratory (GitHub Pages): [Open Primordial / URRT](https://superior-mi-labs.github.io/Theoretical-Physics-URRT-Experimentation-R-D/)**

Pages publishes using the repository's GitHub Actions workflow; enable GitHub Actions as the Pages source in Settings → Pages if necessary. For offline use, serve [index.html](index.html) locally over HTTP. See [RESEARCH.md](RESEARCH.md) for experiment assumptions, controls, limitations, roadmap and publishing instructions.

The original experiments are preserved under experiments/; raw numerical records are in results/.

For embedding experiments into other websites or Nexus, see [EMBEDDING.md](EMBEDDING.md).

## Black hole lensing (013)
The Quill & Sky’s URRT v7.3 simulation is hosted as a responsive, standalone React/Three.js experiment. It is a speculative illustration, not a calibrated physics simulation. Its equations and controls are retained; hosting adapts the UI, live brightness control, and line-buffer capacity. For local development, run `npm install` and `npm run build:black-hole` before serving the repository over HTTP or running `node tests/site.cjs`. Pages builds the bundle automatically; no external CDN is needed at runtime.

## One-Field Ball Bounce (014)
Reconstruction of Emerson Dowell & The Quill’s October 2025 concept, paired with a continuous 1D cubic nonlinear Schrödinger field. Original source was not recovered. The reconstruction uses an imposed instantaneous elastic collision rule; the field comparison uses no object IDs or collision rules. Diagnostics separate impulse conservation from global field norm, energy and momentum. Presets compare aligned and opposed phases, linear evolution and unequal pulses. Run `node tests/ball-bounce.cjs` for numerical controls, including a timestep refinement. The model is illustrative research, not a derivation of URRT or physical matter.

## Field ensemble (015)
Two-dimensional saturating NLS using the existing FFT kernel. Two, three or six localized Gaussian initial pulses, plus a uniform initial field with external phase-only imprints. The saturation and initial conditions are explicit model assumptions. There are no object identities or collision rules. Compare phase arrangements and the linear control; monitor norm, energy, momentum, spectral occupation and periodic edge density. Run `node tests/field-ensemble.cjs` for the numerical controls. The Pages workflow captures real browser screenshots of 013–015 in the `laboratory-screenshots` Actions artifact after deployment; screenshot failure does not undo publication.
