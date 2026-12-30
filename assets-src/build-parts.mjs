import { mkdirSync, writeFileSync } from 'node:fs';

// Shared 400 x 500 registration grid. Draw the pilot's right side first.
const out = new URL('../public/assembly/', import.meta.url);
mkdirSync(out, {recursive:true});
const path = (d,fill='url(#metal)') => '<path fill="'+fill+'" d="'+d+'"/>';
const dark = d => path(d,'#122336');
const light = d => path(d,'#77f5ff');
const trim = d => path(d,'#ffad36');
const mirror = s => '<g transform="translate(400 0) scale(-1 1)">'+s+'</g>';
const pair = s => s+mirror(s);
const joint = (x,y,r) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#09121f" stroke="#62788a" stroke-width="5"/>';
for (const heavy of [false,true]) {
  const metal = heavy ? ['#ffe1a3','#d8822e','#693019'] : ['#f6ffff','#87a4bf','#344d68'];
  function save(slot,body) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="metal" x2="35%" y2="100%">'+
      metal.map((c,i)=>'<stop offset="'+[0,.44,1][i]+'" stop-color="'+c+'"/>').join('')+
      '</linearGradient></defs><g stroke="#07101e" stroke-width="2.5" stroke-linejoin="round">'+body+'</g></svg>';
    writeFileSync(new URL(slot+(heavy?'-heavy':'')+'.svg',out),svg);
  }
  save('engine',pair(
    dark('M205 110L130 59 106 70 140 190 184 203Z')+
    path(heavy?'M150 126L81 29 94 13 157 61 176 136Z':'M147 125L112 43 125 32 157 65 169 131Z')+
    dark('M155 104L129 60 145 73 161 103Z')+
    light('M144 88L124 48 132 55 153 88Z')+
    (heavy?trim('M110 84L53 46 68 92 120 113Z'):'')
  ));
  save('head',dark('M181 115V70H219V115Z')+
    pair(path('M200 41L180 47 167 68 172 91 192 99 200 92Z')+
    (heavy?path('M178 76L152 25 165 31 190 63Z'):trim('M193 70L151 42 168 68Z')))+
    dark('M172 67L200 72 228 67 219 89 200 101 181 89Z')+
    light('M175 71L200 76 225 71 216 80 200 83 184 80Z')+
    path('M193 44L200 34 207 44 200 71Z M191 88L200 80 209 88 204 100H196Z'));
  save('chest',dark('M121 118L200 96 279 118 239 197 246 247 200 271 154 247 161 197Z')+
    pair(path('M200 113L144 90 116 112 130 161 180 187 200 171Z')+
    dark('M132 121L188 138 181 158 143 144Z')+
    light('M137 126L185 140 176 145 144 136Z')+
    path('M148 169L192 190 200 209 162 201Z M158 205L200 216V229L164 220Z M200 232L147 220 126 266 163 277 200 254Z')+
    trim('M145 243L169 238 162 248 141 252Z')+
    (heavy?path('M124 115L133 80 191 110 185 129Z'):'')
    )+joint(200,149,25)+joint(200,149,15)+light('M187 143H213L200 161Z')+
    path('M176 229H224L214 267 200 278 186 267Z'));
  const arm = dark('M135 125L79 112 49 244 39 295 78 303 99 228 111 165Z')+
    joint(83,209,24)+path('M65 141L112 150 98 199 69 189Z')+
    path(heavy?'M138 134L122 79 58 68 18 150 93 162Z':'M139 135L119 92 72 88 36 146 98 158Z')+
    dark('M46 144L78 106 119 111 97 142Z')+
    light('M58 137L79 114 91 114 75 136Z')+
    path('M42 202L85 211 96 245 78 288 26 273Z')+
    dark('M43 219L67 226 57 272 34 265Z')+
    light('M48 225L56 228 46 260 41 258Z')+
    path('M34 279L80 291 73 315 42 316 29 301Z')+
    dark('M39 292L65 297 61 314 42 312Z')+
    (heavy?path('M31 199L52 212 32 277 12 257Z'):'');
  save('rightArm',arm+trim('M71 223L84 227 73 260 65 258Z'));
  save('leftArm',mirror(arm+path('M32 183L91 211 85 270 43 321 15 251Z')+
    dark('M38 204L78 219 68 261 44 294 28 249Z')+light('M45 217L57 226 45 278 39 251Z')));
  const leg = dark('M140 239H187L177 344 150 460 98 457 119 342Z')+
    path('M133 258L189 264 171 332 116 315Z')+
    dark('M147 278L174 275 164 320 139 311Z')+joint(143,342,30)+
    path('M116 347L168 360 157 449 88 453Z')+
    path('M114 315L167 326 158 364 126 374 105 350Z')+
    trim('M115 334L156 340 149 347 118 342Z')+
    dark('M118 376L146 370 136 440 102 443Z')+
    light('M123 380L132 378 121 429 113 432Z')+
    (heavy?path('M111 376L92 345 73 436 96 454Z'):'')+
    dark('M84 439H149L153 484H50V469Z')+
    path('M95 433L149 442 135 470 52 475 63 455Z')+
    dark('M63 456L94 448 118 456 107 465 57 467Z');
  save('rightLeg',leg);
  save('leftLeg',mirror(leg));
}
