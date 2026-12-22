'use strict';
const challengeRows = [
 [72,'evidence','Five ordinary details','Collect five everyday observations that gradually reveal a larger story.'],
 [56,'evidence','Regret in action','Show regret through an almost-action, a repeated habit or a treasured object. Leave the emotion unnamed.'],
 [36,'evidence','The sound that stopped','Write about a familiar sound that has vanished. Use pacing and silence to suggest the loss.'],
 [37,'evidence','Weather that is not weather','Describe a feeling as a fictional weather report. Let the forecast convey the emotional change.'],
 [44,'evidence','The public mask','Show the version of yourself someone sees in public. Use actions and small details to hint at what stays hidden.'],
 [47,'evidence','The first record','Write about buying your first record. Show what the purchase meant through the setting and your actions.'],
 ['C13','evidence','Sun on your skin','Describe the sensation of sunlight using sensory details. Limit the words sun and skin. Try an AABA form.'],
 ['C9','evidence','Home','Describe what home means through images. It might be a place, a person or a remembered routine.'],
 [85,'evidence','Observation walk','Spend time observing a place with all your senses. Note overlooked details and collect possible song ideas. No song is required.'],
 [91,'omission','An object speaks','Tell the journey of an everyday object from its point of view. Leave its name out and give the listener clues.'],
 [90,'omission','The impulse purchase','Write about an unexpected purchase or impulsive action. Keep the exact item or action hidden.'],
 [73,'omission','The witness','Write a song called The Witness. Describe what someone saw while leaving the central event unnamed.'],
 [64,'omission','The songwriter speaking','Write from a songwriter’s perspective. Hint at the work of writing without declaring the narrator’s profession.'],
 [86,'omission','A story in the news','Choose a news event and write about its human impact. Leave names and countries out. You can also explore the influence of news media.'],
 [79,'omission','The person behind the fame','Research a well known person. Choose a lesser known human story and write without naming them or relying on obvious signature details.'],
 ['C11','omission','An unnamed pet','Write about a pet without naming its species. Use habits and sensory details to let the listener work it out.'],
 [46,'omission','Perfectionism','Show how trying to make everything perfect feels. Avoid the words perfect and perfectionist.'],
 [51,'omission','Creativity and AI','Explore a feeling about AI and creativity without using the terms AI or artificial intelligence. Try limiting the harmony to four chords.'],
 [61,'omission','I never told you','Begin with I never told you. Circle the hidden fact through what nearly slipped out and what was said instead.'],
 [74,'angle','A relationship in one object','Choose an ordinary object that changed meaning during a relationship. Write through the object without naming the relationship.'],
 [59,'angle','Nostalgia or disappointment','Choose nostalgia or disappointment. Complete This song is not about… and It is about… before writing.'],
 [60,'angle','The thing that stayed','Choose the aftermath of an event. Focus on what remains and what it means to someone.'],
 [55,'angle','Before','Choose a moment before a change. Explore what felt different afterward. Try a four word phrase at the start and end of the chorus.'],
 [40,'angle','The last time there','Choose a place you visited for the last time. Focus on one detail that makes this visit different.'],
 [43,'angle','Forgiving the unapologetic','Explore the attempt to forgive someone who has not apologized. Choose one moment when forgiveness feels difficult.'],
 [35,'angle','A room you never left','Choose a real or imagined room that still lives in your memory. Explore why you return to it.'],
 [41,'angle','A stranger remembers you','Imagine a brief encounter from the stranger’s perspective. Pick the one detail they might remember about you.'],
 [42,'angle','On public transport','Set the whole song on public transport. Choose one encounter or journey to carry the story.'],
 [71,'angle','A superhero’s weakness','Invent or choose a superhero. Focus on one vulnerability or conflict that reveals the person behind the powers.'],
 [80,'angle','An uplifting song for children','Write a cheerful song for children. Choose an image or action that makes the uplifting feeling clear.'],
 [39,'angle','Life affirming without clichés','Write a song that lifts someone’s mood. Find a concrete moment that makes the optimism believable.'],
 [26,'angle','Advice from your future self','Imagine your future self offering advice today. Choose one decision or worry to focus the conversation.'],
 [21,'angle','The unsent letter','Write a letter you will never send. Choose who it addresses and what makes sending it difficult.'],
 [23,'angle','Your hometown speaks','Write from the voice of your hometown. Choose a local detail that reveals how the place sees its people.'],
 [29,'personal','Around a secret','Choose a secret or invent one. Show the emotions around it through actions and sensations while keeping the secret hidden.'],
 [33,'personal','Love and hate','Explore a moment when love and anger sit close together. Choose a specific action that conveys both.'],
 [20,'personal','An unresolved moment','Choose a moment that ended without resolution. Write what the people involved could see, hear or do while the outcome remains open.'],
 [65,'place','An unnamed favourite place','Describe a favourite place through atmosphere, movement, texture and memory. Keep its name hidden.'],
 [66,'place','Heatwave','Recall a heatwave. Explore how it changed daily life and how you felt about it. Try a less obvious angle.'],
 [70,'place','Melting','Choose something that melts or seems to disappear. Describe the change through sensory details.'],
 [57,'place','A year in memory','Choose 1988 or another year. Research its context or recall a personal moment, then find a specific scene.'],
 [58,'place','Easter and spring','Choose a spring or Easter tradition. Explore one image or personal experience associated with it.'],
 [62,'place','The final frontier','Imagine life on the Moon or another frontier. Choose one everyday experience that makes the setting tangible.'],
 ['C6','place','A dark forest','Explore whether a forest feels peaceful, magical or threatening. Write two verses, a chorus and a bridge. Try ABAB rhyme in one section.'],
 ['C15','critique','Notice the choice and its effect','Listen to a song and notice one specific choice that shapes your response. Consider what a small change might do; no written response is needed.'],
 [25,'literary-devices','Same opening, different endings','Start each verse with the same line and let each verse end differently. Notice how the repeated line changes meaning.'],
 [27,'literary-devices','A song of questions','Write a song entirely as questions. Arrange them so the emotional stakes develop.'],
 [45,'literary-devices','One syllable at a time','Write a verse using only one syllable words. Read it aloud and notice its rhythm.'],
 [52,'literary-devices','Melody first','Choose guilt or hope. Write a short melody first, then fit words and chords to it. One section is enough.'],
 [76,'literary-devices','Four compass points','Write a catchy chorus using north, south, east and west. Build a verse idea around the chorus.'],
 [77,'literary-devices','Communication through time','Choose one way people have communicated. Write four or eight lines that capture its period and experience.'],
 [68,'literary-devices','A sea shanty','Write a song about life at sea using strong repetition and a call and response suitable for a shared task.'],
 [50,'literary-devices','Time in three chords','Write about time using the first, fourth and fifth chords of a key. Notice how the limited harmony shapes the lyric.'],
 [87,'literary-devices','Write to a chord sequence','Try a solo acoustic verse and chorus over the supplied progression. Verse: Em, Bm11, Am, Em, then Em, Bm11, Am, C. Chorus: G, Dm, Am, Em, then G, Dm, Am, C. Hold each chord for two bars.'],
 [53,'literary-devices','An upbeat repeated chorus','Write a short upbeat chorus with a repeated phrase. Say it aloud and listen for a natural rhythm.'],
 [48,'literary-devices','Pattern and variation','Repeat a short verse pattern while changing one line each time. Try a similar small change in the chorus.'],
 [49,'literary-devices','Psychedelic language','Write a playful song with surprising, dreamlike images. Experiment with sounds and unexpected combinations.'],
 [94,'literary-devices','A nonsense hook','Invent a nonsense phrase for the title and main chorus hook. Build a song around how the phrase sounds.'],
 [83,'literary-devices','Defy the rhyme','Write a verse that avoids predictable end rhymes. Let the next line surprise the listener.'],
 ['C4','literary-devices','A spider web','Describe a real or metaphorical web. Try alliteration and listen for how consonants shape its mood.'],
 ['C3','literary-devices','The colour blue','Brainstorm meanings of blue. Use the word sparingly and try an AABA pattern with an internal rhyme in the B line.'],
 ['C2','literary-devices','Three rhymes and a turn','Choose the sea, moving on or social energy as a theme. Try three rhyming lines followed by a contrasting fourth line.'],
 [19,'literary-devices','The weight of expectation','Explore expectation in AABA form. Repeat a verse pattern, introduce a contrasting bridge and return to the verse.'],
 [38,'third-person-last-verse','New words to a familiar melody','For private practice, fit an original lyric to the phrasing of Stand By Me. Listen for syllable count and natural stress.'],
 [67,'third-person-last-verse','Turn the emotional angle','Choose a familiar song and write a private practice lyric with the opposite emotional angle. Follow its phrasing and compare the effect.'],
 [75,'third-person-last-verse','Change the season','Choose a seasonal song and sketch how its imagery and meaning would change in another season.'],
 [31,'third-person-last-verse','Tell it backwards','Start with the ending of a story. Work backward through the moments that led there.'],
 [32,'third-person-last-verse','Parallel worlds','Write two verses about the same moment from different perspectives. Explore what each narrator notices.'],
 [30,'third-person-last-verse','An everyday object’s perspective','Choose an object near you. Write from its perspective and explore what it witnesses.'],
 [22,'third-person-last-verse','Head and heart','Write a conversation between your head and heart. Give each voice a distinct way of speaking.'],
 [34,'third-person-last-verse','Begin with a lie','Open with a statement the narrator knows is false. Decide when the listener discovers the truth.'],
 [18,'third-person-last-verse','A fairy tale retold','Choose a familiar fairy tale. Explore what happened before or after it, or tell it from a different character’s perspective.'],
 ['18b','third-person-last-verse','Inside an animal’s mind','Imagine a day from an animal’s perspective. Describe what it sees and feels.'],
 [28,'third-person-last-verse','Beyond a border','Imagine an animal crossing a human border freely. Choose a playful, personal or political angle for its journey.'],
];
const ExtraChallenges=challengeRows.map(([number,lessonId,title,prompt])=>({number,lessonId,title,prompt}));
const ChallengeExamples={72:'A cold cup. A chair pulled out. A coat still hanging. A second plate. The porch light at noon.',91:'I turn between your fingers. You press me into the lock. By morning I am under the mat.',74:'Your handwriting on the freezer bag / still tells me when to eat.',29:'I rinse the clean glass twice / and listen for the car.',45:'Rain on the roof / boots by the door / your hand on the rail / then gone.'};
function renderChallenges(main) {
 const header=node('header','','reader-header');
 header.append(button('Weeks',()=>{challengeView=null;menuOpen=true;render();},'quiet'));
 main.append(header);renderLanguageToggle(main);
 const section=node('section','','reader-menu');
 main.append(section);
 if(challengeView===-1){
  section.append(node('h1','Challenges'),node('p','Optional practice. Read, reflect, or skip it; nothing needs to be typed or submitted.'));
  const groups=new Map();
  ExtraChallenges.forEach((challenge,i)=>{if(!groups.has(challenge.lessonId))groups.set(challenge.lessonId,[]);groups.get(challenge.lessonId).push({challenge,i});});
  for(const [lessonId,entries] of groups){
   section.append(node('h2',lessonById.get(lessonId)?.title||'Practice'));
   for(const {challenge,i} of entries)section.append(button(challenge.title,()=>{challengeView=i;render();window.scrollTo(0,0);},'lesson-link'));
  }
  return;
 }
 if(challengeView===-2){
  const lesson=lessonById.get(challengePracticeGroup);
  const entries=ExtraChallenges.map((challenge,i)=>({challenge,i})).filter(item=>item.challenge.lessonId===challengePracticeGroup);
  section.append(node('h1','More practice · '+(lesson?.title||'Practice')),node('p','Optional prompts for this skill. You can read, reflect, or skip them; nothing needs to be typed or submitted.'));
  section.append(button('All challenges',()=>{challengePracticeGroup=null;challengeView=-1;render();window.scrollTo(0,0);},'quiet'));
  for(const {challenge,i} of entries)section.append(button(challenge.title,()=>{challengeView=i;render();window.scrollTo(0,0);},'lesson-link'));
  return;
 }
 const challenge=ExtraChallenges[challengeView];
 if(!challenge)return;
 section.append(button(challengeView>=0&&challengePracticeGroup?'More practice':'All challenges',()=>{challengeView=challengePracticeGroup?-2:-1;render();window.scrollTo(0,0);},'quiet'));
 const heading=node('h1',challenge.title),prompt=node('p',challenge.prompt,'reading-text');
 section.append(node('p','Challenge','card-label'),heading,prompt);
 const status=node('p','','reader-status');status.setAttribute('role','status');section.append(status);
 let activeButton=null;const controls=[];
 function addListen(label,entry,speech,parts,parent){
  const translated=typeof SiteLanguage!=='undefined'&&SiteLanguage.current!=='en';
  if(!translated&&(!entry||entry.text!==speech))return;
  const control=button(label,()=>{
   if(cardReader.active){const same=activeButton===control;lessonListening=false;stopReading();if(same)return;}
   const spans=translated?[]:parts.flatMap(([element,offset])=>timedWords(element,speech,offset,entry.words));let current=null;activeButton=control;lessonListening=true;
   cardReader.subscribe((phase,message)=>{if(phase==='error')lessonListening=false;for(const item of controls){item.button.textContent=tr(item.button===activeButton&&(phase==='starting'||phase==='speaking')?'Stop':item.label);item.button.setAttribute('aria-pressed',String(item.button===activeButton&&phase==='speaking'));}status.textContent=tr(message||'');});
   cardReader.play(speech,entry?.src,{onTime(time){const next=spans.find(word=>time>=Number(word.dataset.start)&&time<Number(word.dataset.end))||null;if(next!==current){current?.classList.remove('speaking');next?.classList.add('speaking');current=next;}},onEnd(){current?.classList.remove('speaking');lessonListening=false;}});
  },'quiet');controls.push({button:control,label});parent.append(control);
 }
 const entry=typeof CardWordTimings==='undefined'?null:CardWordTimings['extra-challenge:'+challengeView];
 const speech=challenge.title+(/[.!?]$/.test(challenge.title)?' ':'. ')+challenge.prompt;
 addListen('Listen',entry,speech,[[heading,0],[prompt,speech.indexOf(challenge.prompt)]],header);
 if(ChallengeExamples[challenge.number]){
  const example=node('details'),exampleText=node('p',ChallengeExamples[challenge.number]);example.append(node('summary','See an example'),exampleText);section.append(example);
  const exampleEntry=typeof CardWordTimings==='undefined'?null:CardWordTimings['extra-example:'+challenge.number];
  addListen('Listen to example',exampleEntry,ChallengeExamples[challenge.number],[[exampleText,0]],example);
 }
 const lesson=lessonById.get(challenge.lessonId);
 const target=readingCards.findIndex(c=>c.lessonId===challenge.lessonId&&c.sectionType==='lesson');
 if(lesson&&target>=0)section.append(button('Read · '+lesson.title,()=>{challengeView=null;menuOpen=false;index=target;render();window.scrollTo(0,0);},'lesson-link'));
}
