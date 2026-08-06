// openmct-loadtest.js — k6 browser journey against the instrumented Open MCT stack.
//
// Run it so the synthetic run emits OTLP to the SAME Alloy pipeline as production,
// tagged deployment.environment=loadtest — so Grafana can put prod vs loadtest
// side by side and LoadLoop can score the drift.
//
//   K6_OTEL_GRPC_EXPORTER_INSECURE=true \
//   K6_OTEL_SERVICE_NAME=openmct-loadtest \
//   OTEL_RESOURCE_ATTRIBUTES=deployment.environment=loadtest,service.namespace=openmct \
//   k6 run -o opentelemetry k6/openmct-loadtest.js
//
// (This journey was produced from a Playwright spec via the playwright-to-k6
//  plugin, then pointed at the local stack. Needs k6 >= 1.3.0 for getBy* locators.)

import { browser } from 'k6/browser';
import { check } from 'k6';

const BASE = __ENV.TARGET_URL || 'http://localhost:8040';
const USER = __ENV.OPENMCT_USER || 'testuser';
const PASS = __ENV.OPENMCT_PASS || 'NasaIsCool!';

export const options = {
  scenarios: {
    operator_journey: {
      executor: 'constant-vus',
      vus: Number(__ENV.BROWSER_VUS || 2),
      duration: __ENV.DURATION || '2m',
      options: { browser: { type: 'chromium' } },
    },
  },
  thresholds: {
    checks: ['rate>0.9'],
    browser_web_vital_lcp: ['p(75)<3000'],
  },
};

export default async function () {
  const page = await browser.newPage();
  try {
    // Basic-auth login form served by Apache in front of Open MCT
    await page.goto(BASE);
    await page.getByLabel('Username').fill(USER);
    await page.getByLabel('Password').fill(PASS);
    await page.getByRole('button', { name: /log in/i }).click();
    await page.waitForLoadState('networkidle');

    // Browse the tree and open a telemetry view (drives /yamcs REST calls)
    await page.getByRole('treeitem', { name: /My Items/i }).first().click();
    // resolve the async value first, then check() synchronously (avoids the
    // "async predicate always returns a truthy Promise" pitfall)
    const shellCount = await page.locator('.l-shell').count();
    check(shellCount, { 'shell loaded': (n) => n > 0 });
    await page.waitForTimeout(2000); // dwell so realtime telemetry polls YAMCS
  } finally {
    await page.close();
  }
}
