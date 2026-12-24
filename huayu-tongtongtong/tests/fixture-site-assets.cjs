// Serve real application assets in network-isolated browser fixtures, not HTML or RPC JSON.
const fs = require('node:fs');
const path = require('node:path');
const types = new Map([
  ['/site-ui-language.js', 'application/javascript'],
  ['/course-home.js', 'application/javascript'],
  ['/course-home.css', 'text/css'],
  ['/assets/listening-cue.mp3', 'audio/mpeg']
]);
exports.serveSiteAssets = async (route, appUrl) => {
  const request = route.request();
  const url = new URL(request.url());
  if (request.method() !== 'GET' || url.origin !== new URL(appUrl).origin || !types.has(url.pathname)) return false;
  const body = fs.readFileSync(path.join(__dirname, '..', url.pathname.slice(1)));
  await route.fulfill({status: 200, body, contentType: types.get(url.pathname)});
  return true;
};
