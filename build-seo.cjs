// Generates static pages from the same catalog used by the browser. No packages required.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = __dirname;
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const write = (name,value) => fs.writeFileSync(path.join(root,name),value,'utf8');
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories = {tech:'Технологии',ai:'Искусственный интеллект',inventions:'Изобретения',facts:'Удивительные факты',history:'Загадки истории',business:'Бизнес-идеи',science:'Научные открытия'};
const {baseUrl=''}=JSON.parse(read('seo.config.json'));
let base=null;
if(baseUrl){
  base=new URL(baseUrl);
  if(!/^https?:$/.test(base.protocol)||base.username||base.password||base.search||base.hash)throw Error('baseUrl должен быть публичным HTTP(S)-адресом без параметров и фрагмента');
  if(!base.pathname.endsWith('/'))base.pathname+='/';
}
const absolute = url => new URL(url,base).href;
const source = vm.runInNewContext(`${read('videos.js')}\nEXPERT_VIDEOS`,Object.create(null),{timeout:1000});
if(!Array.isArray(source))throw Error('EXPERT_VIDEOS должен быть массивом');
const seen=new Set();
function localFile(value,folder,extensions){
  if(typeof value!=='string'||!value.startsWith(folder))return false;
  const name=value.slice(folder.length);
  return /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.[a-z0-9]+$/i.test(name)&&extensions.test(name)&&fs.statSync(path.join(root,value),{throwIfNoEntry:false})?.isFile();
}
function youtubeId(value){
  if(typeof value!=='string')return null;
  let url;try{url=new URL(value);}catch{return null;}
  if(url.protocol!=='https:'||url.port||url.username||url.password)return null;
  const parts=url.pathname.split('/').filter(Boolean);
  let id;
  if(url.hostname==='youtu.be'&&parts.length===1)id=parts[0];
  if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(url.hostname)){
    if(url.pathname==='/watch')id=url.searchParams.get('v');
    else if(parts.length===2&&['embed','shorts','live'].includes(parts[0]))id=parts[1];
  }
  return /^[\w-]{11}$/.test(id??'')?id:null;
}
const data=source.map(row=>{
  if(!row||typeof row!=='object')throw Error('Некорректная запись videos.js');
  const {id,title,description,category,date,cover,url,platform}=row;
  const stamp=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?new Date(`${date}T00:00:00Z`):null;
  const yt=platform==='youtube'?youtubeId(url):null;
  const ytUz=row.urlUz===undefined?null:youtubeId(row.urlUz);
  if(row.urlUz!==undefined&&(!yt||!ytUz))throw Error(`Некорректная ссылка YouTube для узбекской версии: ${id}`);
  if(typeof id!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)||seen.has(id)||typeof title!=='string'||!title.trim()||typeof description!=='string'||!description.trim()||!Object.hasOwn(categories,category)||!stamp||!Number.isFinite(stamp.valueOf())||stamp.toISOString().slice(0,10)!==date||!localFile(cover,'assets/covers/',/\.(jpg|jpeg|png|webp|avif|gif)$/i)||!(yt||(platform==='local'&&localFile(url,'assets/video/',/\.mp4$/i))))throw Error(`Некорректная запись или отсутствует медиафайл: ${id}`);
  seen.add(id);
  const format=new Intl.DateTimeFormat('ru',{dateStyle:'medium',timeZone:'UTC'});
  return {...row,yt,ytUz,webImage:localFile(row.webCover,'assets/covers/',/\.webp$/i)?row.webCover:cover,source:yt?`https://www.youtube.com/watch?v=${yt}`:url,page:`watch/${id}.html`,label:categories[category],dateText:format.format(stamp),alt:typeof row.coverAlt==='string'&&row.coverAlt.trim()?row.coverAlt:`Обложка выпуска «${title}»`};
}).sort((a,b)=>b.date.localeCompare(a.date));
const published=data.filter(row=>row.demo!==true);
const home=published.length?published:data;
const feature=home.find(row=>row.featured===true)??home[0];
const latest=home.filter(row=>row!==feature||row.popular!==true||home.length===1);
const popular=home.filter(row=>row.popular===true);
const homeTitle='EXPERT MEDIA — видео о технологиях, науке и истории';
const homeDescription='Познавательные видео EXPERT MEDIA: искусственный интеллект, технологии, изобретения, история, наука и бизнес. Смотрите выпуски и читайте краткие разборы.';
const meta=(attribute,key,value)=>`<meta ${attribute}="${key}" content="${esc(value)}">`;
function seo({title,description,kind,route,cover,alt,prefix='',date}){
  const lines=[`<title>${esc(title)}</title>`,meta('name','description',description),`<link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">`,meta('property','og:type',kind),meta('property','og:site_name','EXPERT MEDIA'),meta('property','og:title',title),meta('property','og:description',description),meta('property','og:locale','ru_RU')];
  if(date)lines.push(meta('property','article:published_time',`${date}T00:00:00Z`));
  if(base){
    lines.push(`<link rel="canonical" href="${esc(absolute(route))}">`,meta('property','og:url',absolute(route)));
    if(cover)lines.push(meta('property','og:image',absolute(cover)),meta('property','og:image:alt',alt));
  }
  return lines.join('\n  ');
}
const coverImage=(row,prefix='',featured=false)=>`<img src="${esc(prefix+row.webImage)}" width="800" height="450" alt="${esc(row.alt)}" decoding="async" ${featured?'fetchpriority="high"':'loading="lazy"'}>`;
const details=(row,prefix='')=>`<a class="episode-link" data-episode href="${esc(prefix+row.page)}">О выпуске</a>`;
const dateMeta=row=>`<p class="video-meta"><time datetime="${row.date}">${esc(row.dateText)}</time><span class="video-platform">${row.yt?'YouTube':'MP4'}</span></p>`;
const watchText=row=>row.demo?'Смотреть демо':'Смотреть видео';
function hero(row){
  if(!row)return '<section class="hero" id="featured"><div class="hero-text"><p class="tag">EXPERT MEDIA</p><h1 id="featured-title">Познавательный видеожурнал</h1><p class="lead">Публикации появятся после обновления каталога.</p><p class="video-meta"><time></time><span class="video-platform"></span></p><a class="button" data-video hidden></a></div><a class="hero-cover" data-video hidden><img width="800" height="450" alt=""><span class="play" aria-hidden="true">▶</span></a></section>';
  return `<section class="hero" id="featured" aria-labelledby="featured-title"><div class="hero-text"><p class="tag">В фокусе${row.demo?' · Демо':''}</p><h1 id="featured-title">${esc(row.title)}</h1><p class="lead">${esc(row.description)}</p>${dateMeta(row)}<a class="button" data-video href="${esc(row.source)}">${watchText(row)}</a> ${details(row)}</div><a class="hero-cover" data-video href="${esc(row.source)}" aria-label="Смотреть: ${esc(row.title)}">${coverImage(row,'',true)}<span class="play" aria-hidden="true">▶</span></a></section>`;
}
const anchors=new Set();
function card(row){
  const anchor=anchors.has(row.id)?'':` id="video-${row.id}"`;anchors.add(row.id);
  return `<article class="card"${anchor}><a class="cover" data-video href="${esc(row.source)}" aria-label="Смотреть: ${esc(row.title)}">${coverImage(row)}</a><div class="card-body"><p class="tag">${row.label}${row.demo?' · Демо':''}</p><h3>${esc(row.title)}</h3><p class="video-description">${esc(row.description)}</p>${dateMeta(row)}<a class="button secondary" data-video href="${esc(row.source)}">${watchText(row)}</a>${details(row)}</div></article>`;
}
function page(row){
  const captions=Array.isArray(row.transcript)?row.transcript.filter(line=>typeof line==='string'&&line.trim()):[];
  const pool=row.demo===true?data:home;
  const related=[...pool.filter(x=>x.id!==row.id&&x.category===row.category),...pool.filter(x=>x.id!==row.id&&x.category!==row.category)].slice(0,3);
  const player=row.yt?`<iframe class="episode-frame" src="https://www.youtube-nocookie.com/embed/${row.yt}" title="${esc(row.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><p><a href="${esc(row.source)}">Открыть на YouTube</a></p>`:`<video class="episode-frame" controls playsinline preload="none" poster="../${esc(row.webImage)}" aria-label="${esc(row.title)}"><source src="../${esc(row.source)}" type="video/mp4"></video><p><a href="../${esc(row.source)}">Открыть видео отдельно</a></p>`;
  const attributes=seo({title:`${row.title} — EXPERT MEDIA`,description:row.description,kind:'article',route:row.page,cover:row.cover,alt:row.alt,prefix:'../',date:row.date});
  const language=row.ytUz?`<p class="video-meta" hidden><label for="episode-language">Язык видео / Video tili</label> <select id="episode-language" data-ru="${row.yt}" data-uz="${row.ytUz}" data-title-uz="${esc(row.titleUz||row.title)}"><option value="ru" lang="ru">Русский</option><option value="uz" lang="uz">O‘zbekcha</option></select></p><noscript><p><a href="https://www.youtube.com/watch?v=${row.ytUz}" lang="uz">O‘zbekcha videoni YouTube’da ko‘rish</a></p></noscript>`:'';
  return `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  ${attributes}
  <link rel="stylesheet" href="../style.css">${row.ytUz?'\n  <script defer src="../watch-language.js"></script>':''}
</head>
<body>
<a class="skip" href="#main">К основному содержанию</a>
<header class="masthead"><div class="shell header-inner"><a class="brand" href="../index.html">EXPERT <strong>MEDIA</strong></a><nav aria-label="Главное меню"><ul><li><a href="../index.html#latest">Все выпуски</a></li><li><a href="../index.html#categories">Категории</a></li></ul></nav></div></header>
<main class="shell episode" id="main" tabindex="-1"><article aria-labelledby="episode-title">
  <header class="episode-header"><p class="tag">${row.label}${row.demo?' · Демо':''}</p><h1 id="episode-title">${esc(row.title)}</h1>${dateMeta(row)}<p class="lead">${esc(row.description)}</p></header>
  <section class="episode-media" aria-label="Видео">${language}${player}</section>
  <section class="episode-copy"><h2>О выпуске</h2><p>${esc(typeof row.summary==='string'&&row.summary.trim()?row.summary:row.description)}</p>
${captions.length?`  <h2>Текст видео</h2>${captions.map(line=>`<p>${esc(line)}</p>`).join('')}`:''}
  <details><summary>Обложка выпуска</summary><figure>${coverImage(row,'../')}<figcaption>${esc(row.alt)}.</figcaption></figure></details></section>
${related.length?`  <nav class="episode-copy" aria-label="Другие выпуски"><h2>Другие выпуски</h2><ul>${related.map(other=>`<li><a href="${other.id}.html">${esc(other.title)}</a></li>`).join('')}</ul></nav>`:''}
</article></main>
<footer><div class="shell footer-inner"><a href="../index.html">На главную EXPERT MEDIA</a><a href="../index.html#privacy">Конфиденциальность</a></div></footer>
</body></html>\n`;
}
let index=read('index.html');
function fill(name,html){
  const from=`<!-- SEO:${name}:START -->`,to=`<!-- SEO:${name}:END -->`;
  const a=index.indexOf(from), b=index.indexOf(to,a+from.length);
  if(a<0||b<0)throw Error(`Отсутствует блок SEO:${name} в index.html`);
  index=index.slice(0,a+from.length)+`\n${html}\n`+index.slice(b);
}
fill('HEAD',seo({title:homeTitle,description:homeDescription,kind:'website',route:'',cover:feature?.cover,alt:feature?.alt}));
fill('HERO',hero(feature));fill('LATEST',latest.map(card).join('\n'));fill('POPULAR',popular.map(card).join('\n'));
for(const [id,rows,note] of [['latest-empty',latest,'Публикаций пока нет.'],['popular-empty',popular,'Подборка пока пуста.']]){
  index=index.replace(new RegExp(`<p class="section-note" id="${id}"(?: hidden)?>[^<]*</p>`),`<p class="section-note" id="${id}"${rows.length?' hidden':''}>${note}</p>`);
}
const directory=path.join(root,'watch');fs.mkdirSync(directory,{recursive:true});
const generated='<!-- Generated by build-seo.cjs -->';
const expected=new Set(data.map(row=>`${row.id}.html`));
for(const name of fs.readdirSync(directory))if(/^[a-z0-9-]+\.html$/.test(name)&&!expected.has(name)&&read(`watch/${name}`).includes(generated))fs.unlinkSync(path.join(directory,name));
for(const row of data)write(row.page,page(row).replace('<html lang="ru">',`${generated}\n<html lang="ru">`));
write('index.html',index);
if(base){
  const urls=['',...data.map(row=>row.page)];
  write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url=>`  <url><loc>${esc(absolute(url))}</loc></url>`).join('\n')}\n</urlset>\n`);
}else fs.rmSync(path.join(root,'sitemap.xml'),{force:true});
write('robots.txt',`User-agent: *\nAllow: /\n${base?`Sitemap: ${absolute('sitemap.xml')}\n`:''}`);
console.log(`Generated ${data.length} publication pages; public URLs ${base?'configured':'not configured'}.`);
