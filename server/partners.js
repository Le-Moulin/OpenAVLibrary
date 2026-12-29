'use strict'
const token = location.hash.slice(1)
history.replaceState(null, '', '/')
const form = document.querySelector('form')
const lang = document.querySelector('#lang')
const statusText = document.querySelector('#status')
lang.value = navigator.language.startsWith('fr') ? 'fr' : 'en'
const t = (fr, en) => lang.value === 'fr' ? fr : en
let code, dossier, receipt
function node(tag, text, parent = form) {
  const item = document.createElement(tag)
  item.textContent = text
  parent.append(item)
  return item
}
function field(name, title, type = 'text', limit = 240, choices) {
  const label = node('label', title)
  const el = node(choices ? 'select' : type === 'area' ? 'textarea' : 'input', '', label)
  el.name = name
  if (choices) {
    for (const [value, text] of Object.entries(choices)) node('option', text, el).value = value
  } else if (type === 'area') el.rows = 3
  else el.type = type
  if (type === 'checkbox') label.prepend(el)
  else if (!choices) el.maxLength = limit
  el.required = type !== 'checkbox' || name === 'confirm'
  return el
}
const rights = () => ({
  store: t('Stockage', 'Storage'), thumbnail: t('Miniatures', 'Thumbnails'),
  display: t('Affichage en ligne', 'Online display'), download: t('Téléchargement', 'Download'),
  modify: t('Modification', 'Modification'), redistribute: t('Redistribution', 'Redistribution'),
  commercial: t('Usage commercial', 'Commercial use')
})
function render() {
  const old = new FormData(form)
  document.documentElement.lang = lang.value
  document.querySelector('h1').textContent = t('Espace fabricant', 'Manufacturer review')
  document.querySelector('#info').textContent = t(
    'Chaque envoi reste privé pour relecture. Aucune publication automatique. Ne saisissez ni coordonnées personnelles ni secrets.',
    'Each submission stays private for review. Nothing is published automatically. Omit personal details and secrets.')
  form.replaceChildren()
  statusText.textContent = ''
  if (receipt) {
    node('strong', t('En attente de relecture', 'Pending review'))
    node('p', t('Conservez votre reçu privé · ', 'Keep your private receipt · ') + receipt)
    return
  }
  if (!token) {
    node('p', t('Ouvrez votre lien privé complet.', 'Open your full private link.'))
    return
  }
  if (!dossier) {
    const input = field('code', t('Code reçu séparément', 'Code received separately'), 'password', 10)
    input.pattern = '[0-9]{10}'
    input.inputMode = 'numeric'
    input.autocomplete = 'one-time-code'
    node('button', t('Ouvrir mon dossier', 'Open my case'))
    return
  }
  const b = dossier.brief
  node('strong', b.brand + ' · ' + (b.product || t('Nouveau produit', 'New product')))
  node('p', b.revision + t(' · Échéance ', ' · Expires ') + new Date(dossier.expires*1000).toLocaleString(lang.value))
  if (b.scope === 'correction') {
    b.questions.forEach((question, i) => {
      node('h2', question)
      const choice = field('choice'+i, t('Réponse', 'Answer'), '', 0, {
        '': '—', confirm: t('Confirmer', 'Confirm'), correct: t('Corriger', 'Correct'),
        variant: t('Selon la variante', 'Depends on variant'), unknown: t('Je ne sais pas', 'Unknown')
      })
      const note = field('note'+i, t('Correction ou variante, avec unité', 'Correction or variant, with unit'), 'area', 900)
      choice.onchange = () => { note.required = ['correct','variant'].includes(choice.value) }
    })
  } else if (b.scope === 'new') {
    const model = field('model', t('Référence exacte', 'Exact model'), 'text', 140)
    if (b.model) { model.value = b.model; model.readOnly = true }
    field('category', t('Famille', 'Category'), '', 0, {
      '': '—', projector:t('Vidéoprojecteur','Projector'), lens:t('Objectif','Lens'),
      led:'LED', truss:t('Structure','Truss'), base:t('Embase','Base'), accessory:t('Accessoire','Accessory')
    })
    field('specs', t('Caractéristiques, unités et variantes', 'Specifications, units and variants'), 'area', 3000)
  } else {
    field('holder', t('Organisation titulaire des droits', 'Rights holding organization'))
    node('h2', t('Usages proposés pour ce fichier', 'Proposed uses for this file'))
    node('p', t('Aucune case cochée = lien seul.', 'Leave unchecked for link only.'))
    for (const [key, title] of Object.entries(rights())) field(key, title, 'checkbox')
    field('terms', t('Licence, crédit, restrictions et durée', 'Licence, credit, restrictions and duration'), 'area', 2000)
  }
  field('source', t('Source officielle HTTPS sans paramètres', 'Official HTTPS source without query string'), 'url', 1200)
  field('reference', t('Révision et page ou référence du fichier', 'Revision and page or file reference'), 'text', 500)
  field('confirm', t(' Je confirme mon mandat et cet envoi unique.', ' I confirm my authority and this one-time submission.'), 'checkbox')
  node('button', t('Soumettre pour relecture', 'Submit for review'))
  if (dossier.issue) {
    const details = node('details', '')
    node('summary', t('Autre parcours public sur GitHub', 'Public alternative on GitHub'), details)
    node('p', t('Uniquement les sources publiques. Gardez les demandes de droits, codes, liens privés et reçus hors de GitHub.',
      'Public sources only. Keep permissions, codes, private links and receipts off GitHub.'), details)
    const link = node('a', t('Préparer une issue publique', 'Draft a public issue'), details)
    link.href = dossier.issue
    link.rel = 'noopener noreferrer'
    link.target = '_blank'
  }
  for (const el of form.elements) {
    if (el.name && old.has(el.name)) {
      if (el.type === 'checkbox') el.checked = true
      else el.value = old.get(el.name)
    }
    el.onchange?.()
  }
}
lang.onchange = render
form.onsubmit = async event => {
  event.preventDefault()
  const fields = Object.fromEntries(new FormData(form))
  const payload = {token, code: code || fields.code}
  if (dossier) {
    const {source, reference, model, category, specs, holder, terms} = fields
    const proposal = {source, reference, confirm: !!fields.confirm}
    const b = dossier.brief
    if (b.scope === 'correction') proposal.answers = b.questions.map((_, i) => ({
      choice: fields['choice'+i], note: fields['note'+i]
    }))
    if (b.scope === 'new') Object.assign(proposal, {model, category, specs})
    if (b.scope === 'media') Object.assign(proposal, {holder, terms, uses: Object.keys(rights()).filter(k => fields[k])})
    payload.proposal = proposal
  }
  const button = form.querySelector('button')
  lang.disabled = button.disabled = true
  try {
    const response = await fetch(dossier ? '/submit' : '/open', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
    })
    if (response.status === 429) {
      statusText.textContent = t('Réessayez dans une minute.', 'Try again in one minute.')
      return
    }
    if (!response.ok) throw Error()
    const result = await response.json()
    if (dossier) { receipt = result.receipt; code = null }
    else { dossier = result; code = fields.code }
    render()
    window.scrollTo(0,0)
  } catch {
    statusText.textContent = t('Vérifiez le lien, le code et les champs. Le dossier peut être fermé.',
      'Check the link, code and fields. This case may be closed.')
  } finally { lang.disabled = button.disabled = false }
}
render()
