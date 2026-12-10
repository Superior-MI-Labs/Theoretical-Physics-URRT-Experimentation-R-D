# Research protocol

URRT / Primordial is speculative theoretical physics R&D. A unified self-interacting field is a hypothesis, not a validated replacement for the Standard Model or general relativity.

## Experiments
- 001: archived 3D elastic lattice. Fixed boundary and externally seeded compression. Mechanical strain is not electric charge. Prior finite-time dispersion.
- 002: archived 2D complex scalar field, periodic domain and nonlinear potential. Prior finite-time localization with a seeded rotating field. Phase charge is continuous, not electric charge. Global charge conservation does not demonstrate confinement or quantization. Raw records are preserved.
- 003: analytic Newtonian control with prescribed spherical core and compensating shell. Signed density perturbation has total 1-f; external acceleration is exactly (1-f)/r². Core-only control assumes the compensating variable is not the gravitational source, so g=1/r² outside the core. Neither model derives gravity or the shell dynamics.

- 004: exact massless 1D classical complex wave solution. Phase and mixing alter amplitude and the partition of kinetic and gradient energy, but total local energy stays fixed. No quantum measurement or gravity is modeled.

- 005: 3D real invariant sector of experiment 002, smooth seeded Fourier modes and zero velocities; identical initial configurations for linear and nonlinear controls, not equal energy. Periodic domain; zero phase charge by construction. Participation measures concentration, not persistent identity. Tests vary grid, seed and amplitude; raw data in results/experiment-005.json.

- 006: 2D periodic XY gradient-flow relaxation from seeded independent phases; compare no interaction. Compact phases imply integer plaquette windings; random seeds already contain defects. Energy decreases rather than being conserved. Net winding vanishes on torus absent branch-cut ambiguity. No physical particle or quantum interpretation.
- 007: coordinate-free complete weighted oscillator network, seeded phases and frequencies, explicit phase-alignment adaptation versus fixed links. Thresholded graph reach is a diagnostic, not a derivation of dimensions. Adaptive weight history is a toy memory mechanism, not consciousness. No target geometry or clusters are encoded; agreement preference is explicit.

- 008: 1D quantum double-Gaussian-well control. Computes discrete eigenstates and splitting; prescribed external potentials do not demonstrate mutual binding of emergent structures.
- 009: radial Schrödinger hydrogen-like benchmark, finite-difference eigenproblem. Coulomb potential and electron mass are inputs, energies computed independently then compared with analytic references. Fixed nucleus and one electron only. Not an atom derived from URRT.

- 010: exploratory discrete nonlinear Schrödinger field with bounded tanh response. Uniform equilibrium, externally applied phase imprint, linear/focusing/defocusing controls, norm-preserving symmetric split evolution. Physical energy is approximate between imprints; no literal vacuum creation or emergent spacetime. A stronger unsaturated focusing prototype failed the energy-drift control and was not released. The saturating response and smaller timestep are explicit modeling choices.

- 011: reuse 010's expression engine; four-connected periodic superlevel regions, minimum area 3, mutually unique overlap (IoU ≥0.25) sampled each 0.25 time units. Tracks are threshold-dependent and can represent overlapping waves; not particle identities. Six trials, three thresholds, t=24; recorded summaries and runnable regression. No permanent stability demonstrated.
- 012: fixed-edge connected graph with random rewiring versus two-hop closure; no coordinates in the evolution. Initial random recursive tree plus random edges. Connectivity constraint and triangle preference are explicit assumptions. Graph-ball growth and clustering are diagnostics, not physical spacetime. Twelve trials across two sizes and three seeds.

## Exploration policy
URRT is a historical working hypothesis, not a required conclusion. Preserve competing models and negative outcomes. Treat philosophical concepts as prompts for measurable experiments rather than physical axioms. Continuous run mode is the default in 005–007; original timed trials remain selectable, with unchanged numerical engines. Rolling history is capped to avoid unbounded memory growth; recorded baseline datasets remain unchanged.

## Engineering
Static HTML, no build step or network dependencies. The shared catalog maintains the experiment registry; each experiment has a stable independent URL. See EMBEDDING.md. Shared numerical code is separate from visualization for new labs. Archived labs run as standalone documents in an iframe. Do not silently change a previous experiment; record revisions, equations, units, assumptions and numerical settings. Measurements, rendering and physics must remain distinct. For new experiments publish controls, data and failure conditions. Do not classify configurations as particles without independent physical observables.

## Next gates
1. Experiment 005 establishes 3D distributed neutral baseline. Next compare isolated rotating configurations, larger domains, finer resolutions and longer times; do not infer infinite-domain stability from a periodic cube.
2. Add neutral, globally balanced perturbations and test formation without pre-seeded particle-like states.
3. Test coherence independently of energy and phase charge; compare with conventional stress-energy coupling, not a fitted gravity rule.
4. Experiments 006/007 establish topology and adaptive-relation controls. Next test conservative topological dynamics, defect persistence, alternate adaptive laws and larger-network scaling; investigate quantization and interactions; compare to real quantum and particle observations. Classical field dynamics does not reproduce Bell entanglement.
5. Atomic spectra, nuclear binding, mass ratios, and periodic trends are validation targets. No hardcoded particle or atom classes.

## Publish
GitHub Pages: Settings → Pages → Build and deployment → Source → GitHub Actions. The repository workflow validates the catalog, runs quantum tests, and deploys the static laboratory on pushes to main. If Pages is disabled, an administrator must enable it first. For local use run python3 -m http.server 8000 in the repository and open http://localhost:8000.
