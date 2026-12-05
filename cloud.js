import cfg from './config.js';
const enabled = Boolean(cfg.url && cfg.anonKey);
let sb = null, user = null, profile = null, notice = '';
const diag = { ready: false, importError: '', lastError: '' };
const listeners = [];
const fire = () => listeners.forEach((f) => { try { f(); } catch {} });
async function setUser(u) {
  user = u || null; profile = null;
  if (user) {
    const { data, error } = await sb.from('profiles').select('display_name, approved').eq('id', user.id).maybeSingle();
    profile = data;
    // Only approved accounts may stay signed in
    if (!error && !(data && data.approved)) { notice = 'Your account is waiting for approval by the site owner.'; user = null; profile = null; await sb.auth.signOut(); }
  }
  fire();
}
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that image.'))), 'image/jpeg', 0.82));
}
const friendly = (m = '') => /row-level security/i.test(m) ? 'Not allowed. Your account must be approved by the site owner.'
  : /permission denied/i.test(m) ? 'The database is missing permissions. Run setup.sql again.'
  : /jwt|expired/i.test(m) ? 'Your login expired. Please sign in again.'
  : /check constraint/i.test(m) ? 'That spot or text is not allowed.' : m;
const must = ({ data, error }) => { if (error) { diag.lastError = error.message; throw new Error(friendly(error.message)); } return data; };
export const cloud = {
  enabled,
  get user() { return user; },
  get profile() { return profile; },
  get diag() { return diag; },
  get notice() { const n = notice; notice = ''; return n; },
  onChange(f) { listeners.push(f); },
  async init() {
    if (!enabled) return;
    try {
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.3/+esm');
      sb = createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'fieldmark-auth', storage: window.localStorage } });
      try { navigator.storage?.persist?.(); } catch {}
      const { data } = await sb.auth.getSession();
      diag.ready = true;
      await setUser(data.session?.user);
      sb.auth.onAuthStateChange((_e, s) => { if ((s?.user?.id || null) !== (user?.id || null)) setTimeout(() => setUser(s?.user), 0); });
    } catch (e) { sb = null; diag.importError = String((e && e.message) || e); }
  },
  async signIn(email, password) { must(await sb.auth.signInWithPassword({ email, password })); },
  async signUp(email, password) { must(await sb.auth.signUp({ email, password })); },
  async signOut() { await sb.auth.signOut(); },
  async setName(name) { must(await sb.from('profiles').update({ display_name: name }).eq('id', user.id)); profile = { ...profile, display_name: name }; fire(); },
  async pins() {
    const rows = must(await sb.from('pins').select('*').order('created_at'));
    const likes = must(await sb.from('likes').select('pin_id, user_id'));
    const names = new Map(must(await sb.from('profiles').select('id, display_name')).map((p) => [p.id, p.display_name]));
    return rows.map((r) => {
      const l = likes.filter((x) => x.pin_id === r.id);
      return {
        id: r.id, user_id: r.user_id, name: r.name, description: r.description, lat: r.lat, lng: r.lng, place: r.place, image_path: r.image_path,
        image_url: r.image_path ? sb.storage.from('pin-images').getPublicUrl(r.image_path).data.publicUrl : '',
        author: names.get(r.user_id) || '', likes: l.length, liked: l.some((x) => x.user_id === user?.id),
      };
    });
  },
  async savePin(p, file) {
    let image_path = p.image_path || null;
    if (file) {
      const path = `${user.id}/${crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2)}.jpg`;
      must(await sb.storage.from('pin-images').upload(path, await shrink(file), { contentType: 'image/jpeg' }));
      image_path = path;
    }
    const row = { name: p.name, description: p.description, lat: p.lat, lng: p.lng, place: p.place || '', image_path };
    if (p.id) must(await sb.from('pins').update(row).eq('id', p.id)); else must(await sb.from('pins').insert(row));
  },
  async deletePin(id) { must(await sb.from('pins').delete().eq('id', id)); },
  async toggleLike(pinId, liked) {
    if (liked) must(await sb.from('likes').delete().eq('pin_id', pinId).eq('user_id', user.id));
    else must(await sb.from('likes').insert({ pin_id: pinId }));
    return !liked;
  },
  async comments(pinId) {
    const rows = must(await sb.from('comments').select('user_id, body, created_at').eq('pin_id', pinId).order('created_at'));
    const names = new Map(must(await sb.from('profiles').select('id, display_name')).map((p) => [p.id, p.display_name]));
    return rows.map((r) => ({ body: r.body, author: names.get(r.user_id) || '' }));
  },
  async addComment(pinId, body) { must(await sb.from('comments').insert({ pin_id: pinId, body })); },
};
