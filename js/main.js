/* ===== EINSTELLUNGEN ===== */
const CONFIG = {
  email: 'info@amb-kfz.de', // Empfänger der Terminanfragen
  mapQuery: 'AMB Kraftfahrzeugtechnik, Pamplonastraße 48, 33106 Paderborn', // Adresse für Karte & Route
  hours: {                            // 0 = Sonntag … 6 = Samstag, null = geschlossen
    1: ['09:00','19:00'], 2: ['09:00','19:00'], 3: ['09:00','19:00'],
    4: ['09:00','19:00'], 5: ['09:00','19:00'], 6: null, 0: null
  },
  huDays: [1, 3, 5],                  // Montag, Mittwoch, Freitag
  closedDates: []                     // Betriebsurlaub u. Ä., z. B. ['2027-07-19','2027-07-20']. Gesetzliche NRW-Feiertage werden automatisch berechnet.
};

const DAYS = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const SHORT = ['So','Mo','Di','Mi','Do','Fr','Sa'];
const MONTHS = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
/* Plakettenfarben (6-Jahres-Zyklus): 2026 Blau, 2027 Gelb, 2028 Braun, 2029 Rosa, 2030 Grün, 2031 Orange */
const P_COL = ['#2f6db5','#f2c61f','#9a6235','#e89bb5','#4ea65a','#f08a24'];
const P_NAME = ['Blau','Gelb','Braun','Rosa','Grün','Orange'];
const pIdx = y => ((y - 2026) % 6 + 6) % 6;

const now = new Date();
const nowMin = now.getHours() * 60 + now.getMinutes();
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmt = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const addDays = (d, i) => { const x = new Date(d); x.setDate(x.getDate() + i); return x; };
/* Gesetzliche Feiertage NRW – bewegliche Tage über Ostersonntag (Gauß/Anonymus-Formel) */
const holidayCache = {};
function holidaysNRW(y) {
  if (holidayCache[y]) return holidayCache[y];
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
        i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  const easter = new Date(y, month - 1, day);
  const set = new Set(['01-01', '05-01', '10-03', '11-01', '12-25', '12-26'].map(md => `${y}-${md}`));
  [-2, 1, 39, 50, 60].forEach(o => set.add(key(addDays(easter, o)))); // Karfreitag, Ostermontag, Himmelfahrt, Pfingstmontag, Fronleichnam
  return holidayCache[y] = set;
}
const isHoliday = d => holidaysNRW(d.getFullYear()).has(key(d));
const isOpenDay = d => !!CONFIG.hours[d.getDay()] && !isHoliday(d) && !CONFIG.closedDates.includes(key(d));

/* Routen-Links */
document.querySelectorAll('.js-route').forEach(a => a.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(CONFIG.mapQuery));

/* Nächster HU-Tag */
function nextHu() {
  for (let i = 0; i < 21; i++) {
    const d = addDays(now, i);
    if (!CONFIG.huDays.includes(d.getDay()) || !isOpenDay(d)) continue;
    if (i === 0 && nowMin >= toMin(CONFIG.hours[d.getDay()][1])) continue;
    return { d, i };
  }
  return null;
}
function huLabel() {
  const n = nextHu();
  if (!n) return 'auf Anfrage';
  if (n.i === 0) return 'Heute';
  if (n.i === 1) return 'Morgen, ' + fmt(n.d);
  return SHORT[n.d.getDay()] + ', ' + fmt(n.d);
}
document.querySelectorAll('[data-hu-next]').forEach(e => e.textContent = huLabel());

/* HU-Tage */
const huBox = document.getElementById('huDays');
[1,2,3,4,5,6].filter(wd => CONFIG.hours[wd]).forEach(wd => {
  const el = document.createElement('div');
  el.className = 'day' + (CONFIG.huDays.includes(wd) ? ' on' : '');
  el.textContent = SHORT[wd];
  huBox.appendChild(el);
});

/* Öffnungszeiten & Live-Status */
document.getElementById('hoursTable').innerHTML = [1,2,3,4,5,6,0].map(wd => {
  const h = CONFIG.hours[wd];
  const hu = CONFIG.huDays.includes(wd) ? '<span class="tag">HU</span>' : '';
  return `<tr class="${wd === now.getDay() ? 'today' : ''}"><td>${DAYS[wd]}${hu}</td><td>${h ? h[0] + ' – ' + h[1] + ' Uhr' : 'geschlossen'}</td></tr>`;
}).join('');

