// Reviewed entries only. See docs/directory.md for admission criteria.
export const projects=[
  {name:'Blend Calc',home:'https://github.com/stoatworks-labs/blend-calc',license:'MIT',open:true,mode:'exchange',guide:'https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/blend-calc.md',
    description:['Calculez le recouvrement des projections. L’import remplace la bibliothèque.','Calculate projection overlap. Import replaces the equipment library.','Calcula el solapamiento de las proyecciones. La importación sustituye la biblioteca.','Projektionsüberlappung berechnen. Der Import ersetzt die Gerätebibliothek.']},
  {name:'LED Wall Configurator',home:'https://itzmorphinetime.github.io/LED_Configurator/',license:'Apache-2.0',open:true,mode:'exchange',guide:'https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/resources.md#projection-and-led-walls',
    description:['Disposez et numérotez les dalles LED. L’import remplace le plan en cours.','Arrange and number LED panels. Import replaces the current layout.','Distribuye y numera los paneles LED. La importación sustituye el diseño actual.','LED-Module anordnen und nummerieren. Der Import ersetzt den aktuellen Aufbau.']}
]
export function directoryGroups(entries){
  return ['direct','exchange'].map(mode=>({
    mode,items:entries.filter(p=>p.mode===mode).sort((a,b)=>Number(b.open)-Number(a.open)||a.name.localeCompare(b.name,'en'))
  })).filter(group=>group.items.length)
}
