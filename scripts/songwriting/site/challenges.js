'use strict';
const ExtraChallenges = [
 {number:72,title:'Five details, one story',lessonId:'evidence',prompt:'Choose a larger experience. Write five ordinary details that gradually reveal what happened. Let the details carry the feeling.',example:'A cold cup. A chair pulled out. A coat still hanging. A second plate. The porch light at noon.'},
 {number:91,title:'An object speaks',lessonId:'omission',prompt:'Tell the journey of an everyday object from its point of view. Leave its name out and give the listener clues to discover it.',example:'I turn between your fingers. You press me into the lock. By morning I am under the mat.'},
 {number:74,title:'A relationship in one object',lessonId:'angle',prompt:'Choose one ordinary object that changed meaning during a relationship. Write a few lines about the object without naming the relationship.',example:'Your handwriting on the freezer bag / still tells me when to eat.'},
 {number:29,title:'Around a secret',lessonId:'personal',prompt:'Choose a secret or difficult experience. Write about the feelings around it through actions and sensations. You can invent a scene or keep the details private.',example:'I rinse the clean glass twice / and listen for the car.'},
 {number:45,title:'One syllable at a time',lessonId:'literary-devices',prompt:'Write a verse using only one syllable words. Read it aloud and notice the rhythm and sounds you chose.',example:'Rain on the roof / boots by the door / your hand on the rail / then gone.'}
];
function renderChallenges(main) {
 const header=node('header','','reader-header');
 header.append(button('Weeks',()=>{challengeView=null;menuOpen=true;render();},'quiet'));
 main.append(header);
 const section=node('section','','reader-menu');
 main.append(section);
 if(challengeView===-1){
  section.append(node('h1','Challenges'),node('p','Optional practice. Choose a prompt to explore.'));
  ExtraChallenges.forEach((challenge,i)=>section.append(button('#'+challenge.number+' · '+challenge.title,()=>{challengeView=i;render();},'lesson-link')));
  return;
 }
 const challenge=ExtraChallenges[challengeView];
 if(!challenge)return;
 section.append(button('All challenges',()=>{challengeView=-1;render();},'quiet'));
 section.append(node('p','Challenge #'+challenge.number,'card-label'),node('h1',challenge.title),node('p',challenge.prompt,'reading-text'));
 const example=node('details');example.append(node('summary','See an example'),node('p',challenge.example));section.append(example);
 const lesson=lessonById.get(challenge.lessonId);
 const target=readingCards.findIndex(c=>c.lessonId===challenge.lessonId&&c.sectionType==='lesson');
 if(lesson&&target>=0)section.append(button('Read · '+lesson.title,()=>{challengeView=null;menuOpen=false;index=target;render();window.scrollTo(0,0);},'lesson-link'));
}
