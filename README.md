# openmct-demo

A fully **Grafana-instrumented Open MCT** stack — the reference application for
[HiFiSynth](https://github.com/hifisynth). It gives the [`loadloop`](https://github.com/hifisynth/loadloop)
engine a real, multi-service app to model users against and score load fidelity on.

Built on NASA's [Open MCT](https://nasa.github.io/openmct/) via
[`scottbell/openmct-quickstart`](https://github.com/scottbell/openmct-quickstart)
(Apache HTTP + Open MCT SPA + CouchDB + a YAMCS telemetry server + a Python
simulator). We **overlay** telemetry rather than fork the whole app, so upstream
stays updatable.

## Run it

```bash
./setup.sh                 # clones upstream at a pinned SHA and applies the overlay
cd openmct-quickstart
docker compose up --build
```

- Open MCT — http://localhost:8040 (login `testuser` / `NasaIsCool!`)
- Grafana — http://localhost:3000 → **Open MCT — Telemetry (RED + Frontend + Logs)**

## What the overlay adds

| Layer | Tool | How |
|---|---|---|
| Browser RUM | **Grafana Faro** | CDN snippet in `index.html`; Web Vitals, errors, console, fetch traces → `/faro` (Apache → Alloy) |
| Backend HTTP | **OpenTelemetry Java agent** | `-javaagent` on the YAMCS JVM; zero-code Netty/HTTP spans, `deployment.environment=prod` |
| Proxy logs | Apache → **Loki** | JSON access logs to stdout, scraped by Alloy |
| Pipeline | **Grafana Alloy** | Faro receiver + OTLP in → span metrics → Tempo/Prometheus; container logs → Loki |
| Backends | **Tempo · Loki · Prometheus · Grafana** | added to `docker-compose.yml`, dashboards provisioned |

Faro and the Java agent both propagate `traceparent`, so a browser click and the
YAMCS span it triggers land in one distributed trace.

## How it feeds the loop

Alloy's `spanmetrics` connector emits exactly the metrics `loadloop` reads
(see the [contract](https://github.com/hifisynth/loadloop/blob/main/SPEC.md)):

```
traces_spanmetrics_calls_total{ deployment_environment="prod", http_route=…, span_kind="SPAN_KIND_SERVER" }
```

End-to-end: walk Open MCT with Playwright-MCP → convert with
[`playwright-to-k6`](https://github.com/hifisynth/playwright-to-k6) →
`overlay/k6/openmct-loadtest.js` runs tagged `deployment.environment=loadtest` →
`loadloop-score` compares it to the `prod` golden profile → regenerate on drift.

## Layout

```
setup.sh                  clone upstream @ pinned SHA + apply overlay
.upstream-sha             the pinned commit
overlay/                  NEW files copied onto the clone
  observability/          Alloy · Tempo · Loki · Prometheus · Grafana configs
  k6/openmct-loadtest.js  the browser load test (tagged loadtest)
patches/instrumentation.patch   edits to index.html, docker-compose.yml, yamcs/Dockerfile, apache conf
```

## Caveats (for an SRE audience)

- Faro loads from a CDN (jsDelivr, pinned `@2.9.0`) — vendor the bundles for air-gapped demos.
- The global `JAVA_TOOL_OPTIONS` also attaches the agent to Maven's launcher JVM; `OTEL_SERVICE_NAME=yamcs` keeps the real service named correctly.
- Alloy needs the Docker socket (read-only) to collect container logs for Loki.
- eBPF (Beyla) was deliberately not used — the Java agent is more reliable in a container, and YAMCS being Java makes it the higher-fidelity choice.

Instrumentation Apache-2.0. Upstream Open MCT / openmct-quickstart retain their own licenses.
