// Renders PNG icons and the social share image from the SVG sources.
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const site=process.argv[2];
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  const shot=async(html,w,h,out)=>{await p.setViewportSize({width:w,height:h});await p.setContent(html,{waitUntil:'networkidle'});await p.screenshot({path:path.join(site,out)});};
  const eyes=fs.readFileSync(path.join(site,'icons/eyes-dark.svg'),'utf8');
  const fav=fs.readFileSync(path.join(site,'icons/favicon.svg'),'utf8');
  const fav16=fs.readFileSync(path.join(site,'icons/fav16.svg'),'utf8');
  const box=(svg,s)=>`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg}`;
  for(const s of [180,192,512]) await shot(box(eyes,s),s,s,`icons/icon-${s}.png`);
  await shot(box(fav,32),32,32,'icons/fav-32.png'); await shot(box(fav,48),48,48,'icons/fav-48.png'); await shot(box(fav16,16),16,16,'icons/fav-16.png');
  const cricket='data:image/webp;base64,'+fs.readFileSync(path.join(site,'img/cricket.webp')).toString('base64');
  const og=`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Instrument+Sans:wght@500&display=swap">
  <style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#070908;color:#f5eee0;font-family:'Instrument Sans';position:relative;overflow:hidden}
  .pic{position:absolute;right:0;top:0;width:520px;height:630px;background:url(${cricket}) center/cover}
  .pic::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#070908 0%,rgba(7,9,8,.2) 45%,rgba(7,9,8,0) 100%)}
  .t{position:absolute;left:72px;top:70px;width:700px}
  .wm{font:800 64px/1 'Bricolage Grotesque';letter-spacing:-.04em;color:#f0913f;display:flex;align-items:baseline}
  .wm svg{height:.94em;width:auto;margin-left:.03em}
  h1{font:800 84px/.95 'Bricolage Grotesque';letter-spacing:-.04em;margin-top:70px}h1 em{font-style:normal;color:#f0913f}
  p{font-size:28px;color:#c9c3b6;margin-top:28px;max-width:600px;line-height:1.35}
  .tag{position:absolute;left:72px;bottom:60px;font:500 20px 'Instrument Sans';letter-spacing:.12em;text-transform:uppercase;color:#f0913f}</style>
  <div class="pic"></div><div class="t"><div class="wm">freak<svg viewBox="0 0 84 88"><ellipse cx="30" cy="54" rx="25" ry="33" fill="#f0913f"/><ellipse cx="20.5" cy="40" rx="9" ry="10.5" fill="#f5eee0"/><circle cx="39" cy="69" r="4.6" fill="#f5eee0"/><path d="M70 4 L73.2 13.8 L83 17 L73.2 20.2 L70 30 L66.8 20.2 L57 17 L66.8 13.8 Z" fill="#f5eee0"/></svg></div>
  <h1>Everyone is a <em>freak</em> for something.</h1><p>Turn what you love into an animated story page. For you, or as a gift.</p></div><div class="tag">getfreako.com · speak or type</div>`;
  await shot(og,1200,630,'img/og-image.png');
  await b.close();
})();
