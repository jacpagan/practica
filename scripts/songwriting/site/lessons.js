'use strict';
// Independent, concise adaptations of the user's songwriting course materials.
// Full source documents and private writing are not bundled with the site.
const SongwritingLessons=[
{
 id:'evidence',number:'Core 1',title:'Showing Emotion',subtitle:'How details let a listener recognize a feeling.',core:true,source:'Week 1 · Songwriting Practice Workbook · Emotion.pdf',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'Give the listener evidence',body:'An emotion happens inside a person. Evidence is the action, object, sound, or physical sensation that lets a listener recognize it without being told what to feel.',points:['An action can reveal hesitation.','An object can reveal absence.','A physical sensation can reveal pressure.'],takeaway:'Give the listener something they can picture.'},
  {id:'example-action',legacySlideNumber:1,kind:'comparison',title:'Example 1 · Turn a label into a scene',before:'I feel lonely since you left.',after:'I reach for two cups,\nthen put one back.',body:'The first line identifies the feeling. The second gives us an ordinary action from which we can infer it.',takeaway:'A small action can carry a large feeling.'},
  {id:'example-object',legacySlideNumber:2,kind:'comparison',title:'Example 2 · Let an object hold the change',before:'The room feels empty without you.',after:'Your mug stays upside down\nbeside the sink.',body:'The unused mug makes absence visible while leaving room for the listener to interpret the relationship.',takeaway:'Choose a detail changed by the feeling.'},
  {id:'practice',legacySlideNumber:3,kind:'practice',title:'Try it · Notice what changed',body:'Choose one emotion and one ordinary routine. Write two lines showing how that routine changes, without naming the emotion.',points:['What action almost happens, then stops?','What object no longer fits the routine?','What sound, pressure, or sensation appears?'],takeaway:'Collect the evidence before you explain it.'},
  {id:'quiz',legacySlideNumber:4,kind:'check',title:'Which line gives us evidence?',question:'Which line lets the listener infer nervousness through an action?',options:['I was terribly nervous about the call.','I straighten the same receipt until the phone lights up.'],answer:1,explanation:'The repeated action and waiting phone create observable clues. Naming the emotion can still work; this exercise trains another choice.'},
  {id:'takeaway',legacySlideNumber:5,kind:'recap',title:'Keep this',body:'Start with a specific moment. Notice its objects, actions, sounds, and bodily sensations. Let a few details carry the feeling.',takeaway:'What evidence is there that this feeling is being felt?'}
 ]
},
{
 id:'omission',number:'Core 2',title:'Reveal and Withhold',subtitle:'How strategic omission creates discovery.',core:true,source:'Week 2 · Strategic Omission - The Translator.pdf · Practice Workbook',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'Choose what the listener learns now',body:'Strategic omission means deciding which information the listener needs now and which can remain unstated or arrive later.',points:['Reveal a human situation.','Withhold an identity or explanation when it adds discovery.','Keep the emotional scene understandable.'],takeaway:'Selection gives the listener a part in making meaning.'},
  {id:'example-cause',legacySlideNumber:1,kind:'comparison',title:'Example 1 · Show the consequence first',before:'He is leaving his hometown because the factory closed.',after:'He folds the map along the river.\nHis house key stays beside the bread.',body:'The scene shows departure and attachment. The cause can arrive later—or remain outside the lyric.',takeaway:'You can hold back the cause while showing its effect.'},
  {id:'example-clues',legacySlideNumber:3,kind:'comparison',title:'Example 2 · Keep enough clues',before:'Something happened somewhere.\nEverything was different.',after:'The porch light burns at breakfast.\nYour boots are still beside the door.',body:'The second version leaves the backstory open while giving the listener specific signs of absence and change.',takeaway:'Withhold the explanation, not the human experience.'},
  {id:'practice',legacySlideNumber:2,kind:'practice',title:'Try it · Show the waiting',body:'Imagine waiting for a reply from someone who matters. Write one action and one changed object, such as checking an empty screen beside coffee that has gone cold. Leave out the relationship and the reason.',points:['Specific clues create curiosity.','Total concealment gives the listener nothing to hold.'],takeaway:'Ask what can stay unsaid while the experience remains clear.'},
  {id:'quiz',legacySlideNumber:4,kind:'check',title:'What makes omission intentional?',question:'You remove a character’s name. What matters most next?',options:['The remaining details still communicate a human situation.','The listener can never work out what happened.'],answer:0,explanation:'Omission makes room for discovery while preserving the emotional core. Complete concealment is not the goal.'},
  {id:'takeaway',legacySlideNumber:5,kind:'recap',title:'Keep this',body:'Know more about the story than you put into the lyric. Decide which details create connection and which facts can wait.',takeaway:'Reveal enough to feel. Withhold enough to discover.'}
 ]
},
{
 id:'angle',number:'Core 3',title:'Finding the Song',subtitle:'How purpose and angle turn a subject into one song.',core:true,source:'Week 3 · Practice Workbook · Songwriting Session Template',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'A subject contains many songs',body:'The subject is the broad topic. The angle is the particular perspective, moment, or consequence through which you approach it.',points:['Purpose: why does this song need to exist?','Angle: which human experience will carry that purpose?'],takeaway:'Choose the experience you want the listener to enter.'},
  {id:'example-moment',legacySlideNumber:1,kind:'comparison',title:'Example 1 · Make the focus small enough to see',before:'This song is about losing a job.',after:'This song is about getting dressed for work\non the first morning there is nowhere to go.',body:'The narrower angle gives you a moment, an action, and a consequence.',takeaway:'A specific moment gives a broad feeling somewhere to live.'},
  {id:'example-perspective',legacySlideNumber:2,kind:'comparison',title:'Example 2 · Change who notices',before:'This song is about a child leaving home.',after:'This song follows the parent\nwho keeps setting one place too many.',body:'Changing perspective reveals a less obvious emotional center inside the same subject.',takeaway:'Try the person, moment, or aftermath the obvious summary misses.'},
  {id:'practice',legacySlideNumber:3,kind:'practice',title:'Try it · Use the two-sentence lens',body:'Complete both sentences: “This song is not about ____.” “It is about ____.” Put the broad subject first and the specific human focus second.',points:['Test more than one perspective.','Test a shorter time window.','Test what continues after the main event.'],takeaway:'The sentence focuses the draft; it does not belong in the lyric.'},
  {id:'quiz',legacySlideNumber:4,kind:'check',title:'Which is the stronger angle?',question:'The broad subject is friendship. Which choice gives you a focused human experience?',options:['All the ways friendship is important.','The friend who keeps calling after everyone else has stopped.'],answer:1,explanation:'The second choice gives you a particular behavior and relationship to explore. The first still contains many possible songs.'},
  {id:'takeaway',legacySlideNumber:5,kind:'recap',title:'Keep this',body:'You do not need the whole biography or relationship. Find the purpose, perspective, moment, or consequence that makes this song worth telling.',takeaway:'What am I actually saying about this subject?'}
 ]
},
{
 id:'literary-devices',number:'Core 4',title:'Language and Sound',subtitle:'How imagery, repetition, rhyme, and sound serve meaning.',core:true,source:'Literary Devices lesson · original week not confirmed',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'A device is a choice with an effect',body:'Metaphor, simile, alliteration, rhyme, and repetition are tools. Their value comes from what they help the listener picture, hear, remember, or feel.',points:['Sound can direct attention.','Comparison can give an experience a physical form.','Rhyme can create expectation and release.'],takeaway:'Name the effect before adding the device.'},
  {id:'example-sound',legacySlideNumber:1,kind:'comparison',title:'Example 1 · Let sound support movement',before:'The branches moved in the wind.',after:'Bent branches brushed the bedroom glass.',body:'The repeated b sound draws the ear toward the motion. Alliteration concerns sound, not simply matching letters.',takeaway:'Use repeated sound to support the image, not decorate it.'},
  {id:'example-comparison',legacySlideNumber:5,kind:'comparison',title:'Example 2 · Hear metaphor and simile',before:'The silence is like a locked room.',after:'The silence is a locked room.\nI keep testing the handle.',body:'The simile compares. The metaphor temporarily treats one thing as another and can create an image system to develop.',takeaway:'Choose the form that gives the lyric the right pressure.'},
  {id:'practice',legacySlideNumber:7,kind:'practice',title:'Try it · Test the sound against the meaning',body:'Take two lines from a draft. Try one sound repetition, one comparison, or one rhyme change. Read or sing the whole section and keep only what strengthens the meaning.',points:['Do not force a rhyme that pulls attention away from the story.','Keep a comparison easy enough to follow.'],takeaway:'The listener should feel the effect before noticing the technique.'},
  {id:'quiz',legacySlideNumber:8,kind:'check',title:'Which sound supports the image?',question:'Which line uses sound to make movement easier to hear?',options:['The river moved quickly past the stones.','The river rattled over loose stones.'],answer:1,explanation:'The repeated r sound echoes the river’s movement over rough stones. The sound choice supports the image instead of asking you to name a device.'},
  {id:'takeaway',legacySlideNumber:9,kind:'recap',title:'Keep this',body:'Sound and imagery should clarify or intensify the song. Try the device, listen to the effect, and remove it when the technique becomes louder than the meaning.',takeaway:'What does this choice help the listener hear or see?'}
 ]
},
{
 id:'third-person-last-verse',number:'Core 5',title:'Story and Point of View',subtitle:'How narrator distance and sequence can open a difficult story.',core:true,source:'Third Person and Last Verse lesson · original week not confirmed',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'Change the distance or the direction',body:'Point of view decides who tells the story and how close the listener stands. Sequence decides where the story begins. Changing either one can reveal a way into a difficult song.',points:['A character can create useful distance.','A verse discovered first may belong at the end.'],takeaway:'You can change who speaks or what happens first.'},
  {id:'example-distance',legacySlideNumber:1,kind:'comparison',title:'Example 1 · Move from statement to character',before:'I wait outside until the hallway clears.',after:'Mara waits outside\nuntil the hallway clears.',body:'The action stays observable. Naming a character creates third-person distance while keeping the emotional detail.',takeaway:'Choose the distance that serves the song.'},
  {id:'example-sequence',legacySlideNumber:5,kind:'comparison',title:'Example 2 · Write what came before',before:'Mara leaves the porch light dark.\nHer suitcase waits beside the gate.',after:'She sets two plates before the knock.\nHis coat stays folded on the chair.',body:'The first scene may be the ending. An earlier scene can create expectation and make the destination feel earned.',takeaway:'The order of discovery need not be the finished order.'},
  {id:'practice',legacySlideNumber:3,kind:'practice',title:'Try it · Choose distance and direction',body:'Take a stalled verse. Rewrite it with a character, then write the scene immediately before it. Notice which version gives you more room to continue.',points:['Third person can create distance, but it does not guarantee anonymity.','Give the character actions, sensations, and circumstances.'],takeaway:'Find the version that keeps you connected and able to write.'},
  {id:'quiz',legacySlideNumber:8,kind:'check',title:'What if the verse is already the ending?',question:'You wrote a convincing emotional destination but cannot find what comes next. What should you try?',options:['Write the earlier events that bring the character to this point.','Repeat the same state because the first verse must stay first.'],answer:0,explanation:'The existing verse may already be the destination. Working backward can reveal the opening or middle that makes the story move.'},
  {id:'takeaway',legacySlideNumber:9,kind:'recap',title:'Keep this',body:'Use a character when it gives you room to tell the story. If a verse will not lead forward, test the scenes that could come before it.',takeaway:'Whose story carries this feeling—and what happened before this verse?'}
 ]
},
{
 id:'critique',number:'Week 4',title:'Critique and Reverse Engineering',subtitle:'How to turn a reaction into a useful observation.',core:false,source:'Week 4 · Practice Workbook · Songwriting Playbook',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'Move from reaction to reason',body:'“I like it” and “something feels wrong” are starting points. Useful critique identifies the choice producing that response.',points:['Name the effect.','Point to a word, image, rhythm, melody, or section.','Explain the connection.'],takeaway:'A useful observation gives you something to test.'},
  {id:'example',legacySlideNumber:1,kind:'comparison',title:'Make feedback concrete',before:'This verse is boring.',after:'All four lines explain the situation.\nA physical action could give the listener a scene.',body:'The second observation names a pattern and a possible experiment without pretending there is only one answer.',takeaway:'Describe a choice and its effect.'},
  {id:'reverse',legacySlideNumber:2,kind:'concept',title:'Study what already works',body:'Reverse engineering begins with a section that succeeds. Identify the decisions that make it effective, then test the principle in a new situation using your own language.',takeaway:'Learn from strengths you can repeat deliberately.'},
  {id:'practice',legacySlideNumber:3,kind:'practice',title:'Try it · One lens, one experiment',body:'Choose one verse or chorus. Name one effect, cite one specific choice, and test one revision. Compare the two versions before deciding.',points:['Read it aloud.','Sing it when a melody exists.','Change one variable at a time.'],takeaway:'Specific evidence keeps feedback useful.'},
  {id:'quiz',legacySlideNumber:4,kind:'check',title:'Which critique gives you something to test?',question:'A chorus feels distant. Which observation connects a response to evidence?',options:['I do not like the chorus.','The chorus shifts to general ideas after the verse’s specific scene; one concrete image could keep the listener close.'],answer:1,explanation:'The second response names an effect, points to a change in the song, and offers one experiment. You can compare versions and decide whether the change serves the song.'},
  {id:'takeaway',legacySlideNumber:5,kind:'recap',title:'Keep this',body:'Move from a verdict to an observation: what happened, where it happened, what effect it had, and what one change might teach you.',takeaway:'What choice produced this response?'}
 ]
},
{
 id:'personal',number:'Week 5',title:'Writing from Personal Experience',subtitle:'How to shape close material without explaining everything.',core:false,source:'Week 5 · Personal Experience lesson and challenge transcript',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'Begin with the consequence',body:'A difficult event may be too large to fit directly into a song. Begin with one consequence, routine, object, sensation, or moment that the event changed.',takeaway:'The aftermath can carry the story.'},
  {id:'example',legacySlideNumber:1,kind:'comparison',title:'From explanation to a changed routine',before:'You broke my trust and now I question everything.',after:'I read every promise twice,\neven the ones on medicine bottles.',body:'The changed routine gives the listener an action and leaves room to connect through their own experience.',takeaway:'Let the consequence make the feeling visible.'},
  {id:'distance',legacySlideNumber:3,kind:'practice',title:'Choose a workable distance',body:'Brainstorm freely, then decide what belongs in the song. You may change the narrator, combine details, or leave the cause unstated.',points:['Protect what needs to remain private.','Keep enough detail for a listener to enter.','A finished song is not required this week.'],takeaway:'You control how close the lyric stands to real life.'},
  {id:'quiz',legacySlideNumber:4,kind:'check',title:'What needs to reach the listener?',question:'Which draft choice best supports connection without a full explanation?',options:['One concrete consequence that the listener can picture.','Every private fact in chronological order.'],answer:0,explanation:'A specific consequence can communicate emotional truth without requiring the whole background story.'},
  {id:'takeaway',legacySlideNumber:5,kind:'recap',title:'Keep this',body:'Gather first. Then choose the evidence, omission, angle, language, and point of view that serve this particular song.',takeaway:'Tell the emotional truth at a distance you can use.'}
 ]
},
{
 id:'place',number:'Week 6',title:'A Place Without Its Name',subtitle:'How precise detail can reveal a place and a feeling.',core:false,source:'Week 6 challenge transcript',slides:[
  {id:'idea',legacySlideNumber:0,kind:'concept',title:'Let the place become a feeling',body:'A place song is not only a map. The details you choose show your relationship to that place and guide how the listener feels.',takeaway:'Ask how you feel before choosing the details.'},
  {id:'example-detail',legacySlideNumber:1,kind:'comparison',title:'A name locates; a detail brings us closer',before:'I grew up in a coastal town.',after:'Salt dries white on the bus-stop glass.\nThe bakery shutter lifts before sunrise.',body:'The specific details let the listener build a place without being given its name.',takeaway:'Use clues that belong to your relationship with the place.'},
  {id:'example-angle',legacySlideNumber:4,kind:'comparison',title:'One place can hold different angles',before:'The street is busy and familiar.',after:'Every shopkeeper knows my mother.\nI still cross before they can ask about me.',body:'Warmth and pressure can exist in the same setting. The angle decides which details matter.',takeaway:'Let the details reveal your emotional position.'},
  {id:'practice',legacySlideNumber:2,kind:'practice',title:'Try it · Be exact and leave the name out',body:'List five details only someone close to the place might notice. Choose two that support the feeling you want the listener to have.',points:['Use sound, smell, texture, routine, weather, or local objects.','Do not name the town, county, state, or country.'],takeaway:'Make the place recognizable through evidence, not a label.'},
  {id:'quiz',legacySlideNumber:5,kind:'check',title:'What serves the Week 6 exercise?',question:'Which opening best follows the challenge?',options:['I love my hometown in California.','The freeway hums before the sprinklers stop.'],answer:1,explanation:'The second line gives a precise clue and leaves the location unnamed. The first explains both the place and the feeling.'},
  {id:'takeaway',legacySlideNumber:6,kind:'recap',title:'Keep this',body:'Choose precise details, a clear emotional angle, and a desired listener response. Keep the place unnamed, not unfelt.',takeaway:'Which details could belong only to this relationship with this place?'}
 ]
},
{
 id:'feedback-guide',number:'Final',title:'Final Review and Feedback',subtitle:'How to assess a song without turning taste into a verdict.',core:false,source:'A Quick Guide to Feedback v3',slides:[
  {id:'intention',legacySlideNumber:0,kind:'concept',title:'Begin with intention',body:'Before deciding whether a song works, ask why it exists. A practice piece, private gift, live singalong, and commercial release may need different things.',points:['Can the central idea fit in one sentence?','Can a listener understand it without a separate explanation?','Who is it for, and where will it live?'],takeaway:'Judge the song against what it is trying to do.'},
  {id:'observation',legacySlideNumber:1,kind:'comparison',title:'Move from verdict to observation',before:'The chorus does not work.',after:'The chorus repeats the verse’s idea.\nA shorter phrase might give it a clearer center.',body:'The second response names what the listener noticed, its effect, and one possible experiment.',takeaway:'Helpful feedback explains why.'},
  {id:'structure',legacySlideNumber:2,kind:'concept',title:'Check what each section contributes',body:'A song does not need one standard structure, but every section should earn its place.',points:['Do the verses develop the idea, scene, or story?','Is the chorus, refrain, or repeated phrase memorable?','Do rhyme and repetition strengthen meaning?'],takeaway:'Ask what changes when the song moves to its next section.'},
  {id:'course-tools',legacySlideNumber:3,kind:'concept',title:'Use the course tools as lenses',body:'Look for evidence of emotion, a focused angle, deliberate omission, purposeful language, and a clear point of view. Then ask whether those tools fit this song.',points:['A songwriter may choose not to use a technique.','The choice still deserves thought.'],takeaway:'The tools support intention; they are not universal rules.'},
  {id:'editing',legacySlideNumber:4,kind:'concept',title:'Edit for clarity, consistency, and pace',body:'Check whether the length, structure, language, point of view, tense, line sound, and originality support the listener’s experience.',points:['Test one change at a time.','Notice what improves and what is lost.','Consider likely audience impact without surrendering the song.'],takeaway:'Editing can clarify, cut, expand, or rearrange.'},
  {id:'quiz',legacySlideNumber:6,kind:'check',title:'Which response is more useful?',question:'A verse feels repetitive. Which comment gives the writer something concrete to consider?',options:['I got bored in the second verse.','The second verse repeats the same situation; a new action or consequence could move the song forward.'],answer:1,explanation:'The second comment connects an honest reaction to a specific pattern and possible revision. The writer remains free to disagree.'},
  {id:'takeaway',legacySlideNumber:7,kind:'recap',title:'Give feedback you would want to receive',body:'Begin with the song’s intention, name what you noticed, explain its effect, and offer a question or experiment. Receive criticism graciously while staying ready to explain your choices.',points:['Notice what already works.','Support opinions with reasons.','Separate personal taste from intention.'],takeaway:'What is this song trying to do—and which choice most helps or hinders it?'}
 ]
}
];

