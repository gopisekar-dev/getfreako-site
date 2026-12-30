/* Freako build planner. Hand-written, no packages, no server, no analytics.
   Answers live in this browser only (localStorage). NEEDS drives the stack suggestion, STEPS drives the plan.
   Ids are saved in people's browsers: change words freely, but keep the ids. */
(function () {
'use strict';
const KEY = 'freako-build-v1';
const TYPES = { w: 'Website', a: 'Web app', p: 'Phone app' };
/* How far we tested each tool in small trials, December 2026. Update this line when a result changes. */
const RESULT = { job: 'Worked in our test', part: 'Partly worked', starts: 'Installed only', scan: 'Safety scan only', no: 'Not tested yet' };

const NEEDS = [
  { id: 'wp', label: 'It already uses WordPress and should stay there', stack: 'Stay on WordPress',
    why: 'Moving costs money and new training. Improve speed, safety and search on the site you have.',
    sure: 'We only checked that WordPress opens. Try changes on a copy of the site first.' },
  { id: 'shop', label: 'It is an online shop', stack: 'Compare shop systems first',
    why: 'Stock, tax, delivery and refunds are a lot to build yourself. If the shop already runs on WooCommerce, start there. Medusa can sit behind a Next.js site.',
    sure: 'We have not tested a shop system yet. Do a small trial before you commit.' },
  { id: 'small', label: 'A simple site with no logins and few text changes', stack: 'Astro',
    why: 'It sends far less code to the visitor and has no database to look after. If logins or bookings may come later, use the usual base.',
    sure: 'It worked in an earlier test of ours.' },
  { id: 'device', label: 'A phone app with heavy games, Bluetooth devices or constant background work', stack: 'Test the hard feature first, then decide',
    why: 'Expo can use native code, so it may still fit. If the trial fails, build native apps: Swift for iPhone, Kotlin for Android.',
    sure: 'Not tested. Native means looking after two apps.' },
  { id: 'team', label: 'A team or hosting company requires a certain technology', stack: 'Use what that team can maintain',
    why: 'They live with it afterwards. Ask for their versions, their limits and who will look after it.',
    sure: 'Depends on what they use.' },
  { id: 'data', label: 'Private records, or data that must stay in one country', stack: 'The usual base, with Postgres in the right country',
    why: 'Keep Next.js and Payload, and choose a Postgres host in the country you need. Ask a professional about the legal rules.',
    sure: 'Our sample ran on Postgres. A real host was not tried.' },
  { id: 'desk', label: 'It must be a Windows or Mac program', stack: 'Tauri around web screens',
    why: 'It can reuse web screens. First ask if a web app would be enough.',
    sure: 'We only installed it. Test on real Windows and Mac computers.' }
];
const BASE = { stack: 'The usual base: Next.js and Payload, plus Expo for a phone app',
  why: 'One language and one server can cover a website, a web app and a phone app, so there is less to learn and look after.',
  sure: 'All three worked together in our sample. The phone app ran in a browser, not yet on a real phone.' };

/* tools: [project on GitHub, what it does here, result] */
const STEPS = [
  { id: 'brief', for: 'wap', you: true, title: 'Write the brief', what: 'One page: goal, pages, features, who edits, deadline, budget and agreed changes.', done: 'Nothing important is marked “not known”.',
    tools: [['microsoft/markitdown', 'Turns PDF and Word notes into text.', 'job']],
    ask: 'Read the notes I attach. Write a one-page brief: goal, pages, features, who edits, deadline, budget. List what you still do not know. Do not guess.' },
  { id: 'stack', for: 'wap', you: true, title: 'Choose the tech stack', what: 'Compare the suggestion above with the brief.', done: 'The stack and the reason are written in the brief.',
    tools: [['architecture-decision-record/architecture-decision-record', 'A short form for writing down a big choice.', 'no']],
    ask: 'Read the brief. List the requirements that affect the tech stack: current site, shop, budget, phone features, team, hosting and where data must be stored. Compare Next.js, Payload and Expo with a better fit if there is one. Give the reason, the cost to maintain it and what is not tested. Wait for my choice.' },
  { id: 'old', for: 'wa', title: 'Protect the old site', what: 'Back it up, list every old address and decide where each one goes. Skip this if there is no old site.', done: 'The backup opens, and every old address has a new home.',
    tools: [['adbar/trafilatura', 'Pulls the text out of old pages.', 'job'], ['janreges/siteone-crawler', 'Lists pages and can make an offline copy.', 'no']],
    ask: 'Before any change, list every old address of [website] and where it should go. Tell me what is not backed up. Change nothing on the live site.' },
  { id: 'look', for: 'wap', you: true, title: 'Agree the look', what: 'Show two or three real directions, then fix one.', done: 'One design is approved, on a phone and on a laptop.',
    tools: [['Leonxlnx/taste-skill', 'Helps an AI design landing pages.', 'scan'], ['LeoStehlik/no-slop-ui', 'Rules for dashboards and forms.', 'scan']],
    ask: 'Show me three different directions as real pages, not descriptions. Say why each suits the people who will use it. Wait for my choice.' },
  { id: 'base', for: 'wap', title: 'Set up the base', what: 'A private code repo, up-to-date packages, and a guard that stops passwords being saved in the code.', done: 'It opens, the tests pass, and a customer cannot do staff work.',
    tools: [['vercel/next.js', 'Runs the website and web app.', 'job'], ['payloadcms/payload', 'Editing screens, logins, database and API.', 'job'], ['shadcn-ui/ui', 'Buttons, forms and menus.', 'job'], ['evilmartians/lefthook', 'Runs checks before code is saved.', 'job'], ['gitleaks/gitleaks', 'Finds passwords and keys in code.', 'job']],
    note: 'Using Payload’s website starter? Its rule lets any signed-in person through. If customers can also sign in, change that rule to staff only, or they could do staff work.',
    ask: 'Set up a new private project with Next.js and Payload from the official website starter. Update packages with known weaknesses. Make sure only staff pass the staff access rules. Add a check that blocks passwords before each commit. Show me the test results.' },
  { id: 'screens', for: 'wap', title: 'Build the screens', what: 'One screen at a time from the approved design.', done: 'Each screen matches the design and has no sideways scroll on a phone.',
    tools: [['upstash/context7', 'Gives an AI current documentation.', 'starts'], ['microsoft/playwright-mcp', 'Lets an AI open and click the page.', 'job'], ['lovell/sharp', 'Makes pictures smaller.', 'job']],
    ask: 'Build [screen] from the approved design. Use current documentation. Show it at phone and laptop size. Ask before adding any new package.' },
  { id: 'server', for: 'wap', title: 'Build the server part', what: 'What is stored, who may see it, forms, bookings and emails.', done: 'Each kind of person sees only what they should, proven by a test.',
    tools: [['colinhacks/zod', 'One set of input rules for site and app.', 'job'], ['resend/react-email', 'Designed emails.', 'job'], ['altcha-org/altcha', 'Stops form spam.', 'job'], ['mswjs/msw', 'Pretends to be an outside service in tests.', 'job']],
    ask: 'Build [feature]. First list who may read, add, change and delete it. Then write tests that try to break those rules. Show me the results.' },
  { id: 'phone', for: 'p', title: 'Build the phone app', what: 'The same server and input rules, with screens made for a phone.', done: 'It works on one real iPhone and one real Android phone.',
    tools: [['expo/expo', 'Makes the iPhone and Android app.', 'part'], ['mobile-dev-inc/Maestro', 'Taps through the app as a test.', 'no']],
    ask: 'Add the [feature] screen to the Expo app. Use the shared input rules and the existing server. Show it running, and tell me what you could not test without a real phone.' },
  { id: 'check', for: 'wap', you: true, title: 'Run the checks', what: 'Every line passes, or you accept it in writing.', done: 'No broken links, no leaked keys, no high-risk packages, 90 or more for speed and search, and all access tests pass.',
    tools: [['microsoft/playwright', 'Clicks through like a person.', 'job'], ['dequelabs/axe-core', 'Finds text and buttons some people cannot use.', 'job'], ['harlan-zw/unlighthouse', 'Speed and search score for every page.', 'job'], ['lycheeverse/lychee', 'Broken links.', 'job'], ['google/osv-scanner', 'Known weaknesses in packages.', 'job'], ['semgrep/semgrep', 'Risky code. Expect some noise.', 'job']],
    ask: 'Run every launch check on this preview. Show pass or fail with proof. For a failure, say how serious it is. Do not fix or launch anything yet.' },
  { id: 'live', for: 'wap', you: true, title: 'Go live', what: 'Go or no-go, then publish. Test the live version again straight away.', done: 'A real enquiry or booking arrives, and there is a way back.',
    tools: [['cloudflare/workers-sdk', 'Puts a site on Cloudflare.', 'part']],
    ask: 'Prepare the launch of [project]. List each change, who approves it and how to undo it. Wait for my go.' },
  { id: 'after', for: 'wap', title: 'Look after it', what: 'Watch errors, speed, search and package updates.', done: 'Four quiet weeks, and someone is named to look after it.',
    tools: [['AminForou/mcp-gsc', 'Lets an AI read your Search Console numbers.', 'starts'], ['umami-software/umami', 'Visitor counts without cookies.', 'no']],
    ask: 'Check [website] and compare it with last month. Tell me in five lines what changed and what needs a decision.' }
];

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const blank = () => ({ name: '', type: 'w', needs: [], done: [], notes: {} });
const clean = o => {
  if (!o || typeof o !== 'object') return null;
  const ids = STEPS.map(s => s.id), out = blank();
  out.name = String(o.name || '').slice(0, 120);
  if (Object.prototype.hasOwnProperty.call(TYPES, o.type)) out.type = o.type;
  if (Array.isArray(o.needs)) out.needs = NEEDS.map(n => n.id).filter(i => o.needs.includes(i));
  if (Array.isArray(o.done)) out.done = ids.filter(i => o.done.includes(i));
  if (o.notes && typeof o.notes === 'object') ids.forEach(i => { if (typeof o.notes[i] === 'string' && o.notes[i]) out.notes[i] = o.notes[i].slice(0, 2000); });
  return out;
};
let state = blank();
try { state = clean(JSON.parse(localStorage.getItem(KEY))) || blank(); } catch (e) { /* start fresh */ }
const save = () => { let ok = true; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { ok = false; } $('unsaved').hidden = ok; };
const say = t => { $('status').textContent = t; };
const steps = () => STEPS.filter(s => s.for.includes(state.type));
const picks = () => { const l = NEEDS.filter(n => state.needs.includes(n.id)); return l.length ? l : [BASE]; };

function drawFit() {
  const l = picks();
  $('fit').innerHTML = (l.length > 1 ? '<p><b>More than one need applies.</b> Read them together, then choose one stack.</p>' : '') +
    l.map(n => `<div class="bp-fit"><h3>${esc(n.stack)}</h3><p>${esc(n.why)}</p><p class="dk-small"><b>How sure we are:</b> ${esc(n.sure)}</p></div>`).join('');
}
function count() { const l = steps(); $('count').textContent = `${l.filter(s => state.done.includes(s.id)).length} of ${l.length} steps done`; }
function drawSteps() {
  $('steps').innerHTML = steps().map((s, i) => `<li>
    <h3>${i + 1}. ${esc(s.title)}</h3>${s.you ? '<p class="bp-you">You decide</p>' : ''}
    <p>${esc(s.what)}</p><p><b>Done when:</b> ${esc(s.done)}</p>${s.note ? `<p class="bp-note">${esc(s.note)}</p>` : ''}
    <ul class="bp-tools">${s.tools.map(t => `<li><a href="https://github.com/${t[0]}" rel="noopener">${esc(t[0] === 'shadcn-ui/ui' ? 'shadcn/ui' : t[0].split('/')[1])}</a> ${esc(t[1])} <span class="bp-r ${t[2]}">${RESULT[t[2]]}</span></li>`).join('')}</ul>
    <details><summary>Message for your AI assistant</summary><p class="bp-ask">${esc(s.ask)}</p><button class="btn ghost" type="button" data-ask="${s.id}">Copy message</button></details>
    <label class="dk-note" for="note-${s.id}">Your notes<textarea id="note-${s.id}" data-note="${s.id}" maxlength="2000" rows="1">${esc(state.notes[s.id] || '')}</textarea></label>
    <label class="bp-done" for="done-${s.id}"><input type="checkbox" id="done-${s.id}" data-done="${s.id}"${state.done.includes(s.id) ? ' checked' : ''}>This step is done</label></li>`).join('');
  count();
}
function text() {
  const l = steps();
  return [`Build plan${state.name ? ': ' + state.name : ''}`, `Building: ${TYPES[state.type]}`, '', 'Suggested stack', ...picks().map(n => `- ${n.stack}. ${n.why} How sure: ${n.sure}`), '', 'Steps',
    ...l.map((s, i) => `${i + 1}. [${state.done.includes(s.id) ? 'x' : ' '}] ${s.title}${s.you ? ' (you decide)' : ''}\n   ${s.what}\n   Done when: ${s.done}${state.notes[s.id] ? '\n   Notes: ' + state.notes[s.id].replace(/\n/g, '\n   ') : ''}`),
    '', 'Made with https://getfreako.com/build/'].join('\n');
}
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); return ok(true); } catch (e) { return ok(false); } }
function drawAll() {
  $('pname').value = state.name;
  document.querySelectorAll('input[name=type]').forEach(r => { r.checked = r.value === state.type; });
  NEEDS.forEach(n => { $('need-' + n.id).checked = state.needs.includes(n.id); });
  drawFit(); drawSteps();
}

