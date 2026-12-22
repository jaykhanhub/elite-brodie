// Back of each team's jersey. All lettering stays live for substitutions.
function uniform(p, side) {
  const elite=p.team==='elite', id='kit'+side;
  const outer='M73 10Q110 28 147 10L181 21Q169 74 199 102L201 222L204 265Q117 278 16 265L19 222L21 102Q51 74 39 21Z';
  const colors=elite ? ['#101116','#24252c','#101217','#30323a','#090b12','#ef3640','#f4b83a'] :
    ['#12112c','#2a2559','#161537','#3b3572','#0c0c29','#ed3449','#f9f6ff'];
  const [edge,light,base,shine,dark,band,trim]=colors;
  const name=p.name.toUpperCase();
  const star='M0 -5L1.25 -1.55L5 -1.55L2 0.7L3 4L0 2L-3 4L-2 0.7L-5 -1.55L-1.25 -1.55Z';
  return `<svg class="kit" viewBox="0 0 220 283" aria-hidden="true">
   <defs>
    <clipPath id="${id}cut"><path d="${outer}"/></clipPath>
    <linearGradient id="${id}cloth" x1="0" y1="0" x2="1" y2=".13">
     <stop stop-color="${edge}"/><stop offset=".09" stop-color="${shine}"/><stop offset=".16" stop-color="${dark}"/>
     <stop offset=".24" stop-color="${light}"/><stop offset=".48" stop-color="${base}"/><stop offset=".68" stop-color="${light}"/>
     <stop offset=".79" stop-color="${dark}"/><stop offset=".89" stop-color="${light}"/><stop offset="1" stop-color="${edge}"/>
    </linearGradient>
    <linearGradient id="${id}seam"><stop stop-color="#fff" stop-opacity=".26"/><stop offset=".32" stop-color="#fff" stop-opacity=".02"/><stop offset=".6" stop-color="#000" stop-opacity=".02"/><stop offset=".84" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
    <pattern id="${id}mesh" width="3.4" height="4" patternUnits="userSpaceOnUse"><path fill="#000" opacity=".54" d="M0 0h1v1H0zM1.7 2h1v1h-1z"/><path fill="white" opacity=".1" d="M0 1h1v.6H0zM1.7 3h1v.6h-1z"/></pattern>
   </defs>
   <g clip-path="url(#${id}cut)">
    <path fill="url(#${id}cloth)" d="${outer}"/>
    <path d="M72 11l-18 102L58 38 30 20M163 31l5 78-21-98M110 46L77 23l32 15 41-16Z" fill="#03040a" opacity=".32"/>
    <path d="M62 18L44 110l18-68L88 46ZM157 16l22 88-14-85Z" fill="#fff" opacity=".055"/>
    <path d="M20 103l16 4-2 167H9Zm180 0-16 4 2 167h25Z" fill="${dark}"/>
    <path d="M27 102l-4 162m170-162 4 162" stroke="${band}" stroke-width="4"/>
    <path d="M33 109l-4 156m158-156 4 156" stroke="${trim}" stroke-width="1.4"/>
    ${elite?'<path fill="#b21d2c" d="M0 214q110 13 220 0v23q-110 13-220 0z"/><path fill="#f7b832" d="M0 238q110 13 220 0v14q-110 13-220 0z"/>':
    '<path fill="#d61e37" d="M0 227q110 13 220 0v50H0Z"/><path stroke="white" stroke-width="2" fill="none" d="M0 226q110 13 220 0"/>'+Array.from({length:9},(_,k)=>'<path fill="#e5e2f6" transform="translate('+(38+18*k)+' '+(218-Math.pow(4-k,2)*.3)+')" d="'+star+'"/>').join('')}
    <path d="M75 6q35 22 70 0M38 18q14 58-20 86M182 18q-14 58 20 86" stroke="${trim}" stroke-width="12" fill="none"/>
    <path d="M75 6q35 22 70 0M38 18q14 58-20 86M182 18q-14 58 20 86" stroke="${band}" stroke-width="7" fill="none"/>
    <path d="M17 106Q58 80 46 20M203 106Q162 80 174 20M72 14q38 25 76 0M11 258Q110 270 209 258" stroke="#c1c1d4" stroke-dasharray="1.3 1.2" stroke-width=".8" opacity=".55" fill="none"/>
    <text x="110" y="40" text-anchor="middle" fill="${trim}" font-family="Condensed" font-weight="700" font-size="9" letter-spacing="1.8">${elite?'ELITE':'UNC SQUAD'}</text>
    <text x="110" y="74" text-anchor="middle" font-family="Condensed" fill="white" font-weight="700" font-size="30" letter-spacing="1.2" textLength="${Math.min(113,name.length*16)}" lengthAdjust="spacingAndGlyphs">${name}</text>
    <text x="110" y="192" text-anchor="middle" font-family="Anton" fill="#fff" stroke="${elite?'#e9a830':'#ee415c'}" stroke-width="5.5" paint-order="stroke" font-size="117" textLength="${p.jersey.length===1?60:110}" lengthAdjust="spacingAndGlyphs">${p.jersey}</text>
    <path d="M28 102L58 220L35 173L50 266H24ZM159 264L183 166L168 173L190 100L183 261ZM109 273l59-33-30 27" fill="#000" opacity=".22"/>
    <path d="M35 260l40-115-24 135M189 256l-21-67 9 68M70 240l65-24-50 11Z" fill="#fff" opacity=".06"/>
    <path d="${outer}" fill="url(#${id}seam)"/><path d="${outer}" fill="url(#${id}mesh)"/>
   </g>
   <path d="${outer}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="1.1"/>
  </svg>`;
}
