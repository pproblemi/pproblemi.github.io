import './i18n.js?v=5';
import {
  captureSatellite, coordinates, distance, emailText, latitudeLimit, makeEmailDraft, nearLongitude,
  radiusMeters, ringPoints, satelliteCredits, streetCredits, tiles, tileUrl, validRecipient, wrapLongitude,
} from './cartography.js?v=5';
import { cloud } from './cloud.js?v=9';

const $ = (id) => document.getElementById(id);
const icon = (n) => `<svg aria-hidden="true"><use href="/icons.svg#${n}"/></svg>`;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const samples = [];
const TOWN = { lat: 42.0031, lng: 22.1786 }; // Probištip, North Macedonia
const B = { s: 41.983, w: 22.148, n: 42.023, e: 22.209 }; // the only area of the map
const inTown = (p) => p.lat >= B.s && p.lat <= B.n && p.lng >= B.w && p.lng <= B.e;
const PLACE = window.__lang === 'en' ? 'Probištip, North Macedonia' : 'Пробиштип, Северна Македонија';
const state = { center: TOWN, live: true, me: null, resident: store.get('fm_res', false), pins: cloud.enabled ? [] : store.get('fm_pins', []), markers: new Map(), placing: false, editing: null, share: null, place: PLACE };
let accCircle, meMarker, map, pinLayer, radiusLayer, satelliteLayer, streetLayer, toastTimer, noteTimer, activeStyle = 'satellite';

function textError(id, m = '') { const t = $(id); t.textContent = m; t.hidden = !m; }
function toast(m) { clearTimeout(toastTimer); textError('toast', m); toastTimer = setTimeout(() => textError('toast'), 5800); }
function mapNote(m, temp = false) { clearTimeout(noteTimer); textError('map-note', m); if (temp) noteTimer = setTimeout(() => textError('map-note'), 3900); }
const savePins = () => { if (!cloud.enabled) store.set('fm_pins', state.pins); };
const demoPins = () => !state.live && !state.pins.length;
const listedPins = () => (demoPins() ? samples : state.pins).map((p, i) => ({ ...p, number: i + 1, distance: distance(state.center, p) }));
const numbered = (n) => String(n).padStart(2, '0');
const toLeaflet = (p) => [p.lat, p.lng];
const pinPoint = (p) => [p.lat, nearLongitude(p.lng, state.center.lng)];

