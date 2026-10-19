import {umbrellas,patterns} from './data.js';
const $=s=>document.querySelector(s);
const position=i=>`--px:${i%4*100/3}%;--py:${Math.floor(i/4)*100}%`;
const menu=$('.menu-toggle');
menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'关闭导航':'打开导航');$('#navigation').classList.toggle('open',open);});
$('#navigation')?.addEventListener('click',e=>{if(e.target.closest('a')){menu.setAttribute('aria-expanded','false');$('#navigation').classList.remove('open');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu){menu.setAttribute('aria-expanded','false');$('#navigation').classList.remove('open');}});
const dialog=$('#sources-dialog');$('[data-sources]')?.addEventListener('click',()=>dialog.showModal());dialog?.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
async function fillThumbnails(){
  try{const {renderThumbnails}=await import('./umbrella.js');const thumbs=await renderThumbnails(umbrellas);document.querySelectorAll('[data-thumb]').forEach(el=>{const i=Number(el.dataset.thumb);const img=new Image();img.alt=umbrellas[i].name+'数字伞形示意';img.src=thumbs[i];img.width=420;img.height=350;el.replaceChildren(img);});}
  catch(error){console.warn('Three-dimensional thumbnails unavailable:',error.message);}
}
if($('#umbrella-grid')){
  $('#umbrella-grid').innerHTML=umbrellas.map((u,i)=>`<a class="umbrella-card" href="experience.html?umbrella=${u.id}"><div class="umbrella-art" data-thumb="${i}"><div class="fallback-art" style="${position(u.pattern)}"></div></div><h3>${u.name}</h3><p>${u.short}</p><span class="card-link">赏此伞 <b>↗</b></span></a>`).join('');
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();fillThumbnails();}},{rootMargin:'300px'});observer.observe($('#umbrella-grid'));
}
if($('#viewer')){
  const params=new URLSearchParams(location.search);let current=umbrellas.findIndex(u=>u.id===params.get('umbrella'));if(current<0)current=0;
  let pattern=umbrellas[current].pattern,auto=false,viewer=null;
  $('#type-list').innerHTML=umbrellas.map((u,i)=>`<button class="type-button" data-type="${i}" aria-pressed="${i===current}"><span data-thumb="${i}" aria-hidden="true"><span class="swatch" style="${position(u.pattern)};width:42px"></span></span><span><strong>${u.name}</strong><small>${u.short}</small></span></button>`).join('');
  $('#pattern-grid').innerHTML=patterns.map((name,i)=>`<button class="pattern-button" data-pattern="${i}" aria-pressed="${i===pattern}" aria-label="切换${name}纹样"><span class="swatch" style="${position(i)}"></span><span>${name}</span></button>`).join('');
  function update(){
    const u=umbrellas[current];$('#current-name').textContent=u.name+' · '+patterns[pattern];$('#culture-name').textContent=u.name;$('#culture-badge').textContent=u.badge;$('#culture-description').textContent=u.description;$('#culture-tags').innerHTML=u.tags.map((tag,i)=>`<span><i aria-hidden="true">${['竹','▱','◈'][i]}</i>${tag}</span>`).join('');$('#culture-source').innerHTML=u.url?`资料来源：${u.source}　<a href="${u.url}" target="_blank" rel="noopener">查看来源 ↗</a>`:u.source;
    document.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.type)===current)));document.querySelectorAll('[data-pattern]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pattern)===pattern)));
  }
  update();fillThumbnails();
  $('#type-list').addEventListener('click',e=>{const b=e.target.closest('[data-type]');if(!b)return;current=Number(b.dataset.type);viewer?.setType(umbrellas[current]);const url=new URL(location.href);url.searchParams.set('umbrella',umbrellas[current].id);history.replaceState(null,'',url);update();});
  $('#pattern-grid').addEventListener('click',e=>{const b=e.target.closest('[data-pattern]');if(!b)return;pattern=Number(b.dataset.pattern);viewer?.setPattern(pattern);update();});
  $('#openness').addEventListener('input',e=>{$('#open-value').value=e.target.value+'%';e.target.setAttribute('aria-valuetext',`展开 ${e.target.value}%`);viewer?.setOpen(Number(e.target.value)/100);});
  $('#reset').addEventListener('click',()=>viewer?.reset());
  $('#auto-rotate').addEventListener('click',()=>{auto=!auto;viewer?.setAuto(auto);$('#auto-rotate').setAttribute('aria-pressed',String(auto));$('#auto-rotate').textContent=auto?'Ⅱ 暂停旋转':'▶ 自动旋转';});
  if(!document.fullscreenEnabled)$('#fullscreen').hidden=true;
  $('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#viewer').requestFullscreen();}catch{$('#fullscreen').title='当前浏览器不支持全屏展示';}});
  document.addEventListener('fullscreenchange',()=>{const active=Boolean(document.fullscreenElement);$('#fullscreen').setAttribute('aria-label',active?'退出全屏':'全屏展示');$('#fullscreen small').textContent=active?'退出全屏':'全屏';});
  try{const {createViewer}=await import('./umbrella.js');viewer=await createViewer($('#canvas-wrap'),umbrellas[current],pattern);viewer.setType(umbrellas[current]);viewer.setPattern(pattern);viewer.setOpen(Number($('#openness').value)/100);viewer.setAuto(auto);$('#loading').remove();window.addEventListener('pagehide',()=>viewer.dispose(),{once:true});}
  catch(error){$('#loading').textContent='三维展台暂时无法加载，请使用支持 WebGL 的浏览器后刷新。伞种介绍与纹样仍可浏览。';$('#loading').classList.add('error');for(const id of ['openness','auto-rotate','reset'])$('#'+id).disabled=true;console.error(error);}
}
