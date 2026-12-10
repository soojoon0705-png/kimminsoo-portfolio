'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const projects = window.PORTFOLIO_PROJECTS;
const rootLang = new URLSearchParams(location.search).get('lang');
let savedLang;try{savedLang=localStorage.getItem('portfolio-language');}catch{}
let lang = ['ko','en'].includes(rootLang) ? rootLang : savedLang === 'en' ? 'en' : 'ko';
let gallery=[],galleryIndex=0,lastFocused=null,backgroundPaused=false,touchStart=null;
let workScroll=0,previousProject=false,currentVideo=null;
const txt=(ko,en)=>lang==='ko'?ko:en;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const projectName=p=>p.title;
const projectLabel=p=>(p.format?p.format[lang]+' · ':'')+p.role[lang];
const home=$('#home-view'),projectView=$('#project-view'),hero=$('#hero-video');
const videoDialog=$('#video-dialog'),modalVideo=$('#modal-video'),youtubeFrame=$('#youtube-video'),imageDialog=$('#image-dialog');
const reduceMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function resumeHero(){if(!backgroundPaused&&!home.hidden&&!videoDialog.open&&!imageDialog.open&&!reduceMotion()&&!document.hidden)hero.play().catch(()=>{});}
function stopPreviews(){$$('.project-card').forEach(card=>{card.classList.remove('previewing');$('video',card)?.pause();});}
function applyLanguage(){
 document.documentElement.lang=lang;
 $$('[data-ko][data-en]').forEach(el=>el.textContent=el.dataset[lang]);
 $$('[data-lang]').forEach(b=>{const active=b.dataset.lang===lang;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 $('#hero-pause').setAttribute('aria-label',txt(hero.paused?'배경 영상 재생':'배경 영상 일시정지',hero.paused?'Play background video':'Pause background video'));
 $('#work-count').textContent=`01 — ${String(projects.length).padStart(2,'0')}`;
}
function renderCards(){
 stopPreviews();
 $('#project-grid').innerHTML=projects.map(p=>`<a class="project-card ${p.layout}" href="#project/${p.id}" aria-label="${esc(projectName(p))}"><div class="project-image"><img src="assets/${p.image}" alt="${esc(projectName(p))} — ${txt('색보정 스틸','color graded frame')}" loading="lazy" width="1600" height="900"><video muted loop playsinline preload="none" poster="assets/${p.image}" aria-hidden="true"></video><span class="project-number mono">${p.id}${p.year?' / '+p.year:''}</span><span class="card-arrow" aria-hidden="true">↗</span></div><div class="project-caption"><h3>${esc(projectName(p))}</h3><span class="mono">${esc(projectLabel(p))}</span></div></a>`).join('');
 if(matchMedia('(hover:hover)').matches&&!reduceMotion())$$('.project-card').forEach((card,i)=>{
  const video=$('video',card);let active=false;
  card.addEventListener('mouseenter',()=>{active=true;if(!video.src)video.src='assets/'+projects[i].preview;video.play().then(()=>{if(active)card.classList.add('previewing');else video.pause();}).catch(()=>{});});
  card.addEventListener('mouseleave',()=>{active=false;card.classList.remove('previewing');video.pause();});
 });
}
function youtubeURL(p,start=p.start){const u=new URL('https://www.youtube.com/watch');u.searchParams.set('v',p.youtube);if(start)u.searchParams.set('t',start+'s');return u.href;}
function renderProject(p){
 const next=projects[(projects.indexOf(p)+1)%projects.length];
 projectView.innerHTML=`<article class="project-detail"><div class="detail-top"><a class="back-link" href="#work">← <span>${txt('전체 작업','All work')}</span></a><span class="mono">${p.id} / ${String(projects.length).padStart(2,'0')}${p.year?' — '+p.year:''}</span></div><h1 class="detail-title">${esc(projectName(p))}<span class="muted">.</span></h1><div class="detail-player"><img src="assets/${p.image}" alt="${esc(projectName(p))} — ${txt('색보정 스틸','color graded frame')}" width="1600" height="900"><button id="play-project" aria-label="${txt('영상 재생','Play film')} — ${esc(projectName(p))}"><span class="round-play">▶</span></button></div><div class="detail-info"><p>${p.format?`${txt('형식','Format')} — <strong>${esc(p.format[lang])}</strong> &nbsp;·&nbsp; `:''}${txt('담당 역할','My role')} — <strong>${esc(p.role[lang])}</strong></p>${p.description?`<p class="detail-desc">${esc(p.description[lang])}</p>`:''}<a href="${youtubeURL(p)}" target="_blank" rel="noopener noreferrer">${txt('YouTube에서 보기','Watch on YouTube')} ↗</a></div><section class="stills-section"><div class="stills-heading"><h2 data-ko="선별 스틸" data-en="Selected frames">${txt('선별 스틸','Selected frames')}</h2><span class="mono">${txt('클릭해서 크게 보기','CLICK TO EXPAND')} ↗</span></div><div class="stills-grid">${p.frames.map((f,i)=>`<button class="still-button" data-frame="${i}" aria-label="${txt('스틸 확대','Expand frame')} ${i+1}"><img src="assets/${f}" alt="${esc(projectName(p))} — ${txt('스틸','frame')} ${i+1}" loading="lazy" width="1600" height="900"><span aria-hidden="true">↗</span></button>`).join('')}</div></section><a class="next-project" href="#project/${next.id}"><span class="mono">${txt('다음 작업','NEXT PROJECT')}</span><h2>${esc(projectName(next))}<span>↗</span></h2></a><div class="detail-footer"><a href="#about">kimminsoo</a><span>${esc(projectLabel(p))}</span></div></article>`;
 $('#play-project').addEventListener('click',()=>openVideo(p));
 $$('[data-frame]',projectView).forEach(b=>b.addEventListener('click',()=>openGallery(p,Number(b.dataset.frame))));
}
function route({scroll=true}={}){
 const match=location.hash.match(/^#project\/(\d{2})$/),p=match&&projects.find(p=>p.id===match[1]);
 const isProject=!!p;if(isProject&&!previousProject&&scroll)workScroll=window.scrollY;
 stopPreviews();home.hidden=isProject;projectView.hidden=!isProject;
 if(isProject){hero.pause();renderProject(p);document.title=`${projectName(p)} — kimminsoo`;if(scroll)window.scrollTo({top:0,behavior:'instant'});}
 else{document.title='kimminsoo — Color Grading Portfolio';resumeHero();if(scroll){const target=location.hash&&document.getElementById(location.hash.slice(1));if(location.hash==='#work'&&previousProject&&workScroll>0)requestAnimationFrame(()=>window.scrollTo({top:workScroll,behavior:'instant'}));else if(target)requestAnimationFrame(()=>target.scrollIntoView({behavior:'smooth'}));else window.scrollTo({top:0,behavior:'smooth'});}}
 previousProject=isProject;updateHeader();
}
function updateHeader(){$('#header').classList.toggle('scrolled',window.scrollY>35||!projectView.hidden);}
function lock(){lastFocused=document.activeElement;document.body.classList.add('modal-open');hero.pause();stopPreviews();}
function unlock(){document.body.classList.remove('modal-open');resumeHero();if(lastFocused?.isConnected)lastFocused.focus({preventScroll:true});}
function videoSource(p,fromStart=false){
 if(p){modalVideo.hidden=true;youtubeFrame.hidden=false;const src=new URL(`https://www.youtube.com/embed/${p.youtube}`);src.searchParams.set('autoplay','1');src.searchParams.set('controls','1');src.searchParams.set('playsinline','1');src.searchParams.set('rel','0');src.searchParams.set('hl',lang);if(p.start&&!fromStart)src.searchParams.set('start',p.start);youtubeFrame.title=projectName(p);youtubeFrame.src=src.href;}
 else{youtubeFrame.hidden=true;youtubeFrame.removeAttribute('src');modalVideo.hidden=false;modalVideo.src='assets/portfolio/showreel.mp4';modalVideo.muted=false;modalVideo.volume=.65;modalVideo.play().catch(()=>{$('#playback-status').textContent=txt('재생 버튼을 눌러 영상을 시작해 주세요.','Press play to start the film.');});}
}
function openVideo(p=null){
 lock();currentVideo=p;$('#video-title').textContent=p?projectName(p):'SHOWREEL — kimminsoo';
 $('#playback-status').textContent='';$('#youtube-fallback').hidden=!p;$('#youtube-from-start').hidden=!p||!p.start;
 if(p)$('#youtube-fallback').href=youtubeURL(p);
 videoDialog.showModal();videoSource(p);
}
function openGallery(p,index){lock();gallery=p.frames;galleryIndex=index;$('#full-image').dataset.project=p.title;updateGallery();imageDialog.showModal();}
function updateGallery(){$('#full-image').src='assets/'+gallery[galleryIndex];$('#full-image').alt=$('#full-image').dataset.project+' — '+txt('스틸 ','frame ')+(galleryIndex+1);$('#image-count').textContent=`${String(galleryIndex+1).padStart(2,'0')} / ${String(gallery.length).padStart(2,'0')}`;}
function shiftGallery(delta){galleryIndex=(galleryIndex+delta+gallery.length)%gallery.length;updateGallery();}
$$('.close-dialog').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
videoDialog.addEventListener('close',()=>{modalVideo.pause();modalVideo.removeAttribute('src');modalVideo.load();youtubeFrame.removeAttribute('src');currentVideo=null;unlock();});
imageDialog.addEventListener('close',unlock);
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
$('.image-prev').addEventListener('click',()=>shiftGallery(-1));$('.image-next').addEventListener('click',()=>shiftGallery(1));
imageDialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();shiftGallery(-1);}if(e.key==='ArrowRight'){e.preventDefault();shiftGallery(1);}});
imageDialog.addEventListener('touchstart',e=>{touchStart={x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY};},{passive:true});
imageDialog.addEventListener('touchend',e=>{if(!touchStart)return;const dx=e.changedTouches[0].clientX-touchStart.x,dy=e.changedTouches[0].clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)shiftGallery(dx<0?1:-1);},{passive:true});
$('#watch-reel').addEventListener('click',()=>openVideo());
$('#youtube-from-start').addEventListener('click',()=>{if(currentVideo)videoSource(currentVideo,true);});
modalVideo.addEventListener('error',()=>{$('#playback-status').textContent=txt('영상을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.','The film could not be loaded. Please try again.');});
hero.addEventListener('playing',()=>{hero.classList.add('ready');$('#hero-pause').classList.add('available');$('#hero-pause').textContent='Ⅱ';$('#hero-pause').setAttribute('aria-label',txt('배경 영상 일시정지','Pause background video'));});
hero.addEventListener('pause',()=>{$('#hero-pause').textContent='▶';$('#hero-pause').setAttribute('aria-label',txt('배경 영상 재생','Play background video'));});
$('#hero-pause').addEventListener('click',()=>{backgroundPaused=!hero.paused;if(hero.paused)hero.play().catch(()=>{});else hero.pause();applyLanguage();});
$$('[data-lang]').forEach(b=>b.addEventListener('click',()=>{const y=window.scrollY;lang=b.dataset.lang;try{localStorage.setItem('portfolio-language',lang);}catch{}const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u);applyLanguage();renderCards();route({scroll:false});window.scrollTo({top:y,behavior:'instant'});}));
document.addEventListener('visibilitychange',()=>{if(document.hidden){hero.pause();stopPreviews();}else resumeHero();});
window.addEventListener('scroll',updateHeader,{passive:true});window.addEventListener('hashchange',()=>route());
if(reduceMotion()){hero.removeAttribute('autoplay');hero.pause();}
applyLanguage();renderCards();route({scroll:false});