$('types').innerHTML = Object.entries(TYPES).map(([k, v]) => `<label><input type="radio" name="type" value="${k}"><span>${v}</span></label>`).join('');
$('needs').innerHTML = NEEDS.map(n => `<label for="need-${n.id}"><input type="checkbox" id="need-${n.id}" data-need="${n.id}">${esc(n.label)}</label>`).join('');
$('pname').addEventListener('input', e => { state.name = e.target.value; save(); });
$('types').addEventListener('change', e => { state.type = e.target.value; save(); drawSteps(); });
$('needs').addEventListener('change', () => { state.needs = NEEDS.map(n => n.id).filter(i => $('need-' + i).checked); save(); drawFit(); });
$('steps').addEventListener('input', e => { const id = e.target.dataset.note; if (id) { state.notes[id] = e.target.value; save(); } });
$('steps').addEventListener('change', e => { const id = e.target.dataset.done; if (!id) return; state.done = state.done.filter(i => i !== id); if (e.target.checked) state.done.push(id); save(); count(); });
$('steps').addEventListener('click', e => { const id = e.target.dataset.ask; if (!id) return; const b = e.target; copy(STEPS.find(s => s.id === id).ask, ok => { b.textContent = ok ? 'Copied' : 'Select the text above to copy it'; setTimeout(() => { b.textContent = 'Copy message'; }, 2000); }); });
$('copy').addEventListener('click', () => copy(text(), ok => say(ok ? 'Plan copied.' : 'Copying was blocked. Use Print instead.')));
$('print').addEventListener('click', () => window.print());
$('wipe').addEventListener('click', () => { $('sure').hidden = false; $('yes').focus(); });
$('no').addEventListener('click', () => { $('sure').hidden = true; $('wipe').focus(); });
$('yes').addEventListener('click', () => { state = blank(); try { localStorage.removeItem(KEY); } catch (e) { /* nothing stored */ } $('sure').hidden = true; drawAll(); say('Plan deleted.'); });
drawAll();
})();
