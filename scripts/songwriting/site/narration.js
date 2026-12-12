'use strict';
const EvidenceGuide=[
{speech:'Let’s begin with the Evidence Method. Imagine someone who feels lonely. We could simply name that feeling. But what might we notice if we were watching them in a room? A small action, an object, or a change in their routine can give us a clue. Before we go on, picture an ordinary action that might suggest someone is missing another person.',think:'What small action might suggest that someone is missing another person?',explanation:'There is no single correct detail. Someone might reach for two cups, then return one to the cupboard. The action gives the listener something to picture. The listener supplies a possible feeling. That is the difference between an emotion inside the person and evidence we can observe.'},
{speech:'Listen to these two approaches. First: I feel lonely since you left. Now: I reach for two cups, then put one back. The first line tells us the feeling directly. The second shows an action. Pause here. What does the second cup make you imagine?',think:'What does that second cup suggest to you?',explanation:'The second cup suggests a habit built around another person. Putting it back suggests that the habit no longer fits the present moment. The line does not give us the whole history. It gives us enough to begin feeling the absence. Naming an emotion can still work in a song. This exercise helps you develop another option.'},
{speech:'Let’s separate three things. The detail is what happens: someone turns a second cup upside down. An interpretation is what we think it means: perhaps they are adjusting to someone’s absence. The emotion is what we sense behind it. Could the same action suggest more than one feeling? Take a moment to think of a different reading.',think:'Could this action suggest relief, grief, loneliness, or something else?',explanation:'Yes. The person might be relieved that an unwelcome guest has gone. Or they might be grieving someone they love. An isolated image does not prove one emotion. The surrounding lines, music, and point of view help guide the listener. Evidence opens an interpretation; it does not dictate it.'},
{speech:'A useful place to look is where an ordinary pattern changes. For regret, notice what someone almost does, then stops. For loneliness, notice a routine or a space that no longer fits. For relief, notice what has stopped or lifted. For love, notice the tiny detail that receives attention. Which of these would you find easiest to picture?',think:'Choose one feeling. What changes in the scene because of it?',explanation:'Try making the change visible. For regret, a thumb could hover over a name without making the call. For relief, someone might finally loosen their grip on a rail. These are practice possibilities, not rules about how everyone behaves. Choose a detail that belongs to the particular scene.'},
{speech:'Now try recognizing evidence. Which line lets you infer nervousness through an action? Option one: I was terribly nervous about the call. Option two: I straighten the same receipt until the phone lights up. Choose either line on the slide. You can think as long as you like; nothing is timed.',think:'Choose a line on the slide before hearing the explanation.'},
{speech:'Let’s put the idea into your own words. Without looking back, how would you explain the Evidence Method to a friend? Try saying it aloud. Then name one ordinary detail that could suggest a feeling. You do not need to write a song right now.',think:'Explain the idea aloud, then invent one small example.',explanation:'One possible explanation is: show an action, object, or sensation that lets a listener recognize a feeling. The detail should fit the scene. Next time you return, try recalling this idea before replaying the lesson. Later, listen to a song you like and notice whether a detail is doing some of that emotional work.'}
];
(function(root){
function createNarrator(synth,Utterance){
 let generation=0,utterance=null,phase='idle',message='',listener=()=>{},activeVoice=null,rate=1;
 function publish(){listener({phase,message});}
 function stop(){generation++;if(synth)synth.cancel();utterance=null;phase='idle';message='';publish();}
 function localVoices(){return synth?synth.getVoices().filter(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang)):[];}
 function play(text,voice,speed){stop();if(!synth||!Utterance){phase='error';message='Narration is unavailable in this browser. Read the narration text below.';publish();return;}
  if(!voice||!localVoices().some(v=>v.voiceURI===voice.voiceURI)){phase='error';message='No local English voice is ready. You can still read the narration text.';publish();return;}
  const ticket=generation;activeVoice=voice;rate=speed;utterance=new Utterance(text);utterance.voice=activeVoice;utterance.lang=activeVoice.lang;utterance.rate=rate;
  utterance.onstart=()=>{if(ticket!==generation)return;phase='speaking';message='Listening';publish();};
  utterance.onend=()=>{if(ticket!==generation)return;phase='ended';message='Take your time. Continue when you’re ready.';publish();};
  utterance.onerror=()=>{if(ticket!==generation)return;phase='error';message='Audio could not play. Try Replay, or read the narration text below.';publish();};
  phase='speaking';message='Starting narration…';publish();try{synth.speak(utterance);}catch{phase='error';message='Audio could not play. Read the narration text below.';publish();}
 }
 function toggle(){if(!synth)return;if(phase==='speaking'){synth.pause();phase='paused';message='Paused';publish();}else if(phase==='paused'){synth.resume();phase='speaking';message='Listening';publish();}}
 return {play,stop,toggle,localVoices,subscribe(fn){listener=fn;publish();},get phase(){return phase;}};
}
if(typeof module!=='undefined'&&module.exports){module.exports={createNarrator};return;}
root.createLocalNarrator=createNarrator;
})(typeof window!=='undefined'?window:globalThis);

