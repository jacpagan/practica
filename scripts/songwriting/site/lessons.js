'use strict';
// Explanations and examples are original adaptations of the user's local lessons.
const SongwritingLessons=[
{id:'evidence',number:'01',title:'The Evidence Method',subtitle:'How details let us recognize an emotion.',source:'Week 1 · Songwriting Practice Workbook · Emotion.pdf',slides:[
{kind:'concept',title:'How do you show an emotion?',body:'An emotion is something happening inside a person. Evidence is the detail through which a listener can recognize it.',points:['An action can reveal hesitation.','An object can reveal absence.','A physical sensation can reveal pressure.'],takeaway:'Give the listener something they can picture.'},
{kind:'comparison',title:'From a label to a scene',before:'I feel lonely since you left.',after:'I reach for two cups,\nthen put one back.',body:'The first line identifies the feeling. The second gives us an ordinary action from which we can infer it.',takeaway:'A small action can carry a large feeling.'},
{kind:'layers',title:'Detail, interpretation, emotion',items:[['Detail','A person turns a second cup upside down.'],['Interpretation','They are adjusting to someone’s absence.'],['Emotion','We might sense loneliness, grief, or relief.']],body:'The detail leaves room for interpretation. Context will guide the listener; a single image does not have one guaranteed meaning.',takeaway:'Evidence suggests. It does not dictate.'},
{kind:'concept',title:'Notice what has changed',body:'Look for a break in an ordinary pattern. The contrast can make the emotion visible.',points:['Regret: an action almost taken, then stopped.','Loneliness: a space or routine that no longer fits one person.','Relief: a pressure that lifts or a sound that stops.','Love: a tiny detail someone notices and remembers.'],takeaway:'Ask what the feeling changes in the scene.'},
{kind:'check',title:'Which line gives us evidence?',question:'Which line lets the listener infer nervousness through an action?',options:['I was terribly nervous about the call.','I straighten the same receipt until the phone lights up.'],answer:1,explanation:'The repeated action and waiting phone create observable clues. The other line names the emotion directly. Naming emotions can still work in songs; this exercise trains another choice.'},
{kind:'recap',title:'What to remember',body:'Start with a specific moment. Notice its objects, actions, sounds, and bodily sensations. Let a few details carry the feeling.',points:['Collect before editing.','Use details that fit the actual or imagined scene.','Try a few lines without naming the emotion.'],takeaway:'The question: What evidence is there that this feeling is being felt?'}]},
{id:'omission',number:'02',title:'Strategic Omission',subtitle:'How to leave space for discovery.',source:'Week 2 · Strategic Omission - The Translator.pdf · Practice Workbook',slides:[
{kind:'concept',title:'You can choose what to reveal',body:'A song does not need to deliver every fact at the moment it begins. Strategic omission means choosing which information the listener needs now and which can remain unstated.',points:['Reveal a human situation.','Withhold an explanation or identity when it adds curiosity.','Keep the emotional scene understandable.'],takeaway:'Selection gives the listener a part in discovering the meaning.'},
{kind:'comparison',title:'Facts can become a human moment',before:'He is leaving the town where he grew up because the factory closed.',after:'He folds the map along the river.\nHis house key stays beside the bread.',body:'The scene gives us departure and attachment. The reason for leaving can arrive later—or remain outside the lyric.',takeaway:'You can hold back the cause while showing its consequences.'},
{kind:'layers',title:'Waiting for a reply',items:[['Show',"I check the empty screen again.\nThe coffee’s gone cold."],['Leave unsaid','Who you are waiting for and why they have not replied.'],['Why it works','The screen and cold coffee suggest waiting. We can enter the scene without knowing the whole relationship.']],body:'Imagine waiting for a text from someone who matters to you. Show the waiting through an action instead of explaining the whole relationship.',takeaway:'Try it: choose a moment of waiting. Show one action. Leave out the reason.'},
{kind:'comparison',title:'Curiosity needs clues',before:'Something happened somewhere.\nEverything was different.',after:'The porch light burns at breakfast.\nYour boots are still beside the door.',body:'Withholding everything gives the listener little to work with. Specific objects and changes create a scene even when the backstory remains open.',takeaway:'Keep the clues. Decide which explanations can wait.'},
{kind:'check',title:'What makes omission intentional?',question:'You remove a character’s name. What matters most next?',options:['The remaining details still communicate a human situation.','The listener can never work out what happened.'],answer:0,explanation:'Omission makes room for discovery while preserving the emotional core. Complete concealment is not the goal.'},
{kind:'recap',title:'What to remember',body:'Know more about the story than you put into the lyric. Decide which details create connection and which facts are unnecessary at this point.',points:['A name can wait. An explanation can wait.','A clear action or setting helps the listener enter.','A reveal is optional; emotional clarity still matters.'],takeaway:'The question: What can stay unsaid while the experience remains clear?'}]},
{id:'angle',number:'03',title:'Finding the Angle',subtitle:'How to find the song inside a broad subject.',source:'Week 3 · Practice Workbook · Songwriting Session Template',slides:[
{kind:'concept',title:'A subject contains many songs',body:'The subject is the broad topic. The angle is the particular perspective or emotional experience through which you approach it.',points:['Subject: leaving home.','Possible angle: the parent who keeps setting a place.','Another angle: the child who cannot throw away the old key.'],takeaway:'Choose the human experience you want us to enter.'},
{kind:'comparison',title:'Make the focus small enough to see',before:'This song is about losing a job.',after:'This song is about getting dressed for work\non the first morning there is nowhere to go.',body:'The narrower angle gives you a moment, an action, and a consequence. It also suggests objects and images you can develop.',takeaway:'A specific moment gives a broad feeling somewhere to live.'},
{kind:'layers',title:'Three ways to find an angle',items:[['Perspective','Who notices something the obvious narrator might miss?'],['Moment','Which few minutes hold the emotional change?'],['Consequence','What continues after the main event is over?']],body:'You can explore several angles before choosing one. The same subject may support very different songs.',takeaway:'Change the viewpoint, time window, or aftermath.'},
{kind:'concept',title:'Use the two-sentence lens',body:'The course exercise asks: “This song is not about ____. It is about ____.” Use the first space for the broad subject and the second for your specific focus.',points:['Broad subject: a breakup.','Specific focus: learning to stop listening for a key in the door.','Now ask which details belong to that focus.'],takeaway:'The sentence is a focusing tool, not a rule for the finished lyric.'},
{kind:'check',title:'Which is a more specific angle?',question:'The broad subject is friendship. Which choice gives you a focused human experience?',options:['All the ways friendship is important.','The friend who keeps calling after everyone else has stopped.'],answer:1,explanation:'The second choice gives you a particular behavior and relationship to explore. The first still contains many possible songs.'},
{kind:'recap',title:'What to remember',body:'You do not need the whole biography or relationship. Find the perspective, moment, or consequence that makes this song worth telling.',points:['Separate topic from emotional focus.','Test more than one perspective.','Let your chosen angle guide what stays.'],takeaway:'The question: What am I actually saying about this subject?'}]},
{id:'critique',number:'04',title:'Critique & Reverse Engineering',subtitle:'How to understand why a songwriting choice works.',source:'Week 4 · Practice Workbook · Songwriting Playbook',slides:[
{kind:'concept',title:'Move from a reaction to a reason',body:'“I like it” and “something feels wrong” are starting points. Critique becomes useful when you identify the choice producing that response.',points:['Name the effect you hear.','Point to a word, image, rhythm, melody, or section.','Explain the connection between the choice and the effect.'],takeaway:'A useful observation gives you something you can try.'},
{kind:'comparison',title:'Make feedback concrete',before:'This verse is boring.',after:'All four lines explain the situation.\nA physical action could give the listener a scene.',body:'The second observation identifies a specific pattern and a possible revision. You can test whether the change helps.',takeaway:'Describe a choice and its effect.'},
{kind:'layers',title:'Two directions for learning',items:[['Critique','Find a section that falls short of your intention. Identify one change to test.'],['Reverse engineering','Find a section that works. Identify the decisions that make it effective.'],['Transfer','Try the principle in a new situation using your own language.']],body:'You can learn from a successful song as carefully as from an unfinished one.',takeaway:'Study strengths you can repeat deliberately.'},
{kind:'concept',title:'Listen through a few different lenses',body:'A lyric exists with music. Read it aloud, then sing it when a melody is available.',points:['Angle and imagery: do they support the central experience?','Rhythm and stress: do the important words land naturally?','Rhyme: does it serve meaning or pull the line away?','Structure: what does each section add or change?'],takeaway:'Choose the lens that explains the problem you actually hear.'},
{kind:'check',title:'What is reverse engineering?',question:'You love a chorus. Which observation helps you learn from it?',options:['I should use its strongest line in my song.','Its repeated phrase gains a new meaning after each verse.'],answer:1,explanation:'The second identifies a technique you can try with your own words and story. Learning a principle does not require copying another writer’s lines.'},
{kind:'recap',title:'What to remember',body:'Compare two choices against your intention. Keep the version that communicates better, and name the reason.',points:['Make one change you can evaluate.','Notice what is already working.','Carry one useful decision into your next song.'],takeaway:'The question: Why does this choice succeed or fall short?'}]},
{id:'personal',number:'05',title:'Writing from Personal Experience',subtitle:'How an experience becomes a song others can enter.',source:'Week 5 · An Unresolved Moment.pdf · Web of Lies lesson materials · Practice Workbook',slides:[
{kind:'concept',title:'Begin with the consequence',body:'A personal event may be the source of a song. The song can focus on what that event changed: an ordinary routine, a bodily response, or the way a familiar object now feels.',points:['You can choose how much history to disclose.','A small moment can carry the emotional consequence.','Choose material you want to spend time with.'],takeaway:'Your source experience can be larger than what the lyric reveals.'},
{kind:'comparison',title:'From explanation to a changed routine',before:'After you broke my trust,\nI questioned everything you said.',after:'I unfold the birthday letters,\nreading every promise twice.',body:'The action lets us sense doubt without requiring the full account of what happened. The detail can also connect with different kinds of broken trust.',takeaway:'Let an action make the consequence visible.'},
{kind:'layers',title:'A metaphor gives a feeling a form',items:[['Experience','A relationship that gradually limits someone’s freedom.'],['Image system','A web: strands, entanglement, capture, escape.'],['Development','Related images can change as the narrator’s situation changes.']],body:'The Web of Lies lesson demonstrates an extended image system. An image can organize the emotional movement of a song; it still needs to fit your particular story.',takeaway:'A metaphor can develop through the song instead of decorating one line.'},
{kind:'concept',title:'Step back before shaping',body:'The supporting lessons begin with gathering. Collect fragments from the moment: what remains unanswered, what went unsaid, what others did not see.',points:['Gather facts and feelings without correcting them.','Notice the details that keep drawing your attention.','Try phrases before forcing rhyme.','Shape a draft, then return to edit.'],takeaway:'You can discover the song while collecting its raw material.'},
{kind:'check',title:'What needs to reach the listener?',question:'A lyric comes from a complicated personal event. What does the listener necessarily need?',options:['Every fact in the order it happened.','Enough specific detail to connect with the emotional experience.'],answer:1,explanation:'The song can stand on its own through imagery, perspective, and implication. You choose how much personal context to reveal.'},
{kind:'recap',title:'Bring the five ideas together',body:'Choose an angle. Gather evidence. Decide what to omit. Develop an image. Review the choices that make the experience connect.',points:['Evidence makes the feeling perceptible.','Omission leaves room for discovery.','Angle creates focus.','Critique makes your choices more intentional.'],takeaway:'The question: Can these lines connect without an explanation of my history?'}]}
];
SongwritingLessons.push(...[
  {
    "id": "place",
    "number": "06",
    "title": "Week 6 · A Place Without Its Name",
    "subtitle": "Make a place vivid through clues and feeling.",
    "source": "Week 6 transcript screenshot · 00:01–00:48 · supplied November 29, 2026",
    "slides": [
      {
        "kind": "concept",
        "title": "Let a place become a feeling",
        "body": "Week 6 asks you to write about where you are from or a place you love, using precise details while leaving its name unstated.",
        "points": [
          "Choose a town, region, country, or another place you know.",
          "Notice how you actually feel about it.",
          "Decide what you want a listener to feel."
        ],
        "takeaway": "The place supplies the details. Your relationship to it supplies the angle."
      },
      {
        "kind": "comparison",
        "title": "A name locates. A detail brings us closer.",
        "before": "I miss the town where I grew up.",
        "after": "The bakery shutter rattles at five.\nWarm paper fogs the bus-stop glass.",
        "body": "These original lines suggest a lived-in place through sound, warmth, and a routine. They leave the location open. The listener does not need to solve its identity.",
        "takeaway": "Choose details someone could experience, rather than a list of landmarks."
      },
      {
        "kind": "concept",
        "title": "Be specific without naming the place",
        "body": "A detail can be local and precise without being a famous landmark. Look at the everyday life of the place.",
        "points": [
          "A repeated sound at a particular hour.",
          "A familiar food, smell, texture, or weather pattern.",
          "A phrase, gesture, or habit people share.",
          "An ordinary object that belongs to your memory."
        ],
        "takeaway": "The exercise asks for hints rather than the location’s name."
      },
      {
        "kind": "concept",
        "title": "Your feeling is part of the subject",
        "body": "The same street can mean comfort to one narrator and confinement to another. Brainstorm your relationship to the place before choosing details.",
        "points": [
          "What do you love, miss, resist, or feel conflicted about?",
          "Which ordinary scene carries that feeling?",
          "Could an affectionate or amusing detail invite recognition?"
        ],
        "takeaway": "You are choosing how the place feels from a particular point of view."
      },
      {
        "kind": "comparison",
        "title": "One place, two emotional angles",
        "before": "The shutters clap along the lane.\nI slow my steps to hear them again.",
        "after": "The shutters clap along the lane.\nI count the turns until the train.",
        "body": "The recurring sound stays the same. The narrator’s action shifts the scene toward attachment or departure. These are possible readings, not fixed meanings.",
        "takeaway": "An action can change the emotional meaning of the setting."
      },
      {
        "kind": "check",
        "title": "What serves the Week 6 exercise?",
        "question": "Which approach best matches the assignment?",
        "options": [
          "Name the place immediately, then list its attractions.",
          "Choose precise local details and an emotional angle while leaving the place unnamed."
        ],
        "answer": 1,
        "explanation": "The exercise combines specificity, feeling, and omission. A listener can connect through recognition even without identifying the location."
      },
      {
        "kind": "recap",
        "title": "Keep the place unnamed, not unfelt",
        "body": "Choose one place, notice your feelings, and imagine the listener’s experience. Let a few specific details do the locating.",
        "points": [
          "Use a scene rather than a travel brochure.",
          "Hint at the place without saying its name.",
          "Let comfort, amusement, tension, or recognition guide your choices."
        ],
        "takeaway": "What do I feel about this place—and how can a listener experience that?"
      }
    ]
  },
  {
    "id": "literary-devices",
    "number": "07",
    "title": "Literary Devices",
    "subtitle": "Understand alliteration, metaphor, and simile.",
    "source": "Literary Devices transcript screenshots · 00:00–07:24 · supplied November 29, 2026; selected excerpts, not a complete transcript",
    "slides": [
      {
        "kind": "concept",
        "title": "Devices are choices that create an effect",
        "body": "This lesson introduces ways sound and comparison can make lyrics more vivid, memorable, and expressive.",
        "points": [
          "Alliteration repeats an initial consonant sound.",
          "Metaphor presents one thing as another.",
          "Simile compares things explicitly, often with like or as."
        ],
        "takeaway": "Choose a device for what it helps the listener hear, picture, or feel."
      },
      {
        "kind": "comparison",
        "title": "Alliteration works through sound",
        "before": "The boat moves past the dock.",
        "after": "The boat bumps the broken berth.",
        "body": "The repeated b sound draws the ear to the movement. Alliteration concerns sounds, not just matching letters: city and candle start with different sounds despite sharing a letter.",
        "takeaway": "Repetition can create musicality and place emphasis."
      },
      {
        "kind": "concept",
        "title": "What can repeated sounds do?",
        "body": "Alliteration can support rhythm, make a phrase memorable, or bring attention to an important image. Its effect also depends on melody and delivery.",
        "points": [
          "Read or sing the phrase aloud.",
          "Notice which words receive extra attention.",
          "Check whether the phrase remains easy to say.",
          "If everything is emphasized, the focal point may disappear."
        ],
        "takeaway": "The course recommends using sound repetition selectively, rather than making every line a tongue twister."
      },
      {
        "kind": "comparison",
        "title": "Metaphor gives an experience a form",
        "before": "The station is noisy.",
        "after": "The station is a hive before dawn.",
        "body": "The second line links a station with a hive. The comparison brings associations of activity, clustering, and overlapping sound. It is figurative rather than a literal claim.",
        "takeaway": "A comparison can carry an image with less explanation."
      },
      {
        "kind": "concept",
        "title": "Why use a metaphor?",
        "body": "A comparison can condense a complicated feeling into something a listener can imagine. It can also invite interpretation and reveal the narrator’s attitude.",
        "points": [
          "Imagery: give an idea a visible or physical form.",
          "Emotional connection: link it with something that already carries feeling.",
          "Compression: let a short image suggest several associations.",
          "Perspective: show how this particular narrator sees the subject."
        ],
        "takeaway": "Ask which qualities actually connect the two things."
      },
      {
        "kind": "comparison",
        "title": "Metaphor and simile: hear the difference",
        "before": "Your silence is a locked room.",
        "after": "Your silence feels like a locked room.",
        "body": "The metaphor identifies silence with a room. The simile makes the comparison explicit with like. The added words also change the rhythm and syllable count.",
        "takeaway": "Choose the comparison and phrasing that fit the meaning and the sung line."
      },
      {
        "kind": "comparison",
        "title": "Keep the image easy to follow",
        "before": "Our bridge took root\nand swallowed the key.",
        "after": "I keep repainting our bridge,\nbut never cross the stream.",
        "body": "The first version jumps among several image systems without a clear link. The second develops one. Image collisions can be deliberate stylistic choices; this lesson cautions against accidental confusion.",
        "takeaway": "Consistency is useful when it helps the listener follow the feeling."
      },
      {
        "kind": "concept",
        "title": "Let the device serve the lyric",
        "body": "The instructor recommends restraint and clarity. A line can become hard to follow when every phrase introduces a fresh elaborate comparison.",
        "points": [
          "Keep the images that communicate something useful.",
          "Read the line aloud and notice where attention goes.",
          "A plain statement can give an image room to land.",
          "Treat restraint as a technique to try, not a ban on dense or experimental writing."
        ],
        "takeaway": "The goal is communication and connection, rather than displaying techniques."
      },
      {
        "kind": "check",
        "title": "Which example is a simile?",
        "question": "Which line makes its figurative comparison explicit?",
        "options": [
          "The hallway is a river after school.",
          "The hallway flows like a river after school."
        ],
        "answer": 1,
        "explanation": "Both compare a hallway with a river. The second uses like, making it a simile. Simply containing like or as does not make every sentence a simile; there must be a comparison."
      },
      {
        "kind": "recap",
        "title": "Three devices, one purpose",
        "body": "Listen to the effect of your choices. Sound repetition and comparison are tools for helping a listener enter the lyric.",
        "points": [
          "Alliteration: repeated initial consonant sounds.",
          "Metaphor: one thing understood through another.",
          "Simile: an explicit comparison, often using like or as.",
          "Keep the images and sounds that support your intended effect."
        ],
        "takeaway": "Does this choice make the experience clearer, stronger, or more memorable?"
      }
    ]
  },
  {
    "id": "third-person-last-verse",
    "number": "08",
    "title": "Writing in the Third Person & Last Verse Syndrome",
    "subtitle": "Find narrative distance—and the verses that lead to an ending.",
    "source": "Writing in the Third Person & Last Verse Syndrome transcript screenshots · selected excerpts from 00:00–07:38 · supplied November 29, 2026",
    "slides": [
      {
        "kind": "concept",
        "title": "Two tools for a difficult story",
        "body": "This lesson pairs a change of narrator with a change in how you build the story.",
        "points": [
          "Third person: explore an experience through a character.",
          "Last verse syndrome: consider whether the verse you wrote belongs near the end.",
          "Neither tool requires telling the listener your personal history."
        ],
        "takeaway": "You can change the point of view or the starting point to find a way into the song."
      },
      {
        "kind": "comparison",
        "title": "From a personal statement to a character",
        "before": "I wait outside until the hallway clears.",
        "after": "Mara waits outside until the hallway clears.",
        "body": "The observable action stays the same. Naming a character creates third-person distance. You can also use she, he, or they while keeping the perspective understandable.",
        "takeaway": "Distance can make material easier to explore without reducing its emotional detail."
      },
      {
        "kind": "concept",
        "title": "Let the audience enter the story",
        "body": "The instructor suggests that a character can help listeners connect through imagination rather than feel responsible for the songwriter’s private situation.",
        "points": [
          "Give the character actions, sensations, and circumstances.",
          "Let listeners recognize experiences from their own lives.",
          "You choose whether to explain the autobiographical background.",
          "This is a storytelling option; first-person vulnerability can also be effective."
        ],
        "takeaway": "Choose the distance that serves the song and feels workable for you."
      },
      {
        "kind": "concept",
        "title": "Third person is not guaranteed anonymity",
        "body": "The lesson cautions that listeners may still assume a song draws on your life, even when it follows a fictional character.",
        "points": [
          "Changing pronouns does not hide every identifying detail.",
          "A character may combine invention with emotional experience.",
          "You can keep the backstory private without promising that nobody will speculate."
        ],
        "takeaway": "Narrative distance offers room to write; it does not guarantee privacy."
      },
      {
        "kind": "concept",
        "title": "What if the verse you wrote is the ending?",
        "body": "In this lesson, last verse syndrome describes getting stuck because your first written verse may already portray the story’s final emotional state.",
        "points": [
          "You wrote a result, retreat, departure, or realization.",
          "Nothing after it feels like the right next event.",
          "Try asking what led to this point."
        ],
        "takeaway": "The order in which you discover verses need not be their order in the finished song."
      },
      {
        "kind": "comparison",
        "title": "Write what came before",
        "before": "Already written:\nMara leaves the porch light dark.\nHer suitcase waits beside the gate.",
        "after": "A possible earlier moment:\nShe sets two plates before the knock.\nHis coat stays folded on the chair.",
        "body": "The first scene can function as an ending. An earlier scene offers expectation and clues to a change. These original examples demonstrate ordering; they are not a continuation of the instructor’s song.",
        "takeaway": "An earlier verse can make an existing ending feel earned."
      },
      {
        "kind": "concept",
        "title": "The course example: finding the missing lead-in",
        "body": "The instructor describes writing a verse about Susie withdrawing, then getting stuck. Thinking backwards revealed the scenes that explain how she reached that point.",
        "points": [
          "The emotional state arrived on the page first.",
          "Earlier scenes supplied pressure and context.",
          "The original verse could then work as a destination."
        ],
        "takeaway": "Before discarding a stalled verse, test whether it belongs later."
      },
      {
        "kind": "concept",
        "title": "Rhyme should not pull the listener out",
        "body": "The instructor also discusses an unmatched rhyme in the example song. She chose to keep it because a forced alternative would have been more distracting.",
        "points": [
          "Listen for the expectation set by the pattern.",
          "Read or sing the whole section, rather than judging one word alone.",
          "Try an alternative and notice what happens to meaning.",
          "An omitted rhyme is a choice to evaluate, not an automatic mistake."
        ],
        "takeaway": "Keep the listener with the story rather than forcing a rhyme at any cost."
      },
      {
        "kind": "check",
        "title": "You have reached an emotional dead end",
        "question": "You have written a convincing verse of someone shutting the world out, but cannot find what comes next. What does this lesson suggest trying?",
        "options": [
          "Write the earlier events that bring the character to this point.",
          "Add another verse repeating the same state because the first verse must stay first."
        ],
        "answer": 0,
        "explanation": "The existing verse may already be the destination. Working backwards can reveal the opening or middle that makes the story move."
      },
      {
        "kind": "recap",
        "title": "Change distance. Change direction.",
        "body": "Use a character when it gives you room to tell the story. If a verse will not lead forward, test the scenes that could come before it.",
        "points": [
          "Third person can support emotional distance.",
          "It does not guarantee anonymity.",
          "A verse discovered first may belong last.",
          "Natural meaning can matter more than completing every rhyme."
        ],
        "takeaway": "Whose story could carry this feeling—and what happened before this verse?"
      }
    ]
  },
  {
    "id": "feedback-guide",
    "number": "09",
    "title": "A Quick Guide to Feedback",
    "subtitle": "Assess your own songs—and help another writer move forward.",
    "source": "I AM A SONGWRITER · A Quick Guide to Feedback v3 · adapted from text supplied December 12, 2026",
    "slides": [
      {
        "kind": "concept",
        "title": "Feedback begins with intention",
        "body": "Before deciding whether a song works, ask why it exists. A practice piece, a private gift, a live singalong, and a commercial release may need different things.",
        "points": [
          "Can you describe the song’s central idea in one sentence?",
          "Can a listener understand its message without an explanation?",
          "Is it written for a person, audience, event, recording, or performance?"
        ],
        "takeaway": "Judge the song against what it is trying to do."
      },
      {
        "kind": "comparison",
        "title": "Move from a verdict to an observation",
        "before": "The chorus does not work.",
        "after": "The chorus repeats the verse’s idea.\nA shorter phrase might give it a clearer center.",
        "body": "The second response names what the listener noticed, the effect it had, and one possible experiment. The writer can now decide whether that change serves the song.",
        "takeaway": "Helpful feedback explains why."
      },
      {
        "kind": "concept",
        "title": "Check what each section contributes",
        "body": "A song does not need one standard structure, but every section should earn its place. Listen for movement, contrast, and a memorable center.",
        "points": [
          "Do the verses develop the idea, scene, or story?",
          "Does the chorus, refrain, or repeated phrase feel memorable?",
          "Do rhyme and repetition strengthen meaning rather than distract from it?",
          "Is the song a clear storyline, a focused snapshot, or intentionally something else?"
        ],
        "takeaway": "Ask what changes when the song moves to its next section."
      },
      {
        "kind": "concept",
        "title": "Use the course tools as lenses, not rules",
        "body": "Look for evidence of emotion, an interesting angle, and deliberate choices about what to reveal. Then ask whether those tools actually fit this song.",
        "points": [
          "Does the lyric show actions or details that let us feel something?",
          "Could withholding a fact create discovery—or would clarity be stronger?",
          "Is the angle more specific than the broad subject?",
          "Would more detail or less detail make the experience more powerful?"
        ],
        "takeaway": "A songwriter may choose not to use a technique. The choice still deserves thought."
      },
      {
        "kind": "concept",
        "title": "Edit for clarity, consistency, and pace",
        "body": "Editing is not only cutting. It is checking whether the language, structure, and length support the listener’s experience.",
        "points": [
          "Does the song feel too long, too short, or comfortably complete?",
          "Are point of view, tense, and style consistent where they need to be?",
          "Do line lengths and stresses fit the music?",
          "Are clichés, contradictions, or borrowed ideas weakening the writer’s own voice?"
        ],
        "takeaway": "Test one change at a time and listen to what improves."
      },
      {
        "kind": "layers",
        "title": "Consider the audience without surrendering the song",
        "items": [
          ["Impact", "Could a line be offensive, contradictory, or controversial for the intended audience?"],
          ["Choice", "Is that effect accidental, or is the songwriter deliberately testing a boundary?"],
          ["Decision", "What would be gained or lost by revising it?"]
        ],
        "body": "Feedback can identify a likely audience response without pretending that every listener will react in the same way.",
        "takeaway": "Describe the possible impact; let the writer make the artistic decision."
      },
      {
        "kind": "check",
        "title": "Which response is more useful?",
        "question": "A verse feels repetitive. Which comment gives the writer something concrete to consider?",
        "options": [
          "I got bored in the second verse.",
          "The second verse repeats the same situation; a new action or consequence could move the song forward."
        ],
        "answer": 1,
        "explanation": "The second comment still reports an honest reaction, but connects it to a specific pattern and a possible revision. The writer remains free to disagree."
      },
      {
        "kind": "recap",
        "title": "Give feedback you would want to receive",
        "body": "Begin with the song’s intention, name what you noticed, explain its effect, and offer a question or experiment. Receive criticism graciously, while staying ready to explain your choices.",
        "points": [
          "Notice what is already working.",
          "Support opinions with reasons.",
          "Separate personal taste from the song’s intention.",
          "Disagreement is allowed; curiosity keeps it useful."
        ],
        "takeaway": "What is this song trying to do—and which choice most helps or hinders that intention?"
      }
    ]
  }
]);
if(typeof module!=='undefined'&&module.exports)module.exports=SongwritingLessons;