function status() {
  const h = CONFIG.hours[now.getDay()];
  if (isOpenDay(now) && nowMin >= toMin(h[0]) && nowMin < toMin(h[1])) return { open: true, text: `Geöffnet bis ${h[1]} Uhr` };
  if (isOpenDay(now) && nowMin < toMin(h[0])) return { open: false, text: `Öffnet heute ${h[0]} Uhr` };
  for (let i = 1; i < 14; i++) {
    const d = addDays(now, i);
    if (isOpenDay(d)) return { open: false, text: `Öffnet ${i === 1 ? 'morgen' : DAYS[d.getDay()]} ${CONFIG.hours[d.getDay()][0]} Uhr` };
  }
  return { open: false, text: 'Derzeit geschlossen' };
}
const st = status();
document.querySelectorAll('[data-status]').forEach(e => e.textContent = st.text);
['towerDot','statusDot'].forEach(id => document.getElementById(id).classList.toggle('closed', !st.open));

/* HU-Rechner */
const cm = document.getElementById('cMonth'), cy = document.getElementById('cYear'), ct = document.getElementById('cType'), out = document.getElementById('cOut');
MONTHS.forEach((m, i) => cm.add(new Option(m, i)));
for (let y = now.getFullYear(); y >= now.getFullYear() - 6; y--) cy.add(new Option(y, y));
cm.value = now.getMonth(); cy.value = now.getFullYear() - 1;
function calc() {
  const due = new Date(+cy.value, +cm.value + +ct.value, 1);
  const diff = (due.getFullYear() - now.getFullYear()) * 12 + due.getMonth() - now.getMonth();
  let cls, msg;
  if (diff < 0) { cls = 'bad'; msg = `Überfällig seit ${-diff} ${-diff === 1 ? 'Monat' : 'Monaten'}. Am besten gleich zum nächsten HU-Tag: ${huLabel()}.`; }
  else if (diff === 0) { cls = 'warn'; msg = `Diesen Monat fällig. Nächster HU-Tag bei uns: ${huLabel()}.`; }
  else if (diff <= 2) { cls = 'warn'; msg = `Bald fällig – in ${diff} ${diff === 1 ? 'Monat' : 'Monaten'}. Jetzt schon einen Termin sichern.`; }
  else { cls = 'ok'; msg = `Noch ${diff} Monate Zeit – alles im grünen Bereich.`; }
  const pi = pIdx(due.getFullYear());
  out.className = 'result ' + cls;
  out.innerHTML =
    `<small>Nächste HU fällig</small><div class="big w">${MONTHS[due.getMonth()]} ${due.getFullYear()}</div><p>${msg}</p>
     <div class="meta"><span class="swatch" style="background:${P_COL[pi]}"></span>Plakettenfarbe: ${P_NAME[pi]}</div>` +
    (cls !== 'ok' ? `<a class="btn btn-red" href="#termin" data-anliegen="TÜV / AU (Hauptuntersuchung)"><span class="in"><svg class="i"><use href="#i-mail"/></svg>HU-Termin anfragen</span></a>` : '');
}
[cm, cy, ct].forEach(s => s.addEventListener('change', calc));
calc();

/* Terminanfrage per E-Mail */
const tf = document.getElementById('terminForm');
const fA = document.getElementById('fAnliegen'), fD = document.getElementById('fDatum'), fHint = document.getElementById('fDatumHint'), fMsg = document.getElementById('formMsg');
fD.min = key(addDays(now, 1));
fD.max = key(addDays(now, 120));
const isHu = () => fA.value.startsWith('TÜV');
function checkDate() {
  fHint.textContent = '';
  if (!fD.value) return true;
  const d = new Date(fD.value + 'T12:00');
  if (!isOpenDay(d)) { fHint.textContent = `Am ${DAYS[d.getDay()]}, ${fmt(d)} haben wir geschlossen. Bitte anderen Tag wählen.`; return false; }
  if (isHu() && !CONFIG.huDays.includes(d.getDay())) fHint.textContent = 'Hinweis: Die HU findet nur ' + CONFIG.huDays.map(i => DAYS[i]).join(', ').replace(/, ([^,]*)$/, ' und $1') + ' statt.';
  return true;
}
[fA, fD].forEach(el => el.addEventListener('change', checkDate));

