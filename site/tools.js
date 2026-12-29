// SPDX-License-Identifier: Apache-2.0
import {localPreferences,localString,mountLanguage,withLanguage} from './locale.mjs'
import {t as shared} from './i18n.js'
const $=id=>document.getElementById(id)
const {lang}=localPreferences()
const t=(...values)=>localString(values,lang)
const url=href=>withLanguage(href,lang,location.href)
document.documentElement.lang=lang
for(const key of ['catalog','toolbox','docs','developers','studio','contribute'])$(key).textContent=shared(key,lang)
for(const a of document.querySelectorAll('a[href^="./"]'))a.href=url(a.href)
mountLanguage($('language'),lang,(_,next)=>location.assign(next))
$('title').textContent=t('Outils du catalogue','Catalogue tools','Herramientas del catálogo','Katalogwerkzeuge')
document.title=$('title').textContent+' · Open AV Library'
$('mission').textContent=t('Vérifiez une configuration à partir des fiches techniques. Pour concevoir une installation complète, passez aux logiciels spécialisés.','Check a setup against equipment records. Use specialist software for complete installation design.','Comprueba una configuración con las fichas técnicas. Usa software especializado para diseñar instalaciones completas.','Konfigurationen anhand von Gerätedaten prüfen. Für die vollständige Planung empfiehlt sich Fachsoftware.')
function row(parent,name,description,href,label){
 const div=document.createElement('div')
 div.className='entry'
 for(const [tag,value] of [['strong',name],['span',description],['a',label]]){
   const el=document.createElement(tag)
   el.textContent=value
   if(tag==='a')el.href=href.startsWith('./')?url(href):href
   div.append(el)
 }
 $(parent).append(div)
}
const open=t('Ouvrir →','Open →','Abrir →','Öffnen →')
row('utilities',shared('calculator',lang),t('Recul, zoom, décentrement et pixels sur une surface plane.','Throw, zoom, shift and pixels on a flat screen.','Distancia, zoom, desplazamiento y píxeles en pantalla plana.','Abstand, Zoom, Shift und Pixel auf einer ebenen Fläche.'),'./#calculator',open)
row('utilities',shared('systems',lang),t('Prototype · 7 modèles. Comptez les unités et reliez les prises. Format et débit à confirmer.','Prototype · 7 models. Count rack units and connect sockets. Verify format and data rate separately.','Prototipo · 7 modelos. Cuenta unidades y conecta tomas. Comprueba formato y velocidad.','Prototyp · 7 Modelle. Höheneinheiten zählen und Buchsen verbinden. Format und Datenrate separat prüfen.'),'./rack.html',open)
row('utilities',shared('market',lang),t('Consultez les observations disponibles par marché.','Check available observations by market.','Consulta los datos disponibles por mercado.','Verfügbare Marktdaten prüfen.'),'./market.html',open)
$('external').textContent=t('Logiciels libres complémentaires','Related open-source software','Software libre complementario','Ergänzende freie Software')
$('explain').textContent=t('OAVL produit les fichiers à importer dans ces logiciels. Une intégration directe demande une preuve publiée par le projet.','OAVL provides files for import into these tools. Direct use requires published evidence from the project.','OAVL crea archivos para importar en estos programas. El uso directo requiere pruebas publicadas por el proyecto.','OAVL liefert Importdateien für diese Programme. Für eine direkte Integration ist ein öffentlicher Nachweis des Projekts erforderlich.')
const guide=t('Mode d’emploi','Instructions','Instrucciones','Anleitung')
row('list','Blend Calc · MIT',t('Export JSON · Recouvrement de plusieurs images sur écran plat ou courbe.','JSON export · Blend multiple images on flat or curved screens.','Exportación JSON · Solapar imágenes en pantallas planas o curvas.','JSON-Export · Überblendung auf flachen oder gekrümmten Flächen.'),'https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/blend-calc.md',guide)
row('list','LED Wall Configurator · Apache-2.0',t('Export par dalle · Composez un mur et numérotez les panneaux.','Panel export · Lay out a wall and number the panels.','Exportación por panel · Diseña una pared y numera los paneles.','Modulexport · Wand planen und Module nummerieren.'),'https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/resources.md#projection-and-led-walls',guide)
$('suggest').textContent=t('Proposer un projet sur GitHub ↗','Submit a project on GitHub ↗','Proponer un proyecto en GitHub ↗','Projekt auf GitHub vorschlagen ↗')
$('rules').textContent=t('Critères de référencement','Listing criteria','Criterios de inclusión','Aufnahmekriterien')
$('help').textContent=t('Enrichir la bibliothèque','Improve the library','Mejorar la biblioteca','Bibliothek ergänzen')
if(location.pathname==='/projects'||location.hash==='#projects')$('projects').scrollIntoView()
