/* Freako Desk: the website check. Hand-written, no packages, no server.
   Answers live in this browser only (localStorage). CHECKS drives the form, the report and the copied text. */
(function () {
'use strict';
const KEY = 'freako-desk-v1', STATUS = ['fine', 'problem', 'skip'];
const LABEL = { fine: 'Fine', problem: 'Problem', skip: 'Not checked' };

/* open: the name used in the report while the point is unchecked, so it never reads as a pass.
   owner: only the owner can check it. fix: place in the report, 1 = fix first.
   how / howOther: how to check your own site / someone else's. */
const CHECKS = [
  { id: 'form', group: 'Reach', fix: 1, owner: true, open: 'Whether the enquiry form reaches the inbox', title: 'The enquiry form reaches your inbox',
    how: 'Send one enquiry through your own form. Then look in the inbox where it should arrive, and in spam.',
    bad: 'Enquiries from the form may not be arriving.', cost: 'People write to you, hear nothing and go to someone else.',
    next: 'Ask whoever looks after the site to fix how the form sends email, then send another test.' },
  { id: 'reply', group: 'Reach', fix: 9, owner: true, open: 'Whether customers get an automatic reply', title: 'The customer gets an automatic reply',
    how: 'Use your own email address in that same test. See if a “we got your message” email comes back.',
    bad: 'Customers get no sign that their enquiry arrived.', cost: 'They may send it again, or assume nobody is there.',
    next: 'Turn on an automatic reply that says when you will answer.' },
  { id: 'tap', group: 'Reach', fix: 4, open: 'Whether the WhatsApp and call buttons work', title: 'The WhatsApp and call buttons work',
    how: 'Open the site on a phone and tap each button. Check that the right number opens.',
    howOther: 'Open the site on a phone and tap each button. See if a number opens, and don’t send a message or call. Only the owner can say if the number is right.',
    bad: 'A tap on WhatsApp or Call does not reach the business.', cost: 'People who are ready to talk are stopped at the last step.',
    next: 'Correct the number behind each button, with the country code.' },
  { id: 'contact', group: 'Reach', fix: 12, open: 'Whether the contact details match everywhere', title: 'Phone, email and address match everywhere',
    how: 'Compare the contact page, the bottom of the site and the Google Maps listing.',
    bad: 'The contact details are not the same everywhere.', cost: 'Customers may call an old number or go to the wrong place.',
    next: 'Choose the correct details and use them on the site and on Google.', links: ['maps'] },
  { id: 'profile', group: 'Find', fix: 11, open: 'Whether the Google Maps listing is set up', title: 'The Google Maps listing is set up',
    how: 'Search for the business on Google Maps. Check the hours, phone number, photos and website link.',
    bad: 'The Google Maps listing is missing or incomplete.', cost: 'People looking nearby may not find the business.',
    next: 'Claim the listing on Google Business Profile and fill in the gaps.', links: ['maps'] },
  { id: 'name', group: 'Find', fix: 5, open: 'Whether the site shows up for its own name', title: 'The site shows up for its own name',
    how: 'Search Google for the business name. Then open the speed test and look under SEO for “Page is blocked from indexing”. That is a hidden “do not list” setting.',
    bad: 'People who search the business name may not find the site.', cost: 'Even people who already know the business can miss it.',
    next: 'Turn off the “do not list” setting if it is on, then add the site to Google Search Console.', links: ['search', 'speed'] },
  { id: 'speed', group: 'Find', fix: 10, open: 'How fast pages open on a phone', title: 'Pages open fast on a phone',
    how: 'Run Google’s free speed test and look at the Mobile result. Write the Performance number in the note. Google counts 90 and above as good and below 50 as poor.',
    bad: 'The site opens slowly on phones.', cost: 'Visitors may leave before the page appears.',
    next: 'Start with the first items the speed test lists. Large pictures are a common cause.', links: ['speed'] },
  { id: 'domain', group: 'Own', fix: 6, open: 'Whose name the domain is in', title: 'The domain is in the owner’s name',
    how: 'Log in where the domain was bought. Check that the account, the name on it and the renewal date are yours.',
    howOther: 'Look up the expiry date. The owner’s name is usually hidden, so ask the owner about it.',
    bad: 'The domain may not belong to the business, or may expire soon.', cost: 'If it lapses, the site and its email can stop on the same day.',
    next: 'Move the domain into the owner’s own account and turn on automatic renewal.', links: ['whois'] },
  { id: 'logins', group: 'Own', fix: 8, owner: true, open: 'Whether the owner holds the logins', title: 'The owner holds the logins',
    how: 'Try logging in to the hosting and to the website’s admin page yourself.',
    bad: 'The owner cannot log in to their own website.', cost: 'If the person who built it is away, nobody can fix anything.',
    next: 'Ask for your own admin login to the hosting and the website.' },
  { id: 'padlock', group: 'Own', fix: 2, open: 'Whether the security certificate is valid', title: 'The security certificate is valid',
    how: 'Open the site and tap the icon beside the address. It should say the connection is secure. Note the certificate’s end date if your browser shows one.',
    bad: 'Visitors may see a “not secure” warning.', cost: 'The browser itself tells people not to trust the site.',
    next: 'Ask the hosting company to renew the certificate and turn on automatic renewal.', links: ['site'] },
  { id: 'backup', group: 'Safe', fix: 7, owner: true, open: 'Whether a backup exists and can be restored', title: 'There is a backup, and it can be restored',
    how: 'Ask your hosting company when the last backup was made, and whether anyone has restored one as a test.',
    bad: 'There is no backup that is known to work.', cost: 'One bad update or a hacked page could mean building the site again.',
    next: 'Set up automatic backups, then restore one to a test copy.' },
  { id: 'safe', group: 'Safe', fix: 3, open: 'Whether the site is free of harmful code and up to date', title: 'No harmful code, and updates are done',
    how: 'Look up the site on Google’s safety list. Then log in and see if any updates are waiting.',
    howOther: 'Look up the site on Google’s safety list. Updates can only be seen by the owner.',
    bad: 'The site has a safety problem.', cost: 'Browsers can block the site, and visitors can be harmed.',
    next: 'Take a backup first, then install the updates. If Google lists the site as unsafe, get it cleaned before anything else.', links: ['safety'] },
  { id: 'count', group: 'Count', fix: 13, open: 'Whether enquiries are counted', title: 'Enquiries are being counted',
    how: 'Can you say how many enquiries the website brought last month? Check that your test enquiry was counted.',
    howOther: 'You can’t see this from outside. Ask the owner how many enquiries the website brought last month.',
    bad: 'Nobody can say how many enquiries the site brings.', cost: 'You can’t tell which work or advertising is paying off.',
    next: 'Count form messages, WhatsApp taps and calls, even in a simple sheet.' }
];
const GROUPS = { Reach: 'Can people reach you?', Find: 'Can people find you?', Own: 'Do you own it?', Safe: 'Is it safe?', Count: 'Is it counted?' };
const GROUPS_OTHER = { Reach: 'Can people reach them?', Find: 'Can people find them?', Own: 'Do they own it?', Safe: 'Is it safe?', Count: 'Is it counted?' };
/* free site builders: the address belongs to them, so its records say nothing about the business */
const SHARED = ['wixsite.com', 'myshopify.com', 'wordpress.com', 'blogspot.com', 'github.io', 'netlify.app', 'vercel.app', 'pages.dev', 'web.app', 'weebly.com', 'godaddysites.com', 'business.site', 'framer.website', 'webflow.io', 'squarespace.com'];

const $ = id => document.getElementById(id);
function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const k in props || {}) k in n ? (n[k] = props[k]) : n.setAttribute(k, props[k]);
  n.append(...kids.filter(k => k != null && k !== false));
  return n;
}