const SongwritingWeeks=[
{
 id:'week-1',number:1,title:'Show the Feeling',lessonIds:['evidence'],reminders:[],practiceGroupId:'evidence',challenge:{
  id:'emotion-scene',title:'Write the feeling without naming it',summary:'Choose a personal moment and write four lines that let the listener infer the emotion through evidence.',source:'Week 1 · Practice Workbook challenge',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Choose a personal occurrence with a clear feeling. Build an evidence bank of actions, objects, sounds, physical sensations, and changes in routine.',takeaway:'Write the evidence before writing the lyric.'},
   {id:'example',kind:'comparison',title:'A useful starting move',before:'I was scared when the call came.',after:'The kettle clicks off.\nI leave it there until the room goes cold.',body:'The second version gives the listener a moment to enter without naming the feeling.',takeaway:'Use a scene instead of an emotion label.'},
   {id:'finish',kind:'recap',title:'Write four lines',body:'Choose the strongest details and write a four-line scene without naming the emotion. Rhyming couplets are optional.',points:['Keep one moment in view.','Let actions and objects do the emotional work.'],takeaway:'Post or save the four lines when they feel clear enough to test.'}
  ]
 }
},
{
 id:'week-2',number:2,title:'Let the Listener Discover',lessonIds:['omission','third-person-last-verse'],reminders:[],practiceGroupId:'omission',challenge:{
  id:'known-story',title:'Write a known story without identifying it',summary:'First choose what the listener can discover about the human situation. Then choose whose point of view can reveal useful clues; changing viewpoint is an option, not a rule.',source:'Week 2 · Practice Workbook challenge',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Choose a famous person or well-known story. Research enough to understand the human situation, then decide which identity clues to reveal and withhold.',takeaway:'Know the full story; select only what the song needs.'},
   {id:'example',kind:'comparison',title:'Lead with the human moment',before:'This song is about a famous explorer who disappeared.',after:'The compass stays open on the table.\nSomeone has folded the return map away.',body:'The second opening creates departure and uncertainty before identifying the subject.',takeaway:'Let emotional clarity arrive before biography.'},
   {id:'finish',kind:'recap',title:'Write an opening verse',body:'Write a verse that does not identify the subject. A later reveal is optional; the opening must still communicate a human experience.',points:['Use research as a source of precise clues.','Choose point of view deliberately.','Keep the listener oriented.'],takeaway:'Withhold identity, not meaning.'}
  ]
 }
},
{
 id:'week-3',number:3,title:'Find the Smaller Song',lessonIds:['angle'],reminders:[
  {id:'evidence',title:'Quick reminder · Evidence',lessonId:'evidence',referenceWeekId:'week-1',text:'Give the new angle an action, object, sound, or physical sensation the listener can picture.'},
  {id:'omission',title:'Quick reminder · Omission',lessonId:'omission',referenceWeekId:'week-2',text:'Once the focus is clear, decide which explanation or identity can remain outside the lyric.'}
 ],practiceGroupId:'angle',challenge:{
  id:'new-angle',title:'Rework an earlier idea through a smaller angle',summary:'Start with the evidence and omission tools from Weeks 1 and 2. Then choose one narrower perspective, moment, or consequence so the listener can see the song’s center.',source:'Week 3 · Practice Workbook challenge',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Revisit a Week 1 or Week 2 idea. Brainstorm possible perspectives, moments, and consequences before choosing one micro-angle.',takeaway:'Do not revise the whole song at once; choose a new center.'},
   {id:'lens',kind:'practice',title:'State the angle before drafting',body:'Complete two sentences: “This song is not about ____.” “It is about ____.” Then list details that belong only to the second sentence.',takeaway:'Use the statement as a lens, not as a lyric.'},
   {id:'finish',kind:'recap',title:'Write four new lines',body:'Write four lines from the new angle. As a bonus, notice how another song uses perspective, moment, or consequence to narrow a broad subject.',takeaway:'The smaller song should feel more visible, not less important.'}
  ]
 }
},
{
 id:'week-4',number:4,title:'Study the Choice',lessonIds:['critique'],reminders:[],practiceGroupId:'critique',challenge:{
  id:'revision-test',title:'Analyze one choice and test one revision',summary:'Critique or reverse-engineer a song, cite specific evidence, and compare one controlled revision.',source:'Week 4 · Practice Workbook challenge',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Choose an existing song or one of your earlier verses. Decide whether you are studying a strength or a place that falls short of its intention.',takeaway:'Begin with a response, then find the choice behind it.'},
   {id:'observe',kind:'practice',title:'Make the observation specific',body:'Name the effect, point to the exact word, image, rhythm, melody, or section creating it, and explain the connection.',takeaway:'Specific evidence turns taste into something you can test.'},
   {id:'finish',kind:'recap',title:'Run one revision experiment',body:'Change one thing, compare the versions, and explain what improved or weakened. Share the comparison when useful.',takeaway:'A test teaches more than a verdict.'}
  ]
 }
},
{
 id:'week-5',number:5,title:'Write the Difficult Experience',lessonIds:['personal'],reminders:[
  {id:'evidence',title:'Quick reminder · Evidence',lessonId:'evidence',referenceWeekId:'week-1',text:'Choose an action, object, sensation, or changed routine that shows the consequence.'},
  {id:'omission',title:'Quick reminder · Omission',lessonId:'omission',referenceWeekId:'week-2',text:'Leave out background facts the listener does not need in order to feel the scene.'},
  {id:'angle',title:'Quick reminder · Angle',lessonId:'angle',referenceWeekId:'week-3',text:'Focus on one manageable consequence instead of the entire event.'},
  {id:'distance',title:'Quick reminder · Point of view',lessonId:'third-person-last-verse',referenceWeekId:'week-2',text:'Use a character or a different starting point if it gives you enough distance to write.'}
 ],practiceGroupId:'personal',challenge:{
  id:'hard-experience',title:'Approach a hard experience without explaining it',summary:'Begin with one consequence you can work with safely. Use evidence, omission, a smaller angle, and enough distance to stay in control of what you share.',source:'Week 5 challenge transcript',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Choose one of the hardest experiences you can work with safely. You do not need to tell the audience the whole story or make them responsible for your private situation.',takeaway:'The song needs an entry point, not a complete account.'},
   {id:'brainstorm',kind:'practice',title:'Gather before you shape',body:'Collect fragments, consequences, objects, sensations, images, metaphors, omissions, and possible angles. Choose the smallest piece that still carries emotional truth.',takeaway:'A few honest details are enough to begin.'},
   {id:'finish',kind:'recap',title:'Write four to eight lines',body:'Write without directly explaining what happened. A finished song is not required; a workable opening is enough.',points:['Keep the listener inside a scene.','Use a point of view that gives you room.','Share only what you choose to share.'],takeaway:'Let the consequence carry the weight.'}
  ]
 }
},
{
 id:'week-6',number:6,title:'Make a Place Felt',lessonIds:['literary-devices','place'],reminders:[
  {id:'evidence',title:'Quick reminder · Evidence',lessonId:'evidence',referenceWeekId:'week-1',text:'A precise sound, object, texture, or routine can reveal both the place and your relationship to it.'},
  {id:'omission',title:'Quick reminder · Omission',lessonId:'omission',referenceWeekId:'week-2',text:'Leave the place name out while keeping enough clues for the listener to build it.'}
 ],practiceGroupId:'place',challenge:{
  id:'unnamed-place',title:'Write about a place without naming it',summary:'Use imagery, sound, and precise details to make the place felt. The Language and Sound lesson gives you tools for shaping the place lesson; each lesson stays distinct.',source:'Week 6 challenge transcript',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Choose where you are from or another place you love. It can be a town, county, state, country, neighborhood, or smaller location.',takeaway:'Choose the relationship before choosing the details.'},
   {id:'examples',kind:'practice',title:'Use details that could belong there',body:'Think about sounds, weather, food, routines, buildings, local objects, and phrases. Decide whether you want the listener to feel comfort, amusement, longing, pressure, or something else.',takeaway:'Hyper-specific detail can create a widely relatable feeling.'},
   {id:'finish',kind:'recap',title:'Keep the name out',body:'Write the place through precise clues, but never state its name. Let your emotional angle decide which clues survive.',takeaway:'Make the place unmistakably felt, even when it remains unnamed.'}
  ]
 }
},
{
 id:'week-7',number:7,title:'Capture One Relationship Moment',lessonIds:[],reminders:[
  {id:'evidence',title:'Quick lesson · Use every sense',lessonId:'evidence',referenceWeekId:'week-1',text:'Choose sensory evidence from sight, hearing, smell, taste, touch, internal body sensations, and movement or position in space.'},
  {id:'omission',title:'Quick lesson · Trust the listener',lessonId:'omission',referenceWeekId:'week-2',text:'Do not name the moment or explain why it matters. Let the details reveal its significance.'},
  {id:'point-of-view',title:'Quick lesson · Choose who remembers',lessonId:'third-person-last-verse',referenceWeekId:'week-2',text:'Decide whose experience leads the scene and how close the narrator stands to it.'}
 ],practiceGroupId:'angle',challenge:{
  id:'relationship-moment',title:'Write a love song about one specific moment',summary:'Choose one relationship moment, then choose whose point of view leads it. Gather details from all seven senses. Leave the moment unnamed and let those details carry its significance.',source:'Week 7 challenge transcript',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Choose one specific relationship moment, ideally from real life when that feels workable. It may be joyful, painful, ordinary, or imagined.',takeaway:'One moment can hold an entire relationship.'},
   {id:'examples',kind:'practice',title:'Choose the moment, then keep it secret',body:'Possible moments include meeting, a first kiss or date, meeting parents, a wedding, the day it ended, moving out, growing older, or the magic of an ordinary day.',takeaway:'Use the examples to choose; do not name the event in the lyric.'},
   {id:'finish',kind:'recap',title:'Give detail without explanation',body:'Use the senses and concrete actions. Do not state what the moment was or explain its significance. Trust the listener to read between the lines.',takeaway:'Lots of detail; no explanation.'}
  ]
 }
},
{
 id:'week-8',number:8,title:'Guide the Listener’s Response',lessonIds:[],reminders:[
  {id:'intention',title:'Quick lesson · Choose the response',lessonId:'angle',referenceWeekId:'week-3',text:'Decide whether you want sadness, compassion, laughter, joy, recognition, or another response before selecting details.'},
  {id:'evidence',title:'Quick lesson · Show the creature through evidence',lessonId:'evidence',referenceWeekId:'week-1',text:'Use movement, sound, habit, setting, and the narrator’s reaction to make the animal present.'},
  {id:'omission',title:'Quick lesson · Decide whether to name it',lessonId:'omission',referenceWeekId:'week-2',text:'Usually leave the animal unnamed so the listener can discover it. Naming it can work when the song is deliberately funny or lighthearted.'}
 ],practiceGroupId:'omission',challenge:{
  id:'animal-response',title:'Write about an animal and shape the feeling',summary:'Choose the response you want, show the animal through specific evidence, then decide whether naming it helps the listener discover the moment.',source:'Week 8 challenge transcript',slides:[
   {id:'assignment',kind:'challenge',title:'Your challenge',body:'Write about an animal: a current or childhood pet, an old pet, an encounter, an animal seen at a zoo or safari park, or even one seen in a wildlife documentary.',takeaway:'The encounter matters more than how unusual the animal is.'},
   {id:'intention',kind:'practice',title:'Choose the listener’s feeling first',body:'Decide whether you want sadness, compassion, laughter, joy, recognition, or another response. Brainstorm all the information, then keep only what supports that feeling.',takeaway:'The intended response guides the angle and detail.'},
   {id:'finish',kind:'recap',title:'Reveal the animal strategically',body:'In most serious songs, describe the animal without naming it. A lighthearted or funny song may name it directly when that improves the joke or connection.',takeaway:'Know what you want to convey and how you want the listener to feel.'}
  ]
 }
}
];

const SongwritingFinalReview={id:'final-review',title:'Final Review',lessonIds:['feedback-guide'],source:'A Quick Guide to Feedback v3'};

const LegacyLessonWeek={
 evidence:'week-1',
 omission:'week-2',
 angle:'week-3',
 critique:'week-4',
 personal:'week-5',
 place:'week-6',
 'literary-devices':'week-6',
 'third-person-last-verse':'week-2',
 'feedback-guide':'final-review'
};
