// SPDX-License-Identifier: Apache-2.0
import {localString} from './locale.mjs'

const labels={
 powerStatus:['État de l’alimentation','Power status','Estado de encendido','Betriebszustand'],
 hdmiSelection:['Sélection HDMI','HDMI selection','Selección HDMI','HDMI-Auswahl'],
 electricalSdiSelection:['Sélection SDI électrique','Electrical SDI selection','Selección SDI eléctrica','Elektrische SDI-Auswahl'],
 videoOnlyMute:['Coupure vidéo seule','Video-only mute','Silenciar solo vídeo','Nur Video ausblenden'],
 freeze:['Gel de l’image','Freeze frame','Congelar imagen','Standbild'],
 errorStatus:['État des erreurs','Error status','Estado de errores','Fehlerstatus'],
 lightSourceHours:['Heures de la source','Light source hours','Horas de la fuente','Lichtquellenstunden'],
 documented:['Documenté','Documented','Documentado','Dokumentiert'],
 unsupported:['Non pris en charge','Unsupported','No compatible','Nicht unterstützt'],
 conditional:['Avec carte','Requires board','Requiere tarjeta','Mit Karte'],
 unknown:['Non confirmé','Unconfirmed','Sin confirmar','Unbestätigt'],
 scope:['Manuel pour firmware ≥','Manual covers firmware ≥','Manual para firmware ≥','Handbuch für Firmware ≥'],
 level:['Classe','Class','Clase','Klasse']
}
export function controlReference(data,id,lang,escape){
 const profile=data?.profiles?.[data?.models?.[id]]
 if(!profile)return ''
 const source=data.sources[profile.source]
 const l=key=>localString(labels[key],lang)
 const page=n=>n?'<a class="quiet-link" href="'+escape(source.url)+(source.url.endsWith('.html')?'':'#page='+n)+'" target="_blank" rel="noopener noreferrer">p. '+n+' ↗</a>':''
 return '<details class="panel control-ref"><summary>PJLink · '+l('level')+' '+profile.class+'</summary>'+
 '<p class="notes">'+escape(source.revision)+' · '+page(profile.classPage)+(profile.manualFirmwareFrom?' · '+l('scope')+' '+escape(profile.manualFirmwareFrom):'')+'</p>'+
 '<dl class="specs">'+Object.entries(profile.capabilities).map(([field,fact])=>
 '<div><dt>'+l(field)+'</dt><dd>'+l(fact.status)+(fact.requiresBoard?' '+escape(fact.requiresBoard):'')+' '+page(fact.conditionPage||fact.page)+'</dd></div>'
 ).join('')+'</dl></details>'
}
