'use strict';
// Lesson viewing never reads or writes the existing songwriting storage.
const view='lessons';
function node(tag,text='',cls){const element=document.createElement(tag);if(text)element.textContent=text;if(cls)element.className=cls;return element;}
function button(text,action,cls=''){const element=node('button',text,cls);element.type='button';element.onclick=action;return element;}
function lead(eyebrow,title,description){const fragment=document.createDocumentFragment();fragment.append(node('div',eyebrow,'eyebrow'),node('h1',title),node('p',description,'lede'));return fragment;}
function render(){syncNarrationContext();const main=document.getElementById('main');main.replaceChildren();showLessons(main);}
render();
