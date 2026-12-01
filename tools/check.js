const { chromium, devices } = require('playwright');
const out=process.argv[2];
(async()=>{
 const b=await chromium.launch();
 for(const [n,o] of [['d',{viewport:{width:1440,height:900}}],['m',devices['iPhone 13']]]){
  const c=await b.newContext(o); const p=await c.newPage(); const errs=[];
  p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())});
  for(const u of ['/','/gopi/','/privacy/','/terms/','/nope']){
    await p.goto('http://localhost:8765'+u,{waitUntil:'load'}); await p.waitForTimeout(400);
    const sw=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.title]);
    console.log(n,u,JSON.stringify(sw));
    if(u==='/'||u==='/privacy/') await p.screenshot({path:`${out}/${n}${u.replace(/\//g,'_')}.png`,fullPage:true});
  }
  console.log(n,'errors',JSON.stringify(errs)); await c.close();
 }
 await b.close();
})();
