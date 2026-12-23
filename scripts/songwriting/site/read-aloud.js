'use strict';
(function(root){
function createCardReader(synth,Utterance,timers={setTimeout:(fn,ms)=>setTimeout(fn,ms),clearTimeout:id=>clearTimeout(id)}){
 let active=null,generation=0,timeout=null,notify=()=>{};
 function clear(){if(timeout!==null)timers.clearTimeout(timeout);timeout=null;}
 function stop(){generation++;clear();active=null;synth?.cancel();notify('idle','');}
 function play(text,callbacks={},lang='en-US'){
  stop();if(!synth||!Utterance){notify('error','Audio is unavailable in this browser. Try Safari or Chrome.');return;}
  const ticket=generation;
  const matching=synth.getVoices().filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang.toLowerCase().split(/[-_]/)[0]);
  if(!matching.length&&!/^en/i.test(lang)){notify('error','No voice is available for this language on your device.');return;}
  const voice=matching.find(v=>v.localService&&v.default)||matching.find(v=>v.localService)||matching.find(v=>v.default)||matching[0];
  const speech=new Utterance(text);active=speech;speech.lang=voice?.lang||lang;if(voice)speech.voice=voice;speech.rate=.9;
  speech.onstart=()=>{if(ticket!==generation)return;clear();notify('speaking','');};
  speech.onend=()=>{if(ticket!==generation)return;clear();active=null;notify('idle','');callbacks.onEnd?.();};
  speech.onerror=event=>{if(ticket!==generation)return;clear();active=null;notify('error',event.error==='not-allowed'?'Audio was blocked. Tap Listen again, or open this page in Safari or Chrome.':'Audio could not play. Check your device volume, or try Safari or Chrome.');};
  notify('starting','');
  timeout=timers.setTimeout(()=>{if(ticket!==generation)return;stop();notify('error','Your browser did not start audio. Try opening this page in Safari or Chrome.');},8000);
  try{synth.resume();synth.speak(speech);}catch{clear();active=null;notify('error','Audio could not play in this browser. Try Safari or Chrome.');}
 }
 // Warm up the list; play() reads it again so late-loaded voices are included.
 synth?.getVoices();synth?.addEventListener?.('voiceschanged',()=>{synth.getVoices();});
 return{play,stop,subscribe(fn){notify=fn;},get active(){return active!==null;}};
}
function cardSpeechText(card,language='en'){
 const title=card.title.trim();return title+(/[.!?]$/.test(title)?' ':'. ')+card.text+(card.kind==='check'?' '+card.options.map((option,i)=>(language==='es'?'Opción ':language==='fr'?'Option ':'Option ')+(i+1)+'. '+option).join(' '):'');
}
function createRecordedCardReader(AudioClass,timers={setTimeout:(fn,ms)=>setTimeout(fn,ms),clearTimeout:id=>clearTimeout(id)}){
 let active=null,generation=0,timeout=null,notify=()=>{};
 const clear=()=>{if(timeout!==null)timers.clearTimeout(timeout);timeout=null;};
 function stop(){generation++;clear();const old=active;active=null;if(old){old.pause();old.removeAttribute('src');old.load();}notify('idle','');}
 function play(text,url,callbacks={}){
  stop();if(!AudioClass||!url){notify('error','Audio for this card is unavailable. Please refresh the page.');return;}
  const ticket=generation;const audio=new AudioClass(url);active=audio;audio.preload='auto';
  const fail=()=>{if(ticket!==generation)return;stop();notify('error','Audio could not load. Check your connection and tap Listen again.');};
  audio.onplaying=()=>{if(ticket!==generation)return;clear();notify('speaking','');};
  audio.ontimeupdate=()=>{if(ticket===generation)callbacks.onTime?.(audio.currentTime);};
  if(callbacks.onTime&&typeof requestAnimationFrame==='function'){
   const tick=()=>{if(ticket!==generation||active!==audio)return;callbacks.onTime(audio.currentTime);requestAnimationFrame(tick);};requestAnimationFrame(tick);
  }
  audio.onended=()=>{if(ticket!==generation)return;clear();active=null;notify('idle','');callbacks.onEnd?.();};
  audio.onerror=fail;notify('starting','');timeout=timers.setTimeout(fail,15000);
  try{const promise=audio.play();promise?.catch(()=>{if(ticket!==generation)return;stop();notify('error','Audio was blocked. Tap Listen again and check your volume.');});}catch{fail();}
 }
 return{play,stop,subscribe(fn){notify=fn;},get active(){return active!==null;}};
}
// Resolve translated speech by its exact text, so it never plays an English clip.
function createLanguageCardReader(recorded,getLanguage,localizedAudio){
 return{
  stop:()=>recorded.stop(),
  play(text,url,callbacks){const language=getLanguage();const src=language==='en'?url:localizedAudio[language]?.[text]?.src;recorded.play(text,src,callbacks);},
  subscribe:fn=>recorded.subscribe(fn),
  get active(){return recorded.active;}
 };
}
if(typeof module!=='undefined'&&module.exports)module.exports={createCardReader,createRecordedCardReader,createLanguageCardReader,cardSpeechText};else{root.createCardReader=createCardReader;root.createRecordedCardReader=createRecordedCardReader;root.createLanguageCardReader=createLanguageCardReader;root.cardSpeechText=cardSpeechText;}
})(typeof window!=='undefined'?window:globalThis);
