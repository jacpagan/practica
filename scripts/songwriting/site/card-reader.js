 'use strict';
const node=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=tr(text);e.className=cls;return e;};
const button=(text,action,cls='')=>{const e=node('button',text,cls);e.type='button';e.onclick=action;return e;};
const storageKey='songwriting-reading-card-v1';
const lessonById=new Map(SongwritingLessons.map(lesson=>[lesson.id,lesson]));
const weekById=new Map(SongwritingWeeks.map(week=>[week.id,week]));
function splitReading(text,max=38){
 const sentences=text.match(/[^.!?]+(?:[.!?]+[”’"']*|$)/g)||[text];const parts=[];let current='';
 for(const sentence of sentences){const clean=sentence.trim();if(!clean)continue;if(current&&(current+' '+clean).split(/\s+/).length>max){parts.push(current);current='';}current+=(current?' ':'')+clean;}
 if(current)parts.push(current);return parts;
}
function tr(text){return typeof SiteLanguage==='undefined'?text:SiteLanguage.t(text);}
function makeSlideCards(slides,context){return slides.flatMap((slide,slideNumber)=>{
 const cards=[];
 const add=(text,label='',kind='text',segment='body')=>{if(!text)return;splitReading(text).forEach((part,index)=>cards.push({
  ...context,title:slide.title,text:part,label,kind,slideId:slide.id,slideNumber,legacySlideNumber:slide.legacySlideNumber,
  id:context.scopeId+':'+context.sectionId+':'+slide.id+':'+segment+(index?'-'+(index+1):'')
 }));};
 add(slide.body,'',slide.kind==='challenge'?'challenge':'text','body');
 if(slide.before)add(slide.before,'One approach','example','before');
 if(slide.after)add(slide.after,'Another approach','example','after');
 for(const [index,item]of (slide.items||[]).entries())add(item[1],item[0],'text','item-'+(index+1));
 for(const [index,point]of (slide.points||[]).entries())add(point,'','text','point-'+(index+1));
 if(slide.kind==='check'){
  cards.push({...context,title:slide.title,text:slide.question,kind:'check',options:slide.options,answer:slide.answer,slideId:slide.id,slideNumber,legacySlideNumber:slide.legacySlideNumber,id:context.scopeId+':'+context.sectionId+':'+slide.id+':question'});
  add(slide.explanation,'Why it works','text','explanation');
 }
 add(slide.takeaway,'Keep this','text','takeaway');
 return cards;
});}
function makeCurriculumCards(weeks,lessons,finalReview){
 const lookup=new Map(lessons.map(lesson=>[lesson.id,lesson])),cards=[];
 for(const week of weeks){
  const lessonTitles=week.lessonIds.map(id=>lookup.get(id)?.title).filter(Boolean).concat(week.reminders.map(item=>item.title));
  cards.push({id:week.id+':overview',groupId:week.id,weekId:week.id,sectionId:'overview',sectionTitle:'Week overview',kind:'overview',title:tr('Week '+week.number)+' · '+week.title,text:week.challenge.title+'. '+week.challenge.summary,challengeTitle:week.challenge.title,lessonTitles,source:week.challenge.source});
  for(const lessonId of week.lessonIds){
   const lesson=lookup.get(lessonId);if(!lesson)continue;
   cards.push(...makeSlideCards(lesson.slides,{scopeId:week.id,groupId:week.id,weekId:week.id,sectionId:'lesson-'+lesson.id,sectionTitle:lesson.title,sectionType:'lesson',lessonId:lesson.id,source:lesson.source}));
  }
  for(const reminder of week.reminders)cards.push({id:week.id+':reminder:'+reminder.id,groupId:week.id,weekId:week.id,sectionId:'reminders',sectionTitle:'Quick reminders',sectionType:'reminder',kind:'reference',lessonId:reminder.lessonId,title:reminder.title,text:reminder.text+tr(' First taught in Week '+reminder.referenceWeekId.replace('week-','')+'.'),referenceWeekId:reminder.referenceWeekId,source:'Brief reminder from an earlier lesson.'});
  cards.push(...makeSlideCards(week.challenge.slides,{scopeId:week.id,groupId:week.id,weekId:week.id,sectionId:'challenge',sectionTitle:'Weekly challenge',sectionType:'challenge',lessonId:null,practiceGroupId:week.practiceGroupId,source:week.challenge.source}));
 }
 const reviewLessons=finalReview.lessonIds.map(id=>lookup.get(id)).filter(Boolean);
 cards.push({id:finalReview.id+':overview',groupId:finalReview.id,weekId:null,sectionId:'overview',sectionTitle:'Final Review',kind:'overview',title:finalReview.title,text:tr('Use the five course tools to assess your own song or give another songwriter specific, useful feedback.'),lessonTitles:reviewLessons.map(lesson=>lesson.title),source:finalReview.source});
 for(const lesson of reviewLessons)cards.push(...makeSlideCards(lesson.slides,{scopeId:finalReview.id,groupId:finalReview.id,weekId:null,sectionId:'lesson-'+lesson.id,sectionTitle:lesson.title,sectionType:'lesson',lessonId:lesson.id,source:lesson.source}));
 return cards;
}
const readingCards=makeCurriculumCards(SongwritingWeeks,SongwritingLessons,SongwritingFinalReview);
// Illustrate existing examples without adding more reading cards.
for(const card of readingCards){
 const visual=ReadingVisuals[card.lessonId];
 if(visual&&(visual.slideId?card.slideId===visual.slideId:card.slideNumber===visual.slideNumber)&&card.label==='Another approach')card.visual=visual;
}
function restoreSavedIndex(saved,cards=readingCards){
 const id=typeof saved==='string'?saved:saved?.id;if(!id)return 0;
 const exact=cards.findIndex(card=>card.id===id);if(exact>=0)return exact;
 const sibling=cards.findIndex(card=>card.id===id.replace(/-\d+$/, ''));if(sibling>=0)return sibling;
 const legacy=id.match(/^([^:]+):(\d+):(\d+)$/);const legacyLessonId=legacy?.[1];const legacySlide=legacy?Number(legacy[2]):null;
 if(legacyLessonId){
  const candidates=cards.map((card,index)=>({card,index})).filter(entry=>entry.card.lessonId===legacyLessonId&&entry.card.sectionType==='lesson');
  if(candidates.length){
   candidates.sort((a,b)=>Math.abs((a.card.legacySlideNumber??0)-legacySlide)-Math.abs((b.card.legacySlideNumber??0)-legacySlide)||a.index-b.index);
   return candidates[0].index;
  }
 }
 const groupId=saved?.weekId||LegacyLessonWeek[legacyLessonId];const overview=cards.findIndex(card=>card.id===groupId+':overview');
 return overview>=0?overview:0;
}
let challengeView=null,challengePracticeGroup=null;
let index=0,menuOpen=false;const answers=new Map();
let lessonListening=false,lessonWaiting=false;
let hapticsEnabled=true;try{hapticsEnabled=localStorage.getItem('songwriting-haptics')!=='off';}catch{}
function tactile(moment){
 if(!hapticsEnabled||typeof navigator.vibrate!=='function'||document.hidden)return;
 const pattern=moment==='correct'?[15,45,25]:moment==='lesson'?[12,45,12]:18;
 try{navigator.vibrate(pattern);}catch{}
}

try{index=restoreSavedIndex(JSON.parse(localStorage.getItem(storageKey)));}catch{}
const recordedReader=createRecordedCardReader(window.Audio);
const spokenReader=createCardReader(window.speechSynthesis,window.SpeechSynthesisUtterance);
const cardReader={
 stop(){recordedReader.stop();spokenReader.stop();},
 play(text,url,callbacks){if(typeof SiteLanguage==='undefined'||SiteLanguage.current==='en')recordedReader.play(text,url,callbacks);else spokenReader.play(text,callbacks,SiteLanguage.current);},
 subscribe(fn){recordedReader.subscribe(fn);spokenReader.subscribe(fn);},
 get active(){return recordedReader.active||spokenReader.active;}
};
function switchLanguage(language){
 if(language===SiteLanguage.current)return;
 lessonListening=false;lessonWaiting=false;stopReading();
 const saved={id:readingCards[index].id,weekId:readingCards[index].groupId};
 SiteLanguage.save(language);
 readingCards.splice(0,readingCards.length,...makeCurriculumCards(SongwritingWeeks,SongwritingLessons,SongwritingFinalReview));
 for(const card of readingCards){const visual=ReadingVisuals[card.lessonId];if(visual&&(visual.slideId?card.slideId===visual.slideId:card.slideNumber===visual.slideNumber)&&card.label==='Another approach')card.visual=visual;}
 index=restoreSavedIndex(saved);render();
 document.querySelector('.language-toggle button[aria-pressed="true"]')?.focus({preventScroll:true});
}
function stopReading(){cardReader.stop();document.querySelectorAll('.spoken-word.speaking').forEach(word=>word.classList.remove('speaking'));}
// Apply timings only when they belong to this exact recording and text.
function timedWords(element,spoken,from,timings){
 element.querySelectorAll('.spoken-word').forEach(word=>word.replaceWith(...word.childNodes));element.normalize();
 const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 let position=from;const result=[];
 for(const textNode of nodes){const value=textNode.nodeValue;const fragment=document.createDocumentFragment();let last=0;for(const match of value.matchAll(/[\p{L}\p{N}]+(?:[’'][\p{L}]+)*/gu)){const offset=position+match.index;const timing=timings.find(t=>t.offset===offset);if(!timing)continue;fragment.append(document.createTextNode(value.slice(last,match.index)));const span=node('span',match[0],'spoken-word');span.dataset.start=timing.start;span.dataset.end=timing.end;fragment.append(span);result.push(span);last=match.index+match[0].length;}fragment.append(document.createTextNode(value.slice(last)));position+=value.length;textNode.replaceWith(fragment);}
 return result;
}
function startCardAudio(card){
 const speech=cardSpeechText(card,typeof SiteLanguage==='undefined'?'en':SiteLanguage.current),recording=CardAudio[card.id];const entry=typeof CardWordTimings==='undefined'?null:CardWordTimings[card.id];let spans=[];
 if(entry&&entry.text===speech&&entry.src===recording?.src){
  const title=document.getElementById('slideTitle'),body=document.querySelector('.reading-text');
  spans=timedWords(title,speech,0,entry.words);spans.push(...timedWords(body,speech,card.title.trim().length+(/[.!?]$/.test(card.title.trim())?1:2),entry.words));
  let pos=speech.indexOf(card.text)+card.text.length;document.querySelectorAll('.reader-choices button').forEach((choice,i)=>{const start=speech.indexOf(card.options[i],pos);if(start>=0){spans.push(...timedWords(choice,speech,start,entry.words));pos=start+card.options[i].length;}});
 }
 let current=null;cardReader.play(speech,recording?.text===speech?recording.src:null,{onTime(time){const next=spans.find(span=>time>=Number(span.dataset.start)&&time<Number(span.dataset.end))||null;if(next!==current){current?.classList.remove('speaking');next?.classList.add('speaking');current=next;}},onEnd(){current?.classList.remove('speaking');if(!lessonListening)return;const next=readingCards[index+1];if(card.kind==='check'||(card.id.endsWith(':body')&&(card.slideId==='practice'||(card.sectionType==='challenge'&&['assignment','finish','brainstorm','observe','lens','intention'].includes(card.slideId))))){lessonListening=false;lessonWaiting=true;render();return;}if(next?.groupId===card.groupId){index++;render();startCardAudio(next);}else lessonListening=false;}});
}

function renderLanguageToggle(main){
 if(typeof SiteLanguage!=='undefined'){
  const languages=node('div','','language-toggle');languages.setAttribute('role','group');languages.setAttribute('aria-label',SiteLanguage.current==='es'?'Idioma':SiteLanguage.current==='fr'?'Langue':'Language');
  for(const [code,name]of [['en','English'],['es','Español'],['fr','Français']]){const choice=button(name,()=>switchLanguage(code));choice.lang=code;choice.setAttribute('aria-pressed',String(SiteLanguage.current===code));languages.append(choice);}main.append(languages);
 }
}

function render(){
 stopReading();const main=document.getElementById('main');main.replaceChildren();
 if(challengeView!==null){lessonListening=false;lessonWaiting=false;renderChallenges(main);return;}
 const card=readingCards[index],week=weekById.get(card.groupId);
 document.body.dataset.tone=card.label==='Keep this'?'takeaway':card.kind==='example'?'example':card.kind==='overview'?'intro':card.sectionType==='challenge'?'challenge':'idea';
 const header=node('header','','reader-header');header.append(button(menuOpen?'Close':'Weeks',()=>{lessonListening=false;lessonWaiting=false;menuOpen=!menuOpen;render();},'quiet'));
 const listen=button(lessonWaiting?'Continue':'Listen',()=>{
  if(cardReader.active){lessonListening=false;lessonWaiting=false;stopReading();return;}
  if(lessonWaiting){lessonWaiting=false;const next=readingCards[index+1];if(next?.groupId===card.groupId){index++;lessonListening=true;render();startCardAudio(next);}return;}
  lessonListening=true;startCardAudio(card);
 },'quiet');if(!menuOpen)header.append(listen);main.append(header);
 renderLanguageToggle(main);

 if(menuOpen){
  const menu=node('section','','reader-menu');menu.append(node('h1','Choose a week.'));
  for(const item of SongwritingWeeks){const b=button('Week '+item.number+' · '+item.title,()=>{if(item.id!==card.groupId)tactile('lesson');index=readingCards.findIndex(c=>c.id===item.id+':overview');menuOpen=false;render();},'lesson-link');if(item.id===card.groupId)b.setAttribute('aria-current','true');menu.append(b);}
  menu.append(button('Challenges',()=>{challengePracticeGroup=null;challengeView=-1;menuOpen=false;render();},'lesson-link'));
  const review=button('Final Review',()=>{if(card.groupId!==SongwritingFinalReview.id)tactile('lesson');index=readingCards.findIndex(c=>c.id===SongwritingFinalReview.id+':overview');menuOpen=false;render();},'lesson-link');if(card.groupId===SongwritingFinalReview.id)review.setAttribute('aria-current','true');menu.append(review);
  if(typeof navigator.vibrate==='function'){const toggle=button('Vibration: '+(hapticsEnabled?'on':'off'),()=>{hapticsEnabled=!hapticsEnabled;try{localStorage.setItem('songwriting-haptics',hapticsEnabled?'on':'off');}catch{}if(hapticsEnabled)tactile('takeaway');render();},'haptics-toggle');toggle.setAttribute('aria-pressed',String(hapticsEnabled));menu.append(toggle);}
  const source=node('details');source.append(node('summary','About these lessons'),node('p','Independent adaptations of your songwriting course materials. Current source: '+card.source+' Examples are original.'));menu.append(source);main.append(menu);return;
 }
 const groupCards=readingCards.filter(item=>item.groupId===card.groupId),position=groupCards.findIndex(item=>item.id===card.id)+1;
 const groupLabel=week?'Week '+week.number+' · '+week.title:SongwritingFinalReview.title;
 const stage=node('section','','reading-stage');stage.setAttribute('aria-label',tr(groupLabel));
 const top=node('div',card.sectionTitle||groupLabel,'lesson-name');stage.append(top);
 const sheet=node('article','','reading-card');sheet.setAttribute('aria-live','polite');sheet.dataset.kind=card.kind;sheet.setAttribute('aria-label',tr('Reading card. Tap the left side to go back or the right side to continue.'));
 const cardLabel=card.kind==='overview'?(week?'Week overview':'Course conclusion'):card.sectionType==='challenge'?'Challenge':card.kind==='reference'?'Quick reminder':card.kind==='example'?'Example · '+card.label:card.label||(card.kind==='check'?'Try it':'One idea');
 sheet.append(node('span',cardLabel,'card-label'));
 const title=node('h1',card.title);title.tabIndex=-1;title.id='slideTitle';sheet.append(title);
 if(card.visual){const image=node('img','','reading-image');image.src=card.visual.image+'?v=learning-colors-1';image.alt=tr(card.visual.alt);image.width=320;image.height=160;image.draggable=false;sheet.append(image);}
 const text=node('p','',card.kind==='example'?'reading-text example-text':'reading-text');text.textContent=card.text;sheet.append(text);
 if(card.kind==='overview'&&card.lessonTitles?.length){const heading=node('p',week?'Lessons and reminders this week':'In the final review','overview-heading');sheet.append(heading);const list=node('ul','','overview-list');for(const lessonTitle of card.lessonTitles)list.append(node('li',lessonTitle));sheet.append(list);}
 if(card.kind==='check'){
 const choices=node('div','','reader-choices');card.options.forEach((option,i)=>{const choice=button('',()=>{const first=answers.get(card.id)!==i;answers.set(card.id,i);if(first&&i===card.answer)tactile('correct');render();});choice.textContent=option;choice.setAttribute('aria-pressed',String(answers.get(card.id)===i));choices.append(choice);});sheet.append(choices);
 if(answers.has(card.id))sheet.append(node('p',answers.get(card.id)===card.answer?'Yes. Turn the card to see why.':'Turn the card to explore why.','answer-note'));
 }
 stage.append(sheet);enableCardSwipe(stage,sheet);
 if(card.sectionType==='challenge'&&card.slideId==='finish'&&card.label==='Keep this'&&card.practiceGroupId){const more=button('More practice',()=>{challengePracticeGroup=card.practiceGroupId;challengeView=-2;render();window.scrollTo(0,0);},'more-practice');stage.append(more);}
 const nav=node('nav','','reader-nav');nav.setAttribute('aria-label',tr('Reading cards'));const prev=button('Back',()=>changeSlide(-1),'quiet');prev.disabled=index===0;
 const count=node('span',position+' / '+groupCards.length,'reader-count');count.setAttribute('aria-label',tr('Card '+position+' of '+groupCards.length+' in '+tr(groupLabel)));
 const following=readingCards[index+1];let nextText='Next';if(index===readingCards.length-1)nextText='Read again';else if(card.kind==='overview')nextText=week?'Start lessons':'Start review';else if(following?.sectionType==='challenge'&&card.sectionType!=='challenge')nextText='Go to challenge';else if(following?.groupId!==card.groupId)nextText=following?.groupId===SongwritingFinalReview.id?'Final Review':'Next week';
 const next=button(nextText,()=>changeSlide(1),'next');nav.append(prev,count,next);stage.append(nav);
 const progress=node('div','','reader-progress');progress.setAttribute('aria-hidden','true');
 const sections=[...new Set(groupCards.map(item=>item.sectionId))];const currentSection=sections.indexOf(card.sectionId);
 sections.forEach((sectionId,i)=>{const segment=node('span','','progress-segment');const fill=node('span');const sectionCards=groupCards.filter(item=>item.sectionId===sectionId);const step=sectionCards.findIndex(item=>item.id===card.id);fill.style.width=(i<currentSection?100:i===currentSection?(step+1)/sectionCards.length*100:0)+'%';segment.append(fill);progress.append(segment);});stage.prepend(progress);
 main.append(stage);const status=node('p','','reader-status');status.setAttribute('role','status');main.append(status);cardReader.subscribe((phase,message)=>{if(phase==='error'){lessonListening=false;lessonWaiting=false;}listen.dataset.playback=phase;listen.setAttribute('aria-pressed',String(phase==='speaking'));listen.textContent=tr(phase==='starting'||phase==='speaking'?'Stop':lessonWaiting?'Continue':'Listen');if(message||status.dataset.audio==='true'){status.textContent=tr(message);status.dataset.audio=String(Boolean(message));}});
 if(typeof SiteLanguage!=='undefined'&&SiteLanguage.current!=='en')listen.title=tr('Spanish and French use your browser’s voices.');
 if(card.kind==='overview')status.textContent=tr('The challenge and lesson path are together here. Your place is saved.');
 try{localStorage.setItem(storageKey,JSON.stringify({version:2,id:card.id,weekId:card.groupId}));}catch{status.textContent=tr('Your place cannot be saved in this browser.');}
}
function changeSlide(delta){lessonListening=false;lessonWaiting=false;if(menuOpen)return;const next=index+delta;if(next<0)return;const old=readingCards[index];index=next>=readingCards.length?0:next;const current=readingCards[index];if(current.lessonId!==old.lessonId)tactile('lesson');else if(delta>0&&current.label==='Keep this')tactile('takeaway');render();const card=document.querySelector('.reading-card');card.classList.add(delta>0?'card-enter-next':'card-enter-previous');document.getElementById('slideTitle').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
document.addEventListener('keydown',event=>{if(menuOpen||challengeView!==null||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.target.closest('button,input,select,textarea,[contenteditable="true"]'))return;if(['ArrowRight','ArrowLeft'].includes(event.key)){event.preventDefault();changeSlide(event.key==='ArrowRight'?1:-1);}});
window.addEventListener('pagehide',()=>{lessonListening=false;stopReading();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!lessonListening)stopReading();});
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
