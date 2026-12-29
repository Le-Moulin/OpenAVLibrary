// Decorative diagrams, independent of catalogue measurements and market data.
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const projection=`
  <path d="M183 22l88 22v85l-88-22z" fill="#fcfdff"/>
  <g stroke="#96b9f4" stroke-width=".8">
    ${repeat(7,i=>`<path d="M${194+i*11} ${24.75+i*2.75}v85"/>`)}
    ${repeat(4,i=>`<path d="M183 ${39+i*17}l88 22"/>`)}
  </g>
  <path d="M106 87L183 22l88 22v85l-88-22z" fill="#86b9ff" opacity=".34"/>
  <path d="M106 87L183 22l88 22z" fill="#4793ff" opacity=".19"/>
  <path d="M106 87l165-43v85z" fill="#fff" opacity=".6"/>
  <g stroke="#407edc" fill="none">
    <path d="M106 87L183 22l88 22v85l-88-22zM106 87l165-43M106 87l165 42"/>
    <path d="M106 87l121-12" stroke-dasharray="3 4"/>
    <path d="M183 22l88 22v85l-88-22zM222 75h10m-5-5v10" stroke-width="1.6"/>
  </g>
  <g stroke="#1b385f" stroke-linejoin="round" stroke-width="1.5">
    <path d="M27 89l41-15 47 11-41 16z" fill="#fff"/>
    <path d="M27 89v23l47 12v-23z" fill="#334f70"/>
    <path d="M74 101l41-16v23l-41 16z" fill="#1c3554"/>
    <path d="M33 87l35-13 37 9" fill="none"/>
    <ellipse cx="93" cy="100" rx="10" ry="12" fill="#41618d"/>
    <ellipse cx="99" cy="98" rx="10" ry="12" fill="#9abbef"/>
    <ellipse cx="101" cy="98" rx="7" ry="9" fill="#2879e9"/>
    <circle cx="103" cy="95" r="3" fill="white" stroke="none"/>
  </g>
  <g stroke="#adc7eb" stroke-width="1.5">${repeat(9,i=>`<path d="M${34+i*3} ${96+i*.75}v10"/>`)}</g>
  <path d="M119 126l54-20m-56 16 4 8m50-28 4 8" stroke="#407edc" fill="none"/>
`
const rack=`
  <rect x="54" y="23" width="192" height="106" rx="4" fill="#1f3942"/>
  ${repeat(3,i=>`<g transform="translate(59 ${28+33*i})">
    <rect width="182" height="29" rx="2" fill="#425d65"/>
    <rect x="11" y="1" width="160" height="27" fill="#263e47"/>
    ${[5,177].map(x=>`<circle cx="${x}" cy="14" r="2" fill="#bacdd0"/>`).join('')}
    <rect x="19" y="8" width="22" height="13" rx="1" fill="#0d242c"/>
    <path d="M23 12h14m-14 5h8" stroke="#69e1c4" stroke-width="2"/>
    ${repeat(6,j=>`<circle cx="${54+j*16}" cy="14" r="5" fill="#10242c" stroke="#bbd4d7" stroke-width="1.7"/>`)}
    ${repeat(4,j=>`<path d="M${145+j*4} 9v10" stroke="#94b7b7"/>`)}
  </g>`)}
  <g fill="none" stroke-width="4" stroke-linecap="round">
    <path d="M113 42c0 25 48 8 48 33" stroke="#61e3c9"/>
    <path d="M193 75c0 29-64 4-64 33" stroke="#ffbf70"/>
    <path d="M177 42c0-33 86-37 86 8v44q0 45-54 45-32 0-32-31" stroke="#07957f"/>
  </g>
  ${[[113,42],[161,75],[193,75],[129,108],[177,42],[177,108]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.6" fill="#e0faf6" stroke="#132f39"/>`).join('')}
`
const market=`
 <g transform="rotate(-13 146 81)" stroke-linejoin="round">
   <path d="M82 34h104l41 40v10l-41 40H82a7 7 0 0 1-7-7V41a7 7 0 0 1 7-7Z" fill="#e4b570" stroke="#894f27" stroke-width="1.6"/>
   <path d="M82 28h104l41 40v10l-41 40H82a7 7 0 0 1-7-7V35a7 7 0 0 1 7-7Z" fill="#fffdf8" stroke="#754629" stroke-width="1.6"/>
   <circle cx="199" cy="73" r="7" stroke="#9e6124" stroke-width="2" fill="#f3d9b6"/>
   <path d="M199 73C281 7 285 140 209 77" stroke="#af702f" stroke-width="2.5" fill="none"/>
   <g fill="#4a3932">${[16,32,25,48,38].map((h,i)=>`<rect x="${94+i*16}" y="${88-h}" width="10" height="${h}" rx="1.5" fill="${i===3?'#eb8b36':'#56443b'}"/>`).join('')}</g>
   <path d="M91 96h81M92 104h47" stroke="#c8b39e" stroke-width="2"/>
 </g>`
const finder=`
<g stroke="#554586" stroke-width="1.6" stroke-linejoin="round">
 <path d="M37 33h95v62H37z" fill="#faf9ff"/><path d="M168 33h95v62h-95z" fill="#faf9ff"/>
 <path d="M37 33l48 79 47-79z" fill="#bba8fa" opacity=".65"/>
 <path d="M168 33l48 79 47-79z" fill="#95bafd" opacity=".65"/>
 <path d="M37 33l48 79-48-17zM132 33l-47 79 47-17zM168 33l48 79-48-17zM263 33l-47 79 47-17z" fill="#e1dcfa"/>
 <path d="M85 33v79M216 33v79M150 25v105" stroke-dasharray="4 4" opacity=".6"/>
 ${[85,216].map(x=>`<g transform="translate(${x} 117)"><rect x="-26" y="-8" width="52" height="22" rx="4" fill="#403764"/><circle cy="-3" r="8" fill="#b8a2ff"/><circle cx="2" cy="-5" r="3" stroke="none" fill="white"/></g>`).join('')}
</g>`
export function preview(key){
  return '<svg viewBox="0 0 300 154" aria-hidden="true" focusable="false">'+({projection,rack,market,finder})[key]+'</svg>'
}
