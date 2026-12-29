// SPDX-License-Identifier: Apache-2.0
import {localString} from './locale.mjs'

export const endpoint='https://api.openavlibrary.org/mcp'
const words={
  action:['Avec mon assistant','Use my assistant','Usar mi asistente','Mit Assistent'],
  title:['Demander à mon assistant','Ask my assistant','Preguntar a mi asistente','Assistenten fragen'],
  edit:['Question à copier','Question to copy','Pregunta para copiar','Frage zum Kopieren'],
  copy:['Copier la question','Copy question','Copiar pregunta','Frage kopieren'],
  address:['Copier l’adresse','Copy address','Copiar dirección','Adresse kopieren'],
  done:['Copié','Copied','Copiado','Kopiert'],
  fallback:['Sélectionnez le texte et copiez-le.','Select and copy the text.','Selecciona y copia el texto.','Text markieren und kopieren.'],
  setup:['Connecter OAVL à mon assistant','Connect OAVL to my assistant','Conectar OAVL a mi asistente','OAVL mit Assistent verbinden'],
  instructions:['Ajoutez cette adresse comme serveur MCP distant, sans authentification. Activez OAVL dans la conversation et collez votre question.','Add this URL as a remote MCP server without authentication. Enable OAVL in your chat and paste your question.','Añade esta URL como servidor MCP remoto sin autenticación. Activa OAVL en el chat y pega tu pregunta.','Diese Adresse als MCP-Server ohne Anmeldung hinzufügen. OAVL im Chat aktivieren und die Frage einfügen.'],
  hint:['Collez la question dans votre assistant. Rien n’est envoyé automatiquement.','Paste into your assistant. Nothing is sent automatically.','Pega la pregunta en tu asistente. No se envía nada automáticamente.','Im Assistenten einfügen. Es wird nichts automatisch gesendet.'],
  guide:['Guide MCP','MCP guide','Guía MCP','MCP-Anleitung'],
  close:['Fermer','Close','Cerrar','Schließen'],
  compare:['Avec OAVL, aide-moi à choisir parmi ces équipements. Demande-moi les contraintes manquantes, puis compare trois références documentées et donne les liens vers leurs fiches.','Use OAVL to help me choose equipment. Ask for missing requirements, then compare three documented models and link to their records.','Usa OAVL para elegir equipo. Pregúntame por los requisitos que faltan, compara tres modelos documentados y enlaza sus fichas.','Hilf mir mit OAVL bei der Gerätewahl. Frage nach fehlenden Anforderungen, vergleiche drei dokumentierte Modelle und verlinke ihre Datenblätter.'],
  check:['Vérifie cette implantation avec OAVL. Contrôle le recul, le zoom et le décentrement simultané. Signale les données inconnues. Si nécessaire, propose une correction. Donne le lien du calculateur prérempli.','Check this setup with OAVL. Verify throw, zoom and combined lens shift. Flag unknowns. Suggest a correction if needed. Return a preconfigured calculator link.','Verifica esta instalación con OAVL. Comprueba distancia, zoom y desplazamiento simultáneo. Indica los datos desconocidos y sugiere ajustes si es necesario. Incluye el enlace de cálculo.','Prüfe mit OAVL Abstand, Zoom und kombinierten Lens-Shift. Nenne fehlende Daten, schlage bei Bedarf Korrekturen vor und verlinke den ausgefüllten Rechner.'],
  record:['Avec OAVL, vérifie les caractéristiques de ce modèle et les compatibilités documentées. Cite les sources et précise ce qui reste à confirmer.','Use OAVL to check this model and its documented compatibility. Cite sources and note what remains unconfirmed.','Consulta en OAVL las características y compatibilidades de este modelo. Cita fuentes y señala qué queda por confirmar.','Prüfe mit OAVL die technischen Daten und Kompatibilität. Nenne Quellen und offene Fragen.']
}
const tr=(id,lang)=>localString(words[id],lang)
export function question(lang,{calc,item,lensName,filters=[]}={}){
  if(calc){
    const {body,lens,width,distance,x,y,orientation,efficiency,mode}=calc
    if(body&&width>0&&distance>0&&[width,distance,x,y,efficiency].every(Number.isFinite)&&efficiency>=0&&efficiency<=100){
      const params=new URLSearchParams({...(lens&&{lens}),width,distance,x,y,efficiency,orientation,lock:calc.lock||'free',...(mode&&{mode})})
      const href='https://openavlibrary.org/?lang='+lang+'#calculator/'+body+'?'+params
      const geometry=localString([
        'Largeur '+width+' m · recul '+distance+' m',
        'Width '+width+' m · throw '+distance+' m',
        'Ancho '+width+' m · distancia '+distance+' m',
        'Breite '+width+' m · Abstand '+distance+' m'],lang)
      const units=localString(['Décentrement','Lens shift','Desplazamiento','Lens-Shift'],lang)
      const flux=localString(['Flux utile','Effective flux','Flujo útil','Lichtstromanteil'],lang)
      const position=orientation==='portrait'?localString(['Portrait','Portrait','Vertical','Hochformat'],lang):localString(['Paysage','Landscape','Horizontal','Querformat'],lang)
      return [[item?item.brand+' '+item.model:body,lensName||lens,mode,position].filter(Boolean).join(' · '),geometry,units+' H '+x+' % / V '+y+' % · '+flux+' '+efficiency+' %','',tr('check',lang),href].join('\n')
    }
  }
  if(item)return tr('record',lang)+'\n\n'+item.brand+' '+item.model+'\nhttps://openavlibrary.org/equipment/'+encodeURIComponent(item.id)
  return [tr('compare',lang),filters.filter(Boolean).join(' · ')].filter(Boolean).join('\n\n')
}
export function assistantButton(lang){
 return '<button type="button" class="ask-agent" data-assistant aria-haspopup="dialog"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h10q3 0 3 3v6q0 3-3 3H9l-5 3v-3q-2 0-2-3V6q0-3 3-3Z"/><path d="M6 7h8M6 11h5"/></svg>'+tr('action',lang)+'</button>'
}
export function ask(lang,context){
 const label=k=>tr(k,lang)
 const dialog=document.createElement('dialog')
 dialog.className='agent-dialog'
 dialog.setAttribute('aria-labelledby','agent-title')
 dialog.innerHTML=`<div class="agent-top"><h2 id="agent-title">${label('title')}</h2><button type="button" aria-label="${label('close')}" data-dismiss>×</button></div>
 <textarea aria-label="${label('edit')}" spellcheck="false"></textarea>
 <button class="button" data-copy autofocus>${label('copy')}</button>
 <p>${label('hint')}</p>
 <details><summary>${label('setup')}</summary><p>${label('instructions')}</p>
 <div class="agent-endpoint"><input readonly aria-label="MCP" value="${endpoint}"><button type="button" class="button outline" data-address>${label('address')}</button></div>
 <a class="quiet-link" href="./docs.html?lang=${lang}#mcp/hosted" target="_blank" rel="noopener">${label('guide')} ↗</a></details>
 <div role="status" class="agent-status"></div>`
 const find=s=>dialog.querySelector(s)
 const message=find('textarea')
 message.value=question(lang,context)
 async function copy(el,button){
  try{
   await navigator.clipboard.writeText(el.value)
   const original=button.textContent
   button.textContent=label('done')
   find('[role=status]').classList.add('sr')
   find('[role=status]').textContent=label('done')
   button.disabled=true
   setTimeout(()=>{button.textContent=original;button.disabled=false;find('[role=status]').textContent=''},1600)
  }catch{el.focus();el.select();find('[role=status]').classList.remove('sr');find('[role=status]').textContent=label('fallback')}
 }
 find('[data-copy]').onclick=e=>copy(message,e.currentTarget)
 find('[data-address]').onclick=e=>copy(find('input'),e.currentTarget)
 find('[data-dismiss]').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
 document.body.append(dialog)
 dialog.showModal()
}
