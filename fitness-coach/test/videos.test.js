import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeVideoUrl } from '../server/videos.js';

test('Video-URLs werden geprüft und vereinheitlicht', () => {
  const W = 'https://www.youtube.com/watch?v=abcDEF12345';
  assert.equal(normalizeVideoUrl('https://www.youtube.com/watch?v=abcDEF12345&t=30s'), W);
  assert.equal(normalizeVideoUrl('https://youtu.be/abcDEF12345?si=x'), W);
  assert.equal(normalizeVideoUrl('https://m.youtube.com/shorts/abcDEF12345'), W);
  assert.equal(normalizeVideoUrl('https://www.youtube-nocookie.com/embed/abcDEF12345'), W);
  assert.equal(normalizeVideoUrl('https://vimeo.com/123456789'), 'https://vimeo.com/123456789');
  assert.equal(normalizeVideoUrl('https://player.vimeo.com/video/123456789'), 'https://vimeo.com/123456789');
  assert.equal(normalizeVideoUrl('https://cdn.example.ch/videos/squat.mp4'), 'https://cdn.example.ch/videos/squat.mp4');
  // abgelehnt
  for (const bad of ['http://youtu.be/abcDEF12345', 'javascript:alert(1)', 'https://evil.example/watch?v=abcDEF12345',
    'https://youtube.com/watch?v=short', 'https://example.com/x.mp4"onerror="x', 'https://example.com/page.html', '', null]) {
    assert.equal(normalizeVideoUrl(bad), null, String(bad));
  }
});
