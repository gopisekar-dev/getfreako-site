"""Build the getfreako.com static site.

Source of truth for the story page and quiz: the project's freako-page.html
(built by merge.py from freako-quiz.html + Gopi's page). This script:
  * extracts the quiz into /js/quiz.js and patches it for production
    (real submission to the Google Apps Script endpoint, no mock payment,
    no prototype labels, contact field),
  * writes /gopi/index.html (Gopi's story) with full SEO head,
  * fills the landing, legal and 404 templates with the shared head/footer.
Run: python3 tools/build.py <path-to-freako-page.html>
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / 'docs'
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else str(pathlib.Path(__file__).parent / 'freako-page.html')).read_text()
CFG = json.loads((ROOT / 'tools' / 'config.json').read_text())

def sub1(s, old, new):
    assert s.count(old) == 1, f'expected exactly one match for: {old[:80]!r} (found {s.count(old)})'
    return s.replace(old, new)

# the Freako "spark eyes" mark: the eye drawn as the final o of "freako"
EYE = ('<svg viewBox="0 0 84 88" aria-hidden="true"><ellipse cx="30" cy="54" rx="25" ry="33" fill="currentColor"/>'
       '<ellipse cx="20.5" cy="40" rx="9" ry="10.5" fill="#f5eee0"/><circle cx="39" cy="69" r="4.6" fill="#f5eee0"/>'
       '<path d="M70 4 L73.2 13.8 L83 17 L73.2 20.2 L70 30 L66.8 20.2 L57 17 L66.8 13.8 Z" fill="#f5eee0"/></svg>')
EYE_JS = EYE.replace('"', '\\"')  # inside a JS string with escaped quotes
WORDMARK_CSS = ('.wordmark{display:inline-flex;align-items:baseline}'
                '.wordmark svg{height:.94em;width:auto;margin-left:.03em;transform-origin:30% 62%}'
                'a.wordmark:hover svg,.brand:hover .wordmark svg{animation:fk-blink .5s}'
                '.eye-mark{display:block;width:72px;height:auto;color:var(--orange);margin:0 0 14px;transform-origin:30% 62%;animation:fk-blink 6s 2s infinite}'
                '@keyframes fk-blink{0%,90%,100%{transform:scaleY(1)}94%{transform:scaleY(.08)}}'
                '@media (prefers-reduced-motion:reduce){.eye-mark,a.wordmark:hover svg,.brand:hover .wordmark svg{animation:none}}')
WM_RULE = '.wordmark{font:800 22px/1 var(--display);letter-spacing:-.04em;color:var(--orange)}'

# ---------------------------------------------------------------- split
cut = SRC.index('<div id="fq-host" hidden></div>')
page, quiz = SRC[:cut], SRC[cut:]
quiz_js = quiz[quiz.index('<script>') + 8: quiz.rindex('</script>')]

# ---------------------------------------------------------------- quiz patches
q = quiz_js
q = sub1(q, "photos.push({name:f.name,size:f.size,url:URL.createObjectURL(f)})",
            "photos.push({name:f.name,size:f.size,file:f,url:URL.createObjectURL(f)})")
q = sub1(q, "<span>₹299 to unlock and publish</span>", "<span>No payment, no login</span>")
# launch: no beta label in the quiz; offer the voice story as a way to skip typing
q = sub1(q, '<div class="eyebrow">Freako · beta</div>', '<div class="eyebrow">Freako</div>')
q = sub1(q, '<button class="linkish" type="button" id="h-sample">See an example story →</button>`;',
            '<button class="linkish" type="button" id="h-sample">See an example story →</button><a class="linkish" href="/speak/" style="text-decoration:none">🎙 Rather just speak? English, Tamil or Hindi →</a>`;')
q = sub1(q, "<small>Draft persona text</small>", "")
q = sub1(q, "<p class=\"s-note\">Prototype: this step is simulated.</p>", "<p class=\"s-note\" id=\"send-note\">Please keep this page open.</p>")
q = sub1(q, "const blank=()=>({ts:[],custom:'',a:{},flav:null,who:'me',name:'',giver:'',w:{},msg:'',mode:'ai',age:false,perm:false,built:false});",
            "const blank=()=>({ts:[],custom:'',a:{},flav:null,who:'me',name:'',giver:'',w:{},msg:'',mode:'ai',age:false,perm:false,built:false,contact:'',sent:null});")

# the logo in the quiz header links to the homepage (progress is kept in localStorage)
q = sub1(q, '<span class=\\"wordmark\\">freako</span>',
            '<a class=\\"wordmark\\" href=\\"/\\" aria-label=\\"Freako home\\" style=\\"text-decoration:none\\">freak' + EYE_JS + '</a>')
# the story preview bar and quiz styles use the logo too
q = sub1(q, '<span class="wordmark" style="font-size:19px">freako</span>', '<span class="wordmark" style="font-size:19px" role="img" aria-label="freako">freak' + EYE + '</span>')
q = sub1(q, WM_RULE, WM_RULE + WORDMARK_CSS)

# consent step: contact field, privacy link, honeypot, photo guard
old_consent_start = "  consent(scr,bar){\n    scr.innerHTML=`<div class=\"eyebrow\">Before we build it</div><h2 class=\"qh\">Two quick checks</h2>"
q = sub1(q, old_consent_start,
 "  consent(scr,bar){\n    if(photos.length<3){toast('Add your photos again, please');go(steps().findIndex(s=>s.id==='photos'));return;}\n"
 "    scr.innerHTML=`<div class=\"eyebrow\">Last step</div><h2 class=\"qh\">Where should we send ${gift()?'the':'your'} story?</h2>"
 "<div class=\"field\"><label for=\"f-contact\">Your email or WhatsApp number</label>${textField('f-contact',S.contact,'you@example.com or 98765 43210',80)}"
 "<small class=\"hint\" style=\"margin:0\">Only used to send ${gift()?'you the':'your'} story. No spam.</small></div>"
 "<input type=\"text\" id=\"f-hp\" tabindex=\"-1\" autocomplete=\"off\" aria-hidden=\"true\" style=\"position:absolute;left:-9999px;width:1px;height:1px;opacity:0\">")
q = sub1(q, "    const ok=()=>S.age&&S.perm;\n    const n=nextBtn(bar,'Build the story',ok(),()=>{S.built=false;save();go(idx+1)});",
 "    const okC=()=>/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(S.contact.trim())||/^(\\+?91[\\s-]?)?[6-9]\\d{4}[\\s-]?\\d{5}$/.test(S.contact.trim());\n"
 "    const ok=()=>S.age&&S.perm&&okC();\n"
 "    const n=nextBtn(bar,'Send my story',ok(),()=>{HP=$('#f-hp').value;S.built=false;S.sent=null;save();go(idx+1)});\n"
 "    scr.insertAdjacentHTML('beforeend',`<p class=\"hint\">By sending, you agree to the <a href=\"/terms/\" target=\"_blank\" rel=\"noopener\">Terms</a> and <a href=\"/privacy/\" target=\"_blank\" rel=\"noopener\">Privacy policy</a>.</p>`);\n"
 "    $('#f-contact').setAttribute('autocomplete','email');$('#f-contact').setAttribute('inputmode','email');\n"
 "    $('#f-contact').oninput=e=>{S.contact=e.target.value;n.disabled=!ok();save()};")

# done step: real submission instead of the simulated build
old_done = q[q.index("  done(scr,bar){"): q.index("function buildPayload(){")]
new_done = r"""  done(scr,bar){
    if(!S.built){$('#back').disabled=true;
      let sent=null,err=null,anim=false;
      const fin=()=>{if(!anim||(sent==null&&err==null))return;
        if(err){S.built=false;save();showErr(scr,bar,err);return}
        S.built=true;S.sent=sent;save();track('story_submit',{freaks:S.ts.length,for:S.who});render();};
      submitStory().then(id=>{sent=id||'ok';fin()},e=>{err=e;fin()});
      runBuild(scr,()=>{anim=true;fin()});return;}
    scr.innerHTML=`<div class="eyebrow">Sent to Freako</div>
      <h2 class="qh">${gift()?esc(S.name)+"'s story is on its way":"You're in, "+esc(S.name)}</h2>
      <p class="note">Your answers and photos reached Freako. We'll message you at <b>${esc(S.contact)}</b> when ${gift()?'the':'your'} story is ready to view. Each story is made by hand, so give it a little time.</p>
      <ol class="chapters">${S.ts.map((k,i)=>{const w=W(k);return `<li><span class="eyebrow">World ${i+1} · ${esc(nameOf(k))}</span><p>${esc(w.mem)}</p><p class="none">${esc(w.feel.join(' · '))}${w.with?' · with '+esc(w.with):''}</p></li>`}).join('')}
        <li><span class="eyebrow">${gift()?'The letter':'The last page'}</span><p>${esc(S.msg)}</p></li></ol>
      <p class="hint">Follow <a href="https://www.instagram.com/getfreako/" target="_blank" rel="noopener">@getfreako</a> on Instagram for new worlds and stories.</p>`;
    const r=document.createElement('button');r.className='btn ghost';r.type='button';r.textContent='Make another';
    r.onclick=()=>{photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];star=0;S=blank();unlocked=false;try{localStorage.removeItem('freako-quiz-v2')}catch(e){};go(0)};
    bar.appendChild(r);
    const sh=document.createElement('button');sh.className='btn ghost';sh.type='button';sh.textContent='Tell a friend';
    sh.onclick=()=>{const url='https://getfreako.com/?ref=share',m='Freako turns what you love into an animated story page. Try it: ';track('share',{from:'quiz_done'});
      if(navigator.share)navigator.share({title:'Freako',text:m,url}).catch(()=>{});else window.open('https://wa.me/?text='+encodeURIComponent(m+url),'_blank','noopener')};
    bar.appendChild(sh);
    nextBtn(bar,'See a rough preview',photos.length>0,()=>openStory(S,photos,star,false));
  }
};
function showErr(scr,bar,e){
  scr.innerHTML=`<div class="eyebrow">Not sent yet</div><h2 class="qh">That didn't go through</h2>
    <p class="note">Your answers are still here. Check your internet connection and try again. If it keeps failing, message us on Instagram <a href="https://www.instagram.com/getfreako/" target="_blank" rel="noopener">@getfreako</a>.</p>`;
  bar.innerHTML='';$('#back').disabled=false;
  nextBtn(bar,'Try again',true,()=>{S.built=false;save();render()});
  try{console.warn('Freako submit failed',e)}catch(_){}
}
let HP='';
function track(n,p){try{if(window.gtag)gtag('event',n,p||{})}catch(e){}}
function shrink(f){return new Promise(res=>{
  const fallback=()=>{if(f.size>3.5e6)return res(null);const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>res(null);r.readAsDataURL(f)};
  const img=new Image(),u=URL.createObjectURL(f);
  img.onload=()=>{try{const m=1600,s=Math.min(1,m/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.82).split(',')[1])}catch(e){URL.revokeObjectURL(u);fallback()}};
  img.onerror=()=>{URL.revokeObjectURL(u);fallback()};img.src=u;})}
