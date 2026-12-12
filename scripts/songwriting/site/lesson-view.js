'use strict';
let lessonId=null,slideIndex=0;
const lessonAnswers=new Map();
function showLessons(main){
 if(!lessonId){
  main.append(lead('Your songwriting lessons','Understand one idea at a time.',''+SongwritingLessons.length+' short slide decks based on your playbook and course materials. Read, compare examples, and move at your own pace.'));
  const overview=node('div','','lesson-grid');
  for(const lesson of SongwritingLessons){const card=node('section','','lesson-card');card.append(node('div','LESSON '+lesson.number,'eyebrow'),node('h2',lesson.title),node('p',lesson.subtitle),node('span',lesson.slides.length+' slides · '+(lesson.id==='evidence'?'guided audio, examples & a question':'explanation, examples & a question'),'help'),button('Open lesson',()=>{lessonId=lesson.id;slideIndex=0;render();},'primary'));overview.append(card);}main.append(overview);
  const note=node('p','Adapted from your course notes, practice workbook, playbook, supporting PDFs, and supplied transcript screenshots. The examples are newly written to explain the ideas. This is an independent learning companion, not an official course publication.','lesson-source');main.append(note);return;
 }
 const lesson=SongwritingLessons.find(l=>l.id===lessonId),slide=lesson.slides[slideIndex];
 const toolbar=node('div','','lesson-toolbar');toolbar.append(button('All lessons',()=>{lessonId=null;render();}));const choose=node('div'),label=node('label','Lesson');label.htmlFor='lessonChooser';const select=node('select');select.id='lessonChooser';for(const l of SongwritingLessons)select.append(new Option(l.number+' · '+l.title,l.id));select.value=lesson.id;select.onchange=()=>{lessonId=select.value;slideIndex=0;render();};choose.append(label,select);toolbar.append(choose);main.append(toolbar);
 const deck=node('section','','slide-deck');deck.setAttribute('aria-label',lesson.title+' slideshow');
 const top=node('div','','slide-top');top.append(node('span','LESSON '+lesson.number+' / '+lesson.title,'eyebrow'),node('span',(slideIndex+1)+' / '+lesson.slides.length,'slide-count'));deck.append(top);
 const progress=node('div','','slide-progress');progress.setAttribute('aria-hidden','true');const fill=node('span');fill.style.width=((slideIndex+1)/lesson.slides.length*100)+'%';progress.append(fill);deck.append(progress);
 const content=node('div','','slide-content');content.setAttribute('aria-live','polite');const title=node('h1',slide.title);title.tabIndex=-1;title.id='slideTitle';content.append(title);
 renderNarration(content,lesson,slide);
 if(slide.body)content.append(node('p',slide.body,'slide-body'));
 if(slide.kind==='comparison'){const comparison=node('div','','slide-comparison');for(const [label,text]of [['One approach',slide.before],['Another approach',slide.after]]){const item=node('div','','comparison-card');item.append(node('span',label,'eyebrow'),node('p',text,'slide-example'));comparison.append(item);}content.append(comparison);}
 if(slide.items){const layers=node('div','','slide-layers');for(const [label,text]of slide.items){const item=node('div','','slide-layer');item.append(node('h2',label),node('p',text));layers.append(item);}content.append(layers);}
 if(slide.points){const points=node('ul','','slide-points');for(const point of slide.points)points.append(node('li',point));content.append(points);}
 if(slide.kind==='check'){
  content.append(node('p',slide.question,'slide-body'));const key=lesson.id+':'+slideIndex,selected=lessonAnswers.get(key),choices=node('div','','lesson-choices');
  slide.options.forEach((option,index)=>{const b=button(option,()=>{lessonAnswers.set(key,index);render();});b.setAttribute('aria-pressed',String(selected===index));choices.append(b);});content.append(choices);
  if(selected!==undefined){const explanation=node('div','','lesson-answer');explanation.setAttribute('role','status');explanation.append(node('strong',selected===slide.answer?'Yes — here’s why.':'Consider this.'),node('p',slide.explanation));content.append(explanation);}
 }
 if(slide.takeaway){const takeaway=node('div','','slide-takeaway');takeaway.append(node('span','THE IDEA TO KEEP','eyebrow'),node('p',slide.takeaway));content.append(takeaway);}deck.append(content);
 const dots=node('div','','slide-dots');dots.setAttribute('aria-label','Choose a card');lesson.slides.forEach((s,i)=>{const dot=button('',()=>{slideIndex=i;render();focusSlide();});dot.setAttribute('aria-label','Card '+(i+1)+': '+s.title);if(i===slideIndex)dot.setAttribute('aria-current','step');dots.append(dot);});deck.append(dots);
 const controls=node('div','','slide-controls'),previous=button('Previous',()=>changeSlide(-1));previous.disabled=slideIndex===0;controls.append(previous);
 const jump=node('div'),jumpLabel=node('label','Go to slide');jumpLabel.htmlFor='slideChooser';const jumpSelect=node('select');jumpSelect.id='slideChooser';lesson.slides.forEach((s,i)=>jumpSelect.append(new Option((i+1)+' · '+s.title,String(i))));jumpSelect.value=String(slideIndex);jumpSelect.onchange=()=>{slideIndex=Number(jumpSelect.value);render();focusSlide();};jump.append(jumpLabel,jumpSelect);controls.append(jump);
 if(slideIndex<lesson.slides.length-1)controls.append(button('Next',()=>changeSlide(1),'primary'));
 else{const next=SongwritingLessons[SongwritingLessons.indexOf(lesson)+1];controls.append(button(next?'Next lesson':'Back to all lessons',()=>{lessonId=next?.id||null;slideIndex=0;render();focusSlide();},'primary'));}deck.append(controls);enableCardSwipe(deck);main.append(deck,node('p','Swipe left or right to explore. You can also use the buttons or arrow keys.','help'),node('p','Based on: '+lesson.source+'. Explanations and examples are original adaptations.','lesson-source'));
}
function focusSlide(){document.getElementById('slideTitle')?.focus({preventScroll:true});}
function changeSlide(delta){const lesson=SongwritingLessons.find(l=>l.id===lessonId);if(!lesson)return;const next=slideIndex+delta;if(next<0||next>=lesson.slides.length)return;slideIndex=next;render();const deck=document.querySelector('.slide-deck');deck?.classList.add(delta>0?'card-enter-next':'card-enter-previous');focusSlide();deck?.scrollIntoView({block:'start',behavior:'instant'});}
document.addEventListener('keydown',event=>{if(view!=='lessons'||!lessonId||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;const target=event.target;if(target?.closest('input,textarea,select,button,[contenteditable="true"]'))return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();changeSlide(event.key==='ArrowRight'?1:-1);}});

