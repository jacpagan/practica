'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'site');const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const context=vm.createContext({});
vm.runInContext(read('lessons.js')+'\n'+read('reading-support.js')+'\n'+read('card-reader.js').split('let challengeView=')[0]+'\n'+read('card-audio.js')+'\n'+read('card-word-timings.js')+'\n'+read('challenges.js')+'\nthis.cards=readingCards;this.audio=CardAudio;this.timings=CardWordTimings;this.extra=ExtraChallenges;',context);
const {cardSpeechText}=require('./site/read-aloud.js');
let count=0;
function check(id,text,src){const entry=context.timings[id];assert.ok(entry,`Missing timings: ${id}`);assert.equal(entry.text,text,`Wrong text: ${id}`);assert.equal(entry.src,src,`Wrong recording: ${id}`);assert.ok(fs.statSync(path.join(root,src)).size>0,`Missing audio: ${id}`);assert.ok(entry.words.length,`No word timings: ${id}`);for(const w of entry.words){assert.ok(w.offset>=0&&w.offset<text.length&&w.start>=0&&w.end>w.start,`Invalid time: ${id}`);}count++;}
for(const card of context.cards){const a=context.audio[card.id];check(card.id,cardSpeechText(card),a.src);}
for(const [i,c] of context.extra.entries()){
 const text=c.title+(/[.!?]$/.test(c.title)?' ':'. ')+c.prompt;const id='extra-challenge:'+i;check(id,text,context.timings[id]?.src);
}
for(const id of Object.keys(context.timings).filter(id=>id.startsWith('extra-example:'))){const entry=context.timings[id];check(id,entry.text,entry.src);}
assert.equal(context.cards.length,271);assert.equal(context.extra.length,74);assert.equal(Object.keys(context.timings).filter(id=>id.startsWith('extra-example:')).length,5);
assert.ok(!read('card-reader.js').includes('appendReadingText('),'Old permanent highlights remain');
console.log(`Checked timing data and audio for ${count} lesson, challenge and example recordings.`);