// Town, neighbourhood and street names (OpenStreetMap)
async function lookup(lat, lng) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=${window.__lang || 'mk'},en&lat=${lat}&lon=${lng}`);
    const a = (await r.json()).address || {};
    const area = a.neighbourhood || a.quarter || a.suburb || a.city_district || a.hamlet || '';
    const town = a.city || a.town || a.village || a.municipality || a.county || '';
    return { short: [a.road, area, town, a.country].filter(Boolean).join(', '), area: [area, town, a.country].filter(Boolean).join(', ') };
  } catch { return { short: '', area: '' }; }
}

function fitRadius() {
  if (!map) return;
  map.fitBounds([[B.s, B.w], [B.n, B.e]], { padding: [8, 8], animate: false });
}
function drawRadius() {}

const boxes = new Map();
function canInteract() {
  if (!cloud.user || !cloud.profile?.approved) { toast('Sign in with an approved resident account first.'); return false; }
  return true;
}
async function refresh() {
  if (!cloud.enabled) return;
  try { state.pins = await cloud.pins(); renderPins(); } catch (e) { toast('Could not load shared pins: ' + e.message); } finally { renderDiag(); }
}
async function loadComments(pin) {
  const box = boxes.get(pin.id); if (!box) return;
  try {
    const rows = await cloud.comments(pin.id); box.replaceChildren();
    if (!rows.length) { const n = document.createElement('small'); n.textContent = 'No comments yet.'; box.append(n); }
    for (const r of rows) { const d = document.createElement('div'); d.className = 'comment'; const b = document.createElement('b'); b.textContent = `${r.author}: `; d.append(b, document.createTextNode(r.body)); box.append(d); }
  } catch {}
}
function socialBlock(pin) {
  const wrap = document.createElement('div');
  const canAct = Boolean(cloud.user && cloud.profile?.approved);
  const like = document.createElement(canAct ? 'button' : 'span'); if (canAct) like.type = 'button'; like.className = canAct ? 'edit-popup like-btn' : 'like-static';
  const paint = () => { like.textContent = `${pin.liked ? '♥' : '♡'} ${pin.likes || 0}`; }; paint();
  if (canAct) like.addEventListener('click', async () => {
    if (!canInteract()) return;
    try { const on = await cloud.toggleLike(pin.id, !!pin.liked); pin.liked = on; pin.likes = (pin.likes || 0) + (on ? 1 : -1); paint(); } catch (e) { toast(e.message); }
  });
  wrap.append(like);
  const list = document.createElement('div'); list.className = 'comments'; wrap.append(list); boxes.set(pin.id, list);
  if (cloud.user && cloud.profile?.approved) {
    const f = document.createElement('div'); f.className = 'pop-row';
    const i = document.createElement('input'); i.maxLength = 500; i.placeholder = 'Add a comment…';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'edit-popup'; b.textContent = 'Send';
    b.addEventListener('click', async () => { const t = i.value.trim(); if (!t) return; b.disabled = true; try { await cloud.addComment(pin.id, t); i.value = ''; await loadComments(pin); } catch (e) { toast(e.message); } b.disabled = false; });
    f.append(i, b); wrap.append(f);
  } else { const n = document.createElement('small'); n.textContent = 'Sign in with an approved resident account to like and comment.'; wrap.append(n); }
  return wrap;
}
function pinPopup(pin) {
  const c = document.createElement('div');
  const t = document.createElement('strong'); t.textContent = `${numbered(pin.number)} · ${pin.name}`; c.append(t);
  if (pin.image_url) { const im = document.createElement('img'); im.className = 'pop-img'; im.src = pin.image_url; im.alt = pin.name; c.append(im); }
  if (pin.description) { const d = document.createElement('p'); d.textContent = pin.description; c.append(d); }
  const s = document.createElement('small'); s.textContent = pin.demo ? 'Sample pin' : (pin.place ? pin.place + ' · ' : '') + coordinates(pin); c.append(s);
  if (pin.author) { const a = document.createElement('small'); a.textContent = pin.author; c.append(a); }
  if (cloud.enabled && !pin.demo) c.append(socialBlock(pin));
  if (!pin.demo && (!cloud.enabled || pin.user_id === cloud.user?.id)) {
    const e = document.createElement('button'); e.type = 'button'; e.className = 'edit-popup'; e.textContent = 'Edit pin';
    e.addEventListener('click', () => openPinEditor(pin, true)); c.append(e);
  }
  L.DomEvent.disableClickPropagation(c);
  return c;
}
function showPin(pin) {
  const m = state.markers.get(pin.id); if (!m) return;
  cancelPlacing();
  if (!map.getBounds().pad(-0.1).contains(m.getLatLng())) map.panTo(m.getLatLng(), { animate: false });
  m.openPopup();
  if (matchMedia('(max-width: 760px)').matches) $('map-frame').scrollIntoView({ block: 'center' });
}
function renderPins() {
  const list = listedPins();
  $('pin-count').textContent = numbered(list.length);
  $('pin-list').replaceChildren(); state.markers.clear(); pinLayer?.clearLayers();
  if (!list.length) {
    const e = document.createElement('div'); e.className = 'empty-pins';
    e.innerHTML = `${icon('pin')}<strong>No pins yet</strong>Mark a spot in Probištip.`; $('pin-list').append(e);
  }
  for (const pin of list) {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'pin-row';
    row.innerHTML = '<span class="pin-number"></span><span class="pin-body"><strong></strong><small></small></span><span class="pin-distance"></span>';
    row.querySelector('.pin-number').textContent = numbered(pin.number);
    row.querySelector('strong').textContent = pin.name;
    row.querySelector('small').textContent = [pin.description, pin.place].filter(Boolean).join(' · ') || coordinates(pin);
    row.querySelector('.pin-distance').textContent = pin.distance <= radiusMeters ? `${(pin.distance / 1000).toFixed(1)} km` : 'OUTSIDE';
    row.addEventListener('click', () => map ? showPin(pin) : !pin.demo && openPinEditor(pin, true));
    $('pin-list').append(row);
    if (map) {
      const mk = L.marker(pinPoint(pin), { title: pin.name, alt: pin.name, icon: L.divIcon({ className: `map-pin${pin.distance > radiusMeters ? ' outside' : ''}`, html: `<span><b>${pin.number}</b></span>`, iconSize: [31, 33], iconAnchor: [15, 31], popupAnchor: [0, -23] }) });
      mk.on('click', () => { if (state.placing) placeAt(pin); else mk.openPopup(); });
      mk.bindPopup(pinPopup(pin), { maxWidth: 280 }); if (cloud.enabled) mk.on('popupopen', () => loadComments(pin)); mk.addTo(pinLayer); state.markers.set(pin.id, mk);
    }
  }
  const cap = $('pin-caption'); cap.replaceChildren(); cap.insertAdjacentHTML('afterbegin', icon('info'));
  cap.append(document.createTextNode(demoPins() ? 'Sample pins shown until you add your own.' : list.some((p) => p.distance > radiusMeters) ? 'Pins outside the ring are saved but left out of snapshots.' : (cloud.enabled ? 'Pins are visible to everyone who opens the site.' : 'Pins are private to this browser.')));
}

function setStyle(style) {
  if (!map || style === activeStyle) return;
  activeStyle = style;
  if (style === 'satellite') { map.removeLayer(streetLayer); satelliteLayer.addTo(map); } else { map.removeLayer(satelliteLayer); streetLayer.addTo(map); }
  $('satellite-layer').setAttribute('aria-pressed', String(style === 'satellite'));
  $('street-layer').setAttribute('aria-pressed', String(style === 'street'));
  $('map-heading').textContent = style === 'satellite' ? 'Satellite map' : 'Street map';
}
function createMap() {
  if (!window.L) { mapNote('The map library could not load. Check your connection and refresh.'); return; }
  map = L.map('map', { zoomControl: false, scrollWheelZoom: 'center', zoomSnap: 0.25, minZoom: 2, maxZoom: 19 });
  map.attributionControl.setPrefix(false);
  map.createPane('reference'); map.getPane('reference').style.zIndex = '340'; map.getPane('reference').style.pointerEvents = 'none';
  const layer = (n, o = {}) => L.tileLayer(tileUrl(n), { maxZoom: 19, crossOrigin: true, ...o });
  const imagery = layer(tiles.imagery, { attribution: satelliteCredits, maxNativeZoom: 18 });
  streetLayer = layer(tiles.streets, { attribution: streetCredits });
  satelliteLayer = L.layerGroup([imagery, layer(tiles.roads, { pane: 'reference', zIndex: 1 }), layer(tiles.labels, { pane: 'reference', zIndex: 2 })]).addTo(map);
  for (const b of [imagery, streetLayer]) b.on('tileerror', () => { if (!state.placing) mapNote('Some map tiles could not load. Check your connection.', true); });
  radiusLayer = L.layerGroup().addTo(map); pinLayer = L.layerGroup().addTo(map);
  drawRadius(); fitRadius();
  const lim = L.latLngBounds([[B.s, B.w], [B.n, B.e]]).pad(0.02);
  const lock = () => { map.setMaxBounds(lim); const z = map.getBoundsZoom(lim, true); map.setMinZoom(Number.isFinite(z) ? Math.min(17, Math.max(10, z)) : 13); };
  map.options.maxBoundsViscosity = 1; lock();
  map.on('moveend', () => { if (!lim.contains(map.getCenter())) map.panInsideBounds(lim, { animate: false }); });
  map.on('click', (e) => { if (state.placing) placeAt(e.latlng); });
  new ResizeObserver(() => { map.invalidateSize({ pan: false }); lock(); }).observe($('map-frame'));
}

function setGate(ok) {
  state.resident = ok; store.set('fm_res', ok);
  const open = cloud.enabled || ok;
  const n = $('lock-note'); if (n) n.hidden = open;
  for (const id of ['add-pin', 'prepare-email', 'find-q']) { const e = $(id); if (e) e.disabled = !open; }
  const g = document.querySelector('#find-form button'); if (g) g.disabled = !open;
}
// The user's own position: unlocks pins and sharing only when it is inside the 10 km area around Probištip
function setCenter(c, label, accuracy = '') {
  accCircle?.remove(); accCircle = null; meMarker?.remove(); meMarker = null; cancelPlacing();
  const inside = inTown(c);
  $('signal').classList.add('active'); $('signal-text').textContent = 'Location on';
  $('map-state').classList.toggle('active', inside); $('map-state-text').textContent = inside ? 'RESIDENT VERIFIED' : 'OUTSIDE PROBIŠTIP';
  $('coordinates').textContent = coordinates(c); $('accuracy').textContent = accuracy;
  setGate(inside);
  if (inside && map) meMarker = L.circleMarker(toLeaflet(c), { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7df6', fillOpacity: 1, interactive: false }).addTo(map);
  renderPins();
  if (!inside && !cloud.enabled) toast('You appear to be outside Probištip. This map is only for residents of the town.');
}

function locate() {
  if (!navigator.geolocation) { toast('Location is not available here. Open the app in a browser over HTTPS.'); return; }
  const b = $('locate'); b.disabled = true; b.querySelector('span').textContent = 'Locating…';
  $('signal').classList.add('loading'); $('signal-text').textContent = 'Finding location';
  const finish = () => { b.disabled = false; b.querySelector('span').textContent = state.live ? 'Update location' : 'Locate me'; $('signal').classList.remove('loading'); $('signal-text').textContent = state.live ? 'Location on' : 'Location off'; };
  let best = null, first = null, id = null, timer = null;
  const stop = () => { if (id !== null) navigator.geolocation.clearWatch(id); id = null; clearTimeout(timer); };
  const fmt = (a) => (a >= 1000 ? `${(a / 1000).toFixed(1)} km` : `${Math.max(1, Math.round(a))} m`);
  const show = (pos, last) => {
    const { latitude, longitude, accuracy } = pos.coords;
    if (Math.abs(latitude) + 0.09 > latitudeLimit) { toast('This satellite map does not cover the full 10 km at your latitude.'); return; }
    const c = { lat: latitude, lng: wrapLongitude(longitude) };
    setCenter(c, 'GPS FIX', `ACCURACY ±${fmt(accuracy)}`);
    if (state.resident) map?.setView(toLeaflet(c), 17, { animate: false });
    if (map && state.resident) accCircle = L.circle(toLeaflet(c), { radius: accuracy, color: '#5aa9ff', weight: 1, fillColor: '#5aa9ff', fillOpacity: 0.16, interactive: false }).addTo(map);
    if (last && state.resident) toast(accuracy > 30 ? `Low GPS accuracy (±${fmt(accuracy)}). Step outside or wait a few seconds for a better fix.` : `Map centered on your location. Estimated accuracy: ±${fmt(accuracy)}.`);
  };
  const end = () => { stop(); finish(); if (best && best !== first) show(best, true); else if (best) show(best, true); };
  timer = setTimeout(end, 25000);
  id = navigator.geolocation.watchPosition((pos) => {
    if (!best || pos.coords.accuracy < best.coords.accuracy) best = pos;
    if (!first) { first = pos; finish(); if (pos.coords.accuracy > 8) { show(pos, false); toast('Refining your location…'); } }
    if (pos.coords.accuracy <= 8) end();
  }, (err) => {
    if (first) return;
    stop(); finish();
    toast(err.code === 1 ? 'Location is blocked. Allow it for this site in your browser and phone settings, then tap Locate me. You can also search a town below.'
      : err.code === 3 ? 'Location timed out. Try again with better reception.' : 'Your device could not determine its location. Check that location services are on.');
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}

function cancelPlacing() {
  if (!state.placing) return;
  state.placing = false; $('map').classList.remove('map-placing'); $('pin-mode').hidden = true; $('add-pin').setAttribute('aria-pressed', 'false'); mapNote('');
}
function placeAt(pt) {
  if (!inTown(pt)) { mapNote('Choose a spot inside Probištip.'); return; }
  map.closePopup(); cancelPlacing(); openPinEditor({ lat: pt.lat, lng: wrapLongitude(pt.lng) });
}
function openPinEditor(pin, existing = false) {
  state.editing = { ...pin, existing };
  $('pin-dialog-title').textContent = existing ? 'Edit pin' : 'Add a pin';
  $('pin-coordinates').textContent = (pin.place ? pin.place + ' · ' : '') + coordinates(pin);
  $('pin-name').value = pin.name || ''; $('pin-description').value = pin.description || '';
  $('delete-pin').hidden = !existing; $('delete-pin').dataset.armed = ''; $('delete-pin').textContent = 'Delete pin';
  if (!$('pin-photo')) { const w = document.createElement('div'); w.id = 'photo-wrap'; w.innerHTML = '<label class="field-label" for="pin-photo">PHOTO <small>OPTIONAL</small></label><input id="pin-photo" type="file" accept="image/*">'; $('pin-description').after(w); }
  $('pin-photo').value = ''; $('photo-wrap').hidden = !cloud.enabled;
  textError('pin-error'); $('pin-dialog').showModal(); $('pin-name').focus();
}
function download(file) {
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const snapshotDetails = () => ({ center: { ...state.center }, pins: listedPins().filter((p) => p.distance <= radiusMeters), demo: !state.live });
function busy(b, on, label) { b.disabled = on; b.querySelector('span').textContent = label; }

function events() {
  // Search box for a town or address (works even if GPS is blocked)
  const find = document.createElement('section'); find.className = 'share-card'; find.style.order = '0';
  find.innerHTML = '<label class="field-label" for="find-q">FIND A TOWN OR ADDRESS</label><form id="find-form" style="display:flex;gap:8px"><input id="find-q" maxlength="120" required placeholder="Town, street or place"><button class="button button-dark" type="submit"><span>Go</span></button></form><p class="form-error" id="find-error" hidden></p>';
  document.querySelector('.pin-panel').before(find);
  const lock = document.createElement('section'); lock.className = 'share-card'; lock.id = 'lock-note'; lock.style.order = '0';
  lock.innerHTML = '<p class="form-error" style="margin:0">This map is only for residents of Probištip. Allow location while you are in town to unlock pins and sharing.</p>';
  find.before(lock);
  const acc = document.createElement('section'); acc.className = 'share-card'; acc.id = 'account'; acc.style.order = '0'; acc.hidden = true; lock.before(acc);
  $('find-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const q = $('find-q').value.trim(); if (!q) return;
    textError('find-error'); busy($('find-form').querySelector('button'), true, '…');
    try {
      const r = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=${window.__lang || 'mk'},en&countrycodes=mk&viewbox=${B.w},${B.n},${B.e},${B.s}&bounded=1&q=${encodeURIComponent(q)}`)).json();
      if (!r.length) throw new Error(`Nothing found for "${q}".`);
      const p = { lat: parseFloat(r[0].lat), lng: parseFloat(r[0].lon) };
      if (!inTown(p)) throw new Error('That place is outside Probištip.');
      map.setView(toLeaflet(p), 17);
    } catch (err) { textError('find-error', err.message || 'Search failed. Check your connection.'); }
    finally { busy($('find-form').querySelector('button'), false, 'Go'); }
  });

  $('locate').addEventListener('click', locate);
  $('satellite-layer').addEventListener('click', () => setStyle('satellite'));
  $('street-layer').addEventListener('click', () => setStyle('street'));
  $('zoom-in').addEventListener('click', () => map?.zoomIn()); $('zoom-out').addEventListener('click', () => map?.zoomOut());
  $('recenter').addEventListener('click', fitRadius); $('cancel-pin').addEventListener('click', cancelPlacing);
  $('add-pin').setAttribute('aria-pressed', 'false');
  $('add-pin').addEventListener('click', () => {
    if (!map) { toast('The map needs to load before you can place a pin.'); return; }
    if (!cloud.enabled && !state.resident) { toast('This map is only for residents of Probištip. Allow location while you are in town to unlock pins and sharing.'); return; }
    if (state.placing) { cancelPlacing(); return; }
    if (cloud.enabled && !canInteract()) return;
    map.closePopup(); fitRadius(); state.placing = true;
    $('add-pin').setAttribute('aria-pressed', 'true'); $('pin-mode').hidden = false; $('map').classList.add('map-placing'); mapNote('Tap the map to drop a pin.');
    if (matchMedia('(max-width: 760px)').matches) $('map-frame').scrollIntoView({ block: 'center' });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cancelPlacing(); });
  for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => $(b.dataset.close).close());

  $('pin-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const ed = state.editing; if (!ed) return;
    const name = $('pin-name').value.trim(); if (!name) { textError('pin-error', 'Give your pin a name.'); return; }
    const description = $('pin-description').value.trim();
    if (cloud.enabled) {
      if (!canInteract()) return;
      busy($('save-pin'), true, 'Saving…');
      try {
        const place = ed.place || (await lookup(ed.lat, ed.lng)).short;
        await cloud.savePin({ id: ed.existing ? ed.id : undefined, name, description, lat: ed.lat, lng: ed.lng, place, image_path: ed.image_path }, $('pin-photo')?.files?.[0]);
        await refresh(); $('pin-dialog').close(); toast(ed.existing ? 'Pin updated.' : 'Pin saved to your map.');
      } catch (err) { textError('pin-error', err.message); } finally { busy($('save-pin'), false, 'Save pin'); }
      return;
    }
    let pin;
    if (ed.existing) { pin = state.pins.find((p) => p.id === ed.id); Object.assign(pin, { name, description }); }
    else { pin = { id: crypto.randomUUID?.() || String(Date.now()), name, description, lat: ed.lat, lng: ed.lng, place: '' }; state.pins.push(pin); }
    savePins(); renderPins(); $('pin-dialog').close(); toast(ed.existing ? 'Pin updated.' : 'Pin saved to your map.');
    if (!pin.place) lookup(pin.lat, pin.lng).then((p) => { pin.place = p.short; savePins(); renderPins(); });
  });
  $('delete-pin').addEventListener('click', async () => {
    const b = $('delete-pin'); if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Confirm delete'; return; }
    b.dataset.armed = '';
    const id = state.editing.id;
    if (cloud.enabled) { try { await cloud.deletePin(id); await refresh(); } catch (err) { textError('pin-error', err.message); return; } }
    else { state.pins = state.pins.filter((p) => p.id !== id); savePins(); renderPins(); }
    $('pin-dialog').close(); toast('Pin deleted.');
  });

  $('download-map').addEventListener('click', async () => {
    const { center, pins, demo } = snapshotDetails(); $('download-map').disabled = true; toast('Capturing the satellite image of the town…');
    try { download(await captureSatellite(center, pins, demo)); toast('Satellite snapshot downloaded.'); } catch (e) { toast(e.message); } finally { $('download-map').disabled = false; }
  });
  $('share-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const to = $('recipient').value.trim();
    if (!validRecipient(to)) { textError('share-error', 'Enter a valid recipient email.'); return; }
    const { center, pins, demo } = snapshotDetails(); textError('share-error'); busy($('prepare-email'), true, 'Capturing map…');
    try {
      const image = await captureSatellite(center, pins, demo), text = emailText(center, pins, demo, state.place), subject = 'Fieldmark — Probištip satellite snapshot';
      const draft = await makeEmailDraft(to, text, image), imageUrl = URL.createObjectURL(image);
      state.share = { recipient: to, image, imageUrl, text, subject, draft };
      $('email-to').textContent = to; $('email-preview').src = imageUrl;
      const canShare = Boolean(navigator.canShare?.({ files: [image] }));
      $('share-image').hidden = !canShare;
      $('email-draft').classList.toggle('button-dark', !canShare); $('email-draft').classList.toggle('button-outline', canShare);
      $('email-help').textContent = canShare ? 'Copy the recipient, then choose your mail app from the share menu. Paste the address and send.' : 'Open the addressed draft in a compatible email app, or save the PNG and attach it to a new email.';
      const body = text.length > 1200 ? `${text.slice(0, 1120)}\n\nDownload the addressed draft for the full pin list.` : text;
      $('open-mail').href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + '\n\nPlease attach the saved Fieldmark PNG before sending.')}`;
      textError('email-error'); $('email-dialog').showModal();
    } catch (err) { textError('share-error', err.message); } finally { busy($('prepare-email'), false, 'Prepare email'); }
  });
  $('copy-recipient').addEventListener('click', async () => {
    if (!state.share) return;
    try { await navigator.clipboard.writeText(state.share.recipient); $('email-help').textContent = 'Recipient copied. Paste it in the To field in your email app.'; }
    catch { textError('email-error', 'Clipboard unavailable. Select and copy the address above.'); }
  });
  $('share-image').addEventListener('click', async () => {
    if (!state.share) return;
    try { await navigator.share({ files: [state.share.image], title: state.share.subject, text: state.share.text }); }
    catch (e) { if (e.name !== 'AbortError') textError('email-error', 'Sharing is unavailable. Save the PNG or download the addressed draft instead.'); }
  });
  $('email-draft').addEventListener('click', () => { if (state.share) download(state.share.draft); });
  $('download-image').addEventListener('click', () => { if (state.share) download(state.share.image); });
  $('email-dialog').addEventListener('close', () => { $('email-preview').removeAttribute('src'); if (state.share) URL.revokeObjectURL(state.share.imageUrl); state.share = null; });
}

createMap(); renderPins(); events();
// Start instantly from the last known spot, then get a fresh GPS fix every time the app opens or returns
$('map-area').textContent = PLACE; $('map-state-text').textContent = 'PROBIŠTIP';
$('coordinates').textContent = coordinates(TOWN); $('accuracy').textContent = 'LOCATION NOT VERIFIED';
setGate(state.resident);
function renderDiag() {
  const e = $('diag'); if (!e) return; const d = cloud.diag;
  e.textContent = [`Server: ${d.ready ? 'connected' : 'NOT connected'}${d.importError ? ' (' + d.importError + ')' : ''}`, `Account: ${cloud.user?.email || 'signed out'}`, `Approved: ${cloud.profile?.approved ? 'yes' : 'no'}`, `Pins visible: ${state.pins.length}`, `Last error: ${d.lastError || 'none'}`].join('\n');
}
function renderAccount() {
  const box = $('account'); if (!box) return; box.hidden = !cloud.enabled; if (!cloud.enabled) return;
  const u = cloud.user, p = cloud.profile;
  const row = 'display:flex;gap:8px;margin-top:9px';
  if (!u) {
    box.innerHTML = `<p class="pin-caption" style="margin:0 0 10px">You can browse pins without an account. Sign in to add pins, like and comment.</p><label class="field-label" for="acc-email">EMAIL</label><input id="acc-email" type="email" autocomplete="email" maxlength="254"><label class="field-label" for="acc-pass" style="margin-top:8px">PASSWORD</label><input id="acc-pass" type="password" autocomplete="current-password" minlength="6" maxlength="72"><div style="${row}"><button class="button button-dark" id="acc-in" type="button"><span>Sign in</span></button><button class="button button-outline" id="acc-up" type="button"><span>Create account</span></button></div><p class="form-error" id="acc-err" hidden></p>`;
    { const n = cloud.notice; if (n) textError('acc-err', n); }
    const go = (fn, ok) => async () => { textError('acc-err'); try { await fn($('acc-email').value.trim(), $('acc-pass').value); if (ok) toast(ok); } catch (e) { textError('acc-err', e.message); } };
    $('acc-in').addEventListener('click', go((a, b) => cloud.signIn(a, b)));
    $('acc-up').addEventListener('click', go((a, b) => cloud.signUp(a, b), 'Account created. The site owner must approve it before you can post.'));
  } else {
    box.innerHTML = `<p class="field-label" style="margin:0 0 6px">Signed in as</p><strong id="acc-name"></strong><p class="pin-caption" id="acc-note"></p><div style="${row}"><input id="acc-newname" maxlength="30" placeholder="Display name"><button class="button button-dark" id="acc-save" type="button"><span>Save</span></button></div><button class="button button-outline" id="acc-out" type="button" style="margin-top:9px"><span>Sign out</span></button>`;
    $('acc-name').textContent = p?.display_name || ''; $('acc-note').textContent = p?.approved ? '' : 'Your account is waiting for approval by the site owner.';
    $('acc-save').addEventListener('click', async () => { const n = $('acc-newname').value.trim(); if (n) try { await cloud.setName(n); } catch (e) { toast(e.message); } });
    $('acc-out').addEventListener('click', () => cloud.signOut());
  }
  box.insertAdjacentHTML('beforeend', '<pre id="diag" style="margin:10px 0 0;font:10px/1.4 monospace;white-space:pre-wrap;color:var(--muted)"></pre>'); renderDiag();
}
cloud.onChange(() => { renderAccount(); refresh(); }); renderAccount(); cloud.init().then(refresh);
setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 60000);
const autoLocate = () => navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state !== 'denied' && !$('locate').disabled) locate(); }).catch(() => {});
autoLocate();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') autoLocate(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
