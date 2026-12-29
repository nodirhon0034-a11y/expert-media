"use strict";
(() => {
  const $ = (s,r=document) => r.querySelector(s);
  const $$ = (s,r=document) => [...r.querySelectorAll(s)];
  const labels = {
    menu:['Меню','Menyu'], language:['Язык','Til'], light:['Светлая тема','Yorug‘ mavzu'], dark:['Тёмная тема','Qorong‘i mavzu'],
    search:['Поиск по названию','Nomi bo‘yicha qidirish'], category:['Категория','Toifa'], all:['Все категории','Barcha toifalar'],
    favorites:['Избранное','Saralanganlar'], reset:['Сбросить','Tozalash'], results:['Результаты поиска','Qidiruv natijalari'],
    empty:['Видео не найдено. Попробуйте изменить запрос или фильтр.','Video topilmadi. So‘rov yoki filtrni o‘zgartiring.'],
    add:['В избранное','Saralanganlarga qo‘shish'], remove:['Убрать из избранного','Saralanganlardan olib tashlash'],
    share:['Поделиться','Ulashish'], copied:['Ссылка скопирована.','Havola nusxalandi.'], manual:['Скопируйте ссылку вручную.','Havolani qo‘lda nusxalang.'],
    local:['Для ссылки, доступной другим, опубликуйте сайт. Ниже — локальный якорь выпуска.','Havolani boshqalar bilan ulashish uchun saytni e’lon qiling. Quyida videoning mahalliy manzili.'],
    url:['Ссылка на публикацию','Nashr havolasi'], close:['Закрыть','Yopish'],
    watch:['Смотреть видео','Videoni ko‘rish'], demoWatch:['Смотреть демо','Namoyishni ko‘rish'], demo:['Демо','Namoyish'],
    external:['Открыть видео отдельно','Videoni alohida ochish'], youtube:['Открыть на YouTube','YouTube’da ochish'],
    silent:['Демонстрационный ролик без звука.','Ovozsiz namoyish videosi.'], invalid:['Ссылка на видео недействительна.','Video havolasi yaroqsiz.'],
    youtubeLocal:['При открытии сайта с диска YouTube может блокировать плеер. Воспользуйтесь прямой ссылкой:','Sayt fayldan ochilganda YouTube pleyerni bloklashi mumkin. To‘g‘ridan-to‘g‘ri havoladan foydalaning:'],
  };
  const categories = {tech:['Технологии','Texnologiyalar'],ai:['Искусственный интеллект','Sun’iy intellekt'],inventions:['Изобретения','Ixtirolar'],facts:['Удивительные факты','Ajoyib faktlar'],history:['Загадки истории','Tarix sirlari'],business:['Бизнес-идеи','Biznes g‘oyalari'],science:['Научные открытия','Ilmiy kashfiyotlar']};
  const catalog = new Map();
  const entries = typeof EXPERT_VIDEOS !== 'undefined' && Array.isArray(EXPERT_VIDEOS) ? EXPERT_VIDEOS : [];
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const {id, title, description, category, date, cover, url, platform} = entry;
    const dateValue = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
    const videoLink = platform === 'youtube' ? youtubeId(url) : platform === 'local' && localVideo(url);
    const coverPath = assetUrl(cover, 'assets/covers/', /\.(?:jpg|jpeg|png|webp|avif|gif)$/i);
    if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || catalog.has(id) ||
        typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim() ||
        !Object.hasOwn(categories, category) || !dateValue || Number.isNaN(dateValue.valueOf()) ||
        dateValue.toISOString().slice(0,10) !== date || !coverPath || !videoLink) {
      console.warn('EXPERT MEDIA: карточка пропущена из-за неполных или некорректных данных.', id);
      continue;
    }
    catalog.set(id, { ...entry, dateValue, coverPath: assetUrl(entry.webCover,'assets/covers/',/\.webp$/i) || coverPath,
      source: platform === 'youtube' ? `https://www.youtube.com/watch?v=${videoLink}` : url });
  }
  const sorted = [...catalog.values()].sort((a,b) => b.date.localeCompare(a.date));
  const published=sorted.filter(item=>item.demo!==true);
  const home=published.length?published:sorted;
  const homeIds=new Set(home.map(item=>item.id));
  const translations = {
    '.skip':'Asosiy mazmunga o‘tish','nav a[href="#featured"]':'Bosh sahifa','nav a[href="#latest"]':'Yangilari',
    'nav a[href="#popular"]':'Ommabop','nav a[href="#categories"]':'Toifalar','nav a[href="#about"]':'Loyiha haqida',
    'nav a[href="#partners"]':'Reklama','nav a[href="#contacts"]':'Aloqa',
    '#latest > .tag':'Videojurnal','#latest-title':'So‘nggi nashrlar','#popular > .tag':'Tahririyat tanlovi',
    '#popular-title':'Ommabop videolar','#popular .section-note':'Bu ko‘rishlar reytingi emas, tahririyat tanlovi.',
    '#categories-title':'Kontent toifalari','#about-title':'Medialoyiha haqida','#about strong':'Murakkab narsalar — tushunarli. Ajoyib voqealar — dalillar bilan.',
    '#partners-kicker':'Hamkorlik','#partners-title':'Reklama beruvchilar uchun',
    '#partners-intro':'EXPERT MEDIA bilan hamkorlik formatlari. Mavzu, hajm va joylashtirish muddati alohida kelishiladi.',
    '#format-banners':'Reklama bannerlari','#format-banners-note':'Reklama beruvchi saytiga olib boruvchi grafik blok tahririyat materiallaridan alohida joylashtiriladi.',
    '#format-sponsored':'Homiylik nashrlari','#format-sponsored-note':'Kelishilgan mavzudagi alohida nashr yoki son hamkorlik belgisi bilan e’lon qilinadi.',
    '#format-video':'Videodagi reklama integratsiyalari','#format-video-note':'Son ichidagi kelishilgan reklama lavhasi tomoshabinga hamkorlik sifatida ko‘rsatiladi.',
    '#format-affiliate':'Hamkorlik dasturlari','#format-affiliate-note':'Mahsulot va xizmatlarga mos havolalar. O‘tish yoki xarid uchun haq olsak, buni havola yonida ko‘rsatamiz.',
    '#partners-contact-title':'Reklama joylashuvini muhokama qilish','#partners-brief':'Taklifda kompaniya, mahsulot, kerakli format va muddatni ko‘rsating.',
    '#contacts-title':'Aloqa va ijtimoiy tarmoqlar',
    '#privacy-title':'Maxfiylik siyosati','#privacy .tag':'Sayt ma’lumotlari',
    'footer .footer-inner > span:nth-child(2)':'Ikki tildagi videojurnal','footer a[href="#privacy"]':'Maxfiylik','footer a[href="#top"]':'↑ Yuqoriga',
    '#footer-socials-label':'Ijtimoiy tarmoqlar',
  };
  function load(key,fallback) { try { return JSON.parse(localStorage.getItem(`expert-media:${key}`)) ?? fallback; } catch { return fallback; } }
  function save(key,value) { try { localStorage.setItem(`expert-media:${key}`,JSON.stringify(value)); } catch { /* current session remains usable */ } }
  let lang=load('lang','ru')==='uz'?'uz':'ru';
  let theme=load('theme','dark')==='light'?'light':'dark';
  const preferences=load('favorites',[]);
  const favorites=new Set(Array.isArray(preferences)?preferences.filter(id=>homeIds.has(id)):[]);
  const tr=pair=>pair[lang==='uz'?1:0], t=key=>tr(labels[key]);
  const hero=$('.hero'), nav=$('.masthead nav'), player=$('#player'), video=$('video',player), direct=$('#direct-video');
  const mobile=matchMedia('(max-width: 43.75rem)');
  let favoritesOnly=false, playerTrigger, shareTrigger, toastTimer;
  nav.id='main-menu';
  nav.insertAdjacentHTML('afterend',`<div class="header-controls"><button type="button" id="menu-toggle" class="button secondary" aria-controls="main-menu" aria-expanded="false"></button><label class="sr-only" id="language-label" for="language-select"></label><select id="language-select"><option value="ru" lang="ru">Русский</option><option value="uz" lang="uz">O‘zbekcha</option></select><button type="button" id="theme-toggle" class="button secondary"></button></div>`);
  hero.insertAdjacentHTML('afterend',`<section class="section catalog" id="catalog"><div class="catalog-controls"><label><span id="search-label"></span><input id="video-search" type="search"></label><label><span id="category-label"></span><select id="category-filter"></select></label><button type="button" class="button secondary" id="favorites-toggle" aria-pressed="false"></button><button type="button" class="button secondary" id="reset-filters" hidden></button></div><div id="catalog-output" hidden><h2 id="results-title"></h2><p id="empty-results" role="status" hidden></p><div class="grid" id="video-results"></div></div></section>`);
  document.body.insertAdjacentHTML('beforeend',`<dialog id="share-dialog" aria-labelledby="share-title"><form method="dialog" class="dialog-header"><h2 id="share-title"></h2><button class="button secondary" type="submit"></button></form><p id="share-note"></p><input id="share-url" readonly aria-labelledby="share-title"></dialog><p id="media-status" class="media-status" role="status" hidden></p>`);
  const search=$('#video-search'), filter=$('#category-filter'), results=$('#video-results'), menu=$('#menu-toggle'), fav=$('#favorites-toggle'), shareDialog=$('#share-dialog');
  const texts=Object.entries(translations).map(([selector,uz])=>{const el=$(selector);return [el,[el.textContent,uz]];});
  const aboutTail=$('#about strong').nextSibling;
  const aboutRu=aboutTail.textContent;
  const originals=new Map();
  const blocks=[];
  const episodeLinks=new Map($$('a[data-episode]').map(a=>[a.getAttribute('href').match(/^watch\/([a-z0-9-]+)\.html$/)?.[1],a.getAttribute('href')]));
  const feature=home.find(item=>item.featured===true) ?? home[0];
  const latest=home.filter(item=>item !== feature || item.popular !== true || home.length === 1);
  const popular=home.filter(item=>item.popular===true);
  const template=$('#video-card-template');
  function mount(item, card, isHero=false) {
    card.dataset.mediaId=item.id;
    const title=$(isHero?'h1':'h3',card), desc=$(isHero?'.lead':'.video-description',card);
    if (!isHero && !originals.has(item.id)) {
      card.id=`video-${item.id}`;
      originals.set(item.id,{card,title});
    }
    const image=$('img',card); image.setAttribute('src',item.coverPath);
    image.decoding='async';
    if(isHero)image.fetchPriority='high';
    for(const a of $$('a[data-video]',card))a.setAttribute('href',item.source);
    $('[data-episode]',card)?.remove();
    if(episodeLinks.has(item.id)){
      const a=document.createElement('a');a.className='episode-link';a.dataset.episode='';a.href=episodeLinks.get(item.id);
      $(isHero?'.hero-text':'.card-body',card).append(a);
    }
    for(const a of $$('a[data-video]',card))a.hidden=false;
    $('time',card).dateTime=item.date;
    $(isHero?'.hero-text':'.card-body',card).insertAdjacentHTML('beforeend','<div class="card-actions"><button type="button" class="button secondary" data-favorite></button><button type="button" class="button secondary" data-share></button></div>');
    blocks.push({item,card,isHero,title,desc});
  }
  function fillGrid(selector,items){
    const grid=$(selector);
    grid.replaceChildren();
    for(const item of items){const card=template.content.firstElementChild.cloneNode(true);mount(item,card);grid.append(card);}
  }
  if(feature){mount(feature,hero,true);hero.hidden=false;}
  fillGrid('#latest-grid',latest);
  fillGrid('#popular-grid',popular);
  $('#latest-empty').hidden=latest.length>0;
  $('#popular-empty').hidden=popular.length>0;
  $$('#categories .topics li').forEach((li,i)=>{const b=document.createElement('button');b.type='button';b.dataset.category=Object.keys(categories)[i];li.replaceChildren(b);});
  function notify(message){const status=$('#media-status');clearTimeout(toastTimer);status.hidden=false;status.textContent=message;toastTimer=setTimeout(()=>{status.hidden=true;status.textContent='';},3200);}
  const normalize=s=>s.toLocaleLowerCase(lang).replace(/ё/g,'е').replace(/[’‘ʼʻ`´]/g,"'").trim().replace(/\s+/g,' ');
  function syncFavorites(){
    for(const b of $$('[data-favorite]')){const on=favorites.has(b.closest('[data-media-id]').dataset.mediaId);b.setAttribute('aria-pressed',String(on));b.textContent=`${on?'★':'☆'} ${t(on?'remove':'add')}`;}
    fav.setAttribute('aria-pressed',String(favoritesOnly));fav.textContent=`${t('favorites')} (${favorites.size})`;
  }
  function renderResults(){
    const term=normalize(search.value), category=filter.value, active=Boolean(term||category||favoritesOnly);
    const matches=[];
    if(active)for(const {id,category:videoCategory} of home){
      const block=originals.get(id);
      if((category&&category!==videoCategory)||(favoritesOnly&&!favorites.has(id))||(term&&!normalize(block.title.textContent).includes(term)))continue;
      const copy=block.card.cloneNode(true);copy.removeAttribute('id');matches.push(copy);
    }
    results.replaceChildren(...matches);$('#catalog-output').hidden=!active;$('#empty-results').hidden=!active||matches.length>0;$('#reset-filters').hidden=!active;syncFavorites();
  }
  function applyTheme(){document.documentElement.dataset.theme=theme;const b=$('#theme-toggle');b.textContent=t(theme==='dark'?'light':'dark');}
  function applyLanguage(){
    document.documentElement.lang=lang;$('#language-select').value=lang;
    document.title=tr(['EXPERT MEDIA — видео о технологиях, науке и истории','EXPERT MEDIA — texnologiya, fan va tarix haqida videolar']);
    for(const [el,pair] of texts)el.textContent=tr(pair);
    aboutTail.textContent=tr([aboutRu,' EXPERT MEDIA — ma’rifiy videojurnal. Tomoshabin xulosalarni tekshirishi va mavzuni chuqurroq o‘rganishi uchun qisqa sharh va manbalarni berishni rejalashtiramiz.']);
    $('#privacy p:last-child').textContent=tr(['На сайте нет регистрации, форм и аналитики. Тема, язык и избранное хранятся в браузере. При открытии ролика YouTube загружается сторонний плеер. Хостинг может вести технические журналы.','Saytda ro‘yxatdan o‘tish, shakllar va tahlil vositalari yo‘q. Mavzu, til va saralanganlar brauzerda saqlanadi. YouTube videosi ochilganda tashqi pleyer yuklanadi. Hosting texnik jurnallar yuritishi mumkin.']);
    nav.setAttribute('aria-label',tr(['Главное меню','Asosiy menyu']));
    $('.masthead .brand').setAttribute('aria-label',tr(['EXPERT MEDIA — начало страницы','EXPERT MEDIA — sahifa boshi']));
    $('#catalog').setAttribute('aria-label',tr(['Поиск и фильтры','Qidiruv va filtrlar']));
    for(const [id,key] of [['menu-toggle','menu'],['language-label','language'],['search-label','search'],['category-label','category'],['reset-filters','reset'],['results-title','results'],['empty-results','empty'],['share-title','url']])document.getElementById(id).textContent=t(key);
    search.placeholder=tr(['Например: EXPERT MEDIA','Masalan: EXPERT MEDIA']);
    const previous=filter.value;filter.replaceChildren(new Option(t('all'),''),...Object.entries(categories).map(([id,pair])=>new Option(tr(pair),id)));filter.value=previous;
    for(const b of $$('[data-category]'))b.textContent=tr(categories[b.dataset.category]);
    $('#latest-empty').textContent=tr(['Публикаций пока нет.','Hozircha nashrlar yo‘q.']);
    $('#popular-empty').textContent=tr(['Подборка пока пуста.','To‘plam hozircha bo‘sh.']);
    const dateFormat=new Intl.DateTimeFormat(lang==='uz'?'uz-Latn':'ru',{dateStyle:'medium',timeZone:'UTC'});
    for(const {item,card,isHero,title,desc} of blocks){
      title.textContent=tr([item.title,item.titleUz || item.title]);
      desc.textContent=tr([item.description,item.descriptionUz || item.description]);
      $('img',card).alt=tr([item.coverAlt || `Обложка выпуска «${item.title}»`,item.coverAltUz || `«${item.titleUz || item.title}» videosining muqovasi`]);
      const details=$('[data-episode]',card);
      if(details)details.textContent=tr(['О выпуске','Nashr haqida']);
      const tag=isHero?tr(['В фокусе','Diqqat markazida']):tr(categories[item.category]);
      $('.tag',card).textContent=tag+(item.demo===true?` · ${t('demo')}`:'');
      $('time',card).textContent=dateFormat.format(item.dateValue);
      $('.video-platform',card).textContent=item.platform==='youtube'?'YouTube':'MP4';
      for(const a of $$('a[data-video]',card)){
        const uzId=item.platform==='youtube'&&lang==='uz'?youtubeId(item.urlUz):null;
        a.setAttribute('href',uzId?`https://www.youtube.com/watch?v=${uzId}`:item.source);
        a.setAttribute('aria-label',`${t('watch')}: ${title.textContent}`);
        if(a.classList.contains('button'))a.textContent=`${t(item.demo===true?'demoWatch':'watch')} ↗`;
      }
      $('[data-share]',card).textContent=t('share');
    }
    $('button',shareDialog).textContent=t('close');$('button',player).textContent=t('close');
    applyTheme();renderResults();
    renderAdvertising();
  }
  function reset(){search.value='';filter.value='';favoritesOnly=false;renderResults();}
  function setMenu(open,focus=false){nav.hidden=mobile.matches&&!open;menu.setAttribute('aria-expanded',String(mobile.matches&&open));if(focus)menu.focus();}
  setMenu(false);mobile.addEventListener('change',()=>setMenu(false));
  menu.addEventListener('click',event=>{
    const open=nav.hidden;
    setMenu(open);
    if(open && event.detail===0)$('a[href]',nav)?.focus();
  });
  nav.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&mobile.matches){setMenu(false);const dest=document.getElementById(a.hash.slice(1));if(dest){dest.tabIndex=-1;dest.focus({preventScroll:true});}}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.matches&&!nav.hidden&&!player.open&&!shareDialog.open)setMenu(false,true);});
  $('#theme-toggle').addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';save('theme',theme);applyTheme();});
  $('#language-select').addEventListener('change',e=>{lang=e.target.value==='uz'?'uz':'ru';save('lang',lang);applyLanguage();});
  search.addEventListener('input',renderResults);filter.addEventListener('change',renderResults);
  fav.addEventListener('click',()=>{favoritesOnly=!favoritesOnly;renderResults();});
  $('#reset-filters').addEventListener('click',()=>{reset();search.focus();});

  function youtubeId(value){
    if(!value)return null;
    let url;try{url=new URL(value);}catch{return null;}
    if(url.protocol!=='https:'||url.port||url.username||url.password)return null;
    const path=url.pathname.split('/').filter(Boolean);let id;
    if(url.hostname==='youtu.be'&&path.length===1)id=path[0];
    if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(url.hostname)){
      if(url.pathname==='/watch')id=url.searchParams.get('v');else if(path.length===2&&['shorts','embed','live'].includes(path[0]))id=path[1];
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id??'')?id:null;
  }
  function assetUrl(value, directory, extension) {
    if(typeof value!=='string' || !value.startsWith(directory))return null;
    const path=value.slice(directory.length);
    if(!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.[a-z0-9]+$/i.test(path) || !extension.test(path))return null;
    return value;
  }

  function renderAdvertising(){
    const config=typeof EXPERT_ADVERTISING==='object' && EXPERT_ADVERTISING ? EXPERT_ADVERTISING : {};
    const contacts=config.contacts ?? {};
    const telegram=typeof contacts.telegram==='string'?contacts.telegram.trim().replace(/^@/,''):'';
    const email=typeof contacts.email==='string'?contacts.email.trim():'';
    const channels=[];
    if(/^[a-z][a-z0-9_]{4,31}$/i.test(telegram))channels.push({href:`https://t.me/${telegram}`,label:tr(['Написать в Telegram','Telegram’da yozish']),external:true});
    if(/^[a-z0-9_.+%-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(email))channels.push({href:`mailto:${encodeURIComponent(email.split('@')[0])}@${email.split('@')[1]}`,label:tr(['Написать на email','Email orqali yozish'])});
    for(const group of $$('[data-contact-links]')){
      const links=channels.map(channel=>{
        const a=document.createElement('a');a.className='button secondary';a.href=channel.href;a.textContent=channel.label;
        if(channel.external){a.target='_blank';a.rel='noopener noreferrer';}
        return a;
      });
      group.replaceChildren(...links);group.hidden=links.length===0;
    }
    for(const message of $$('[data-contact-empty]')){
      message.hidden=channels.length>0;
      message.textContent=tr(['Деловые контакты будут опубликованы после настройки.','Aloqa ma’lumotlari sozlangach e’lon qilinadi.']);
    }
    const disclosure=tr(['Реклама','Reklama']);
    for(const slot of $$('[data-ad-slot]')){
      slot.hidden=true;slot.replaceChildren();
      const ad=config.placements?.[slot.dataset.adSlot];
      if(!ad||typeof ad.title!=='string'||!ad.title.trim()||typeof ad.url!=='string')continue;
      const image=assetUrl(ad.image,'assets/ads/',/\.(?:jpg|jpeg|png|webp|avif)$/i);
      if(!image)continue;
      let url;try{url=new URL(ad.url);}catch{continue;}
      if(url.protocol!=='https:'||url.username||url.password)continue;
      const title=tr([ad.title,typeof ad.titleUz==='string'&&ad.titleUz.trim()?ad.titleUz:ad.title]);
      const label=document.createElement('p');label.className='tag';label.textContent=disclosure;
      const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='sponsored noopener noreferrer';
      const picture=document.createElement('img');picture.alt='';
      const caption=document.createElement('span');caption.textContent=title;
      picture.addEventListener('load',()=>{if(slot.contains(picture))slot.hidden=false;},{once:true});
      picture.addEventListener('error',()=>{if(slot.contains(picture)){slot.hidden=true;slot.replaceChildren();}},{once:true});
      link.append(picture,caption);slot.append(label,link);slot.setAttribute('aria-label',disclosure);picture.src=image;
    }
  }
  function localVideo(value){
    if(typeof value!=='string')return false;
    let u; try { u=new URL(value,location.href); } catch { return false; }
    const base=new URL('assets/video/',location.href);
    if(u.protocol!==base.protocol || u.host!==base.host || !u.pathname.startsWith(base.pathname) || u.search || u.hash)return false;
    return Boolean(assetUrl(`assets/video/${u.pathname.slice(base.pathname.length)}`,'assets/video/',/\.mp4$/i));
  }
  function openPlayer(link,id){
    if(player.open)return;
    playerTrigger=link;
    const title=$('h1,h3',link.closest('[data-media-id]')).textContent;
    $('#player-title').textContent=title;
    const isDemo=catalog.get(link.closest('[data-media-id]').dataset.mediaId)?.demo===true;
    direct.parentNode.firstChild.textContent=id?(location.protocol==='file:'?`${t('youtubeLocal')} `:''):(isDemo?`${t('silent')} `:'');

    direct.textContent=t(id?'youtube':'external');direct.href=id?`https://www.youtube.com/watch?v=${id}`:link.href;
    video.hidden=Boolean(id);
    if(id){
      direct.target='_blank';direct.rel='noopener';
      const iframe=document.createElement('iframe');iframe.title=title;iframe.src=`https://www.youtube-nocookie.com/embed/${id}`;
      iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allow='encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;video.after(iframe);
    }else{direct.removeAttribute('target');video.src=link.href;}
    player.showModal();
  }
  player.addEventListener('close',()=>{$('iframe',player)?.remove();video.pause();video.removeAttribute('src');video.load();playerTrigger?.focus();});
  async function share(id,button){
    const home=new URL(location.href);home.hash=`video-${id}`;
    const published=['http:','https:'].includes(home.protocol);
    const value=published?(episodeLinks.has(id)?new URL(episodeLinks.get(id),home).href:home.href):home.hash;
    if(published&&navigator.share){try{await navigator.share({title:originals.get(id).title.textContent,url:value});return;}catch(e){if(e.name==='AbortError')return;}}
    if(published&&navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(value);notify(t('copied'));return;}catch{/* manual fallback */}}
    if(shareDialog.open)return;
    shareTrigger=button;$('#share-note').textContent=t(published?'manual':'local');const field=$('#share-url');field.value=value;shareDialog.showModal();field.focus();field.select();
  }
  shareDialog.addEventListener('close',()=>shareTrigger?.focus());
  document.addEventListener('click',e=>{
    const b=e.target.closest('a,button');if(!b)return;
    if(b.matches('[data-category]')){reset();filter.value=b.dataset.category;renderResults();$('#catalog').scrollIntoView();filter.focus({preventScroll:true});return;}
    const id=b.closest('[data-media-id]')?.dataset.mediaId;if(!id)return;
    if(b.matches('[data-favorite]')){
      if(favorites.has(id))favorites.delete(id);else favorites.add(id);save('favorites',[...favorites]);
      if(favoritesOnly){const fromResults=results.contains(b);renderResults();if(fromResults)fav.focus();}else syncFavorites();return;
    }
    if(b.matches('[data-share]')){void share(id,b);return;}
    if(b.matches('a[data-video]')){
      const youtube=youtubeId(b.href);if(!youtube&&!localVideo(b.href)){e.preventDefault();notify(t('invalid'));return;}
      if(!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&typeof player.showModal==='function'){e.preventDefault();openPlayer(b,youtube);}
    }
  });
  applyLanguage();
  if(/^#video-[a-z0-9-]+$/.test(location.hash))requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
})();
