// SPDX-License-Identifier: Apache-2.0
import {preview} from './tool-art.mjs'
import {projects,directoryGroups} from './directory.mjs'
import './navigation.mjs'
import {localPreferences,localString,mountLanguage,withLanguage} from './locale.mjs'
import {t as shared} from './i18n.js'
const $=id=>document.getElementById(id)
const {lang}=localPreferences()
const t=(...values)=>localString(values,lang)
const url=href=>withLanguage(href,lang,location.href)
document.documentElement.lang=lang
for(const key of ['studio','contribute'])$(key).textContent=shared(key,lang)
for(const a of document.querySelectorAll('main a[href^="./"]'))a.href=url(a.href)
mountLanguage($('language'),lang,(_,next)=>location.assign(next))
$('title').textContent=t('Outils du catalogue','Catalogue tools','Herramientas del catálogo','Katalogwerkzeuge')
document.title=$('title').textContent+' · Open AV Library'
function card(key,href,title,description,action,tag){
 const a=document.createElement('a')
 a.className='tool '+key
 a.href=url(href)
 a.innerHTML='<div class="art">'+preview(key)+'</div><div class="copy"><h2></h2><p></p><span class="launch"></span></div>'
 a.querySelector('h2').textContent=title
 a.querySelector('p').textContent=description
 a.querySelector('.launch').textContent=action+' →'
 if(tag){
   const badge=document.createElement('span')
   badge.className='badge'
   badge.textContent=tag
   a.querySelector('.art').append(badge)
 }
 $('utilities').append(a)
}
card('projection','./#calculator',
 t('Calculateur de projection','Projection calculator','Calculadora de proyección','Projektionsrechner'),
 t('Choisissez une optique et vérifiez le recul et le décentrement disponibles.','Choose a lens and check throw distance and available shift.','Elige una óptica y comprueba la distancia y el desplazamiento disponible.','Objektiv auswählen, Abstand und verfügbaren Lens-Shift prüfen.'),
 t('Calculer le recul','Calculate throw','Calcular la distancia','Abstand berechnen'))
card('finder','./find.html',shared('finder',lang),
 t('Indiquez le recul et la largeur d’image, puis comparez jusqu’à quatre configurations.','Enter throw and image width to compare up to four setups.','Introduce la distancia y el ancho para comparar hasta cuatro configuraciones.','Abstand und Bildbreite eingeben und bis zu vier Kombinationen vergleichen.'),
 t('Comparer les configurations','Compare setups','Buscar y comparar','Suchen und vergleichen'))
card('rack','./rack.html',shared('systems',lang),
 t('Assemblez un rack, reliez les prises et exportez votre liste de câbles.','Assemble a rack, connect sockets and export a cable list.','Monta un rack, conecta las tomas y exporta la lista de cables.','Rack bestücken, Buchsen verbinden und Kabelliste exportieren.'),
 t('Configurer un rack','Build a rack','Configurar un rack','Rack planen'),t('Prototype','Prototype','Prototipo','Prototyp'))
card('market','./market.html',
 t('Repères de prix','Price reference','Referencias de precios','Preisübersicht'),
 t('Recherchez un modèle et consultez les prix relevés dans votre pays.','Find a model and check reported prices in your country.','Busca un modelo y consulta los precios registrados en tu país.','Modell suchen und gemeldete Preise in Ihrem Land prüfen.'),
 t('Consulter les prix','Check prices','Consultar precios','Preise ansehen'))
$('external').textContent=t('Logiciels complémentaires','Related software','Software complementario','Ergänzende Software')
for(const {mode,items} of directoryGroups(projects)){
 const h=document.createElement('h3')
 h.textContent=mode==='direct'?t('Utilisent OAVL','Built with OAVL','Usan OAVL','Mit OAVL entwickelt'):t('Compatibles avec les exports OAVL','Compatible with OAVL exports','Compatibles con las exportaciones de OAVL','Import von OAVL-Dateien')
 $('list').append(h)
 for(const project of items){
   const row=document.createElement('div')
   row.className='entry'
   const name=document.createElement('strong'),license=document.createElement('small'),desc=document.createElement('span'),link=document.createElement('a')
   name.textContent=project.name
   license.textContent=project.license
   name.append(license)
   desc.textContent=localString(project.description,lang)
   link.href=project.guide
   link.textContent=t('Mode d’emploi','Instructions','Instrucciones','Anleitung')+' ↗'
   link.setAttribute('aria-label',link.textContent+' · '+project.name)
   const upstream=document.createElement('a')
   upstream.href=project.home
   upstream.textContent=shared('openApp',lang)+' ↗'
   upstream.setAttribute('aria-label',upstream.textContent+' · '+project.name)
   const actions=document.createElement('div')
   actions.className='handoff'
   actions.append(upstream,link)
   row.append(name,desc,actions)
   $('list').append(row)
 }
}
$('suggest').textContent=t('Proposer un projet sur GitHub ↗','Submit a project on GitHub ↗','Proponer un proyecto en GitHub ↗','Projekt auf GitHub vorschlagen ↗')
$('rules').textContent=t('Critères de référencement','Listing criteria','Criterios de inclusión','Aufnahmekriterien')
$('help').textContent=t('Enrichir la bibliothèque','Improve the library','Mejorar la biblioteca','Bibliothek ergänzen')
function showDirectory(){
 const dedicated=location.pathname==='/projects'||location.hash==='#projects'
 $('local').hidden=dedicated
 $('help').parentElement.hidden=dedicated
 $('returnTools').hidden=!dedicated
 $('returnTools').textContent='← '+shared('toolbox',lang)
 $('external').setAttribute('role','heading')
 $('external').setAttribute('aria-level',dedicated?'1':'2')
 document.title=(dedicated?$('external'):$('title')).textContent+' · Open AV Library'
 window.scrollTo(0,0)
}
showDirectory()
window.addEventListener('hashchange',showDirectory)
