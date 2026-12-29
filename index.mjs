// SPDX-License-Identifier: Apache-2.0
import {outputTerms} from './site/pixels.mjs'
export {raster, outputs, projectedPixels} from './site/pixels.mjs'
// Pass the JSON from a local release or a user-selected mirror. No network access.
export function catalog(rows) {
  const index = new Map(rows.map(r => [r.id, r]))
  if(index.size !== rows.length) throw Error('Duplicate equipment ID')
  const get = id => index.get(id)
  function pair(bodyId, lensId) {
    const body = get(bodyId)
    if(body?.kind !== 'projector') throw Error('Unknown projector')
    const lens = lensId ? get(lensId) : undefined
    if(lensId && (lens?.kind !== 'lens' || !body.lenses?.includes(lensId))) throw Error('Unlisted combination')
    if(!lensId && body.lenses?.length) throw Error('Choose a lens')
    const profile = body.lensProfiles?.[lensId]
    return {body, lens, profile,
      throwRange: lens?.throwRange ?? body.throwRange,
      shiftRange: lens?.shiftRange ?? body.shiftRange,
      shiftAtLimit: profile?.shiftAtLimit ?? lens?.shiftAtLimit ?? (lens?.shiftRange ? undefined : body.shiftAtLimit),
      nominalLumens: body.lumens, pairLumens: profile?.lumens}
  }
  return {get, pair, find:(query='',kind)=>rows.filter(r=>(!kind||r.kind===kind)&&
    (r.brand+' '+r.model+' '+r.id+' '+outputTerms(r)+' '+(r.identifiers||[]).map(c=>c.value).join(' ')).toLowerCase().includes(query.trim().toLowerCase()))}
}
