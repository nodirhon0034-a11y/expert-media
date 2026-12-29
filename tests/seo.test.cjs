const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const os=require('node:os');
const project=path.resolve(__dirname,'..');
const read=(r,p)=>fs.readFileSync(path.join(r,p),'utf8');
test('home links and article pages exist as HTML without JS',()=>{
 const home=read(project,'index.html');
 assert.match(home,/property="og:title"/); assert.match(home,/href="assets\/favicon.svg"/);
 const homeUrls=new Set([...home.matchAll(/href="(watch\/[a-z0-9-]+\.html)"/g)].map(x=>x[1]));
 assert.deepEqual([...homeUrls],['watch/welcome.html']);
 assert.doesNotMatch(home,/\bNamoyish\b|демо/iu);
 assert.match(home,/<p class="section-note" id="popular-empty">Подборка пока пуста\.<\/p>/);
 const urls=['welcome','ai','tech','history','science'].map(id=>`watch/${id}.html`);
 const titles=new Set();
 for(const url of new Set(urls)){
  const page=read(project,url);
  assert.match(page,/<article\b/); assert.equal((page.match(/<h1\b/g)||[]).length,1);
  assert.match(page,/<meta name="description" content="[^"<>]+"/);
  assert.match(page,/property="og:type" content="article"/);
  assert.match(page,/<img\b[^>]+alt="[^"<>]+"/);
  assert.match(page,/<time datetime="\d{4}-\d{2}-\d{2}"/);
  if(url!=='watch/welcome.html')assert.match(page,/<video\b[^>]+preload="none"/);
  assert.match(page,/<h2>О выпуске<\/h2>/);
  titles.add(page.match(/<title>([^<]+)<\/title>/)[1]);
 }
 assert.equal(titles.size,5);
 const {baseUrl}=JSON.parse(read(project,'seo.config.json'));
 if(baseUrl){
  const base=new URL(baseUrl);
  if(!base.pathname.endsWith('/'))base.pathname+='/';
  assert.ok(home.includes(`rel="canonical" href="${base.href}"`));
  const sitemap=read(project,'sitemap.xml');
  for(const route of ['',...new Set(urls)])assert.ok(sitemap.includes(`<loc>${new URL(route,base).href}</loc>`),route);
 }else assert.doesNotMatch(home,/rel="canonical"/);
});
test('deployment base generates absolute canonical, Open Graph and sitemap without requiring a backend',()=>{
 const dir=fs.mkdtempSync(path.join(process.env.TMPDIR||os.tmpdir(),'expert-seo-test-'));
 try {
  for(const name of ['index.html','videos.js','seo.config.json','build-seo.cjs','assets'])fs.cpSync(path.join(project,name),path.join(dir,name),{recursive:true});
  fs.writeFileSync(path.join(dir,'seo.config.json'),JSON.stringify({baseUrl:'https://example.test/media/'}));
  execFileSync(process.execPath,['build-seo.cjs'],{cwd:dir});
  const home=read(dir,'index.html'), page=read(dir,'watch/ai.html'), sitemap=read(dir,'sitemap.xml');
  assert.match(home,/rel="canonical" href="https:\/\/example\.test\/media\/"/);
  assert.match(page,/property="og:url" content="https:\/\/example\.test\/media\/watch\/ai\.html"/);
  assert.match(page,/property="og:image" content="https:\/\/example\.test\/media\/assets\/covers\/ai\.jpg"/);
  assert.equal((sitemap.match(/<loc>/g)||[]).length,6);
  assert.match(read(dir,'robots.txt'),/Sitemap: https:\/\/example\.test\/media\/sitemap\.xml/);
  fs.writeFileSync(path.join(dir,'seo.config.json'),'{"baseUrl":""}');
  execFileSync(process.execPath,['build-seo.cjs'],{cwd:dir});
  assert.equal(fs.existsSync(path.join(dir,'sitemap.xml')),false);
  assert.doesNotMatch(read(dir,'index.html'),/example\.test/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('welcome switches the YouTube player and direct link in both directions',()=>{
 const page=read(project,'watch/welcome.html');
 const ru='_zGNlIv2VRY',uz='_4g9ubApElI';
 assert.ok(page.includes(`src="https://www.youtube-nocookie.com/embed/${ru}"`));
 assert.ok(page.includes(`data-ru="${ru}" data-uz="${uz}"`));
 assert.ok(page.includes(`href="https://www.youtube.com/watch?v=${uz}" lang="uz"`));
 const panel={hidden:true}; let listener,stored='"uz"';
 const select={dataset:{ru,uz,titleUz:'Tanishing'},closest:()=>panel,addEventListener:(event,fn)=>{assert.equal(event,'change');listener=fn;}};
 const player={title:'Знакомьтесь',getAttribute(){return this.src;},setAttribute(_,v){this.src=v;}};
 const direct={};
 require('node:vm').runInNewContext(read(project,'watch-language.js'),{
  document:{querySelector:s=>({'#episode-language':select,'.episode-media iframe':player,'.episode-media iframe + p a':direct})[s]},
  localStorage:{getItem:()=>stored,setItem:(k,v)=>{assert.equal(k,'expert-media:lang');stored=v;}},
 });
 assert.equal(panel.hidden,false);
 assert.equal(select.value,'uz');
 assert.equal(player.src,`https://www.youtube-nocookie.com/embed/${uz}`);
 for(const [lang,id,title] of [['ru',ru,'Знакомьтесь'],['uz',uz,'Tanishing']]){
  select.value=lang;listener();
  assert.equal(player.src,`https://www.youtube-nocookie.com/embed/${id}`);
  assert.equal(direct.href,`https://www.youtube.com/watch?v=${id}`);
  assert.equal(player.title,title);assert.equal(stored,JSON.stringify(lang));
 }
});
