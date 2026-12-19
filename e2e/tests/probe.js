// Temporary, for a draft PR only: records what happens to each click, to find the one that does nothing.
import { writeFile } from 'node:fs/promises';
import { test } from '@playwright/test';

function record() {
  const ids = new WeakMap();
  let next = 0;
  const id = (node) => {
    if (!node || typeof node !== 'object') return null;
    if (!ids.has(node)) ids.set(node, ++next);
    return ids.get(node);
  };
  const describe = (node) => {
    if (!node || node === document) return 'document';
    if (node === window) return 'window';
    if (node.nodeType !== 1) return node.nodeName;
    const button = node.closest?.('[role="button"]');
    return {
      node: id(node),
      tag: node.tagName,
      label: node.getAttribute('aria-label') ?? node.textContent?.slice(0, 40),
      button: button ? id(button) : null,
      buttonLabel: button?.getAttribute('aria-label') ?? button?.textContent?.slice(0, 40) ?? null,
      connected: node.isConnected,
    };
  };
  window.__events = [];
  const types = [
    'pointerdown',
    'pointerup',
    'pointercancel',
    'mousedown',
    'mouseup',
    'click',
    'touchstart',
    'touchend',
    'touchcancel',
    'selectionchange',
    'scroll',
    'focusin',
    'focusout',
    'contextmenu',
  ];
  for (const type of types) {
    document.addEventListener(
      type,
      (event) => {
        const selection = window.getSelection();
        window.__events.push({
          type,
          t: Math.round(performance.now()),
          target: describe(event.target),
          x: event.clientX,
          y: event.clientY,
          detail: event.detail,
          prevented: event.defaultPrevented,
          selection: selection ? String(selection).slice(0, 40) : null,
          atPoint:
            event.clientX != null
              ? describe(document.elementFromPoint(event.clientX, event.clientY))
              : null,
        });
      },
      { capture: true },
    );
  }
  // What the page does with the click after React has seen it.
  document.addEventListener('click', (event) => {
    window.__events.push({
      type: 'click-bubbled',
      t: Math.round(performance.now()),
      prevented: event.defaultPrevented,
    });
  });
  const send = window.fetch;
  window.fetch = (...args) => {
    window.__events.push({
      type: 'fetch',
      t: Math.round(performance.now()),
      url: String(args[0]?.url ?? args[0]),
    });
    return send(...args);
  };
}

/** Records the events of each page of the test, and writes them next to the trace when it fails. */
export function probe() {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(record);
  });
  test.afterEach(async ({ context, browser }, testInfo) => {
    if (testInfo.status === testInfo.expectedStatus) return;
    const pages = [...context.pages(), ...browser.contexts().flatMap((one) => one.pages())];
    const found = [];
    for (const page of new Set(pages)) {
      try {
        found.push({ url: page.url(), events: await page.evaluate(() => window.__events ?? null) });
      } catch (error) {
        found.push({ url: page.url(), error: String(error) });
      }
    }
    await writeFile(testInfo.outputPath('events.json'), JSON.stringify(found, null, 1));
  });
}
