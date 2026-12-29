import {navigation} from './navigation.mjs'
import {localPreferences,markets,apiRoot,localString,mountLanguage} from './locale.mjs'
import {t as shared} from './i18n.js'
const labels={
  sources:['sources','sources','fuentes','Quellen'],
  choose:['Choisir un pays','Choose a country', "Selecciona un país", "Land auswählen"],
  contribute:['+ Contribuer','+ Contribute', "+ Contribuir", "+ Mitwirken"],
  title:['Repères de prix','Price reference', "Referencias de precios", "Preisübersicht"],
  calc:['Calculateur','Calculator', "Calculadora", "Rechner"],market:['Prix','Prices', "Precios", "Preise"],
  kicker:['Observatoire participatif · Pilote','Community price pilot', "Observatorio participativo · Piloto", "Community-Preisbeobachtung · Pilotprojekt"],
  subtitle:['Comparez des prix unitaires pour un même modèle et un même pays. Les offres publiques, les devis et les transactions restent séparés.','Compare unit prices for one model in one market. Public offers, quotes and completed sales are tracked separately.', "Compara precios unitarios de un mismo modelo en un mismo país. Las ofertas públicas, los presupuestos y las ventas cerradas se registran por separado.", "Stückpreise desselben Modells im selben Land vergleichen. Öffentliche Angebote, individuelle Angebote und abgeschlossene Käufe werden getrennt erfasst."],
  area:['Marché','Market', "Mercado", "Markt"],item:['Rechercher un modèle','Find a model', "Buscar un modelo", "Modell suchen"],placeholder:['Marque ou référence','Brand or model', "Marca o modelo", "Marke oder Modell"],
  new:['Offre publique · neuf HT','New listing · ex. tax', "Oferta pública · nuevo sin impuestos", "Öffentliches Angebot · Neuware netto"],paid:['Achat neuf · HT','New purchase · ex. tax', "Compra · nuevo sin impuestos", "Kauf · Neuware netto"],quote:['Devis · neuf HT','New quote · ex. tax', "Presupuesto · nuevo sin impuestos", "Individuelles Angebot · Neuware netto"],used:['Vente réalisée · occasion','Used sale', "Venta realizada · segunda mano", "Abgeschlossener Gebrauchtverkauf"],
  explain:['Une observation récente par source indépendante, après modération. La médiane demande au moins trois sources pour les offres publiques et cinq pour les autres séries. Les quartiles apparaissent dès dix sources.','After moderation, one recent observation per independent source. Medians require three sources for public offers or five for other series. Quartiles appear from ten sources.', "Tras la moderación se toma una observación reciente por fuente independiente. Para calcular la mediana hacen falta tres fuentes en ofertas públicas y cinco en las demás series. Los cuartiles se muestran a partir de diez fuentes.", "Nach der Moderation zählt je unabhängiger Quelle eine aktuelle Meldung. Der Median braucht bei öffentlichen Angeboten drei Quellen, bei den anderen Reihen fünf. Quartile erscheinen ab zehn Quellen."],
  explain2:['Les offres expirent après 14 jours, les devis après 90 jours, les achats neufs après 180 jours et les ventes d’occasion après un an. Une absence de prix ne signifie ni rupture de stock ni fin de production.','Listings expire after 14 days, quotes after 90 days, new purchases after 180 days and used sales after a year. No price does not mean out of stock or discontinued.', "Las ofertas caducan a los 14 días, los presupuestos a los 90, las compras de material nuevo a los 180 y las ventas de segunda mano al año. La falta de un precio no indica que el producto esté agotado o descatalogado.", "Öffentliche Angebote verfallen nach 14 Tagen, individuelle Angebote nach 90 Tagen, Neukäufe nach 180 Tagen und Gebrauchtverkäufe nach einem Jahr. Ein fehlender Preis sagt nichts über Lagerbestand oder Produktionsende aus."],
  method:['Comment lire les indices ?','How are prices calculated?', "¿Cómo se calculan los precios?", "Wie werden die Preise berechnet?"],give:['Proposer un relevé','Share a price', "Compartir un precio", "Preis melden"],
  private:['Sans nom, justificatif ni tarif confidentiel. Examen privé pendant 90 jours maximum.','No names, receipts or confidential prices. Private review for up to 90 days.', "Sin nombres, justificantes ni precios confidenciales. Revisión privada durante un máximo de 90 días.", "Keine Namen, Belege oder vertraulichen Preise. Nicht öffentliche Prüfung für höchstens 90 Tage."],
  kind:['Nature du relevé','Observation type', "Tipo de observación", "Art der Preismeldung"],date:['Date du relevé','Date observed', "Fecha de observación", "Datum der Preisbeobachtung"],tax:['Base fiscale','Tax basis', "Base fiscal", "Steuerbasis"],excl:['HT','Excl. tax', "Sin impuestos", "Netto"],incl:['TTC','Incl. tax', "Con impuestos", "Brutto"],
  company:['Site public du revendeur (facultatif)','Public dealer website (optional)', "Web pública del distribuidor (opcional)", "Öffentliche Händlerwebsite (optional)"],url:['Lien public vers l’offre','Public listing URL', "Enlace público a la oferta", "Öffentlicher Angebotslink"],amount:['Montant','Amount', "Importe", "Betrag"],
  pledge:['Je peux partager ce prix pour le calcul de la médiane.','I can share this price for calculating the median.', "Puedo compartir este precio para el cálculo de la mediana.", "Ich darf diesen Preis zur Berechnung des Medians teilen."],
  empty:['Sources insuffisantes pour une médiane.','Insufficient sources for a median.', "No hay fuentes suficientes para calcular una mediana.", "Zu wenige Quellen für einen Median."],
  static:['Pas d’indice publié. Export local uniquement.','No published index. Local export only.', "No hay índice publicado. Solo se puede exportar en local.", "Kein veröffentlichter Index. Nur lokaler Export möglich."],
  export:['Exporter le relevé JSON','Export JSON', "Exportar el registro en JSON", "Preismeldung als JSON exportieren"],send:['Proposer à la relecture','Submit for review', "Enviar para revisión", "Zur Prüfung einreichen"],
  offline:['Fichier préparé sur cet appareil. Rien n’a été envoyé.','Saved on this device. Nothing was sent.', "Se ha guardado el archivo en este dispositivo. No se ha enviado nada.", "Datei auf diesem Gerät gespeichert. Es wurde nichts gesendet."],
  ok:['Proposition reçue. Gardez ce lien privé.','Submission received. Keep this link private.', "Propuesta recibida. Mantén este enlace en privado.", "Meldung eingegangen. Link vertraulich halten."],track:['Suivre ma proposition','Track my submission', "Seguir mi propuesta", "Status meiner Meldung verfolgen"],
  error:['Envoi impossible. Vérifiez la date, le montant et les limites de dépôt.','Submission failed. Check the date, amount and rate limits.', "No se pudo enviar. Comprueba la fecha, el importe y los límites de envío.", "Senden fehlgeschlagen. Datum, Betrag und Einreichungslimits prüfen."],
  usedNote:['Occasion standard uniquement, fonctionnelle et sans accessoire additionnel. Aucune annonce.','Standard working used units only, without extra accessories. No listings.', "Solo equipos de segunda mano estándar, funcionales y sin accesorios adicionales. No se admiten anuncios.", "Nur funktionsfähige Gebrauchtgeräte in Standardausführung ohne zusätzliches Zubehör. Keine Inserate."],
  rule:['Prix unitaire HT, hors transport, service et lot.','Unit price before tax, excluding bundles, shipping and services.', "Precio por unidad sin impuestos, sin lotes, transporte ni servicios.", "Stückpreis netto, ohne Pakete, Versand und Dienstleistungen."],
  missing:['Aucun modèle correspondant','No matching model', "Ningún modelo coincide", "Kein passendes Modell"],wait:['Consultation…','Loading…', "Cargando…", "Wird geladen …"]
}
const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
let {lang,country:initialCountry}=localPreferences()
const t=k=>localString(labels[k],lang)??shared(k,lang)
const currencies=markets
let online=false,seq=0,searchTimer,requestController
const rows=(await Promise.all(['hardware','accessories'].map(k=>fetch('./data/'+k+'.json').then(r=>r.json())))).flat()
const byId=new Map(rows.map(r=>[r.id,r]))
const nameOf=r=>r.brand+' '+r.model+(r.kind==='lens'&&r.throwRange?' · '+r.throwRange.join('–'):'')
function populate(id,options,chosen){
  $(id).replaceChildren(...options.map(([k,label])=>new Option(label,k)))
  if([...$(id).options].some(o=>o.value===chosen)) $(id).value=chosen
  else $(id).selectedIndex=0
}
function list(selected){
  const words=$('query').value.toLowerCase().trim().split(/\s+/)
  populate('item',rows.filter(r=>words.every(w=>(nameOf(r)+' '+r.id).toLowerCase().includes(w))).sort((a,b)=>nameOf(a).localeCompare(nameOf(b),lang,{numeric:true})).map(r=>[r.id,nameOf(r)]),selected)
  if(!words[0]&&!selected)$('item').selectedIndex=-1
  show()
}
function inputs(){
  const kind=$('kind').value
  $('taxField').hidden=kind!=='used'
  if(kind!=='used')$('tax').value='excl'
  $('urlField').querySelector('span').textContent=t(kind==='new'?'url':'company')
  $('source').required=kind==='new'
  $('amountLabel').textContent=t('amount')+' · '+(currencies[$('country').value]||'—')+' '+t($('tax').value)
  $('rule').textContent=t(kind==='used'?'usedNote':'rule')
  $('date').max=new Date().toISOString().slice(0,10)
  $('submit').textContent=t(online?'send':'export')
}
function resetEntry(){
  for(const key of ['amount','source','date'])$(key).value=''
  $('form').querySelector('[type=checkbox]').checked=false
}
async function show(){
  const ref=++seq,id=$('item').value,country=$('country').value
  online=false
  requestController?.abort()
  requestController=new AbortController()
  $('results').replaceChildren()
  $('model').textContent=byId.has(id)?nameOf(byId.get(id)):t('missing')
  const back=$('back-product')
  back.hidden=!byId.has(id)
  document.querySelector('.submission').hidden=!id
  document.querySelector('.indices').hidden=!id&&!$('query').value.trim()
  if(!back.hidden){
    back.textContent='← '+shared('viewRecord',lang)+' · '+nameOf(byId.get(id))
    back.href='./?lang='+lang+(country?'&country='+country:'')+'#detail/'+encodeURIComponent(id)
  }
  $('status').textContent=id?t('wait'):''
  $('submit').disabled=true
  inputs()
  if(!id)return
  if(!country){$('status').textContent=t('choose');return}
  try{
    if(!apiRoot&&location.hostname.endsWith('.github.io'))throw Error()
    const res=await fetch(apiRoot+'/api/prices?'+new URLSearchParams({id,country}),{cache:'no-store',credentials:'omit',signal:requestController.signal})
    if(!res.ok)throw Error()
    const data=await res.json()
    if(ref!==seq)return
    if(data.id!==id||data.country!==country||!Array.isArray(data.indices))throw Error()
    online=true
    $('status').textContent=data.indices.length?'':t('empty')
    for(const v of data.indices){
      const fmt=new Intl.NumberFormat(lang,{style:'currency',currency:v.currency})
      const box=document.createElement('article')
      const a=document.createElement('span'),b=document.createElement('b'),m=document.createElement('small')
      a.textContent=t(v.kind)+(v.kind==='used'?' · '+t(v.tax):'')
      b.textContent=fmt.format(v.median)
      const count=new Intl.NumberFormat(lang).format(v.nSources)
      const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'})
      const period=[v.oldest,v.asOf].map(value=>Number.isFinite(Date.parse(value))?date.format(Date.parse(value)):value).join(' – ')
      m.textContent=count+' '+t('sources')+' · '+period+(v.q1?' · P25–P75 '+fmt.format(v.q1)+' – '+fmt.format(v.q3):'')
      box.append(a,b,m);$('results').append(box)
    }
  }catch{if(ref===seq)$('status').textContent=t('static')}
  if(ref===seq){$('submit').disabled=false;inputs()}
}
function language(){
  document.documentElement.lang=lang
  document.title=t('market')+' · Open AV Library'
  navigation(lang)
  mountLanguage($('language'),lang,(next,url)=>{
    lang=next
    history.replaceState(null,'',url)
    language()
  })
  for(const e of document.querySelectorAll('[data-i]'))e.textContent=t(e.dataset.i)
  if(params.has('id')&&byId.has(params.get('id'))&&!$('item').options.length)$('query').value=byId.get(params.get('id')).model
  $('query').placeholder=t('placeholder')
  $('item').setAttribute('aria-label',t('item'))
  const names=new Intl.DisplayNames([lang],{type:'region'})
  populate('country',[['',t('choose')],...Object.keys(currencies).map(k=>[k,names.of(k)]).sort((a,b)=>a[1].localeCompare(b[1],lang))],$('country').value||initialCountry)
  populate('kind',['new','paid','quote','used'].map(k=>[k,t(k)]),$('kind').value)
  list($('item').value||params.get('id'))
}
$('query').oninput=()=>{
  resetEntry()
  clearTimeout(searchTimer)
  seq++
  $('submit').disabled=true
  searchTimer=setTimeout(()=>list($('query').value.trim()?$('item').value:null),270)
}
for(const id of ['country','item'])$(id).onchange=()=>{if(id==='country'){initialCountry=$('country').value;try{localStorage.setItem('openAVMarket',initialCountry)}catch{}}resetEntry();show()}
for(const id of ['kind','tax'])$(id).onchange=()=>{resetEntry();inputs()}
$('form').onsubmit=async e=>{
  e.preventDefault()
  const kind=$('kind').value,id=$('item').value,country=$('country').value
  const body={type:'price',kind,id,country,currency:currencies[country],amount:Number($('amount').value),date:$('date').value,tax:$('tax').value}
  if($('source').value)body.sourceUrl=$('source').value
  const note=$('response')
  note.replaceChildren()
  if(!online){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(body,null,2)],{type:'application/json'}))
    link.download='price-'+id+'.json';link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    note.textContent=t('offline');return
  }
  $('submit').disabled=true
  try{
    const r=await fetch(apiRoot+'/api/contributions',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!r.ok)throw Error()
    const {trackingUrl}=await r.json()
    if(!/^\/api\/contributions\/[a-zA-Z0-9_-]+$/.test(trackingUrl))throw Error()
    const link=document.createElement('a')
    link.href=apiRoot+trackingUrl;link.rel='noreferrer';link.textContent=t('track')
    note.append(t('ok'),link);resetEntry()
  }catch{note.textContent=t('error')}
  finally{$('submit').disabled=!$('item').value||!$('country').value}
}
language()
