# CLAUDE.md — openmct-demo

A Grafana-instrumented Open MCT stack — the HiFiSynth reference app. It is an
**overlay + patch on upstream, not a vendored fork** of scottbell/openmct-quickstart.

## Run

```bash
./setup.sh                         # clones upstream @ .upstream-sha, applies overlay + patch
cd openmct-quickstart
docker compose up --build
# Open MCT http://localhost:8040 (testuser / NasaIsCool!) · Grafana http://localhost:3000
```

## Structure & rules

- `overlay/` = NEW files copied onto the clone (Alloy/Tempo/Loki/Prometheus/Grafana configs, `k6/openmct-loadtest.js`).
- `patches/instrumentation.patch` = edits to the 4 upstream files (index.html, docker-compose.yml, yamcs/Dockerfile, apache/openmct.conf).
- `.upstream-sha` pins the upstream commit.
- **Never hand-edit files inside the generated `openmct-quickstart/`** — they're regenerated. Change `overlay/` (new files) or the patch (upstream edits).
- To add an edit to an upstream file: clone upstream, make the edit, `git diff` → append to `patches/instrumentation.patch`.
- When upstream drifts and the patch stops applying: re-clone, re-apply edits, regenerate the patch, and bump `.upstream-sha`.
- Keep `setup.sh` executable in git: `git update-index --chmod=+x setup.sh`.

## Telemetry contract

The Alloy `spanmetrics` connector must emit the metrics in `loadloop/SPEC.md`
(`traces_spanmetrics_*` with `deployment_environment` + `http_route`). Faro (browser)
and the OTel Java agent (YAMCS) both propagate `traceparent`. Caveats: Faro loads from
a CDN; the Java agent also attaches to Maven's launcher JVM; Alloy needs the Docker socket.

## CI

`.github/workflows/ci.yml`: validates overlay YAML/JSON + Alloy config syntax
(`alloy validate` via the `grafana/alloy` image), checks out `loadloop` and confirms
the Alloy pipeline actually emits every metric `SPEC.md` requires (`integration-loadloop`),
and proves the patch still applies to current upstream (`./setup.sh` + `docker compose
config`). The integration job also re-runs on a `repository_dispatch` fired by
`loadloop` when `SPEC.md`/`profiles/schema.json` changes.
