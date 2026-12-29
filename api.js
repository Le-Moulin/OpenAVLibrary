import {ask,assistantButton} from './assistant.mjs'
import {navigation} from './navigation.mjs'
import {localPreferences,localString,mountLanguage,withLanguage} from './locale.mjs'
import {t} from './i18n.js'

const labels={
  assistantSetup:['Connecter mon assistant','Connect my assistant','Conectar mi asistente','Assistent verbinden'],
  copyAddress:['Copier','Copy','Copiar','Kopieren'],
  widget:['Résultats interactifs','Interactive results','Resultados interactivos','Interaktive Ergebnisse'],
  httpGuide:['Guide HTTP','HTTP guide','Guía HTTP','HTTP-Leitfaden'],
  mcpGuide:['Guide MCP','MCP guide','Guía MCP','MCP-Leitfaden'],
  offline:['Données hors ligne','Offline data','Datos sin conexión','Offline-Daten'],
  publicReads:['Interrogez le catalogue sans clé API. Pour les lots, téléchargez les fichiers JSON.','Query the catalogue without an API key. For bulk use, download the JSON files.','Consulta el catálogo sin clave API. Para lotes, descarga los archivos JSON.','Katalog ohne API-Schlüssel abfragen. Für größere Datenmengen die JSON-Dateien laden.'],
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
  for(const [button,field] of [['copyEndpoint','endpoint'],['copyHttp','httpEndpoint']]){
    const copy=document.getElementById(button)
    const input=document.getElementById(field)
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(input.value)
        copy.textContent=t('copied',lang)
        setTimeout(()=>copy.textContent=localString(labels.copyAddress,document.documentElement.lang),1600)
      }catch{input.focus();input.select()}
    }
  }
  for(const e of document.querySelectorAll('[data-i]'))e.textContent=localString(labels[e.dataset.i],lang)??t(e.dataset.i,lang)
  for(const a of document.querySelectorAll('[data-localized-link]'))a.href=withLanguage(a.href,lang)
  mountLanguage(document.getElementById('language'),lang,(next,url)=>{
    history.replaceState(null,'',url)
    render(next)
  })
}

render(localPreferences().lang)
