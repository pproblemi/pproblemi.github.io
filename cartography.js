const T = (s) => (globalThis.__tr ? globalThis.__tr(s) : s);
export const radiusMeters = 10000, latitudeLimit = 85;
export const satelliteCredits = 'Imagery © Esri, Maxar, Earthstar Geographics';
export const streetCredits = '© Esri, HERE, Garmin, OpenStreetMap contributors';
const base = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const urls = {
  imagery: base + 'World_Imagery/MapServer/tile/{z}/{y}/{x}',
  roads: base + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
  labels: base + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
  streets: base + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}',
};
export const tiles = { imagery: 'imagery', roads: 'roads', labels: 'labels', streets: 'streets' };
export const tileUrl = (n) => urls[n];
const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
export const wrapLongitude = (l) => ((((l + 180) % 360) + 360) % 360) - 180;
export const nearLongitude = (l, ref) => l + 360 * Math.round((ref - l) / 360);
export function distance(a, b) {
  const dLa = rad(b.lat - a.lat), dLo = rad(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
export function ringPoints(c, n = 72) {
  const d = radiusMeters / 6371000, la = rad(c.lat), lo = rad(c.lng), out = [];
  for (let i = 0; i < n; i++) {
    const b = rad(i * 360 / n);
    const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
    const lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    out.push({ lat: deg(la2), lng: deg(lo2) });
  }
  return out;
}
export const coordinates = (p) => `${Math.abs(p.lat).toFixed(4)}° ${p.lat >= 0 ? 'N' : 'S'}   ${Math.abs(p.lng).toFixed(4)}° ${p.lng >= 0 ? 'E' : 'W'}`;
export const validRecipient = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
export function emailText(center, pins, demo, place = '') {
  const g = (p) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
  let t = `${T('Fieldmark - 10 km satellite snapshot')}${demo ? ' (demo area)' : ''}\n${place ? place + '\n' : ''}${T('Center:')} ${center.lat.toFixed(5)}, ${center.lng.toFixed(5)}\n${g(center)}\n\n`;
  t += pins.length ? T('Pins:') + '\n\n' : T('No pins inside the radius.') + '\n';
  pins.forEach((p, i) => { t += `${i + 1}. ${p.name}${p.description ? ' - ' + p.description : ''}\n   ${p.place ? p.place + '\n   ' : ''}${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}\n   ${g(p)}\n\n`; });
  return t;
}
const b64 = async (blob) => {
  const u = new Uint8Array(await blob.arrayBuffer()); let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s).replace(/.{1,76}/g, '$&\r\n');
};
export async function makeEmailDraft(to, text, image) {
  const bd = 'fm' + Date.now();
  const utf = btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/.{1,76}/g, '$&\r\n');
  const eml = `To: ${to}\r\nSubject: Fieldmark - 10 km satellite snapshot\r\nX-Unsent: 1\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary="${bd}"\r\n\r\n--${bd}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${utf}\r\n--${bd}\r\nContent-Type: image/png; name="fieldmark-10km.png"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename="fieldmark-10km.png"\r\n\r\n${await b64(image)}\r\n--${bd}--\r\n`;
  return new File([eml], 'fieldmark-draft.eml', { type: 'message/rfc822' });
}
const load = (src) => new Promise((res) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
export async function captureSatellite(center, pins, demo) {
  const S = 1024, mpp0 = 156543.03 * Math.cos(rad(center.lat));
  const z = Math.max(5, Math.min(17, Math.floor(Math.log2(mpp0 / (radiusMeters / 440)))));
  const n = 2 ** z, mpp = mpp0 / n, rpx = radiusMeters / mpp;
  const wp = (la, lo) => [(lo + 180) / 360 * n * 256, (1 - Math.log(Math.tan(rad(la)) + 1 / Math.cos(rad(la))) / Math.PI) / 2 * n * 256];
  const [cx, cy] = wp(center.lat, center.lng), ox = cx - S / 2, oy = cy - S / 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  g.fillStyle = '#263934'; g.fillRect(0, 0, S, S);
  const jobs = [];
  for (const name of ['imagery', 'roads', 'labels']) {
    for (let tx = Math.floor(ox / 256); tx <= Math.floor((ox + S) / 256); tx++) for (let ty = Math.floor(oy / 256); ty <= Math.floor((oy + S) / 256); ty++) {
      if (ty < 0 || ty >= n) continue;
      jobs.push(load(urls[name].replace('{z}', z).replace('{x}', ((tx % n) + n) % n).replace('{y}', ty)).then((im) => ({ im, name, x: tx * 256 - ox, y: ty * 256 - oy })));
    }
  }
  const done = await Promise.all(jobs);
  if (!done.some((d) => d.im && d.name === 'imagery')) throw new Error(T('Could not load satellite tiles. Check your connection and try again.'));
  for (const name of ['imagery', 'roads', 'labels']) for (const d of done) if (d.im && d.name === name) g.drawImage(d.im, d.x, d.y, 256, 256);
  g.setLineDash([14, 10]); g.lineWidth = 4; g.strokeStyle = '#ffbc73'; g.beginPath(); g.arc(S / 2, S / 2, rpx, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#ef694f'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(S / 2, S / 2, 9, 0, 7); g.fill(); g.stroke();
  g.font = '600 18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  pins.forEach((p, i) => {
    const [px, py] = wp(p.lat, nearLongitude(p.lng, center.lng)); const x = px - ox, y = py - oy;
    g.fillStyle = '#ef694f'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#231b17'; g.fillText(String(i + 1), x, y + 1);
  });
  g.fillStyle = '#242c23e6'; g.fillRect(0, S - 34, S, 34); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '14px sans-serif';
  g.fillText(`${T('10 km radius')} · ${coordinates(center)}${demo ? ' · DEMO AREA' : ''} · ${satelliteCredits}`, 12, S - 17);
  const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
  return new File([blob], 'fieldmark-10km.png', { type: 'image/png' });
}