let narrationKey='',narrationPart='intro',narrationVoiceURI='',narrationRate=1,narrationRefresh=()=>{};
const lessonNarrator=typeof window!=='undefined'?window.createLocalNarrator(window.speechSynthesis,window.SpeechSynthesisUtterance):null;
function syncNarrationContext(){const key=lessonId==='evidence'?lessonId+':'+slideIndex+':'+String(lessonAnswers.get(lessonId+':'+slideIndex)):'';if(key!==narrationKey){lessonNarrator.stop();narrationKey=key;narrationPart='intro';}}
function renderNarration(content,lesson,slide){
 if(lesson.id!=='evidence')return;
 const guide=EvidenceGuide[slideIndex],selected=lessonAnswers.get(lesson.id+':'+slideIndex);
 const explanation=slide.kind==='check'?(selected===undefined?'':(selected===slide.answer?'Yes. ':'Consider this. ')+slide.explanation):guide.explanation;
 const box=node('section','','narration-panel');box.setAttribute('aria-label','Guided audio lesson');
 box.append(node('div','GUIDED AUDIO · EVIDENCE METHOD','eyebrow'),node('p','Listen, think, then hear the explanation. Move on whenever you’re ready.','narration-intro'));
 const actions=node('div','','narration-actions'),play=button('Listen',()=>{if(['speaking','paused'].includes(lessonNarrator.phase))lessonNarrator.toggle();else start();},'primary'),replay=button('Replay',()=>start());
 const hear=button('Hear explanation',()=>{narrationPart='explanation';start();});hear.hidden=!explanation;actions.append(play,replay,hear);box.append(actions);
 const settings=node('div','','narration-settings'),voiceWrap=node('div'),voiceLabel=node('label','Voice');voiceLabel.htmlFor='narrationVoice';const voices=node('select');voices.id='narrationVoice';voiceWrap.append(voiceLabel,voices);
 const rateWrap=node('div'),rateLabel=node('label','Speed');rateLabel.htmlFor='narrationRate';const speed=node('select');speed.id='narrationRate';for(const [value,label]of [['0.8','Slower · 0.8×'],['1','Normal · 1×'],['1.2','Faster · 1.2×']])speed.append(new Option(label,value));speed.value=String(narrationRate);rateWrap.append(rateLabel,speed);settings.append(voiceWrap,rateWrap);box.append(settings);
 const status=node('p','','help');status.setAttribute('role','status');const reflection=node('p',slide.kind==='check'&&selected!==undefined?'You’ve chosen a line. Hear the explanation when you’re ready.':guide.think,'narration-think');box.append(status,reflection);
 const transcript=node('details'),summary=node('summary','Read the narration');const spoken=node('p',guide.speech,'narration-transcript');transcript.append(summary,spoken);if(explanation){const written=node('details');written.append(node('summary','Read the explanation'),node('p',explanation,'narration-transcript'));transcript.append(written);}box.append(transcript,node('p','Uses a local device voice. No microphone or paid speech service. Other lessons remain available as slides.','help'));content.append(box);
 function currentText(){return narrationPart==='explanation'&&explanation?explanation:guide.speech;}
 function start(){spoken.textContent=currentText();lessonNarrator.play(currentText(),lessonNarrator.localVoices().find(v=>v.voiceURI===voices.value),narrationRate);}
 function populate(){const available=lessonNarrator.localVoices();voices.replaceChildren();for(const voice of available)voices.append(new Option(voice.name+' · '+voice.lang,voice.voiceURI));if(available.some(v=>v.voiceURI===narrationVoiceURI))voices.value=narrationVoiceURI;else{const preferred=available.find(v=>v.default)||available[0];narrationVoiceURI=preferred?.voiceURI||'';voices.value=narrationVoiceURI;}const ready=available.length>0;play.disabled=!ready;replay.disabled=!ready;hear.disabled=!ready;voices.disabled=!ready;if(!ready){voices.append(new Option('No local English voice available',''));status.textContent='No local English voice is available in this browser. Read the narration below, or try another browser.';}}
 voices.onchange=()=>{narrationVoiceURI=voices.value;lessonNarrator.stop();status.textContent='Voice changed. Press Listen to start again.';};speed.onchange=()=>{narrationRate=Number(speed.value);lessonNarrator.stop();status.textContent='Speed changed. Press Listen to start again.';};
 lessonNarrator.subscribe(({phase,message})=>{if(!box.isConnected)return;play.textContent=phase==='speaking'?'Pause':phase==='paused'?'Resume':phase==='ended'?'Listen again':'Listen';if(message)status.textContent=message;reflection.hidden=phase==='speaking';});
 narrationRefresh=()=>{if(box.isConnected)populate();};populate();spoken.textContent=currentText();
}
if(typeof window!=='undefined'){
 window.speechSynthesis?.addEventListener('voiceschanged',()=>narrationRefresh());
 window.addEventListener('pagehide',()=>lessonNarrator.stop());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)lessonNarrator.stop();});
}
