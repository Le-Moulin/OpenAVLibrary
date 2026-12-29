// Reviewed entries only. See docs/directory.md for admission criteria.
export const projects=[
  {name:'Blend Calc',home:'https://github.com/stoatworks-labs/blend-calc',license:'MIT',open:true,mode:'exchange',guide:'https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/blend-calc.md',
    description:['Superposez plusieurs projections sur un écran plat ou courbe.','Blend multiple projections on a flat or curved screen.','Combina proyecciones en una pantalla plana o curva.','Mehrere Projektionen auf flachen oder gekrümmten Flächen überblenden.']},
  {name:'LED Wall Configurator',home:'https://itzmorphinetime.github.io/LED_Configurator/',license:'Apache-2.0',open:true,mode:'exchange',guide:'https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/resources.md#projection-and-led-walls',
    description:['Composez un mur LED et numérotez les dalles.','Lay out an LED wall and number the panels.','Diseña un muro LED y numera los paneles.','LED-Wand planen und Module nummerieren.']}
]
export function directoryGroups(entries){
  return ['direct','exchange'].map(mode=>({
    mode,items:entries.filter(p=>p.mode===mode).sort((a,b)=>Number(b.open)-Number(a.open)||a.name.localeCompare(b.name,'en'))
  })).filter(group=>group.items.length)
}
