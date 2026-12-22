'use strict';
// Keep content IDs, answers and navigation independent of the selected language.
const SiteLanguage=(()=>{
 const key='songwriting-language-v1',supported=['en','es','fr'];
 let language='en';try{const saved=localStorage.getItem(key);if(supported.includes(saved))language=saved;}catch{}
 const messages={
  'Weeks':['Semanas','Semaines'],'Close':['Cerrar','Fermer'],'Listen':['Escuchar','Écouter'],'Continue':['Continuar','Continuer'],'Stop':['Detener','Arrêter'],
  'Choose a week.':['Elige una semana.','Choisissez une semaine.'],'Final Review':['Repaso final','Bilan final'],
  'Week overview':['Resumen de la semana','Aperçu de la semaine'],'Quick reminders':['Recordatorios','Rappels'],
  'Weekly challenge':['Reto semanal','Défi de la semaine'],'One approach':['Una opción','Une approche'],'Another approach':['Otra opción','Une autre approche'],
  'Why it works':['Por qué funciona','Pourquoi cela fonctionne'],'Keep this':['Quédate con esto','À retenir'],
  'Course conclusion':['Cierre del curso','Conclusion du cours'],'Challenge':['Reto','Défi'],'Quick reminder':['Recordatorio','Rappel'],
  'Try it':['Pruébalo','À vous'],'One idea':['Una idea','Une idée'],'Example · ':['Ejemplo · ','Exemple · '],
  'Lessons and reminders this week':['Lecciones y recordatorios de esta semana','Leçons et rappels de cette semaine'],
  'In the final review':['En el repaso final','Dans le bilan final'],
  'Yes. Turn the card to see why.':['Sí. Pasa la tarjeta para ver por qué.','Oui. Passez à la carte suivante pour comprendre pourquoi.'],
  'Turn the card to explore why.':['Pasa la tarjeta para descubrir por qué.','Passez à la carte suivante pour comprendre pourquoi.'],
  'Back':['Atrás','Retour'],'Next':['Siguiente','Suivant'],'Read again':['Volver a leer','Relire'],
  'Start lessons':['Empezar lecciones','Commencer les leçons'],'Start review':['Empezar repaso','Commencer le bilan'],
  'Go to challenge':['Ir al reto','Passer au défi'],'Next week':['Próxima semana','Semaine suivante'],
  'Reading cards':['Tarjetas de lectura','Cartes de lecture'],
  'Reading card. Tap the left side to go back or the right side to continue.':['Tarjeta de lectura. Toca a la izquierda para volver o a la derecha para continuar.','Carte de lecture. Touchez à gauche pour revenir ou à droite pour continuer.'],
  'The challenge and lesson path are together here. Your place is saved.':['Aquí están el reto y el recorrido de lecciones. Tu lugar está guardado.','Le défi et le parcours des leçons sont réunis ici. Votre position est enregistrée.'],
  'Your place cannot be saved in this browser.':['No se puede guardar tu lugar en este navegador.','Votre position ne peut pas être enregistrée dans ce navigateur.'],
  'About these lessons':['Acerca de estas lecciones','À propos de ces leçons'],
  'Vibration: on':['Vibración: activada','Vibration : activée'],'Vibration: off':['Vibración: desactivada','Vibration : désactivée'],
  'Use the five course tools to assess your own song or give another songwriter specific, useful feedback.':['Usa las cinco herramientas del curso para evaluar tu canción o dar comentarios concretos y útiles a otro compositor.','Utilisez les cinq outils du cours pour évaluer votre chanson ou donner des retours précis et utiles à une autre personne qui écrit.'],
  'Audio is unavailable in this browser. Try Safari or Chrome.':['El audio no está disponible en este navegador. Prueba Safari o Chrome.','L’audio est indisponible dans ce navigateur. Essayez Safari ou Chrome.'],
  'Audio was blocked. Tap Listen again, or open this page in Safari or Chrome.':['El audio fue bloqueado. Toca Escuchar otra vez o abre la página en Safari o Chrome.','L’audio a été bloqué. Touchez Écouter à nouveau ou ouvrez cette page dans Safari ou Chrome.'],
  'Audio could not play. Check your device volume, or try Safari or Chrome.':['No se pudo reproducir el audio. Revisa el volumen o prueba Safari o Chrome.','L’audio n’a pas pu démarrer. Vérifiez le volume ou essayez Safari ou Chrome.'],
  'Your browser did not start audio. Try opening this page in Safari or Chrome.':['El navegador no inició el audio. Prueba abrir esta página en Safari o Chrome.','Votre navigateur n’a pas démarré l’audio. Essayez cette page dans Safari ou Chrome.'],
  'Audio could not play in this browser. Try Safari or Chrome.':['No se pudo reproducir el audio en este navegador. Prueba Safari o Chrome.','L’audio n’a pas pu démarrer dans ce navigateur. Essayez Safari ou Chrome.'],
  'Audio for this card is unavailable. Please refresh the page.':['El audio de esta tarjeta no está disponible. Actualiza la página.','L’audio de cette carte est indisponible. Actualisez la page.'],
  'Audio could not load. Check your connection and tap Listen again.':['No se pudo cargar el audio. Revisa tu conexión y toca Escuchar otra vez.','L’audio n’a pas pu se charger. Vérifiez votre connexion et touchez Écouter à nouveau.'],
  'Audio was blocked. Tap Listen again and check your volume.':['El audio fue bloqueado. Toca Escuchar otra vez y revisa el volumen.','L’audio a été bloqué. Touchez Écouter à nouveau et vérifiez le volume.'],
  'No voice is available for this language on your device.':['No hay una voz disponible para este idioma en tu dispositivo.','Aucune voix n’est disponible pour cette langue sur votre appareil.'],
  'Spanish and French use your browser’s voices.':['El español y el francés usan las voces de tu navegador.','L’espagnol et le français utilisent les voix de votre navigateur.']
 };
 const visualTranslations={
  'Two cups on a table; one full, one left unused.':['Dos tazas en una mesa: una llena y otra sin usar.','Deux tasses sur une table : une pleine, l’autre inutilisée.'],
  'A pair of boots beside a closed door and a glowing porch light.':['Unas botas junto a una puerta cerrada y la luz del porche encendida.','Des bottes près d’une porte fermée et la lumière du porche allumée.'],
  'A shirt and tie hanging beside a clock at seven.':['Una camisa y una corbata junto a un reloj que marca las siete.','Une chemise et une cravate près d’une horloge indiquant sept heures.'],
  'A magnifying glass brings a few lines of a verse into focus.':['Una lupa enfoca algunos versos de una estrofa.','Une loupe met en évidence quelques vers d’un couplet.'],
  'An open letter with one handwritten line traced twice.':['Una carta abierta con una línea manuscrita repasada dos veces.','Une lettre ouverte avec une ligne manuscrite tracée deux fois.'],
  'A bakery window, a paper bread bag, and early morning light.':['Una ventana de panadería, una bolsa de pan y la luz del amanecer.','Une vitrine de boulangerie, un sac à pain et la lumière du petit matin.'],
  'A locked door with a keyhole and a small pool of light underneath.':['Una puerta cerrada con llave y una franja de luz por debajo.','Une porte verrouillée avec une serrure et un peu de lumière en dessous.'],
  'Two plates on a table beside a suitcase: an earlier scene and a later scene.':['Dos platos en una mesa junto a una maleta: una escena anterior y otra posterior.','Deux assiettes sur une table près d’une valise : une scène antérieure et une scène ultérieure.'],
  'A lyric sheet with a speech bubble, a check mark, and a small musical waveform.':['Una hoja con letra, un globo de diálogo, una marca de verificación y una onda musical.','Une feuille de paroles avec une bulle, une coche et une petite onde musicale.']
 };
 Object.assign(messages,visualTranslations);
 const originals=[];
 function remember(value){
  if(Array.isArray(value)){value.forEach(remember);return;}
  if(!value||typeof value!=='object')return;
  for(const [field,text]of Object.entries(value)){
   if(typeof text==='string'&&Object.hasOwn(LessonTranslations.es,text))originals.push({value,field,text});
   else if(typeof text==='object')remember(text);
  }
 }
 // Text arrays need their original entries too (quiz choices and bullet points).
 function rememberArrays(value){
  if(!value||typeof value!=='object')return;
  for(const [field,text]of Object.entries(value)){
   if(Array.isArray(value)&&typeof text==='string'&&Object.hasOwn(LessonTranslations.es,text))originals.push({value,field,text});
   else if(typeof text==='object')rememberArrays(text);
  }
 }
 const curriculum=[SongwritingLessons,SongwritingWeeks,SongwritingFinalReview,...(typeof ExtraChallenges==='undefined'?[]:[ExtraChallenges,ChallengeExamples])];remember(curriculum);rememberArrays(curriculum);
 function t(text){
  if(language==='en'||typeof text!=='string')return text;
  const col=language==='es'?0:1;
  const direct=messages[text]?.[col]??LessonTranslations[language][text];if(direct!==undefined)return direct;
  if(text.startsWith('More practice · '))return t('More practice')+' · '+text.slice(16);
  if(text.startsWith('Read · '))return (language==='es'?'Leer · ':'Lire · ')+text.slice(7);
  if(text.startsWith('Week '))return text.replace(/^Week /,language==='es'?'Semana ':'Semaine ');
  if(text.startsWith('Example · '))return messages['Example · '][col]+t(text.slice(10));
  if(text.startsWith('Card '))return text.replace(/^Card (\d+) of (\d+) in /,language==='es'?'Tarjeta $1 de $2 en ':'Carte $1 sur $2 dans ');
  if(text.startsWith(' First taught in Week '))return text.replace(' First taught in Week ',language==='es'?' Presentado en la semana ':' Présenté en semaine ');
  if(text.startsWith('Independent adaptations of your songwriting course materials. Current source: '))return text.replace('Independent adaptations of your songwriting course materials. Current source: ',language==='es'?'Adaptaciones independientes de tus materiales del curso de composición. Fuente actual: ':'Adaptations indépendantes de vos supports de cours d’écriture de chansons. Source actuelle : ').replace(' Examples are original.',language==='es'?' Los ejemplos son originales.':' Les exemples sont originaux.');
  return text;
 }
 function apply(next){
  if(!supported.includes(next))return;
  language=next;for(const item of originals)item.value[item.field]=next==='en'?item.text:LessonTranslations[next][item.text];
  document.documentElement.lang=next;
  document.title=next==='es'?'Composición · Una tarjeta a la vez':next==='fr'?'Écriture de chansons · Une carte à la fois':'Songwriting · One card at a time';
  const description=document.querySelector('meta[name="description"]');if(description)description.content=next==='es'?'Ocho semanas de práctica de composición, una tarjeta a la vez.':next==='fr'?'Huit semaines de pratique d’écriture de chansons, une carte à la fois.':'Eight weeks of songwriting practice, one focused card at a time.';
 }
 function save(next){apply(next);try{localStorage.setItem(key,next);}catch{}}
 apply(language);
 return{t,apply,save,get current(){return language;}};
})();