/* ---------- addresses ---------- */
function toHost(text) {
  let t = String(text || '').trim();
  if (!t) return '';
  if (!/^https?:\/\//i.test(t)) { if (/^[a-z]+:/i.test(t) && !/^[^/]+:\d+/.test(t)) return ''; t = 'https://' + t; }
  try {
    const h = new URL(t).hostname.toLowerCase().replace(/\.$/, '');
    return h.length < 254 && /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+(xn--[a-z0-9-]+|[a-z]{2,})$/.test(h) ? h : '';
  } catch (e) { return ''; }
}
const sharedBy = host => SHARED.find(s => host === s || host.endsWith('.' + s)) || '';
function mainDomain(host) {
  const p = host.split('.'), two = p.length > 2 && p[p.length - 1].length === 2 && /^(co|com|org|net|gov|ac|edu|firm|gen|ind|ltd|me|nom|or|ne)$/.test(p[p.length - 2]);
  return p.slice(two ? -3 : -2).join('.');
}

/* ---------- saved state ---------- */
const blank = () => ({ v: 1, host: '', name: '', mine: true, answers: {}, look: null, open: false, date: '' });
const clip = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
/* Everything read from storage or a backup file passes through here. Unknown parts are dropped. */
function clean(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  const s = blank();
  s.host = toHost(raw.host);
  if (!s.host) return null;
  s.name = clip(raw.name, 120); s.mine = raw.mine !== false; s.open = raw.open === true;
  s.date = /^\d{4}-\d\d-\d\d$/.test(raw.date) ? raw.date : '';
  for (const c of CHECKS) {
    const a = raw.answers && raw.answers[c.id];
    if (a && typeof a === 'object') s.answers[c.id] = { s: STATUS.includes(a.s) ? a.s : '', note: clip(a.note, 600) };
  }
  const l = raw.look;
  if (l && typeof l === 'object' && Array.isArray(l.facts)) s.look = {
    date: /^\d{4}-\d\d-\d\d$/.test(l.date) ? l.date : '', failed: l.failed === true,
    facts: l.facts.filter(f => typeof f === 'string').slice(0, 8).map(f => clip(f, 300)) };
  return s;
}
let state = blank(), storageOk = true;
try { state = clean(JSON.parse(localStorage.getItem(KEY))) || blank(); } catch (e) { /* start fresh */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; } catch (e) { storageOk = false; }
  $('unsaved').hidden = storageOk;
}
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const nice = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); };
const ans = id => state.answers[id] || { s: '', note: '' };
const asked = () => CHECKS.filter(c => state.mine || !c.owner);

