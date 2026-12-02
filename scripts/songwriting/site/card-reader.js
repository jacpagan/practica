 'use strict';
const node=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;};
const button=(text,action,cls='')=>{const e=node('button',text,cls);e.type='button';e.onclick=action;return e;};
const storageKey='songwriting-reading-card-v1';
function splitReading(text,max=38){
 const sentences=text.match(/[^.!?]+(?:[.!?]+[”’"']*|$)/g)||[text];const parts=[];let current='';
 for(const sentence of sentences){const clean=sentence.trim();if(!clean)continue;if(current&&(current+' '+clean).split(/\s+/).length>max){parts.push(current);current='';}current+=(current?' ':'')+clean;}
 if(current)parts.push(current);return parts;
}
function makeCards(lessons){return lessons.flatMap(lesson=>lesson.slides.flatMap((slide,slideNumber)=>{
 const cards=[];const add=(text,label='',kind='text')=>{if(!text)return;for(const part of splitReading(text))cards.push({lessonId:lesson.id,title:slide.title,text:part,label,kind,slideNumber});};
 add(slide.body);
 if(slide.before)add(slide.before,'One approach','example');if(slide.after)add(slide.after,'Another approach','example');
 for(const [label,text]of slide.items||[])add(text,label);
 for(const point of slide.points||[])add(point);
 if(slide.kind==='check'){cards.push({lessonId:lesson.id,title:slide.title,text:slide.question,kind:'check',options:slide.options,answer:slide.answer,slideNumber});add(slide.explanation,'Why it works');}
 add(slide.takeaway,'Keep this');
 return cards.map((card,part)=>({...card,id:lesson.id+':'+slideNumber+':'+part}));
}));}
const readingCards=makeCards(SongwritingLessons);
// Illustrate existing examples without adding more reading cards.
for(const card of readingCards){
 const visual=ReadingVisuals[card.lessonId];
 if(visual&&card.slideNumber===visual.slideNumber&&card.label==='Another approach')card.visual=visual;
}
let index=0,menuOpen=false;const answers=new Map();
let hapticsEnabled=true;try{hapticsEnabled=localStorage.getItem('songwriting-haptics')!=='off';}catch{}
function tactile(moment){
 if(!hapticsEnabled||typeof navigator.vibrate!=='function'||document.hidden)return;
 const pattern=moment==='correct'?[15,45,25]:moment==='lesson'?[12,45,12]:18;
 try{navigator.vibrate(pattern);}catch{}
}

try{const saved=JSON.parse(localStorage.getItem(storageKey));const found=readingCards.findIndex(c=>c.id===saved?.id);if(found>=0)index=found;}catch{}
const cardReader=createRecordedCardReader(window.Audio);
function stopReading(){cardReader.stop();}
function render(){
 stopReading();const main=document.getElementById('main');main.replaceChildren();
 const card=readingCards[index],lesson=SongwritingLessons.find(l=>l.id===card.lessonId);
 document.body.dataset.tone=card.label==='Keep this'?'takeaway':card.kind==='example'?'example':card.id===lesson.id+':0:0'?'intro':'idea';
 const header=node('header','','reader-header');header.append(button(menuOpen?'Close':'Lessons',()=>{menuOpen=!menuOpen;render();},'quiet'));
 const listen=button('Listen',()=>{
  if(cardReader.active){stopReading();return;}
  const text=cardSpeechText(card),recording=CardAudio[card.id];
  cardReader.play(text,recording?.text===text?recording.src:null);
 },'quiet');if(!menuOpen)header.append(listen);main.append(header);
 if(menuOpen){const menu=node('section','','reader-menu');menu.append(node('h1','One idea at a time.'));for(const l of SongwritingLessons){const b=button(l.title,()=>{if(l.id!==lesson.id)tactile('lesson');index=readingCards.findIndex(c=>c.lessonId===l.id);menuOpen=false;render();},'lesson-link');if(l.id===lesson.id)b.setAttribute('aria-current','true');menu.append(b);}if(typeof navigator.vibrate==='function'){const toggle=button('Vibration: '+(hapticsEnabled?'on':'off'),()=>{hapticsEnabled=!hapticsEnabled;try{localStorage.setItem('songwriting-haptics',hapticsEnabled?'on':'off');}catch{}if(hapticsEnabled)tactile('takeaway');render();},'haptics-toggle');toggle.setAttribute('aria-pressed',String(hapticsEnabled));menu.append(toggle);}const source=node('details');source.append(node('summary','About these lessons'),node('p','Independent adaptations of your songwriting course materials. Current lesson: '+lesson.source+'. Examples are original.'));menu.append(source);main.append(menu);return;}
 const stage=node('section','','reading-stage');stage.setAttribute('aria-label',lesson.title);
 const top=node('div',lesson.title,'lesson-name');stage.append(top);
 const sheet=node('article','','reading-card');sheet.setAttribute('aria-live','polite');sheet.dataset.kind=card.kind;sheet.setAttribute('aria-label','Reading card. Tap the left side to go back or the right side to continue.');
 sheet.append(node('span',card.kind==='example'?'Example · '+card.label:card.label||(card.kind==='check'?'Try it':'One idea'),'card-label'));
 const title=node('h1',card.title);title.tabIndex=-1;title.id='slideTitle';sheet.append(title);
 if(card.visual){const image=node('img','','reading-image');image.src=card.visual.image+'?v=learning-colors-1';image.alt=card.visual.alt;image.width=320;image.height=160;image.draggable=false;sheet.append(image);}
 const text=node('p','',card.kind==='example'?'reading-text example-text':'reading-text');appendReadingText(text,card.text,card.lessonId);sheet.append(text);
 if(card.kind==='check'){
 const choices=node('div','','reader-choices');card.options.forEach((option,i)=>{const choice=button('',()=>{const first=answers.get(card.id)!==i;answers.set(card.id,i);if(first&&i===card.answer)tactile('correct');render();});appendReadingText(choice,option,card.lessonId);choice.setAttribute('aria-pressed',String(answers.get(card.id)===i));choices.append(choice);});sheet.append(choices);
 if(answers.has(card.id))sheet.append(node('p',answers.get(card.id)===card.answer?'Yes. Turn the card to see why.':'Turn the card to explore why.','answer-note'));
 }
 stage.append(sheet);enableCardSwipe(stage,sheet);
 const lessonCards=readingCards.filter(c=>c.lessonId===card.lessonId),position=lessonCards.findIndex(c=>c.id===card.id)+1;
 const nav=node('nav','','reader-nav');nav.setAttribute('aria-label','Reading cards');const prev=button('Back',()=>changeSlide(-1),'quiet');prev.disabled=index===0;
 const count=node('span',position+' / '+lessonCards.length,'reader-count');count.setAttribute('aria-label','Card '+position+' of '+lessonCards.length+' in this lesson');
 const next=button(index===readingCards.length-1?'Read again':'Next',()=>changeSlide(1),'next');nav.append(prev,count,next);stage.append(nav);
 const progress=node('div','','reader-progress');progress.setAttribute('aria-hidden','true');
 lesson.slides.forEach((slide,i)=>{const segment=node('span','','progress-segment');const fill=node('span');const group=lessonCards.filter(c=>c.slideNumber===i);const step=group.findIndex(c=>c.id===card.id);fill.style.width=(i<card.slideNumber?100:i===card.slideNumber?(step+1)/group.length*100:0)+'%';segment.append(fill);progress.append(segment);});stage.prepend(progress);
 main.append(stage);const status=node('p','','reader-status');status.setAttribute('role','status');main.append(status);cardReader.subscribe((phase,message)=>{listen.dataset.playback=phase;listen.setAttribute('aria-pressed',String(phase==='speaking'));listen.textContent=phase==='starting'||phase==='speaking'?'Stop':'Listen';if(message||status.dataset.audio==='true'){status.textContent=message;status.dataset.audio=String(Boolean(message));}});
 if(index===0)status.textContent='Tap either side or swipe. Your place is saved.';
 try{localStorage.setItem(storageKey,JSON.stringify({id:card.id}));}catch{status.textContent='Your place cannot be saved in this browser.';}
}
function changeSlide(delta){if(menuOpen)return;const next=index+delta;if(next<0)return;const old=readingCards[index];index=next>=readingCards.length?0:next;const current=readingCards[index];if(current.lessonId!==old.lessonId)tactile('lesson');else if(delta>0&&current.label==='Keep this')tactile('takeaway');render();const card=document.querySelector('.reading-card');card.classList.add(delta>0?'card-enter-next':'card-enter-previous');document.getElementById('slideTitle').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
document.addEventListener('keydown',event=>{if(menuOpen||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.target.closest('button,input,select,textarea,[contenteditable="true"]'))return;if(['ArrowRight','ArrowLeft'].includes(event.key)){event.preventDefault();changeSlide(event.key==='ArrowRight'?1:-1);}});
window.addEventListener('pagehide',stopReading);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReading();});
function enableCardSwipe(surface,card=surface){
 let gesture=null,lastTouch=-Infinity;
 const interactive=target=>target?.closest('button,a,input,select,textarea,summary,details,[contenteditable="true"]');
 const selected=()=>Boolean(window.getSelection()?.toString());
 const reset=()=>{gesture=null;card.classList.remove('is-dragging');card.style.removeProperty('--drag-x');card.style.removeProperty('--drag-angle');};
 function start(id,x,y,target,touch=false){
  reset();if(interactive(target)||selected())return;
  // Safari owns edge swipes for browser history. Do not compete with them.
  if(touch&&(x<20||x>window.innerWidth-20))return;
  gesture={id,x,y,time:performance.now(),axis:null,max:0};
 }
 function move(id,x,y,event){
  if(!gesture||gesture.id!==id)return;
  const dx=x-gesture.x,dy=y-gesture.y,ax=Math.abs(dx),ay=Math.abs(dy);
  gesture.max=Math.max(gesture.max,ax,ay);
  if(!gesture.axis){
   if(Math.max(ax,ay)<8)return;
   if(ay>ax*1.2){reset();return;}
   if(ax<ay*1.15)return;
   if(selected()){reset();return;}
   gesture.axis='x';
  }
  // A non-passive touchmove handler keeps Safari from stealing a horizontal drag.
  if(event.cancelable)event.preventDefault();
  card.classList.add('is-dragging');card.style.setProperty('--drag-x',Math.max(-140,Math.min(140,dx*.72))+'px');card.style.setProperty('--drag-angle',Math.max(-1.5,Math.min(1.5,dx/140))+'deg');
 }
 function finish(id,x,y,event){
  if(!gesture||gesture.id!==id)return;
  const dx=x-gesture.x,dy=y-gesture.y,elapsed=performance.now()-gesture.time;
  const distance=Math.min(52,surface.clientWidth*.13);
  const turn=gesture.axis==='x'&&(Math.abs(dx)>=distance||(Math.abs(dx)>=24&&Math.abs(dx)/Math.max(1,elapsed)>.3));
  const tap=!gesture.axis&&gesture.max<8&&Math.abs(dx)<8&&Math.abs(dy)<8&&elapsed<350&&!selected()&&!interactive(event.target);
  const left=x-surface.getBoundingClientRect().left<surface.clientWidth*.35;
  reset();if(!turn&&!tap)return;
  if(event.cancelable)event.preventDefault();
  changeSlide(turn?(dx<0?1:-1):(left?-1:1));
 }
 surface.addEventListener('touchstart',event=>{
  lastTouch=performance.now();if(event.touches.length!==1){reset();return;}
  const t=event.touches[0];start(t.identifier,t.clientX,t.clientY,event.target,true);
 },{passive:true});
 surface.addEventListener('touchmove',event=>{
  if(event.touches.length!==1){reset();return;}
  const t=event.touches[0];move(t.identifier,t.clientX,t.clientY,event);
 },{passive:false});
 surface.addEventListener('touchend',event=>{
  lastTouch=performance.now();if(event.touches.length){reset();return;}
  const t=Array.from(event.changedTouches).find(t=>t.identifier===gesture?.id);if(t)finish(t.identifier,t.clientX,t.clientY,event);
 },{passive:false});
 surface.addEventListener('touchcancel',reset,{passive:true});
 // Touch uses the native path above; mouse and pen retain pointer capture.
 surface.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch'||performance.now()-lastTouch<800)return;
  if(!event.isPrimary){reset();return;}if(event.button!==0)return;
  start(event.pointerId,event.clientX,event.clientY,event.target);
 });
 surface.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch'||performance.now()-lastTouch<800)return;
  move(event.pointerId,event.clientX,event.clientY,event);
  if(gesture?.axis==='x'){try{surface.setPointerCapture(event.pointerId);}catch{}}
 });
 surface.addEventListener('pointerup',event=>{
  if(event.pointerType==='touch'||performance.now()-lastTouch<800)return;
  finish(event.pointerId,event.clientX,event.clientY,event);
 });
 surface.addEventListener('pointercancel',event=>{if(event.pointerType!=='touch')reset();});
 surface.addEventListener('lostpointercapture',event=>{if(event.pointerType!=='touch')reset();});
}

render();
