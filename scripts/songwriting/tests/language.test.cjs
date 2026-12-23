const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync(require.resolve('../site/'+name),'utf8');
function setup(saved='en',blocked=false){
 const values=new Map([['songwriting-language-v1',saved]]),document={documentElement:{},querySelector:()=>null};
 const localStorage={getItem(key){if(blocked)throw Error('blocked');return values.get(key);},setItem(key,value){if(blocked)throw Error('blocked');values.set(key,value);}};
 const c=vm.createContext({document,localStorage});
 vm.runInContext(read('lessons.js')+read('challenges.js')+read('translations.js')+read('language.js')+read('reading-support.js'),c);
 const reader=read('card-reader.js');vm.runInContext(reader.slice(reader.indexOf('function splitReading'),reader.indexOf('let index=')),c);
 vm.runInContext('this.lang=SiteLanguage;this.data=[SongwritingLessons,SongwritingWeeks,SongwritingFinalReview];this.extra=ExtraChallenges;this.examples=ChallengeExamples;this.translations=LessonTranslations;this.cards=readingCards;this.build=()=>makeCurriculumCards(SongwritingWeeks,SongwritingLessons,SongwritingFinalReview);this.restore=restoreSavedIndex;',c);
 return{c,document,values};
}
test('both languages translate every curriculum field, including quiz options and bullet points',()=>{
 const {c}=setup();const fields=new Set(['title','subtitle','body','before','after','points','takeaway','question','options','explanation','text','summary']);let count=0;
 function strings(value){return Array.isArray(value)?value.flatMap(strings):[value];}
 function walk(value){if(!value||typeof value!=='object')return;for(const [key,item]of Object.entries(value)){if(fields.has(key)){for(const text of strings(item)){count++;for(const locale of ['es','fr'])assert(c.translations[locale][text]?.trim(),locale+': '+text);}}else walk(item);}}
 walk(c.data);assert.equal(count,415);
 for(const locale of ['es','fr']){c.lang.apply(locale);const cards=c.build();assert.equal(cards.filter(card=>card.kind==='overview').length,9);for(const card of cards){assert(card.title&&card.text);if(card.kind==='check'){assert.equal(card.options.length,2);assert(card.answer===0||card.answer===1);}}}
});
test('language changes preserve semantic card bookmarks and restore English exactly',()=>{
 const {c}=setup();const english=JSON.stringify(c.data);const card=c.cards.find(x=>x.id==='week-4:challenge:finish:takeaway');
 for(const locale of ['es','fr','en']){c.lang.save(locale);const cards=c.build();assert.equal(cards[c.restore({id:card.id},cards)].id,card.id);}
 assert.equal(JSON.stringify(c.data),english);
});
test('saved languages set document language and translated content; unsupported values use English',()=>{
 for(const locale of ['en','es','fr']){const {c,document,values}=setup(locale);assert.equal(document.documentElement.lang,locale);assert.equal(c.lang.current,locale);c.lang.save('fr');assert.equal(values.get('songwriting-language-v1'),'fr');assert.equal(c.data[0][0].title,'Montrer les émotions');}
 assert.equal(setup('unknown').c.lang.current,'en');
});
test('switching works when storage is blocked and a missing split card restores to its source segment',()=>{
 const {c}=setup('en',true);c.lang.save('es');assert.equal(c.lang.current,'es');
 const cards=[{id:'week-1:lesson-evidence:idea:body',groupId:'week-1'}];assert.equal(c.restore({id:cards[0].id+'-2'},cards),0);
});
test('UI, accessible progress and illustration descriptions follow the selected language',()=>{
 const {c}=setup('es');assert.equal(c.lang.t('Weeks'),'Semanas');assert.equal(c.lang.t('Example · Another approach'),'Ejemplo · Otra opción');assert.equal(c.lang.t('Card 2 of 33 in Semana 1'),'Tarjeta 2 de 33 en Semana 1');assert.match(c.lang.t('Two cups on a table; one full, one left unused.'),/^Dos tazas/);c.lang.save('fr');assert.equal(c.lang.t('Next week'),'Semaine suivante');
});
const {createCardReader,cardSpeechText}=require('../site/read-aloud');
test('translated audio selects the requested voice, completes playback and reports missing voices',()=>{
 const voices=[{lang:'en-US'},{lang:'es-PR',localService:true},{lang:'fr-FR',localService:true}];let speech,ended=0;const states=[];
 const synth={getVoices:()=>voices,cancel(){},resume(){},speak(value){speech=value;}};class Utterance{constructor(text){this.text=text;}}
 const reader=createCardReader(synth,Utterance,{setTimeout(){return 1;},clearTimeout(){}});reader.subscribe((phase,message)=>states.push({phase,message}));
 reader.play('Una idea.',{onEnd(){ended++;}},'es');assert.equal(speech.voice.lang,'es-PR');speech.onend();assert.equal(ended,1);
 reader.play('Une idée.',{},'fr');assert.equal(speech.voice.lang,'fr-FR');reader.stop();speech.onend();assert.equal(ended,1);
 reader.play('Words',{},'de');assert.equal(states.at(-1).phase,'error');assert(!reader.active);
 assert.match(cardSpeechText({title:'Pregunta',text:'Elige.',kind:'check',options:['Uno','Dos']},'es'),/Opción 1/);
});

 test('all optional prompts and examples translate and restore without changing IDs',()=>{
 const {c}=setup();const english=JSON.stringify([c.extra,c.examples]);
 for(const item of c.extra)for(const field of ['title','prompt'])for(const locale of ['es','fr'])assert(c.translations[locale][item[field]],locale+': '+item[field]);
 for(const text of Object.values(c.examples))for(const locale of ['es','fr'])assert(c.translations[locale][text]);
 const ids=JSON.stringify(c.extra.map(item=>[item.number,item.lessonId]));
 for(const locale of ['es','fr']){c.lang.save(locale);assert.equal(JSON.stringify(c.extra.map(item=>[item.number,item.lessonId])),ids);assert.notEqual(JSON.stringify([c.extra,c.examples]),english);}
 c.lang.save('en');assert.equal(JSON.stringify([c.extra,c.examples]),english);assert.equal(c.extra.length,74);assert.equal(Object.keys(c.examples).length,5);
 });

