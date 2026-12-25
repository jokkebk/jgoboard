import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { createBoard } from '../src/core.js';
import { createRenderer } from '../src/renderer.js';

// Minimal DOM stand-ins: just enough for target resolution and drawing.
class FakeElement {
  constructor() {
    this.children = [];
    this.parentElement = null;
    this.style = {};
  }
  appendChild(child) {
    child.parentElement = this;
    this.children.push(child);
  }
  removeChild(child) {
    child.parentElement = null;
    this.children = this.children.filter((item) => item !== child);
  }
  addEventListener() {}
  removeEventListener() {}
}

class FakeCanvas extends FakeElement {
  getContext() {
    return new Proxy({}, { get: (target, prop) => target[prop] ?? (() => {}) });
  }
}

const FAKE_GLOBALS = {
  HTMLElement: FakeElement,
  HTMLCanvasElement: FakeCanvas,
  document: {
    createElement: (tag) => (tag === 'canvas' ? new FakeCanvas() : new FakeElement()),
    querySelector: () => null,
  },
};
const saved = {};

before(() => {
  for (const [name, value] of Object.entries(FAKE_GLOBALS)) {
    saved[name] = globalThis[name];
    globalThis[name] = value;
  }
});

after(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) {
      delete globalThis[name];
    } else {
      globalThis[name] = value;
    }
  }
});

test('createRenderer accepts a DOM element that is not in the document', () => {
  const element = document.createElement('span');
  const renderer = createRenderer(element, {
    board: createBoard({ size: 9 }),
    theme: 'bw-medium',
  });

  assert.equal(renderer.container, element);
  assert.deepEqual(element.children, [renderer.canvas]);

  renderer.render();
  assert.ok(renderer.canvas.width > 0);

  renderer.destroy();
  assert.deepEqual(element.children, []);
});

test('createRenderer draws into a given canvas and leaves it in place on destroy', () => {
  const parent = document.createElement('div');
  const canvas = document.createElement('canvas');
  parent.appendChild(canvas);

  const renderer = createRenderer(canvas, {
    board: createBoard({ size: 9 }),
    theme: 'bw-medium',
  });

  assert.equal(renderer.canvas, canvas);
  renderer.destroy();
  assert.deepEqual(parent.children, [canvas]);
});