// Vertical scrolling and pinch zoom remain native; only deliberate horizontal drags turn cards.
function enableCardSwipe(deck){
 let gesture=null;
 const reset=()=>{gesture=null;deck.classList.remove('is-dragging');deck.style.removeProperty('--drag-x');deck.style.removeProperty('--drag-angle');};
 deck.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||event.target.closest('button,a,input,select,textarea,summary,details,[contenteditable="true"]'))return;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,time:performance.now(),horizontal:false};
 });
 deck.addEventListener('pointermove',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(!gesture.horizontal){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){reset();return;}if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.4)return;gesture.horizontal=true;deck.setPointerCapture(event.pointerId);}
  deck.classList.add('is-dragging');deck.style.setProperty('--drag-x',Math.max(-120,Math.min(120,dx))+'px');deck.style.setProperty('--drag-angle',Math.max(-3,Math.min(3,dx/45))+'deg');
 });
 deck.addEventListener('pointerup',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y,elapsed=performance.now()-gesture.time;
  const turn=gesture.horizontal&&Math.abs(dx)>Math.abs(dy)*1.4&&(Math.abs(dx)>Math.min(90,deck.clientWidth*.22)||(Math.abs(dx)>40&&elapsed<300));
  reset();if(turn)changeSlide(dx<0?1:-1);
 });
 deck.addEventListener('pointercancel',reset);deck.addEventListener('lostpointercapture',reset);
}