/* ---------- lookups: Google public DNS and the domain registry ---------- */
async function getJson(url) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
  try {
    const r = await fetch(url, { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
async function dns(name, type) {
  const j = await getJson('https://dns.google/resolve?name=' + encodeURIComponent(name) + '&type=' + type);
  if (j.Status !== 0 && j.Status !== 3) throw new Error('dns ' + j.Status);
  const want = { MX: 15, TXT: 16 }[type];
  return { missing: j.Status === 3, rows: (j.Answer || []).filter(a => a.type === want).map(a => String(a.data).replace(/"\s*"/g, '').replace(/^"|"$/g, '')) };
}
let run = 0;
async function lookup() {
  const mine = ++run, host = state.host, shared = sharedBy(host), facts = [];
  let failed = false;
  $('look').replaceChildren(el('h3', {}, 'What we could look up'), el('p', { className: 'dk-small' }, 'Looking up the email records and the domain date…'));
  if (shared) facts.push('This address belongs to ' + shared + ', not to the business. A domain of your own would be yours to keep.');
  else {
    const d = mainDomain(host);
    const [mx, txt, dm, rd] = await Promise.allSettled([dns(d, 'MX'), dns(d, 'TXT'), dns('_dmarc.' + d, 'TXT'), getJson('https://rdap.org/domain/' + encodeURIComponent(d))]);
    if (mine !== run || state.host !== host) return;
    if (mx.status === 'fulfilled' && mx.value.missing) facts.push('We found no records for ' + d + '. Check the spelling of the address.');
    else {
      if (mx.status === 'fulfilled') facts.push(mx.value.rows.some(r => !/^0 \.$/.test(r)) ? d + ' can receive email.' : d + ' has no mail server, so an address ending in @' + d + ' cannot receive email.');
      if (txt.status === 'fulfilled') facts.push(txt.value.rows.some(r => /^v=spf1(\s|$)/i.test(r)) ? 'SPF record found. It lists who may send email for the domain.' : 'No SPF record. Email sent from this domain is more likely to land in spam.');
      if (dm.status === 'fulfilled') facts.push(dm.value.rows.some(r => /^v=DMARC1/i.test(r)) ? 'DMARC record found. It tells inboxes what to do with fake email.' : 'No DMARC record. It is easier for others to send fake email in this name.');
      if ([mx, txt, dm].some(r => r.status === 'rejected')) { failed = true; facts.push('Some email records could not be looked up.'); }
      const ev = rd.status === 'fulfilled' && Array.isArray(rd.value.events) && rd.value.events.find(e => e && e.eventAction === 'expiration');
      const day = ev && /^\d{4}-\d\d-\d\d/.test(ev.eventDate) ? ev.eventDate.slice(0, 10) : '';
      if (day) {
        const left = Math.round((new Date(day) - new Date(today())) / 864e5);
        facts.push('The domain is registered until ' + nice(day) + (left < 0 ? '. That date has passed.' : left <= 60 ? '. That is ' + (left === 1 ? '1 day' : left + ' days') + ' away.' : '.'));
      } else facts.push('The domain’s expiry date could not be looked up here. Use the “Look up the domain” link below.');
    }
  }
  state.look = { date: today(), failed, facts };
  save(); drawLook(); drawReport();
}
function drawLook() {
  const l = state.look;
  $('look').replaceChildren(...[el('h3', {}, 'What we could look up'),
    l ? el('ul', {}, ...l.facts.map(f => el('li', {}, f))) : el('p', { className: 'dk-small' }, 'Nothing has been looked up yet.'),
    l && !l.failed && !sharedBy(state.host) && el('p', { className: 'dk-small' }, 'Good email records help, but only a real test shows that enquiries arrive.'),
    (!l || l.failed) && el('button', { type: 'button', className: 'btn ghost', onclick: lookup }, l ? 'Try the lookup again' : 'Look it up')].filter(Boolean));
}

/* ---------- the checks ---------- */
function link(kind) {
  const u = encodeURIComponent, h = state.host, q = u(state.name || h);
  const [text, href] = {
    maps: ['Search Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + q],
    search: ['Search Google', 'https://www.google.com/search?q=' + q],
    speed: ['Run Google’s speed test', 'https://pagespeed.web.dev/analysis?form_factor=mobile&url=' + u('https://' + h + '/')],
    whois: ['Look up the domain', 'https://www.whois.com/whois/' + u(mainDomain(h))],
    site: ['Open the site', 'https://' + h + '/'],
    safety: ['Open Google’s safety list', 'https://transparencyreport.google.com/safe-browsing/search?url=' + u(h)]
  }[kind];
  return el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}
function set(id, part) { state.answers[id] = Object.assign({}, ans(id), part); state.date = today(); save(); drawCount(); drawReport(); }
function drawChecks() {
  const box = $('list'), names = state.mine ? GROUPS : GROUPS_OTHER;
  box.replaceChildren(...Object.keys(GROUPS).map(g => {
    const list = asked().filter(c => c.group === g);
    return list.length ? el('div', { className: 'dk-group' }, el('h3', {}, names[g]), ...list.map(c => {
      const a = ans(c.id), hid = 'how-' + c.id;
      return el('fieldset', { className: 'dk-check', id: 'c-' + c.id, 'aria-describedby': hid },
        el('legend', {}, c.title),
        el('p', { id: hid }, (!state.mine && c.howOther) || c.how),
        c.links && el('div', { className: 'dk-acts' }, ...c.links.map(link)),
        el('div', { className: 'dk-opts' }, ...STATUS.map(s => el('label', {},
          el('input', { type: 'radio', name: 'a-' + c.id, value: s, checked: a.s === s, onchange: () => set(c.id, { s }) }), el('span', {}, LABEL[s])))),
        el('label', { className: 'dk-note' }, 'What did you see? (optional)',
          el('textarea', { rows: 1, maxLength: 600, value: a.note, oninput: e => set(c.id, { note: e.target.value }) })));
    })) : '';
  }));
  $('ask').hidden = state.mine;
  $('asklist').replaceChildren(...CHECKS.filter(c => c.owner).map(c => el('li', {}, c.title)));
  drawCount();
}
function drawCount() {
  const all = asked(), n = all.filter(c => ans(c.id).s).length;
  $('count').textContent = n + ' of ' + all.length + ' answered';
}

/* ---------- the report ---------- */
function report() {
  const all = asked(), by = s => all.filter(c => ans(c.id).s === s);
  const bad = by('problem').sort((a, b) => a.fix - b.fix), fine = by('fine');
  const skip = all.filter(c => !['fine', 'problem'].includes(ans(c.id).s)), owner = state.mine ? [] : CHECKS.filter(c => c.owner);
  const open = skip.length + owner.length;
  const sum = (bad.length ? (bad.length === 1 ? '1 problem' : bad.length + ' problems') + (bad.length === 1 ? ' found.' : ' found, listed in the order we suggest fixing them.')
    : fine.length ? 'No problems found in the ' + (fine.length === 1 ? 'one point' : fine.length + ' points') + ' checked.' : 'Nothing has been checked yet.')
    + (open ? ' ' + (open === 1 ? '1 point is' : open + ' points are') + ' still not checked, so we can’t say if ' + (open === 1 ? 'it is' : 'they are') + ' fine.' : '');
  return { title: 'Website check: ' + (state.name || state.host), meta: state.host + ', ' + nice(state.date || today()), sum, bad, fine, skip, owner };
}
function drawReport() {
  $('report').hidden = !state.open;
  if (!state.open) return;
  const r = report(), note = c => r.owner.includes(c) ? '' : ans(c.id).note.trim();
  const items = (list, unchecked) => el('ul', {}, ...list.map(c => el('li', {}, (unchecked ? c.open : c.title) + '.' + (note(c) ? ' ' + note(c) : ''))));
  $('paper').replaceChildren(
    el('div', { className: 'dk-block' }, el('h2', { id: 'rt', tabIndex: -1 }, r.title), el('p', { className: 'dk-meta' }, r.meta), el('p', { className: 'dk-sum' }, r.sum)),
    r.bad.length ? el('div', { className: 'dk-block' }, el('h3', {}, 'Fix these'), el('ol', {}, ...r.bad.map(c => el('li', {}, el('strong', {}, c.bad), el('p', {}, c.cost),
      el('p', {}, el('b', {}, 'What to do: '), c.next), note(c) && el('p', {}, el('b', {}, 'What was seen: '), note(c)))))) : '',
    r.skip.length ? el('div', { className: 'dk-block' }, el('h3', {}, 'Not checked'), items(r.skip, true)) : '',
    r.owner.length ? el('div', { className: 'dk-block' }, el('h3', {}, 'Ask the owner'), items(r.owner, true)) : '',
    r.fine.length ? el('div', { className: 'dk-block' }, el('h3', {}, 'Fine'), items(r.fine)) : '',
    state.look && state.look.facts.length ? el('div', { className: 'dk-block' }, el('h3', {}, 'Looked up' + (state.look.date ? ' on ' + nice(state.look.date) : '')), el('ul', {}, ...state.look.facts.map(f => el('li', {}, f.replace(' Use the “Look up the domain” link below.', ''))))) : '',
    el('p', { className: 'dk-meta' }, 'Made with Freako Desk, getfreako.com/desk/. The answers were given by the person who did the check.'));
}
function asText() {
  const r = report(), note = c => r.owner.includes(c) ? '' : ans(c.id).note.trim(), out = [r.title, r.meta, '', r.sum];
  if (r.bad.length) { out.push('', 'FIX THESE'); r.bad.forEach((c, i) => { out.push((i + 1) + '. ' + c.bad, '   ' + c.cost, '   What to do: ' + c.next); if (note(c)) out.push('   What was seen: ' + note(c)); }); }
  const list = (head, l, unchecked) => { if (l.length) out.push('', head, ...l.map(c => '- ' + (unchecked ? c.open : c.title) + '.' + (note(c) ? ' ' + note(c) : ''))); };
  list('NOT CHECKED', r.skip, true); list('ASK THE OWNER', r.owner, true); list('FINE', r.fine);
  if (state.look && state.look.facts.length) out.push('', 'LOOKED UP', ...state.look.facts.map(f => '- ' + f.replace(' Use the “Look up the domain” link below.', '')));
  return out.concat('', 'Made with Freako Desk, getfreako.com/desk/').join('\n');
}
let sayT;
function say(t) { $('status').textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { $('status').textContent = ''; }, 6000); }
async function copy() {
  const t = asText();
  try { await navigator.clipboard.writeText(t); say('Report copied.'); }
  catch (e) {
    const a = el('textarea', { value: t, readOnly: true, 'aria-label': 'Report text' });
    $('paper').after(a); a.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* shown below */ }
    if (ok) { a.remove(); say('Report copied.'); } else say('Your browser blocked copying. The report is in the box above, ready to copy by hand.');
  }
}

/* ---------- start, change, delete ---------- */
function drawAll() {
  const on = !!state.host;
  $('address').value = state.host; $('bname').value = state.name;
  document.querySelector('input[name=mine][value=' + (state.mine ? 'yes' : 'no') + ']').checked = true;
  $('checks').hidden = !on; $('keep').hidden = !on;
  if (on) { $('checking').textContent = 'Checking ' + state.host; drawChecks(); drawLook(); }
  drawReport();
}
function ask(text, yes, action) {
  const box = $('confirm');
  const close = () => { box.hidden = true; box.replaceChildren(); };
  box.replaceChildren(el('p', {}, text), el('div', { className: 'dk-acts' },
    el('button', { type: 'button', className: 'btn solid', onclick: () => { close(); action(); } }, yes),
    el('button', { type: 'button', className: 'btn ghost', onclick: close }, 'Keep my answers')));
  box.hidden = false; box.scrollIntoView({ block: 'center' }); box.querySelector('button').focus({ preventScroll: true });
}
const hasAnswers = () => Object.values(state.answers).some(a => a.s || a.note);
$('start').addEventListener('submit', e => {
  e.preventDefault();
  const host = toHost($('address').value), err = $('err');
  err.hidden = !!host; $('address').setAttribute('aria-invalid', String(!host));
  if (!host) { $('address').focus(); return; }
  const next = { host, name: $('bname').value.trim(), mine: document.querySelector('input[name=mine]:checked').value === 'yes' };
  const begin = fresh => {
    if (fresh) state = blank();
    Object.assign(state, next); if (!state.date) state.date = today();
    save(); drawAll(); $('checking').focus({ preventScroll: true }); $('checking').scrollIntoView(); lookup();
  };
  if (state.host && state.host !== host && hasAnswers()) ask('You have answers saved for ' + state.host + '. Starting ' + host + ' deletes them from this device.', 'Delete them and start', () => begin(true));
  else begin(state.host !== host);
});
$('show').onclick = () => { state.open = true; save(); drawReport(); $('rt').focus({ preventScroll: true }); $('report').scrollIntoView(); };
$('copy').onclick = copy;
$('print').onclick = () => window.print();
$('share').hidden = !navigator.share;
$('share').onclick = async () => { try { await navigator.share({ title: report().title, text: asText() }); } catch (e) { if (e.name !== 'AbortError') say('Sharing did not work. Use Copy report instead.'); } };
$('backup').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
  const a = el('a', { href: url, download: 'freako-desk-' + state.host + '-' + today() + '.json' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); say('Backup saved to your downloads.');
};
$('restore').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  let s = null;
  try { if (f.size < 200000) s = clean(JSON.parse(await f.text())); } catch (x) { /* handled below */ }
  if (!s) { $('rstatus').textContent = 'That file is not a Freako Desk backup. Nothing was changed.'; return; }
  const put = () => { run++; state = s; save(); drawAll(); $('rstatus').textContent = 'Backup restored for ' + s.host + '.'; };
  hasAnswers() ? ask('Restoring this backup replaces the answers saved for ' + state.host + '.', 'Replace them', put) : put();
};
$('wipe').onclick = () => ask('This deletes the address, your answers and the report from this device. It can’t be undone.', 'Delete everything', () => {
  run++; state = blank(); try { localStorage.removeItem(KEY); } catch (e) { /* nothing stored */ }
  drawAll(); $('address').focus(); window.scrollTo(0, 0); $('rstatus').textContent = 'Everything was deleted from this device.';
});
drawAll();
})();
