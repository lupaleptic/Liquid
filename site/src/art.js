// Liquid illustrations and backgrounds, drawn as SVG strings so they can be shown and downloaded.
const C={blue:'#004FFF',ink:'#071019',mist:'#F2F6FB',sig:'#FF5A36',dawn:'#E7F1FF',day:'#77AFF2',dusk:'#2165CD',deep:'#102B55',night:'#030B18',dk:'#0038C2'};
const SW='stroke="#071019" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';

// ---------- scene illustrations · viewBox 0 0 400 300
const SCENES={
 limit:{t:'Within the limit',d:'Pip floats in a glass that never overflows: the employer sets the line, the money stays under it.',bg:C.dawn,draw:()=>`
  <path d="M120 70v150a26 26 0 0 0 26 26h108a26 26 0 0 0 26-26V70" fill="#fff" ${SW}/>
  <path d="M123 150c30-14 52 8 78 0s52-14 76 0v70a23 23 0 0 1-23 23H146a23 23 0 0 1-23-23z" fill="${C.blue}"/>
  <path d="M96 118h204" stroke="${C.sig}" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
  <text x="304" y="122" font-size="13" fill="${C.sig}" font-family="Plex Mono,monospace">limit</text>
  ${at(pip({mood:'calm',skin:'white'}),146,64,108)}
  <circle cx="160" cy="200" r="5" fill="#fff" opacity=".5"/><circle cx="236" cy="214" r="7" fill="#fff" opacity=".4"/><circle cx="206" cy="226" r="4" fill="#fff" opacity=".5"/>`},
 payday:{t:'Payday',d:'A salary advance arrives before the calendar does. Pip brings it early.',bg:C.mist,draw:()=>`
  <rect x="64" y="58" width="190" height="190" rx="18" fill="#fff" ${SW}/>
  <path d="M64 100h190" ${SW}/><rect x="64" y="58" width="190" height="42" rx="18" fill="${C.blue}"/><rect x="64" y="80" width="190" height="20" fill="${C.blue}"/>
  <path d="M104 48v24M214 48v24" stroke="#071019" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  ${[0,1,2,3,4].map(r=>[0,1,2,3,4].map(c=>{const x=88+c*35,y=122+r*25,on=r===3&&c===2;return on?`<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${C.sig}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="4" fill="${C.ink}"/>`:`<circle cx="${x}" cy="${y}" r="3.5" fill="${C.ink}" opacity="${r*5+c<17?.25:.6}"/>`}).join('')).join('')}
  ${at(pip({pose:'hold',mood:'happy',prop:`<circle cx="120" cy="196" r="24" fill="#FFC94D" stroke="#071019" stroke-width="3"/><text x="120" y="206" text-anchor="middle" font-family="Mozilla Text,Arial" font-size="30" font-weight="500" fill="#071019">$</text>`}),246,104,120)}`},
 rain:{t:'A rainy day',d:'When the weather turns, Pip has cover. Rain is the brand’s picture for life’s surprises.',bg:'#DCE9FA',draw:()=>`
  ${Array.from({length:26},(_,i)=>{const x=(i*53)%400,y=(i*37)%170;return `<path d="M${x} ${y}l-6 18" stroke="${C.dusk}" stroke-width="3" stroke-linecap="round" opacity=".45"/>`}).join('')}
  <ellipse cx="200" cy="262" rx="120" ry="14" fill="${C.day}" opacity=".7"/>
  <path d="M200 112v110a14 14 0 0 1-28 0" fill="none" stroke="#071019" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M90 116a110 74 0 0 1 220 0c-14-10-30-10-37 0-11-12-31-12-36 0-9-12-31-12-37 0-9-12-30-12-37 0-9-12-31-12-36 0-7-10-25-10-37 0z" fill="${C.blue}" ${SW}/>
  <path d="M200 42c-30 18-40 50-37 74M200 42c30 18 40 50 37 74" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>
  ${at(pip({mood:'happy',pose:'stand'}),140,130,110)}`},
 day:{t:'Approved in a day',d:'The ring fills as the request moves. Twenty-four hours, start to funded.',bg:C.mist,draw:()=>`
  <circle cx="200" cy="148" r="104" fill="#fff" ${SW}/>
  <circle cx="200" cy="148" r="86" fill="none" stroke="${C.dawn}" stroke-width="16"/>
  <circle cx="200" cy="148" r="86" fill="none" stroke="${C.blue}" stroke-width="16" stroke-linecap="round" stroke-dasharray="430 540" transform="rotate(-90 200 148)"/>
  ${Array.from({length:24},(_,i)=>{const a=i/24*Math.PI*2,r1=i%6?66:60;return `<path d="M${200+Math.sin(a)*r1} ${148-Math.cos(a)*r1}L${200+Math.sin(a)*70} ${148-Math.cos(a)*70}" stroke="${C.ink}" stroke-width="2" opacity=".35"/>`}).join('')}
  <text x="200" y="138" text-anchor="middle" font-family="Mozilla Text,Arial" font-size="40" fill="${C.ink}" letter-spacing="-2">24h</text>
  ${at(pip({mood:'cheer',pose:'cheer'}),250,150,130)}
  <path d="M86 70l8 4M80 98l10 0M318 58l-6 8M336 84l-10 2" stroke="${C.sig}" stroke-width="4" stroke-linecap="round"/>`},
 safe:{t:'Safe at work',d:'Liquid works through your employer, so the money comes home with your salary.',bg:C.dawn,draw:()=>`
  <rect x="150" y="44" width="150" height="214" rx="8" fill="#fff" ${SW}/>
  ${[0,1,2,3,4].map(r=>[0,1,2].map(c=>`<rect x="${170+c*40}" y="${64+r*32}" width="26" height="18" rx="4" fill="${(r+c)%3?C.dawn:C.day}"/>`).join('')).join('')}
  <rect x="204" y="222" width="42" height="36" rx="4" fill="${C.blue}"/>
  <path d="M60 258h290" ${SW}/>
  <path d="M312 120l34 14v26c0 22-14 36-34 44-20-8-34-22-34-44v-26z" fill="${C.blue}" ${SW}/><path d="M298 156l10 10 20-20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  ${at(pip({pose:'wave',mood:'happy'}),56,150,104)}`},
 phone:{t:'Right on your phone',d:'Request, track and repay in the app. Pip points to what matters next.',bg:C.mist,draw:()=>`
  <rect x="150" y="26" width="128" height="250" rx="22" fill="${C.ink}"/><rect x="158" y="34" width="112" height="234" rx="16" fill="#fff"/>
  <rect x="190" y="40" width="48" height="10" rx="5" fill="${C.ink}"/>
  <text x="170" y="82" font-family="Plex Mono,monospace" font-size="9" fill="${C.ink}" opacity=".6">Available</text>
  <text x="170" y="110" font-family="Mozilla Text,Arial" font-size="24" fill="${C.ink}" letter-spacing="-1">$2,500</text>
  <rect x="170" y="124" width="88" height="86" rx="10" fill="${C.dawn}"/><path d="M170 176c20-10 40 6 56-2s24-4 32 0v24a10 10 0 0 1-10 10h-68a10 10 0 0 1-10-10z" fill="${C.blue}"/>
  <rect x="170" y="222" width="88" height="30" rx="15" fill="${C.blue}"/><text x="214" y="241" text-anchor="middle" font-family="Mozilla Text,Arial" font-size="12" fill="#fff">Request</text>
  <g transform="translate(-206 -36)"><rect x="232" y="70" width="140" height="48" rx="12" fill="#fff" stroke="#071019" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="254" cy="94" r="10" fill="${C.blue}"/><path d="M249 94l4 4 7-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><text x="272" y="90" font-family="Mozilla Text,Arial" font-size="11" fill="${C.ink}">Funds sent</text><text x="272" y="105" font-family="Plex Mono,monospace" font-size="9" fill="${C.ink}" opacity=".6">$600 · today</text></g>
  ${at(pip({pose:'point',mood:'wink'}),36,128,124)}`}
};
function scene(k){const s=SCENES[k];return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${s.t}"><rect width="400" height="300" fill="${s.bg}"/>${s.draw()}</svg>`}

// ---------- spot illustrations · viewBox 0 0 120 120, blue fill + ink line
const S2='stroke="#071019" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';
const SPOTS={
 Wallet:`<rect x="18" y="36" width="80" height="58" rx="10" fill="${C.blue}"/><rect x="14" y="32" width="80" height="58" rx="10" ${S2}/><rect x="66" y="50" width="34" height="22" rx="8" fill="#fff" ${S2}/><circle cx="78" cy="61" r="4" fill="${C.ink}"/>`,
 Coins:`<ellipse cx="60" cy="86" rx="32" ry="10" fill="${C.blue}"/><path d="M28 50v34c0 6 14 10 32 10s32-4 32-10V50" fill="#fff" ${S2}/><ellipse cx="60" cy="50" rx="32" ry="10" fill="${C.dawn}" ${S2}/><path d="M28 62c0 6 14 10 32 10s32-4 32-10M28 74c0 6 14 10 32 10s32-4 32-10" ${S2}/>`,
 Calendar:`<rect x="22" y="30" width="80" height="72" rx="10" fill="${C.blue}"/><rect x="18" y="26" width="80" height="72" rx="10" fill="#fff" ${S2}/><path d="M18 44h80M38 18v16M78 18v16" ${S2}/><circle cx="72" cy="72" r="10" fill="${C.sig}"/>`,
 Clock:`<circle cx="64" cy="64" r="38" fill="${C.blue}"/><circle cx="60" cy="60" r="38" fill="#fff" ${S2}/><path d="M60 38v22l14 9" ${S2}/><path d="M60 22a38 38 0 0 1 38 38" stroke="${C.sig}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
 Shield:`<path d="M64 20l34 13v24c0 22-14 36-34 44-20-8-34-22-34-44V33z" fill="${C.blue}"/><path d="M60 16l34 13v24c0 22-14 36-34 44-20-8-34-22-34-44V29z" fill="#fff" ${S2}/><path d="M46 56l10 10 18-18" ${S2}/>`,
 Phone:`<rect x="38" y="18" width="48" height="88" rx="10" fill="${C.blue}"/><rect x="34" y="14" width="48" height="88" rx="10" fill="#fff" ${S2}/><path d="M50 90h16" ${S2}/><path d="M42 60c8-5 16 3 24-1s10-2 12 0v18H42z" fill="${C.dawn}"/>`,
 Office:`<rect x="34" y="26" width="56" height="78" rx="4" fill="${C.blue}"/><rect x="30" y="22" width="56" height="78" rx="4" fill="#fff" ${S2}/><path d="M42 36h8m12 0h8M42 50h8m12 0h8M42 64h8m12 0h8M52 100V82h12v18M18 100h80" ${S2}/>`,
 Umbrella:`<path d="M60 58v34a8 8 0 0 1-16 0" ${S2}/><path d="M18 60a42 34 0 0 1 84 0c-6-5-14-5-17 0-5-6-15-6-17 0-4-6-15-6-17 0-4-6-14-6-17 0-3-5-11-5-16 0z" fill="${C.blue}" ${S2}/><path d="M34 22l-3 8M88 18l-3 8M100 34l-3 8" stroke="${C.dusk}" stroke-width="2.5" stroke-linecap="round"/>`,
 Level:`<path d="M24 22v60a14 14 0 0 0 14 14h44a14 14 0 0 0 14-14V22" fill="#fff" ${S2}/><path d="M27 62c12-6 20 3 32 0s22-6 34 0v20a12 12 0 0 1-12 12H39a12 12 0 0 1-12-12z" fill="${C.blue}"/><path d="M16 46h88" stroke="${C.sig}" stroke-width="2.5" stroke-dasharray="2 6" stroke-linecap="round"/>`,
 Growth:`<rect x="24" y="66" width="16" height="30" rx="3" fill="${C.dawn}" ${S2}/><rect x="50" y="52" width="16" height="44" rx="3" fill="${C.day}" ${S2}/><rect x="76" y="34" width="16" height="62" rx="3" fill="${C.blue}" ${S2}/><path d="M20 52l26-18 18 8 30-22M82 20h12v12" ${S2}/><path d="M16 96h88" ${S2}/>`,
 Spark:`<path d="M64 22l8 26 26 8-26 8-8 26-8-26-26-8 26-8z" fill="${C.blue}"/><path d="M60 18l8 26 26 8-26 8-8 26-8-26-26-8 26-8z" fill="none" ${S2}/><circle cx="92" cy="90" r="6" fill="${C.sig}"/>`,
 Payroll:`<rect x="22" y="26" width="80" height="70" rx="8" fill="${C.blue}"/><rect x="18" y="22" width="80" height="70" rx="8" fill="#fff" ${S2}/><path d="M30 40h40M30 54h56M30 68h30" ${S2}/><circle cx="80" cy="74" r="10" fill="${C.sig}"/><path d="M76 74l3 3 5-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`
};
// shapes with a line but no fill of their own stay hollow
const spot=k=>`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${k}">${SPOTS[k].replace(/<(path|rect|circle|ellipse)\b(?![^>]*\bfill=)/g,'<$1 fill="none"')}</svg>`;

// ---------- backgrounds · drawn at any size
const QD='{{QD}}';
function qRing(x,y,s,fill,op=1){return `<g transform="translate(${x} ${y}) scale(${s}) translate(-201.3 0)" fill="${fill}" opacity="${op}"><path d="${QD}"/></g>`}
const BGS={
 'liquid-light':{t:'Liquid light',d:'Night, lit from inside',draw:(w,h,id)=>`<defs><filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.min(w,h)*.09}"/></filter></defs><rect width="${w}" height="${h}" fill="${C.night}"/><g filter="url(#${id})"><ellipse cx="${w*.72}" cy="${h*.62}" rx="${w*.34}" ry="${h*.3}" fill="${C.blue}"/><ellipse cx="${w*.86}" cy="${h*.38}" rx="${w*.16}" ry="${h*.2}" fill="${C.day}" opacity=".85"/><ellipse cx="${w*.22}" cy="${h*1.02}" rx="${w*.3}" ry="${h*.2}" fill="${C.dusk}" opacity=".8"/></g>`},
 daylight:{t:'Daylight',d:'Morning into day',draw:(w,h)=>`<defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${C.dawn}"/><stop offset="1" stop-color="${C.day}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#dg)"/>`},
 dusk:{t:'Dusk',d:'Day into night',draw:(w,h)=>`<defs><linearGradient id="du" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${C.day}"/><stop offset=".5" stop-color="${C.dusk}"/><stop offset="1" stop-color="${C.deep}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#du)"/>`},
 'big-q':{t:'Big Q',d:'The mark, cropped',draw:(w,h)=>{const s=h*1.25/186.69;return `<rect width="${w}" height="${h}" fill="${C.blue}"/>${qRing(w-183.36*s*.62,-h*.12,s,'#fff')}`}},
 'dot-q':{t:'Dot matrix',d:'The Q in points of light',draw:(w,h)=>{const g=Math.max(w,h)/64,cx=w*.6,cy=h*.5,R=Math.min(w,h)*.36;let d='';for(let y=g/2;y<h;y+=g)for(let x=g/2;x<w;x+=g){const r=Math.hypot(x-cx,y-cy)/R;let v=Math.max(0,1-Math.abs(r-.86)/.16);const tx=(x-cx)/R,ty=(y-cy)/R;if(tx>.3&&tx<1.15&&ty>.4&&ty<1.25)v=Math.max(v,1-Math.abs((tx-.3)-(ty-.4)*.95)/.12);const rad=g*(.08+.36*Math.max(0,Math.min(1,v)));d+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(2)}"/>`}return `<rect width="${w}" height="${h}" fill="${C.night}"/><g fill="${C.day}">${d}</g>`}},
 sweep:{t:'Sweep lines',d:'The level, repeated',draw:(w,h)=>{let p='';for(let i=0;i<22;i++){const y=h*(.1+i*.045);p+=`<path d="M${-w*.05} ${y+h*.06}C${w*.3} ${y-h*.1} ${w*.6} ${y+h*.12} ${w*1.05} ${y-h*.04}" fill="none" stroke="#fff" stroke-opacity="${.08+i*.02}" stroke-width="${Math.max(1.5,h*.004)}"/>`}return `<rect width="${w}" height="${h}" fill="${C.blue}"/>${p}`}},
 rain:{t:'Rain to level',d:'Drops gather under the line',draw:(w,h)=>{let p='';const n=Math.round(w/18);for(let i=0;i<n;i++){const x=(i*97.31)%w,y=(i*61.7)%(h*.6),l=h*.04+(i%5)*h*.008;p+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}v${l.toFixed(1)}" stroke="${C.blue}" stroke-opacity="${.2+(i%4)*.15}" stroke-width="${Math.max(2,w*.0025)}" stroke-linecap="round"/>`}return `<rect width="${w}" height="${h}" fill="${C.dawn}"/>${p}<path d="M0 ${h*.74}C${w*.25} ${h*.68} ${w*.5} ${h*.8} ${w} ${h*.71}V${h}H0z" fill="${C.blue}"/>`}},
 level:{t:'Level',d:'White above, blue below',draw:(w,h)=>`<rect width="${w}" height="${h}" fill="#fff"/><path d="M0 ${h*.58}C${w*.3} ${h*.44} ${w*.62} ${h*.66} ${w} ${h*.52}V${h}H0z" fill="${C.blue}"/><path d="M0 ${h*.42}H${w}" stroke="${C.sig}" stroke-width="${Math.max(2,h*.003)}" stroke-dasharray="${h*.004} ${h*.02}" stroke-linecap="round"/>`},
 drops:{t:'Drops',d:'A pattern of Pips',draw:(w,h)=>{const g=Math.max(w,h)/9;let p='';let k=0;for(let y=g*.4;y<h+g;y+=g*.9)for(let x=((y/g|0)%2?g*.5:0)+g*.1;x<w+g;x+=g){k++;const face=k%7===3;p+=face?at(pip({mood:['happy','wink','calm'][k%3]}),x-g*.3,y-g*.34,g*.6):`<path transform="translate(${x-g*.2} ${y-g*.3}) scale(${g*.4/240})" d="${PIP_BODY}" fill="${C.blue}" opacity="${k%3?.18:.32}"/>`}return `<rect width="${w}" height="${h}" fill="${C.mist}"/>${p}`}}
};
let bgId=0;
function bg(k,w,h){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${BGS[k].draw(w,h,'b'+(bgId++))}</svg>`}
