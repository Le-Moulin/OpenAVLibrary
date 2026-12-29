import {localPreferences,localString,mountLanguage,withLanguage} from './locale.mjs'
import {t} from './i18n.js'

const labels={
  httpGuide:['Guide HTTP','HTTP guide','Guía HTTP','HTTP-Leitfaden'],
  mcpGuide:['Guide MCP','MCP guide','Guía MCP','MCP-Leitfaden'],
  publicReads:['Lecture publique sans clé. Pour une intégration intensive, téléchargez les données ou utilisez le serveur local.','Public reads without a key. For bulk integration, download the data or run the local server.','Lectura pública sin clave. Para integraciones de gran volumen, descarga los datos o usa el servidor local.','Öffentliche Lesezugriffe ohne Schlüssel. Für größere Datenmengen die Daten herunterladen oder den lokalen Server verwenden.'],
  findProjectors:['Rechercher des projecteurs','Search for projectors','Buscar proyectores','Projektoren suchen'],
  frameCompatibility:['Lister les châssis compatibles avec une cage','List compatible projectors for a frame','Listar los proyectores compatibles con una jaula','Kompatible Projektoren für einen Rahmen auflisten'],
  checkProjection:['Vérifier une projection à 7,70 m','Check a projection at 7.70 m','Comprobar una proyección a 7,70 m','Projektion bei 7,70 m prüfen'],
  remoteSetup:['Dans un client MCP, ajouter un serveur HTTP distant avec cette URL. Aucun compte requis.','Add this URL as a remote HTTP server in an MCP client. No account required.','Añade esta URL como servidor HTTP remoto en un cliente MCP. No se requiere cuenta.','Diese URL in einem MCP-Client als entfernten HTTP-Server hinzufügen. Ein Konto ist nicht erforderlich.'],
  localSetup:['Installation locale et outils','Local setup and tools','Instalación local y herramientas','Lokale Einrichtung und Werkzeuge'],
  limits:['Cache et limites','Cache and limits','Caché y límites','Cache und Limits'],
  rate:['Par minute et par IP, jusqu’à 60 lectures HTTP et 30 messages MCP par site Cloudflare. Sur erreur 429, respecter Retry-After. Les volumes complets sont disponibles en JSON.','Per minute and IP, up to 60 HTTP reads and 30 MCP messages per Cloudflare location. On 429, follow Retry-After. Full datasets are available as JSON.','Hasta 60 lecturas HTTP y 30 mensajes MCP por minuto, IP y ubicación de Cloudflare. Si recibes un 429, espera el tiempo indicado en Retry-After. Los datos completos están disponibles en JSON.','Je Minute, IP-Adresse und Cloudflare-Standort sind bis zu 60 HTTP-Lesezugriffe und 30 MCP-Nachrichten möglich. Bei Fehler 429 die Wartezeit in Retry-After beachten. Die vollständigen Daten stehen als JSON bereit.'],
  manifest:['Manifeste','Manifest','Manifiesto','Manifest'],
  formulas:['Formules','Optics','Óptica','Optik'],
  apiDocs:['Documentation API','API docs','Documentación de la API','API-Dokumentation']
}

function render(lang){
  document.documentElement.lang=lang
  document.getElementById('navigation').setAttribute('aria-label',t('navigation',lang))
  for(const e of document.querySelectorAll('[data-i]'))e.textContent=localString(labels[e.dataset.i],lang)??t(e.dataset.i,lang)
  for(const a of document.querySelectorAll('.top a, [data-localized-link]'))a.href=withLanguage(a.href,lang)
  mountLanguage(document.getElementById('language'),lang,(next,url)=>{
    history.replaceState(null,'',url)
    render(next)
  })
}

render(localPreferences().lang)