/* Buttons wie „HU-Termin anfragen“ füllen das Anliegen vor */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-anliegen]');
  if (!a) return;
  fA.value = a.dataset.anliegen; checkDate();
});

tf.addEventListener('submit', e => {
  e.preventDefault();
  let first = null;
  tf.querySelectorAll('[required]').forEach(el => {
    const bad = el.type === 'checkbox' ? !el.checked : !el.value.trim() || !el.checkValidity();
    el.setAttribute('aria-invalid', bad);
    if (bad && !first) first = el;
  });
  const mail = document.getElementById('fMail');
  if (mail.value && !mail.checkValidity()) { mail.setAttribute('aria-invalid', true); first = first || mail; } else mail.removeAttribute('aria-invalid');
  if (!checkDate()) { fD.setAttribute('aria-invalid', true); first = first || fD; }
  if (first) {
    fMsg.hidden = false; fMsg.className = 'form-msg err';
    fMsg.textContent = 'Bitte die markierten Felder prüfen.';
    first.focus(); return;
  }
  const v = id => document.getElementById(id).value.trim();
  const d = new Date(fD.value + 'T12:00');
  const datum = `${DAYS[d.getDay()]}, ${fmt(d)}${d.getFullYear()}`;
  const subject = `Terminanfrage: ${v('fAnliegen')} – ${datum}`;
  const body = [
    'Guten Tag,', '', 'ich möchte gern einen Termin vereinbaren.', '',
    `Anliegen: ${v('fAnliegen')}`,
    `Wunschtermin: ${datum} (${v('fZeit')})`,
    `Fahrzeug: ${v('fFzg') || '–'}`,
    `Kennzeichen: ${v('fKz') || '–'}`, '',
    'Nachricht:', v('fMsg') || '–', '',
    'Kontakt:', v('fName'), `Telefon: ${v('fTel')}`, v('fMail') ? `E-Mail: ${v('fMail')}` : '', '',
    'Vielen Dank!'
  ].join('\n');
  const href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  location.href = href;
  fMsg.hidden = false; fMsg.className = 'form-msg';
  fMsg.innerHTML = `<b>Ihr E-Mail-Programm sollte sich jetzt öffnen.</b> Bitte senden Sie die vorbereitete Nachricht dort ab. Öffnet sich nichts? Dann schreiben Sie direkt an <a href="mailto:${CONFIG.email}">${CONFIG.email}</a> oder rufen Sie uns an.`;
});

/* Einblenden beim Scrollen */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15 });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));
} else {
  document.querySelectorAll('.rv').forEach(el => el.classList.add('in'));
}

/* Handy-Leiste erst zeigen, wenn die Buttons im Startbereich nach oben aus dem Bild sind */
const mbar = document.querySelector('.mbar');
const heroCta = document.querySelector('.hero .cta');
if ('IntersectionObserver' in window && heroCta) {
  new IntersectionObserver(([e]) => mbar.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0))
    .observe(heroCta);
} else {
  mbar.classList.add('show');
}

/* Kopfleiste */
const header = document.querySelector('header');
const onScroll = () => header.classList.toggle('scrolled', scrollY > 20);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* Header-Logo erst zeigen, wenn das große Logo aus dem Bild ist */
const heroLogo = document.querySelector('.hero-logo');
if ('IntersectionObserver' in window && heroLogo) {
  new IntersectionObserver(([e]) => header.classList.toggle('show-logo', !e.isIntersecting)).observe(heroLogo);
} else header.classList.add('show-logo');

/* Karte erst nach Klick (Datenschutz) */
document.getElementById('loadMap').addEventListener('click', () => {
  document.getElementById('map').innerHTML = '<iframe title="Karte" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=' + encodeURIComponent(CONFIG.mapQuery) + '&z=15&output=embed"></iframe>';
});

document.getElementById('year').textContent = now.getFullYear();
