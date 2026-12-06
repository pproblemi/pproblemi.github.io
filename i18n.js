// Language (Macedonian default, English switch) + light/dark theme. Loaded first by app.js.
const lang = localStorage.getItem('fm_lang') || 'mk';
window.__lang = lang;
const root = document.documentElement;
const theme = () => localStorage.getItem('fm_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const applyTheme = (t) => { root.dataset.theme = t; document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#14160f' : '#f5f5ef'); };
applyTheme(theme());
if (lang === 'mk') root.lang = 'mk';

const D = {
  'Fieldmark — Satellite pinboard': 'Fieldmark — Сателитска табла', 'SATELLITE PINBOARD': 'САТЕЛИТСКА ТАБЛА',
  'Location off': 'Локацијата е исклучена', 'Location on': 'Локацијата е вклучена', 'Locate me': 'Лоцирај ме', 'Locating…': 'Лоцирање…',
  'Update location': 'Ажурирај локација', 'Finding location': 'Барање локација', 'YOUR FIELD WORKSPACE': 'ТВОЈОТ ТЕРЕНСКИ ПРОСТОР',
  'Field map': 'Теренска мапа', 'Mark places that matter and share a snapshot of the': 'Означи места што ти значат и сподели слика од',
  '10 km': '10 км', 'around you.': 'околу тебе.', 'Map pins': 'Пинови на мапата', 'Add pin': 'Додај пин',
  'Tap the map inside the 10 km ring to place a pin.': 'Допри ја мапата во кругот од 10 км за да поставиш пин.', 'Cancel': 'Откажи',
  'Sample pins shown until you add your own.': 'Примерок-пиновите се прикажани додека не додадеш свои.',
  'Share this area': 'Сподели ја оваа област', 'Send a satellite snapshot with your pins.': 'Испрати сателитска слика со твоите пинови.',
  'RECIPIENT EMAIL': 'Е-ПОШТА НА ПРИМАТЕЛОТ', 'Prepare email': 'Подготви е-пошта', 'Capturing map…': 'Снимање на мапата…',
  'Satellite map': 'Сателитска мапа', 'Street map': 'Мапа на улици', 'San Francisco Bay Area, CA': 'Област на заливот Сан Франциско, САД',
  'DEMO AREA': 'ДЕМО ОБЛАСТ', 'Download satellite snapshot': 'Преземи сателитска слика', 'Satellite': 'Сателит', 'Streets': 'Улици',
  'Map style': 'Стил на мапата', 'Zoom in': 'Зумирај', 'Zoom out': 'Одзумирај', 'Fit the 10 km radius': 'Прикажи го кругот од 10 км',
  'Map oriented north': 'Мапата е ориентирана кон север', '10 km radius': 'Радиус од 10 км', 'Demo center': 'Демо центар',
  'You are here': 'Ти си овде', 'Map center': 'Центар на мапата', '10 KM': '10 КМ', 'SEARCH RADIUS': 'РАДИУС', 'PREVIEW LOCATION': 'ПРЕГЛЕД НА ЛОКАЦИЈА',
  '10 KM RADIUS': 'РАДИУС 10 КМ', 'FIELD NOTE': 'ТЕРЕНСКА БЕЛЕШКА', 'Add a pin': 'Додај пин', 'Edit pin': 'Уреди пин', 'PIN NAME': 'ИМЕ НА ПИНОТ',
  'e.g. Trail entrance': 'на пр. Влез на патеката', 'DESCRIPTION': 'ОПИС', 'OPTIONAL': 'НЕЗАДОЛЖИТЕЛНО',
  'Anything worth remembering about this spot?': 'Нешто вредно за паметење за ова место?', 'Delete pin': 'Избриши го пинот',
  'Confirm delete': 'Потврди бришење', 'Save pin': 'Зачувај пин', 'Close': 'Затвори', '10 KM SATELLITE SNAPSHOT': 'САТЕЛИТСКА СЛИКА ОД 10 КМ',
  'Your snapshot is ready': 'Сликата е подготвена', 'Nothing has been sent yet. Send the snapshot from your email app.': 'Ништо сè уште не е испратено. Испрати ја сликата од твојата апликација за е-пошта.',
  'TO': 'ДО', 'Copy recipient': 'Копирај го примателот', 'Satellite snapshot of the full 10 km radius with map pins': 'Сателитска слика на целиот радиус од 10 км со пинови',
  'Share image to Mail': 'Сподели слика во е-пошта', 'Download addressed draft': 'Преземи подготвена порака', 'Save PNG': 'Зачувај PNG', 'Open email': 'Отвори е-пошта',
  'GPS FIX': 'GPS ПОЗИЦИЈА', 'LAST KNOWN': 'ПОСЛЕДНА ПОЗНАТА', 'SEARCHED': 'ПРЕБАРАНО', 'Finding town…': 'Барање град…', 'Your area': 'Твојата област',
  'No pins yet': 'Сè уште нема пинови', 'Mark a spot inside your 10 km area.': 'Означи место во твојата област од 10 км.', 'OUTSIDE': 'НАДВОР',
  'Pins outside the ring are saved but left out of snapshots.': 'Пиновите надвор од кругот се зачувани, но не се во сликите.',
  'Pins are private to this browser.': 'Пиновите се приватни во овој прелистувач.', 'Sample pin': 'Примерок-пин',
  'The map library could not load. Check your connection and refresh.': 'Библиотеката за мапата не може да се вчита. Провери ја врската и освежи.',
  'Some map tiles could not load. Check your connection.': 'Дел од плочките на мапата не се вчитаа. Провери ја врската.',
  'Location is not available here. Open the app in a browser over HTTPS.': 'Локацијата не е достапна овде. Отвори ја апликацијата во прелистувач преку HTTPS.',
  'This satellite map does not cover the full 10 km at your latitude.': 'Сателитската мапа не го покрива целиот радиус од 10 км на твојата географска ширина.',
  'Location is blocked. Allow it for this site in your browser and phone settings, then tap Locate me. You can also search a town below.': 'Локацијата е блокирана. Дозволи ја за оваа страница во поставките на прелистувачот и телефонот, потоа допри „Лоцирај ме“. Можеш и да пребараш град подолу.',
  'Location timed out. Try again with better reception.': 'Времето за локација истече. Обиди се повторно со подобар сигнал.',
  'Your device could not determine its location. Check that location services are on.': 'Уредот не можеше да ја определи локацијата. Провери дали локациските услуги се вклучени.',
  'Choose a spot inside the dashed 10 km ring.': 'Избери место во испрекинатиот круг од 10 км.', 'Tap inside the ring to drop a pin.': 'Допри во кругот за да спуштиш пин.',
  'Give your pin a name.': 'Дај име на пинот.', 'Pin updated.': 'Пинот е ажуриран.', 'Pin saved to your map.': 'Пинот е зачуван на мапата.', 'Pin deleted.': 'Пинот е избришан.',
  'Capturing the full 10 km satellite area…': 'Снимање на целата област од 10 км…', 'Satellite snapshot downloaded.': 'Сателитската слика е преземена.',
  'Enter a valid recipient email.': 'Внеси важечка е-пошта на примателот.', 'The map needs to load before you can place a pin.': 'Мапата мора да се вчита пред да поставиш пин.',
  'Copy the recipient, then choose your mail app from the share menu. Paste the address and send.': 'Копирај го примателот, потоа избери ја апликацијата за пошта од менито за споделување. Залепи ја адресата и испрати.',
  'Open the addressed draft in a compatible email app, or save the PNG and attach it to a new email.': 'Отвори ја подготвената порака во компатибилна апликација за пошта, или зачувај го PNG и прикачи го на нова порака.',
  'Recipient copied. Paste it in the To field in your email app.': 'Примателот е копиран. Залепи го во полето „До“.',
  'Clipboard unavailable. Select and copy the address above.': 'Копирањето не е достапно. Означи ја адресата погоре и копирај ја.',
  'Sharing is unavailable. Save the PNG or download the addressed draft instead.': 'Споделувањето не е достапно. Зачувај го PNG или преземи ја подготвената порака.',
  'FIND A TOWN OR ADDRESS': 'ПРЕБАРАЈ ГРАД ИЛИ АДРЕСА', 'Town, street or place': 'Град, улица или место', 'Go': 'Оди', 'Search failed. Check your connection.': 'Пребарувањето не успеа. Провери ја врската.',
  'Could not load satellite tiles. Check your connection and try again.': 'Сателитските плочки не се вчитаа. Провери ја врската и обиди се повторно.',
  'Pins:': 'Пинови:', 'No pins inside the radius.': 'Нема пинови во радиусот.', 'Center:': 'Центар:', 'Fieldmark - 10 km satellite snapshot': 'Fieldmark - сателитска слика од 10 км',
  'Probištip, North Macedonia': 'Пробиштип, Северна Македонија', 'PROBIŠTIP': 'ПРОБИШТИП', 'Town center': 'Центар на градот',
  'LOCATION NOT VERIFIED': 'ЛОКАЦИЈАТА НЕ Е ПОТВРДЕНА', 'RESIDENT VERIFIED': 'ПОТВРДЕН ЖИТЕЛ', 'OUTSIDE PROBIŠTIP': 'НАДВОР ОД ПРОБИШТИП',
  'You appear to be outside Probištip. This map is only for residents of the town.': 'Изгледа дека си надвор од Пробиштип. Оваа мапа е само за жителите на градот.',
  'This map is only for residents of Probištip. Allow location while you are in town to unlock pins and sharing.': 'Оваа мапа е само за жителите на Пробиштип. Дозволи локација додека си во градот за да ги отклучиш пиновите и споделувањето.',
  'That place is outside Probištip.': 'Тоа место е надвор од Пробиштип.',
  'Mark places that matter in': 'Означи места што ти значат во', 'Probištip': 'Пробиштип', 'and share a satellite snapshot of the town.': 'и сподели сателитска слика од градот.',
  'Tap the map to place a pin.': 'Допри ја мапата за да поставиш пин.', 'Show the whole town': 'Прикажи го целиот град', 'SATELLITE SNAPSHOT': 'САТЕЛИТСКА СЛИКА',
  'Satellite snapshot of Probištip with map pins': 'Сателитска слика на Пробиштип со пинови', 'Mark a spot in Probištip.': 'Означи место во Пробиштип.',
  'Choose a spot inside Probištip.': 'Избери место во Пробиштип.', 'Tap the map to drop a pin.': 'Допри ја мапата за да спуштиш пин.',
  'Capturing the satellite image of the town…': 'Снимање на сателитската слика на градот…', 'Fieldmark - Probištip satellite snapshot': 'Fieldmark - сателитска слика од Пробиштип',
  'Sign in': 'Најави се', 'Create account': 'Создај профил', 'EMAIL': 'Е-ПОШТА', 'PASSWORD': 'ЛОЗИНКА', 'Sign out': 'Одјави се', 'Signed in as': 'Најавен како',
  'Display name': 'Име за приказ', 'Save': 'Зачувај', 'Your account is waiting for approval by the site owner.': 'Твојот профил чека одобрување од сопственикот на страницата.',
  'Sign in with an approved resident account first.': 'Прво најави се со одобрен профил на жител.', 'Sign in with an approved resident account to like and comment.': 'Најави се со одобрен профил на жител за да лајкнеш и коментираш.',
  'Account created. The site owner must approve it before you can post.': 'Профилот е создаден. Сопственикот мора да го одобри пред да можеш да објавуваш.',
  'Add a comment…': 'Додај коментар…', 'Send': 'Испрати', 'No comments yet.': 'Сè уште нема коментари.', 'PHOTO': 'ФОТОГРАФИЈА', 'Saving…': 'Зачувување…',
  'Could not load shared pins. Check your connection.': 'Споделените пинови не се вчитаа. Провери ја врската.', 'Pins are visible to everyone who opens the site.': 'Пиновите се видливи за секој што ја отвора страницата.',
  'Invalid login credentials': 'Погрешна е-пошта или лозинка.',
  'Not allowed. Your account must be approved by the site owner.': 'Не е дозволено. Профилот мора да го одобри сопственикот на страницата.',
  'The database is missing permissions. Run setup.sql again.': 'На базата ѝ недостасуваат дозволи. Изврши го setup.sql повторно.',
  'Your login expired. Please sign in again.': 'Најавата истече. Најави се повторно.', 'That spot or text is not allowed.': 'Тоа место или текст не е дозволен.',
  'You can browse pins without an account. Sign in to add pins, like and comment.': 'Можеш да ги разгледуваш пиновите без профил. Најави се за да додаваш пинови, лајкаш и коментираш.',
  'Refining your location…': 'Прецизирање на локацијата…',
};
const R = [
  [/^Could not load shared pins: (.*)$/, 'Споделените пинови не се вчитаа: $1'],
  [/^Map centered on your location\. Estimated accuracy: ±(.+)\.$/, 'Мапата е центрирана на твојата локација. Приближна точност: ±$1.'],
  [/^Low GPS accuracy \(±(.+)\)\. Step outside or wait a few seconds for a better fix\.$/, 'Ниска GPS точност (±$1). Излези надвор или почекај неколку секунди за подобра позиција.'],
  [/^ACCURACY ±(.+)$/, 'ТОЧНОСТ ±$1'], [/^Nothing found for "(.*)"\.$/, 'Ништо не е најдено за „$1“.'], [/^(\d+(?:\.\d+)?) km$/, '$1 км'],
];
const tr = (s) => {
  if (lang !== 'mk') return s;
  const t = s.trim(); if (!t) return s;
  if (D[t]) return s.replace(t, D[t]);
  for (const [re, r] of R) if (re.test(t)) return s.replace(t, t.replace(re, r));
  return s;
};
window.__tr = tr;
const walk = (n) => {
  if (n.nodeType === 3) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
  if (n.nodeType !== 1) return;
  for (const a of ['placeholder', 'aria-label', 'title', 'alt']) { const v = n.getAttribute(a); if (v) { const x = tr(v); if (x !== v) n.setAttribute(a, x); } }
  n.childNodes.forEach(walk);
};
if (lang === 'mk') {
  document.title = tr(document.title);
  walk(document.body);
  new MutationObserver((ms) => ms.forEach((m) => (m.type === 'childList' ? m.addedNodes.forEach(walk) : walk(m.target.nodeType === 3 ? m.target : m.target))))
    .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title', 'alt'] });
}

// Top-bar buttons: language + theme
const bar = document.querySelector('.top-actions');
const mkBtn = (text, title, fn) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-button tool-btn'; b.textContent = text; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); return b;
};
const themeBtn = mkBtn(root.dataset.theme === 'dark' ? '☀' : '☾', lang === 'mk' ? 'Светол / темен режим' : 'Light / dark mode', () => {
  const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('fm_theme', t); applyTheme(t); themeBtn.textContent = t === 'dark' ? '☀' : '☾';
});
const langBtn = mkBtn(lang === 'mk' ? 'EN' : 'МК', lang === 'mk' ? 'Switch to English' : 'Префрли на македонски', () => {
  localStorage.setItem('fm_lang', lang === 'mk' ? 'en' : 'mk'); location.reload();
});
bar.prepend(langBtn, themeBtn);
