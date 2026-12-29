import {ask,assistantButton} from './assistant.mjs'
import {navigation} from './navigation.mjs'
import {localPreferences,localString,mountLanguage,withLanguage} from './locale.mjs'
import {t} from './i18n.js'

const labels={
  assistantSetup:['Connecter mon assistant','Connect my assistant','Conectar mi asistente','Assistent verbinden'],
  copyAddress:['Copier l’adresse','Copy address','Copiar dirección','Adresse kopieren'],
  widget:['Résultats interactifs','Interactive results','Resultados interactivos','Interaktive Ergebnisse'],
  httpGuide:['Guide HTTP','HTTP guide','Guía HTTP','HTTP-Leitfaden'],
  mcpGuide:['Guide MCP','MCP guide','Guía MCP','MCP-Leitfaden'],
  publicReads:['Lecture publique sans clé. Pour une intégration intensive, téléchargez les données ou utilisez le serveur local.','Public reads without a key. For bulk integration, download the data or run the local server.','Lectura pública sin clave. Para integraciones de gran volumen, descarga los datos o usa el servidor local.','Öffentliche Lesezugriffe ohne Schlüssel. Für größere Datenmengen die Daten herunterladen oder den lokalen Server verwenden.'],
  findProjectors:['Rechercher des projecteurs','Search for projectors','Buscar proyectores','Projektoren suchen'],
  frameCompatibility:['Lister les châssis compatibles avec une cage','List compatible projectors for a frame','Listar los proyectores compatibles con una jaula','Kompatible Projektoren für einen Rahmen auflisten'],
  checkProjection:['Vérifier une projection à 7,70 m','Check a projection at 7.70 m','Comprobar una proyección a 7,70 m','Projektion bei 7,70 m prüfen'],
  remoteSetup:['Dans un client MCP, ajouter un serveur HTTP distant avec cette URL. Aucun compte requis.','Add this URL as a remote HTTP server in an MCP client. No account required.','Añade esta URL como servidor HTTP remoto en un cliente MCP. No se requiere cuenta.','Diese URL in einem MCP-Client als entfernten HTTP-Server hinzufügen. Ein Konto ist nicht erforderlich.'],
  localSetup:['Installation locale et outils','Local setup and tools','Instalación local y herramientas','Lokale Einrichtung und Werkzeuge'],
  limits:['Cache et limites','Cache and limits','Caché y límites','Cache und Limits'],
  manifest:['Manifeste','Manifest','Manifiesto','Manifest'],
  formulas:['Formules','Optics','Óptica','Optik'],
  downloads:['Guide des données','Data guide','Guía de datos','Datenleitfaden']
}

function render(lang){
  document.documentElement.lang=lang
  navigation(lang)
  const example=document.getElementById('example')
  example.innerHTML=assistantButton(lang)
  const action=example.querySelector('button')
  action.textContent=localString(['Essayer une question','Try a question','Probar una pregunta','Beispielfrage'],lang)
  action.onclick=()=>ask(lang,{calc:{body:'epson-eb-pu2213b',lens:'epson-elplu03s',width:15.4,distance:7.7,x:0,y:0,efficiency:100,orientation:'landscape'}})
  const copy=document.getElementById('copyEndpoint')
  copy.onclick=async()=>{
    const input=document.getElementById('endpoint')
    try{await navigator.clipboard.writeText(input.value);copy.textContent=t('copied',lang)
      setTimeout(()=>copy.textContent=localString(labels.copyAddress,document.documentElement.lang),1600)
    }catch{input.focus();input.select()}
  }
  for(const e of document.querySelectorAll('[data-i]'))e.textContent=localString(labels[e.dataset.i],lang)??t(e.dataset.i,lang)
  for(const a of document.querySelectorAll('[data-localized-link]'))a.href=withLanguage(a.href,lang)
  mountLanguage(document.getElementById('language'),lang,(next,url)=>{
    history.replaceState(null,'',url)
    render(next)
  })
}

render(localPreferences().lang)
