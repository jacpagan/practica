'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'site'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const context=vm.createContext({document:{documentElement:{},querySelector:()=>null},localStorage:{getItem:()=>null}});
vm.runInContext(['lessons.js','reading-support.js','challenges.js','translations.js','language.js','localized-audio.js'].map(read).join('\n')+'\n'+read('card-reader.js').split('let challengeView=')[0]+'\nthis.language=SiteLanguage;this.build=()=>makeCurriculumCards(SongwritingWeeks,SongwritingLessons,SongwritingFinalReview);this.extra=ExtraChallenges;this.examples=ChallengeExamples;this.audio=LocalizedCardAudio;',context);
const {cardSpeechText}=require('./site/read-aloud.js');let count=0;
for(const language of ['es','fr']){
 context.language.apply(language);
 const texts=context.build().map(card=>cardSpeechText(card,language));
 for(const challenge of context.extra)texts.push(challenge.title+(/[.!?]$/.test(challenge.title)?' ':'. ')+challenge.prompt);
 texts.push(...Object.values(context.examples));
 assert.equal(texts.length,350,language);
 for(const text of texts){const entry=context.audio[language][text];assert(entry,language+': missing narration for '+text);assert.match(entry.src,/^audio\/[0-9a-f]{24}\.mp3$/);assert(fs.statSync(path.join(root,entry.src)).size>1000,language+': empty recording');count++;}
 assert.equal(Object.keys(context.audio[language]).length,new Set(texts).size);
}
console.log('Checked all '+count+' Spanish and French lesson, challenge and example recordings.');
