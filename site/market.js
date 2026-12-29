const labels={
  contribute:['+ Contribuer','+ Contribute'],
  title:['Repères de prix','Price reference'],
  calc:['Calculateur','Calculator'],market:['Prix','Prices'],
  kicker:['Observatoire participatif · Pilote','Community price pilot'],
  subtitle:['Comparez des prix unitaires pour un même modèle et un même pays. Les offres publiques, les devis et les transactions restent séparés.','Compare unit prices for one model in one market. Public offers, quotes and completed sales are tracked separately.'],
  area:['Marché','Market'],item:['Rechercher un modèle','Find a model'],placeholder:['Marque ou référence','Brand or model'],
  new:['Offre publique · neuf HT','New listing · ex. tax'],paid:['Achat neuf · HT','New purchase · ex. tax'],quote:['Devis · neuf HT','New quote · ex. tax'],used:['Vente réalisée · occasion','Used sale'],
  explain:['Une observation récente par source indépendante, après modération. La médiane demande au moins trois sources pour les offres publiques et cinq pour les autres séries. Les quartiles apparaissent dès dix sources.','After moderation, one recent observation per independent source. Medians require three sources for public offers or five for other series. Quartiles appear from ten sources.'],
  explain2:['Les offres expirent après 14 jours, les devis après 90 jours, les achats neufs après 180 jours et les ventes d’occasion après un an. Une absence de prix ne signifie ni rupture de stock ni fin de production.','Listings expire after 14 days, quotes after 90 days, new purchases after 180 days and used sales after a year. No price does not mean out of stock or discontinued.'],
  method:['Comment lire les indices ?','How are prices calculated?'],give:['Proposer un relevé','Share a price'],
  private:['Sans nom, justificatif ni tarif confidentiel.','No names, receipts or confidential prices.'],
  kind:['Nature du relevé','Observation type'],date:['Date du relevé','Date observed'],tax:['Base fiscale','Tax basis'],excl:['HT','Excl. tax'],incl:['TTC','Incl. tax'],
  company:['Site public du revendeur (facultatif)','Public dealer website (optional)'],url:['Lien public vers l’offre','Public listing URL'],amount:['Montant','Amount'],
  pledge:['Je peux partager ce prix pour le calcul de la médiane.','I can share this price for calculating the median.'],
  empty:['Sources insuffisantes pour une médiane.','Insufficient sources for a median.'],
  static:['Pas d’indice publié. Export local uniquement.','No published index. Local export only.'],
  export:['Exporter le relevé JSON','Export JSON'],send:['Proposer à la relecture','Submit for review'],
  offline:['Fichier préparé sur cet appareil. Rien n’a été envoyé.','Saved on this device. Nothing was sent.'],
  ok:['Proposition reçue. Gardez ce lien privé.','Submission received. Keep this link private.'],track:['Suivre ma proposition','Track my submission'],
  error:['Envoi impossible. Vérifiez la date, le montant et les limites de dépôt.','Submission failed. Check the date, amount and rate limits.'],
  usedNote:['Occasion standard uniquement, fonctionnelle et sans accessoire additionnel. Aucune annonce.','Standard working used units only, without extra accessories. No listings.'],
  rule:['Prix unitaire HT, hors transport, service et lot.','Unit price before tax, excluding bundles, shipping and services.'],
  missing:['Aucun modèle correspondant','No matching model'],wait:['Consultation…','Loading…']
}
const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
let lang=params.get('lang')==='en'?'en':'fr'
const t=k=>labels[k][lang==='en'?1:0]
const currencies={FR:'EUR',BE:'EUR',DE:'EUR',ES:'EUR',IT:'EUR',NL:'EUR',US:'USD',CA:'CAD'}
let online=false,seq=0
const rows=await fetch('./data/hardware.json').then(r=>r.json())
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
  if(!words[0]&&byId.has(selected)) $('query').value=''
  show()
}
function inputs(){
  const kind=$('kind').value
  $('taxField').hidden=kind!=='used'
  if(kind!=='used')$('tax').value='excl'
  $('urlField').querySelector('span').textContent=t(kind==='new'?'url':'company')
  $('source').required=kind==='new'
  $('amountLabel').textContent=t('amount')+' · '+currencies[$('country').value]+' '+t($('tax').value)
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
  $('results').replaceChildren()
  $('model').textContent=byId.has(id)?nameOf(byId.get(id)):t('missing')
  $('status').textContent=id?t('wait'):''
  $('submit').disabled=true
  inputs()
  if(!id)return
  try{
    if(location.hostname.endsWith('.github.io'))throw Error()
    const res=await fetch('./api/prices?'+new URLSearchParams({id,country}),{cache:'no-store',credentials:'omit'})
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
      m.textContent=v.nSources+' sources · '+v.oldest+' – '+v.asOf+(v.q1?' · P25–P75 '+fmt.format(v.q1)+' – '+fmt.format(v.q3):'')
      box.append(a,b,m);$('results').append(box)
    }
  }catch{if(ref===seq)$('status').textContent=t('static')}
  if(ref===seq){$('submit').disabled=false;inputs()}
}
function language(){
  document.documentElement.lang=lang
  document.title=t('market')+' · Open AV Library'
  try {localStorage.setItem('openAVLanguage',lang)} catch {}
  $('language').textContent=lang==='fr'?'EN':'FR'
  for(const e of document.querySelectorAll('[data-i]'))e.textContent=t(e.dataset.i)
  $('query').placeholder=t('placeholder')
  $('item').setAttribute('aria-label',t('item'))
  const names=new Intl.DisplayNames([lang],{type:'region'})
  populate('country',Object.keys(currencies).map(k=>[k,names.of(k)]),$('country').value||'FR')
  populate('kind',['new','paid','quote','used'].map(k=>[k,t(k)]),$('kind').value)
  list($('item').value||params.get('id'))
}
$('language').onclick=()=>{lang=lang==='fr'?'en':'fr';language()}
$('query').oninput=()=>{resetEntry();list($('item').value)}
for(const id of ['country','item'])$(id).onchange=()=>{resetEntry();show()}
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
    const r=await fetch('./api/contributions',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!r.ok)throw Error()
    const {trackingUrl}=await r.json()
    if(!/^\/api\/contributions\/[a-zA-Z0-9_-]+$/.test(trackingUrl))throw Error()
    const link=document.createElement('a')
    link.href=trackingUrl;link.rel='noreferrer';link.textContent=t('track')
    note.append(t('ok'),link);resetEntry()
  }catch{note.textContent=t('error')}
  finally{$('submit').disabled=!$('item').value}
}
language()
