# Contributing to openmct-demo

Thanks for your interest in improving **openmct-demo** — the Grafana-instrumented Open MCT reference app (overlay + patch). It's part of
[HiFiSynth](https://github.com/hifisynth): high-fidelity synthetics — load tests that
stay real. This guide covers how to get set up, test your change, and open a good PR.

By participating you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Getting set up

```bash
./setup.sh openmct-quickstart   # clones upstream @ pinned .upstream-sha + applies overlay
```

## Running the tests

Run the tests before you push — CI runs them too, and green-before-push keeps the
history bisectable.

```bash
cd openmct-quickstart && docker compose config -q   # proves the merged compose is valid
```

**Never edit the generated `openmct-quickstart/` clone directly** — it is reproduced
from upstream on every `setup.sh`. Add instrumentation as NEW files under `overlay/`,
or as edits to existing upstream files via `patches/instrumentation.patch`. Bump
`.upstream-sha` deliberately when you intend to track a newer upstream. The telemetry
this app emits must satisfy the contract in `loadloop/SPEC.md`.

## Proposing a change

1. **Open an issue first** for anything non-trivial, so we can agree on the approach
   before you invest in a PR. Small fixes (typos, obvious bugs) can go straight to a PR.
2. Fork, branch from `main`, and keep each PR focused on one thing.
3. Write a clear PR description: what changed, why, and how you verified it. Link the issue.
4. Make sure the tests pass and the working tree is clean.

## Commit & PR conventions

- Write imperative, present-tense commit subjects (e.g. "Add drift threshold override").
- Keep commits logically scoped; squash noise before review where it helps.
- Reference issues with `Fixes #123` where applicable.

## The cross-repo contract

HiFiSynth is a set of independent repos tied together by one contract in
[`loadloop/SPEC.md`](https://github.com/hifisynth/loadloop/blob/main/SPEC.md) — the
usage-profile schema and the OpenTelemetry metric/label names. **A change to a profile
field or metric/label name is a major semver bump and must update every dependent repo
in the same change.** If your PR touches the contract, say so explicitly in the description.

## License

By contributing, you agree that your contributions are licensed under the
[Apache License 2.0](LICENSE), the same license that covers this project.
