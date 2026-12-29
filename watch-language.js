'use strict';
(() => {
  const select=document.querySelector('#episode-language');
  const player=document.querySelector('.episode-media iframe');
  const direct=document.querySelector('.episode-media iframe + p a');
  if(!select||!player||!direct)return;
  const titleRu=player.title;
  function apply(value){
    const uz=value==='uz';
    const id=uz?select.dataset.uz:select.dataset.ru;
    if(!/^[\w-]{11}$/.test(id??''))return;
    select.value=uz?'uz':'ru';
    const src=`https://www.youtube-nocookie.com/embed/${id}`;
    if(player.getAttribute('src')!==src)player.setAttribute('src',src);
    player.title=uz?select.dataset.titleUz:titleRu;
    player.lang=direct.lang=select.value;
    direct.href=`https://www.youtube.com/watch?v=${id}`;
    direct.textContent=uz?'YouTube’da ochish':'Открыть на YouTube';
  }
  let language='ru';
  try{language=JSON.parse(localStorage.getItem('expert-media:lang'));}catch{}
  apply(language);
  select.closest('p').hidden=false;
  select.addEventListener('change',()=>{
    apply(select.value);
    try{localStorage.setItem('expert-media:lang',JSON.stringify(select.value));}catch{}
  });
})();
