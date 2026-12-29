// SPDX-License-Identifier: Apache-2.0
import {preview} from './tool-art.mjs'
import {projects,directoryGroups} from './directory.mjs'
import './navigation.mjs'
import {localPreferences,localString,markets,mountLanguage,withLanguage} from './locale.mjs'
import {t as shared} from './i18n.js'
const $=id=>document.getElementById(id)
const {lang}=localPreferences()
const country=new URLSearchParams(location.search).get('country')
const t=(...values)=>localString(values,lang)
function url(href){
 const target=new URL(withLanguage(href,lang,location.href))
 if(country&&Object.hasOwn(markets,country))target.searchParams.set('country',country)
 return target.href
}
document.documentElement.lang=lang
$('studio').textContent=shared('studio',lang)
for(const a of document.querySelectorAll('main a[href^="./"]'))a.href=url(a.href)
mountLanguage($('language'),lang,(_,next)=>location.assign(next))
$('title').textContent=shared('toolbox',lang)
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
card('projection','./#calculator',shared('calcTitle',lang),
 t('Recul et décentrement selon l’optique.','Throw distance and shift for a given lens.','Distancia y desplazamiento según la óptica.','Abstand und Lens-Shift je Objektiv.'),
 t('Calculer le recul','Calculate throw','Calcular la distancia','Abstand berechnen'))
card('finder','./find.html',shared('finder',lang),
 t('Comparez jusqu’à quatre options selon le recul et la largeur d’image.','Up to four setups for the same throw and image width.','Hasta cuatro opciones para la misma distancia y anchura de imagen.','Bis zu vier Kombinationen bei gleichem Abstand und gleicher Bildbreite.'),
 t('Comparer','Compare','Comparar','Vergleichen'))
card('rack','./rack.html',shared('systems',lang),
 t('Reliez les prises et exportez la liste des câbles.','Connect ports and export the cable list.','Conecta los puertos y exporta la lista de cables.','Buchsen verbinden und Kabelliste exportieren.'),
 t('Configurer un rack','Build a rack','Configurar un rack','Rack planen'),t('Prototype','Prototype','Prototipo','Prototyp'))
card('market','./market.html',
 t('Repères de prix','Price reference','Referencias de precios','Preisübersicht'),
 t('Prix relevés par modèle et par pays.','Reported prices by model and country.','Precios registrados por modelo y país.','Gemeldete Preise nach Modell und Land.'),
 t('Consulter les prix','Check prices','Consultar precios','Preise ansehen'))
$('external').textContent=shared('projects',lang)
for(const {mode,items} of directoryGroups(projects)){
 const h=document.createElement('h3')
 h.textContent=mode==='direct'?t('Utilisent OAVL','Built with OAVL','Usan OAVL','Mit OAVL entwickelt'):t('Import de fichiers OAVL','Import from OAVL files','Importación de archivos de OAVL','Import von OAVL-Dateien')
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
   link.textContent=t('Guide d’import','Import guide','Guía de importación','Importanleitung')+' ↗'
   link.setAttribute('aria-label',link.textContent+' · '+project.name)
   const upstream=document.createElement('a')
   upstream.href=project.home
   upstream.textContent=(project.home.startsWith('https://github.com/')?'GitHub':t('Ouvrir','Open app','Abrir','Öffnen'))+' ↗'
   upstream.setAttribute('aria-label',upstream.textContent+' · '+project.name)
   const actions=document.createElement('div')
   actions.className='handoff'
   actions.append(upstream,link)
   row.append(name,desc,actions)
   $('list').append(row)
 }
}
$('suggest').textContent=t('Proposer sur GitHub ↗','Suggest on GitHub ↗','Proponer en GitHub ↗','Auf GitHub vorschlagen ↗')
$('rules').textContent=t('Critères de sélection','Listing criteria','Criterios de selección','Aufnahmekriterien')+' ↗'
$('help').textContent=shared('contribute',lang)
$('contribute').textContent=t('Proposer un appareil','Suggest equipment','Proponer un equipo','Gerät vorschlagen')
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