async function submitStory(){
  const EP=window.FREAKO_ENDPOINT; if(!EP) throw new Error('No endpoint configured');
  const payload=buildPayload(); payload.contact=S.contact.trim(); payload.coverIndex=star; payload.page=location.pathname; try{payload.ref=localStorage.getItem('freako-ref')||''}catch(e){}
  const imgs=(await Promise.all(photos.map(p=>p.file?shrink(p.file):null))).filter(Boolean).map(d=>({data:d}));
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),90000);
  try{
    const r=await fetch(EP,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({payload,photos:imgs,website:HP}),signal:ctl.signal});
    const j=await r.json(); if(!j.ok) throw new Error(j.error||'Not saved'); return j.id;
  } finally {clearTimeout(t)}
}

"""
q = q.replace(old_done, new_done)
q = sub1(q, "const items=['Reading your memories',...S.ts.map((k,i)=>`Building world ${i+1}: ${nameOf(k)}`),gift()?'Writing the letter':'Writing the last page','Painting the cover'];",
            "const items=['Packing your memories',...S.ts.map((k,i)=>`Saving world ${i+1}: ${nameOf(k)}`),gift()?'Folding the letter':'Adding the last page','Uploading your photos','Sending it to Freako'];")
q = sub1(q, "scr.innerHTML=`<div class=\"eyebrow\">Building</div><h2 class=\"qh\">Making ${esc(S.name||'your')}'s story</h2>",
            "scr.innerHTML=`<div class=\"eyebrow\">Sending</div><h2 class=\"qh\">Sending ${esc(S.name||'your')}'s story</h2>")
q = sub1(q, '<p class="s-note rv">Prototype: world headlines are draft templates and photos get a simple filter. The real app paints the photos with AI.</p>',
 "${isSample?'<p class=\"s-note rv\">An example story with made-up people. Yours is made from your own memories and photos.</p>':'<p class=\"s-note rv\">A rough preview made on your phone. Freako paints the real story from your photos.</p>'}")
# mock payment -> beta note
q = re.sub(r"\$\{locked\?`<div class=\"unlock gut\"><div><strong>₹299</strong>.*?</div>`:''\}",
           "${locked?`<div class=\"unlock gut\"><div><strong>Rough preview</strong>Made on your phone. Freako paints the real story and sends you the link.</div></div>`:''}", q, count=1, flags=re.S)
assert '₹299' not in q and 'Unlock every world' not in q, 'price left in quiz'
q = sub1(q, "const u=$('#s-unlock'); if(u)u.onclick=()=>{unlocked=true;toast('Payment is mocked. Story unlocked.');openStory(D,P,starI,false)};", "")
for _w in ['mocked','Prototype','What the engine receives']:
    assert _w not in q, _w
# analytics hooks
q = sub1(q, "FQ.open=(t,sample)=>{", "FQ.open=(t,sample)=>{\n  track(sample?'example_open':'quiz_open',{freak:t==null?'none':String(t)});")
REF_JS = ("try{var _u=new URLSearchParams(location.search),_r=_u.get('ref')||_u.get('utm_source');"
          "if(_r&&!localStorage.getItem('freako-ref'))localStorage.setItem('freako-ref',_r.slice(0,40))}catch(e){}\n")  # remember who sent the visitor (first touch)
quiz_out = f"/* Freako quiz and story builder. Generated by tools/build.py from freako-page.html; edit the source, not this file. */\nwindow.FREAKO_ENDPOINT={json.dumps(CFG['endpoint'])};\n" + REF_JS + q
(SITE / 'js').mkdir(exist_ok=True)
(SITE / 'js' / 'quiz.js').write_text(quiz_out)

# ---------------------------------------------------------------- shared head / footer
def head(title, desc, path, image='/img/og-image.jpg', extra='', ld=None, robots='index,follow'):
    url = CFG['origin'] + path
    ga = ''
    if CFG.get('ga_id'):
        # Google tag exactly as Google Analytics gave it for this property (container tag, no config call needed)
        ga = (f'<script async src="https://www.googletagmanager.com/gtm.js?id={CFG["ga_id"]}"></script>\n'
              f'<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag("js",new Date());</script>\n')
    lds = ''.join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>\n' for x in (ld or []))
    return f'''<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#070908">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Freako">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{CFG['origin']}{image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{CFG['origin']}{image}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{ga}{lds}{extra}'''

ORG = {"@context": "https://schema.org", "@type": "Organization", "@id": CFG['origin'] + "/#org", "name": "Freako",
       "url": CFG['origin'] + "/", "logo": CFG['origin'] + "/icons/icon-512.png", "email": CFG['email'],
       "sameAs": [CFG['instagram_url']],
       "address": {"@type": "PostalAddress", "addressLocality": CFG['city'], "addressRegion": CFG['state'], "addressCountry": "IN"},
       "areaServed": "IN"}

TPL = {k: (ROOT / 'tools' / 'templates' / f'{k}.html').read_text() for k in ['footer']}
def fill(s):
    for k, v in CFG.items():
        s = s.replace('{{' + k + '}}', str(v))
    return s.replace('{{footer}}', fill_footer())
def fill_footer():
    s = TPL['footer']
    for k, v in CFG.items():
        s = s.replace('{{' + k + '}}', str(v))
    return s

# ---------------------------------------------------------------- Gopi's story page
g = page
g = re.sub(r'<title>[^<]*</title>\n?', '', g, count=1)
g = g.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '').replace('<meta name="robots" content="noindex">\n', '')
g = re.sub(r'(<link rel="preconnect" href="https://fonts.googleapis.com">\n)', '', g, count=1)
g = re.sub(r'(<script src="https://(cdnjs|cdn\.jsdelivr)[^"]+"></script>\n?)+', '<script src="/js/three-r128-bundle.js"></script>\n', g)
g = g.replace('src="img/', 'src="/img/').replace('url(img/', 'url(/img/').replace("'img/", "'/img/").replace('"img/${', '"/img/${').replace('src="img/${', 'src="/img/${')
assert 'cdnjs' not in g and 'jsdelivr' not in g
g = sub1(g, '<div class="price"><div><strong>₹299</strong>Free preview. Pay only to unlock and publish.</div>',
            '<div class="price"><div><strong>Free</strong>No payment, no login. About 5 minutes.</div>')
# the Freako logo always links to the homepage
g = sub1(g, '<a class="brand" href="#top"><span class="wordmark">freako</span>', '<a class="brand" href="/" aria-label="Freako home"><span class="wordmark">freak' + EYE + '</span>')
g = sub1(g, '<footer class="gutter"><span><span class="wordmark">freako</span>',
            '<footer class="gutter"><span><a class="wordmark" href="/" aria-label="Freako home" style="text-decoration:none">freak' + EYE + '</a>')
g = sub1(g, WM_RULE, WM_RULE + WORDMARK_CSS)
# the example story must not present its subject as Freako's maker (owner's policy): the last camp is about the climb, not about Freako
g = sub1(g, "title: 'Freako', text: 'A page for whatever you are a freak for. This one is his. The next one could be yours.' }",
            "title: 'Still climbing', text: 'New trails, new courts, new things to fix. This story is his. The next one could be yours.' }")
# the example story is about what Gopi loves, not his software work (owner's policy): drop the websites world,
# the client sites and the software-career lines; four worlds remain
g = sub1(g, '  <li><a href="#web" data-sec="web"><span>Websites</span></a></li>\n', '')
g = sub1(g, 'A Freako page <i>built from 5 answers</i>', 'A Freako page <i>built from 4 answers</i>')
g = sub1(g, '<span class="chip">Cricket</span><span class="chip">Building websites</span>', '<span class="chip">Cricket</span>')
g = sub1(g, "'From a repair bench in Erode to building the web.'", "'From a repair bench in Erode to the mountains and back.'")
g = g.replace("'5 worlds ready. Scroll down'", "'4 worlds ready. Scroll down'")
assert '5 worlds ready' not in g
g = sub1(g, "['Repair bench', 'Trekking', 'Badminton', 'Cricket', 'Websites']", "['Repair bench', 'Trekking', 'Badminton', 'Cricket']")
g = sub1(g, '<article class="cap"><div class="eyebrow">The switch <i>November 2020</i></div><h2>Then the circuits turned into code.</h2><p>He moved into software. Same job, different tools: once he fixed broken phones; now he fixes and builds websites.</p></article>',
            '<article class="cap"><div class="eyebrow">The habit <i>since then</i></div><h2>The bench taught him how to look.</h2><p>Whatever breaks now, a plan, a bad day, a lost match, he opens it up and finds the cause first.</p></article>')
g = sub1(g, "label: 'The switch', when: 'Nov 2020', title: 'Crossing into software', text: 'He left hardware behind and walked across into code: an internship, then a full-stack role.' }",
            "label: 'The bridge', when: 'next', title: 'Crossing over', text: 'Every trail has a bridge you cross before you can see the other side. He crossed it anyway.' }")
g = sub1(g, "label: 'Lessons', when: '2021–2025', title: 'Six years of shipping', text: 'E-commerce products, payment integrations, interactive interfaces, and two promotions along the way.' }",
            "label: 'Lessons', when: 'the long middle', title: 'Climbing in the fog', text: 'Some stretches have no view. Keep walking, and the valley opens up.' }")
g = sub1(g, "label: 'What drives me', when: 'always', title: 'Make it actually work', text: 'For the shop owner who needs orders, and the team that needs it shipped. Find the real problem, then fix it.' }",
            "label: 'What drives him', when: 'always', title: 'Find the real problem', text: 'Same habit as the repair bench: look closely, find what is really wrong, then fix it.' }")
g, n = re.subn(r'<section class="world" id="web".*?</section>\n\n', '', g, flags=re.S); assert n == 1
g, n = re.subn(r'  /\* ===== web world: a site assembles itself ===== \*/.*?\n  }\n\n', '', g, flags=re.S); assert n == 1
g = sub1(g, 'hobbiesTick(); webTick(); navTick();', 'hobbiesTick(); navTick();')
g, n = re.subn(r'/\* web world \*/\n(#web[^\n]*\n)+', '', g); assert n == 1
g, n = re.subn(r'  #web [^\n]*\n', '', g); assert n == 2
assert '#web' not in g and 'webTick' not in g and 'Mehar' not in g, 'web world left over'
# the site is live: the footer invites visitors to make their own instead of saying "coming soon"
g = sub1(g, '&nbsp; Made with Freako · getfreako.com is coming soon</span>', '&nbsp; Made with Freako · <a href="/" style="color:inherit">Make yours at getfreako.com</a></span>')
# the eye mark above the "Your turn" call to action
g = sub1(g, '      <div class="eyebrow">Your turn</div>', '      ' + EYE.replace('<svg ', '<svg class="eye-mark" ', 1) + '\n      <div class="eyebrow">Your turn</div>')
# phones: multi-line labels (world/camp eyebrows) overlapped at line-height 1; tighten small screens
PHONE_CSS = ('<style>@media (max-width:820px){.eyebrow{flex-wrap:wrap;row-gap:4px;line-height:1.35;letter-spacing:.1em}.eyebrow i{white-space:nowrap}.caption .eyebrow,.hobby .eyebrow,.copy .eyebrow{text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 12px rgba(0,0,0,.8)}}'
             '@media (max-width:380px){.ccard{grid-template-columns:84px minmax(0,1fr)}.ccard .body{padding:12px;gap:6px}.ccard h3{font-size:18px}'
             '.ccard p{font-size:13px}.play-card{padding:10px 12px}.play-card .score strong{font-size:22px}.lines li{font-size:14px}}'
             '@media (max-width:300px){.ccard{grid-template-columns:1fr}.ccard figure{display:none}}</style>')
g = sub1(g, '</style>', '</style>\n' + PHONE_CSS) if g.count('</style>') == 1 else g.replace('</style>', '</style>\n' + PHONE_CSS, 1)
i = g.index('</style>') + len('</style>')
gopi_ld = [ORG, {"@context": "https://schema.org", "@type": "ProfilePage", "url": CFG['origin'] + "/gopi/",
           "name": "Gopi Sekar's Freako story", "isPartOf": {"@id": CFG['origin'] + "/#website"},
           "mainEntity": {"@type": "Person", "name": CFG['owner'], "homeLocation": {"@type": "Place", "name": f"{CFG['city']}, {CFG['state']}"},
                          "knowsAbout": ["Phone and laptop repair", "Trekking", "Badminton", "Cricket"]}},
           {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
               {"@type": "ListItem", "position": 1, "name": "Freako", "item": CFG['origin'] + "/"},
               {"@type": "ListItem", "position": 2, "name": "Gopi's story", "item": CFG['origin'] + "/gopi/"}]}]
gopi_head = head("Gopi's Freako story: repair bench, treks, badminton, cricket | Freako",
                 "An example Freako story page: four animated worlds built from what Gopi from Erode loves: fixing phones, trekking, badminton and cricket. Make yours free.",
                 "/gopi/", image='/img/og-image.jpg', ld=gopi_ld)
g = gopi_head + g[:i] + '\n</head>\n<body>' + g[i:]
g = g.rstrip() + '\n<div id="fq-host" hidden></div>\n<script src="/js/quiz.js"></script>\n</body>\n</html>\n'
(SITE / 'gopi').mkdir(exist_ok=True)
(SITE / 'gopi' / 'index.html').write_text(g)

# ---------------------------------------------------------------- templated pages
FAQ = json.loads((ROOT / 'tools' / 'faq.json').read_text())
faq_html = ''.join(f'<details class="faq-item"><summary>{x["q"]}</summary><p>{x["a"]}</p></details>\n' for x in FAQ)
faq_ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
    {"@type": "Question", "name": x['q'], "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', x['a'])}} for x in FAQ]}
site_ld = {"@context": "https://schema.org", "@type": "WebSite", "@id": CFG['origin'] + "/#website", "name": "Freako", "url": CFG['origin'] + "/",
           "publisher": {"@id": CFG['origin'] + "/#org"}, "inLanguage": "en-IN"}
service_ld = {"@context": "https://schema.org", "@type": "Service", "name": "Freako story page",
              "serviceType": "Personalised animated story website", "provider": {"@id": CFG['origin'] + "/#org"}, "areaServed": "IN",
              "description": "A personalised, animated story web page about what someone loves, built from a short quiz, their memories and photos. Made for yourself or as a gift.",
              "offers": {"@type": "Offer", "price": "0", "priceCurrency": "INR", "description": "Free right now, no login"}}

# ---------------------------------------------------------------- SEO guide pages (tools/guides/*.html)
# Each file starts with <!--meta {json} --> (title, desc, eyebrow, h1, crumb, image, faq[, quiz]) followed by the article body.
UPDATED_ISO = "2026-12-16"
UPDATED_HUMAN = "16 December 2026"
GUIDE_ORDER = ['birthday-website', 'birthday-wishes-in-tamil', 'birthday-wishes-in-hindi', 'gift-for-best-friend', 'birthday-surprise-for-husband', 'birthday-surprise-for-wife', 'birthday-surprise-for-girlfriend',
               'birthday-surprise-for-boyfriend', 'farewell-gift-for-colleague', 'gift-for-cricket-lover']
GUIDES = []
for slug in GUIDE_ORDER:
    raw = (ROOT / 'tools' / 'guides' / f'{slug}.html').read_text()
    m = re.match(r'<!--meta (\{.*?\}) -->\n', raw, flags=re.S)
    assert m, f'missing meta in {slug}'
    meta = json.loads(m.group(1)); meta['slug'] = slug; meta['body'] = raw[m.end():]
    GUIDES.append(meta)

def strip_tags(x):
    return re.sub('<[^>]+>', '', x)

IMG_SIZES = {'cricket': (800, 589), 'badminton': (800, 589), 'valley': (800, 447), 'bench': (800, 479), 'camp0': (960, 720)}
guide_cards = ''.join(
    f'    <li><a href="/{g["slug"]}/"><span class="eyebrow">{g["eyebrow"]}</span><strong>{strip_tags(g["h1"])}</strong><span>{g["desc"]}</span></a></li>\n'
    for g in GUIDES)
TOP = (ROOT / 'tools' / 'templates' / '_top_plain.html').read_text()
TAIL = '{{footer}}\n<div id="fq-host" hidden></div>\n<script src="/js/quiz.js"></script>\n</body>\n</html>\n'
AUTHOR = {"@type": "Organization", "name": "Freako", "url": CFG['origin'] + "/"}  # never name a person as Freako's maker (owner's policy)

def crumbs_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": CFG['origin'] + u} for i, (n, u) in enumerate(items)]}

def write_page(rel, html):
    dest = SITE / rel / 'index.html'
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(html)

for g in GUIDES:
    path = f'/{g["slug"]}/'
    stem = g['image'].rsplit('/', 1)[1].split('.')[0]
    img800 = f'/img/{stem}-800.webp' if stem != 'camp0' else g['image']
    w, h = IMG_SIZES[stem]
    faq_items = ''.join(f'<details class="faq-item"><summary>{x["q"]}</summary><p>{x["a"]}</p></details>\n' for x in g['faq'])
    related = ''.join(f'<li><a href="/{o["slug"]}/">{strip_tags(o["h1"])}</a></li>' for o in GUIDES if o['slug'] != g['slug'])
    quiz = g.get('quiz', '')
    speak_qs = g.get('speak', '')
    body = f'''<main id="main" class="w"><article class="prose guide">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Freako</a> <span aria-hidden="true">›</span> <a href="/ideas/">Gift ideas</a> <span aria-hidden="true">›</span> <span>{g["crumb"]}</span></nav>
<span class="eyebrow">{g["eyebrow"]}</span>
<h1>{g["h1"]}</h1>
<p class="meta">By the Freako team · Updated {UPDATED_HUMAN}</p>
<figure class="g-hero"><img src="{img800}" width="{w}" height="{h}" alt="A painted world from a Freako story page" fetchpriority="high"></figure>
{g["body"]}
<aside class="cta-box" aria-label="Make a Freako story">
  <h2>Make them a story page</h2>
  <p>Pick what they love, take the 10-tap quiz, add 3 to 5 photos and write the last page. Or skip the typing and just speak, in English, Tamil or Hindi. Free, no login.</p>
  <div class="cta"><button class="btn solid" type="button" data-quiz="{quiz}">Start the freak quiz</button><a class="btn ghost" href="/speak/{speak_qs}">🎙 Just speak it</a></div>
</aside>
<h2>Questions people ask</h2>
<div class="faq">
{faq_items}</div>
<h2>More ideas</h2>
<ul class="related">{related}</ul>
</article></main>
'''
    ld = [ORG,
          {"@context": "https://schema.org", "@type": "Article", "headline": strip_tags(g['h1']), "description": g['desc'],
           "image": CFG['origin'] + img800, "datePublished": UPDATED_ISO, "dateModified": UPDATED_ISO, "inLanguage": "en-IN",
           "author": AUTHOR, "publisher": {"@id": CFG['origin'] + "/#org"}, "mainEntityOfPage": CFG['origin'] + path},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
              {"@type": "Question", "name": x['q'], "acceptedAnswer": {"@type": "Answer", "text": strip_tags(x['a'])}} for x in g['faq']]},
          crumbs_ld([("Freako", "/"), ("Gift ideas", "/ideas/"), (g['crumb'], path)])]
    write_page(g['slug'], head(g['title'], g['desc'], path, ld=ld) + TOP + body + fill(TAIL))

# hub page
hub_body = f'''<main id="main" class="w"><article class="prose guide">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Freako</a> <span aria-hidden="true">›</span> <span>Gift ideas</span></nav>
<span class="eyebrow">Gift ideas</span>
<h1>Personal gift and surprise <em>ideas</em></h1>
<p class="answer"><strong>In short:</strong> the gifts people remember are about what they love. These guides help you plan a birthday surprise, a farewell or a gift for a passion, and show how to turn it into a Freako story page: an animated website built from your memories and photos.</p>
<ul class="guide-grid">
{guide_cards}</ul>
</article></main>
'''
hub_ld = [ORG, {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Gift ideas | Freako", "url": CFG['origin'] + "/ideas/",
          "mainEntity": {"@type": "ItemList", "itemListElement": [
              {"@type": "ListItem", "position": i + 1, "url": f'{CFG["origin"]}/{g["slug"]}/', "name": strip_tags(g['h1'])} for i, g in enumerate(GUIDES)]}},
          crumbs_ld([("Freako", "/"), ("Gift ideas", "/ideas/")])]
write_page('ideas', head('Gift ideas: birthday surprises and farewells | Freako',
                         'Personal gift and surprise ideas for a husband, wife, girlfriend, boyfriend, colleague or cricket lover, and how to make a birthday website about what they love.',
                         '/ideas/', ld=hub_ld) + TOP + hub_body + fill(TAIL))

pages = [
  ('index', '/', "Freako: personalised story website about what you love",
   "Turn what you or someone you love is a freak for, like cricket, books, travel or pets, into a personalised animated story website. Type or just speak in English, Tamil or Hindi. A unique birthday gift, made in India.",
   [ORG, site_ld, service_ld, faq_ld]),
  ('privacy', '/privacy/', 'Privacy policy: how Freako handles your photos | Freako', 'How Freako collects, uses and protects your answers, photos and contact details.', [ORG]),
  ('terms', '/terms/', 'Terms of use for Freako story pages | Freako', 'The terms for using Freako story pages and voice stories.', [ORG]),
  ('speak', '/speak/', 'Voice story: just speak in Tamil, Hindi or English | Freako',
   'No typing. Talk for a minute about what you or someone you love is a freak for, in English, Tamil or Hindi, and Freako turns your words into a story page.',
   [ORG, crumbs_ld([("Freako", "/"), ("Voice story", "/speak/")])]),
  ('404', '/404.html', 'Page not found | Freako', 'This page does not exist on Freako.', []),
]
for name, path, title, desc, ld in pages:
    body = fill((ROOT / 'tools' / 'templates' / f'{name}.html').read_text()).replace('{{faq}}', faq_html).replace('{{guide_cards}}', guide_cards)
    robots = 'noindex' if name == '404' else 'index,follow'
    pre = ('<link rel="preload" as="image" href="/img/cricket.webp" imagesrcset="/img/cricket-800.webp 800w, /img/cricket.webp 1288w" imagesizes="(max-width:860px) 100vw, 45vw" fetchpriority="high">\n'
           if name == 'index' else '')
    out = head(title, desc, path, ld=ld, robots=robots, extra=pre) + body
    dest = SITE / ('index.html' if name == 'index' else '404.html' if name == '404' else f'{name}/index.html')
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(out)
# ---------------------------------------------------------------- sitemap (the fitness app keeps its own, listed in robots.txt)
TOOLS_ISO = '2026-12-31'  # docs/tools/, docs/desk/, docs/build/ and docs/pipeline/ are hand-kept, not generated: change this when they change
urls = ['/', '/speak/', '/ideas/'] + [f'/{g["slug"]}/' for g in GUIDES] + ['/gopi/', '/privacy/', '/terms/']
(SITE / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{CFG["origin"]}{u}</loc><lastmod>{UPDATED_ISO}</lastmod></url>\n' for u in urls)
    + ''.join(f'  <url><loc>{CFG["origin"]}{u}</loc><lastmod>{TOOLS_ISO}</lastmod></url>\n' for u in ['/tools/', '/desk/', '/build/', '/pipeline/']) + '</urlset>\n')
print('built', [p.name for p in SITE.rglob('*.html')])
