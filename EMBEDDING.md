# Embedding experiments

Each experiment is a standalone static HTML document. The shared laboratory is only a catalog and navigator; no authentication, server, or Nexus dependency is required.

## Web embedding
Use the Copy embed HTML button in the laboratory or embed an experiment URL directly. Example after Pages deployment:

```html
<iframe title="URRT coherence experiment"
  src="https://superior-mi-labs.github.io/Theoretical-Physics-URRT-Experimentation-R-D/experiments/004-coherence.html"
  width="100%" height="850" loading="lazy" style="border:0"
  sandbox="allow-scripts allow-downloads"></iframe>
```

The containing site controls viewport size. Cross-origin iframes do not allow hosts to read experiment state. Do not add allow-same-origin unnecessarily, especially for same-origin embedding. Downloads may be restricted by the embedding host. No postMessage interface is provided yet; introduce one only for a concrete capability, with versioned messages, verified origins and opt-in data sharing.

## Catalog contract
`shared/catalog.js` is the single authored registry, a classic script declaring `const registry` with schemaVersion 1 and experiments array. Each entry contains stable string id, name, title, relative path, description, kind and integer revision. Paths and IDs remain stable; breaking scientific changes require a new experiment or explicit version. A JSON catalog can be generated from this source if a machine-readable cross-origin contract becomes necessary. Nexus can embed known URLs today if its host policies allow iframes. No changes have been made to Nexus itself.

## Release and testing
Public embeddability depends on the deployed server's frame headers and the parent site's CSP. Validate actual cross-origin iframe behavior after Pages is enabled. Local development: serve the repo over HTTP. Embed snippets copied from localhost are local URLs, not public ones.
