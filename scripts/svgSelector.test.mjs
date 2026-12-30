import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

// Resolve exactly the selector and DOM adapter installed for react-native-svg.
// Updating domutils alone can leave an older selector calling a missing isTag.
test('SVG selectors support nested shapes and the installed default adapter', () => {
  const root = createRequire(import.meta.url);
  const svg = createRequire(root.resolve('react-native-svg'));
  const selector = createRequire(svg.resolve('css-select'));
  const { Element } = selector('domhandler');
  const { default: select, selectOne } = svg('css-select');
  const dot = new Element('circle', { class: 'note' });
  const ring = new Element('path', { id: 'ring' });
  const group = new Element('g', {}, [ring, dot]);
  ring.parent = group;
  dot.parent = group;
  assert.deepEqual(select('circle.note', [group]), [dot]);
  assert.equal(selectOne('g > path#ring', [group]), ring);
  assert.equal(selectOne('rect', [group]), null);
});
