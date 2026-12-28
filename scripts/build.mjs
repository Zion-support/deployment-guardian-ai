import { readFileSync, writeFileSync } from 'node:fs';
const read = name => readFileSync(new URL(name, import.meta.url),'utf8');
const data=JSON.parse(read('./locales.json'));
const css=read('./style.css');
const legacy=read('./original-product-overview.txt').trim();
const related=read('./original-related.txt').trim();
const site='https://ziontechgroup.com';
const base=site+'/deployment-guardian-ai/';
const network=site+'/zion-app-network/';
const route=l=>l.route?'index-'+l.route+'.html':'';
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const [lang,l] of Object.entries(data)){
 const [title,heading,intro,scenario,example,c1,c2,c3,evidence,dir,nav,cta,overview,resources,home]=l.copy.map(esc);
 const en=lang==='en';
 const directory=network+'directory-'+l.directory+'.html';
 const networkCta=en ? network : directory;
 const networkCtaLanguage=en ? '' : ' hreflang="'+lang+'"';
 const seo=Object.entries(data).map(([k,v])=>'<link rel="alternate" hreflang="'+k+'" href="'+base+route(v)+'">');
 const choices=Object.entries(data).map(([k,v])=>'<a hreflang="'+k+'" lang="'+k+'" href="./'+route(v)+'"'+(k===lang?' aria-current="page"':'')+'>'+esc(v.language)+'</a>');
 const discovery=site+'/'+(en?'en':l.directory)+'/discovery/#dq';
 const guide=network+'app-network-operations-evidence-checklist-2026'+(l.route?'-'+l.route:'')+'.html#before-work';
 const html=['<!doctype html>','<html lang="'+lang+'">','<head>','<meta charset="utf-8">','<meta name="viewport" content="width=device-width, initial-scale=1">','<title>'+title+' | Zion Tech Group</title>','<meta name="description" content="'+intro+'">','<link rel="canonical" href="'+base+route(l)+'">',...seo,'<link rel="alternate" hreflang="x-default" href="'+base+'">','<style>'+css.trim()+'</style>','</head>','<body>',
  '<header><h1>'+title+'</h1><p>'+heading+'</p><nav class="languages" aria-label="'+nav+'">'+choices.join('')+'</nav><a id="network-cta" class="cta" href="'+networkCta+'"'+networkCtaLanguage+'>'+cta+'</a></header>',
  '<main><section aria-labelledby="rollout-example" class="main-section"><div class="example"><h2 id="rollout-example" tabindex="-1">'+scenario+'</h2><p>'+intro+'</p><p>'+example+'</p><ol><li>'+c1+'</li><li>'+c2+'</li><li>'+c3+'</li></ol>',
  '<p><a id="field-evidence" href="'+guide+'" hreflang="'+lang+'">'+evidence+'</a></p></div><p><a id="directory-return" href="'+directory+'" hreflang="'+lang+'">'+dir+'</a></p><p id="discovery-handoff"><a id="free-discovery" href="'+discovery+'" lang="'+lang+'" hreflang="'+lang+'">'+esc(l.discoveryLink)+'</a>. '+esc(l.discoveryNote)+'</p></section>',
  '<section class="overview"><details'+(en?' open':'')+'><summary>'+overview+'</summary><div lang="en">'+legacy+'</div></details></section>',
  '<section><h2>'+resources+'</h2><div class="grid">'+related.replace('Zion Tech Group Homepage',home)+'</div></section></main>',
  '<footer>© 2026 Zion Tech Group — <a href="'+site+'">ziontechgroup.com</a></footer>','</body>','</html>',''].join('\n');
 const file=new URL('../'+(route(l)||'index.html'),import.meta.url);
 if(process.argv.includes('--check')){
  if(readFileSync(file,'utf8')!==html)throw Error('Regenerate '+file.pathname);
 }else writeFileSync(file,html);
}