const {createLanguageCardReader}=require('../site/read-aloud');
test('all languages use matching recordings even with no browser speech voices',()=>{
 let language='en',current,active=false,notice;
 const recorded={stop(){active=false;},play(text,src,callbacks){current={text,src,callbacks};active=Boolean(src);},subscribe(fn){notice=fn;},get active(){return active;}};
 const reader=createLanguageCardReader(recorded,()=>language,{es:{'Hola.':{src:'audio/spanish.mp3'}},fr:{'Bonjour.':{src:'audio/french.mp3'}}});
 const callback={onEnd(){}};reader.play('Hello.','audio/english.mp3',callback);assert.equal(current.src,'audio/english.mp3');
 language='es';reader.play('Hola.','audio/english.mp3',callback);assert.equal(current.src,'audio/spanish.mp3');assert.equal(current.callbacks,callback);assert(reader.active);
 reader.stop();assert(!reader.active);language='fr';reader.play('Bonjour.','audio/english.mp3',callback);assert.equal(current.src,'audio/french.mp3');
 reader.play('Texte modifié.','audio/english.mp3',callback);assert.equal(current.src,undefined);assert(!reader.active);
 reader.subscribe(callback.onEnd);assert.equal(notice,callback.onEnd);
});

test('translated narration is loaded and resolved for lesson and challenge Listen controls',()=>{
 assert.match(read('index.html'),/localized-audio\.js/);assert.match(read('card-reader.js'),/createLanguageCardReader\(/);
 const c=vm.createContext({});vm.runInContext(read('localized-audio.js')+';this.audio=LocalizedCardAudio;',c);
 assert.equal(Object.keys(c.audio.es).length,350);assert.equal(Object.keys(c.audio.fr).length,350);
});
