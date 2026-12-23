'use strict';
// Prepare the same text the reader sends to Listen, including optional practice.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.join(__dirname,'site'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const document={documentElement:{},querySelector:()=>null};
const context=vm.createContext({document,localStorage:{getItem:()=>null}});
vm.runInContext(['lessons.js','reading-support.js','challenges.js','translations.js','language.js'].map(read).join('\n')+'\n'+read('card-reader.js').split('let challengeView=')[0]+'\nthis.language=SiteLanguage;this.build=()=>makeCurriculumCards(SongwritingWeeks,SongwritingLessons,SongwritingFinalReview);this.extra=ExtraChallenges;this.examples=ChallengeExamples;',context);
const {cardSpeechText}=require('./site/read-aloud.js');
const voices={es:'Paulina',fr:'Thomas'},manifest={},jobs=[];
for(const [language,voice]of Object.entries(voices)){
 context.language.apply(language);manifest[language]={};
 const texts=context.build().map(card=>cardSpeechText(card,language));
 for(const challenge of context.extra)texts.push(challenge.title+(/[.!?]$/.test(challenge.title)?' ':'. ')+challenge.prompt);
 texts.push(...Object.values(context.examples));
 for(const text of new Set(texts)){
  const file=crypto.createHash('sha256').update(`${voice}:165:mp3:v1:${text}`).digest('hex').slice(0,24)+'.mp3';
  manifest[language][text]={src:'audio/'+file};jobs.push({language,voice,text,file});
 }
 console.log(language+': '+texts.length+' narration entries, '+Object.keys(manifest[language]).length+' unique recordings');
}
fs.writeFileSync(path.join(root,'localized-audio.js'),"'use strict';\nconst LocalizedCardAudio="+JSON.stringify(manifest,null,1)+';\n');
fs.writeFileSync(path.join(__dirname,'localized-audio-jobs.json'),JSON.stringify(jobs));
