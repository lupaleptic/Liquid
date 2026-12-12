// Liquid diagrams and backgrounds, drawn as SVG strings so they can be shown and downloaded.
const C={blue:'#004FFF',ink:'#071019',mist:'#F2F6FB',sig:'#FF5A36',dawn:'#E7F1FF',day:'#77AFF2',dusk:'#2165CD',deep:'#102B55',night:'#030B18',tint:'#EEF4FF',line:'#B9CFF5'};
const LS=`stroke="${C.blue}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;
const LN=`fill="none" stroke="${C.blue}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;
const LT=`fill="none" stroke="${C.line}" stroke-width="1" stroke-linecap="round"`;
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-family="Mozilla Text,Arial,sans-serif" font-size="${o.fs||10}" fill="${o.c||C.ink}" ${o.a?`text-anchor="${o.a}"`:''} opacity="${o.op||1}" letter-spacing="${o.ls||0}">${s}</text>`;
const M=(x,y,s,o={})=>T(x,y,s.toUpperCase(),{fs:7.5,c:C.blue,ls:'.12em',...o});
const dot=(x,y,r=2.5,c=C.blue)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const arrow=(x1,y,x2)=>`<path d="M${x1} ${y}H${x2}M${x2-6} ${y-4}l6 4-6 4" ${LN}/>`;

// ---------- diagrams · viewBox 0 0 400 260
const SCENES={
 limit:{t:'The limit',d:'The bowl of the Q, drawn as a container. The employer sets the line; requests fill beneath it.',draw:()=>`
  <path d="M130 44v126a36 36 0 0 0 36 36h68a36 36 0 0 0 36-36V44" ${LN}/>
  <path d="M131 132c26-12 46 8 70 0s44-12 68 0v38a35 35 0 0 1-35 35h-68a35 35 0 0 1-35-35z" fill="${C.tint}"/>
  <path d="M131 132c26-12 46 8 70 0s44-12 68 0" ${LN}/>
  <path d="M96 84h212" stroke="${C.sig}" stroke-width="1.2" stroke-dasharray="3 5"/>
  ${dot(130,84,3,C.sig)}${dot(270,84,3,C.sig)}
  <path d="M290 84h28M290 132h28" ${LT}/><path d="M314 84v48" ${LT}/>
  ${M(322,88,'Limit',{c:C.sig})}${M(322,136,'Level')}${T(322,112,'Headroom',{fs:9,op:.6})}
  ${M(30,78,'Set by',{c:C.sig})}${M(30,90,'employer',{c:C.sig})}`},
 flow:{t:'Request to funded',d:'Three parties, one path. The employee asks, the employer approves, Liquid funds.',draw:()=>`
  <rect x="34" y="70" width="70" height="120" rx="10" ${LN}/><rect x="46" y="96" width="46" height="26" rx="3" fill="${C.tint}"/><path d="M46 132h46M46 142h30" ${LT}/><rect x="46" y="160" width="46" height="14" rx="7" fill="${C.blue}"/>
  ${arrow(116,130,150)}
  <path d="M162 186V86h76v100M150 186h100" ${LN}/>${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${174+c*20}" y="${98+r*20}" width="12" height="10" fill="${C.tint}" stroke="${C.line}"/>`).join('')).join('')}<path d="M192 186v-20h16v20" ${LN}/>
  ${arrow(262,130,296)}
  <rect x="306" y="104" width="68" height="44" rx="6" fill="${C.blue}"/><path d="M314 116h20" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="362" cy="136" r="5" fill="#fff" opacity=".6"/>
  ${M(69,212,'Request',{a:'middle'})}${M(200,212,'Approve',{a:'middle'})}${M(340,212,'Funded',{a:'middle'})}
  ${T(69,58,'Employee',{fs:10,a:'middle',op:.6})}${T(200,58,'Employer',{fs:10,a:'middle',op:.6})}${T(340,58,'Liquid',{fs:10,a:'middle',op:.6})}`},
 day:{t:'Twenty-four hours',d:'The ring fills as a request moves. Start to funded inside a single day.',draw:()=>`
  <circle cx="190" cy="130" r="86" ${LT}/>
  <circle cx="190" cy="130" r="70" fill="none" stroke="${C.tint}" stroke-width="10"/>
  <circle cx="190" cy="130" r="70" fill="none" stroke="${C.blue}" stroke-width="10" stroke-dasharray="330 440" transform="rotate(-90 190 130)"/>
  ${Array.from({length:24},(_,i)=>{const a=i/24*Math.PI*2,r1=i%6?80:76;return `<path d="M${(190+Math.sin(a)*r1).toFixed(1)} ${(130-Math.cos(a)*r1).toFixed(1)}L${(190+Math.sin(a)*86).toFixed(1)} ${(130-Math.cos(a)*86).toFixed(1)}" stroke="${C.blue}" stroke-width="1" opacity=".5"/>`}).join('')}
  <text x="190" y="140" text-anchor="middle" font-family="Newsreader,Georgia,serif" font-size="36" fill="${C.ink}" letter-spacing="-1">18h</text>
  ${M(190,158,'Elapsed',{a:'middle'})}
  ${dot(190,44,3.5,C.ink)}<path d="M196 44h100" ${LT}/>${M(300,47,'Request',{c:C.ink})}
  ${dot(120,130,3.5)}<path d="M114 130H40" ${LT}/>${M(40,124,'Approved')}`},
 payroll:{t:'Repaid from payroll',d:'The balance steps down with each salary. No reminders, no missed payments.',draw:()=>`
  <path d="M40 210h330" ${LN}/>
  ${[150,125,100,75,50,25,0].map((h,i)=>`<rect x="${52+i*44}" y="${210-h}" width="28" height="${Math.max(h,.5)}" fill="${i?C.tint:C.blue}" stroke="${i?C.line:C.blue}"/>${M(66+i*44,226,i?'P'+i:'Day 0',{a:'middle',c:i?C.ink:C.blue,op:i?.55:1})}`).join('')}
  <path d="M66 60 L330 206" stroke="${C.blue}" stroke-width="1" stroke-dasharray="3 5"/>
  ${dot(66,60,3.5)}${T(80,48,'$1,200',{fs:12})}${T(80,62,'Advance',{fs:9,op:.55})}
  ${T(352,196,'$0',{fs:12,a:'end'})}`},
 report:{t:'One report',d:'Every request, approval and repayment rolls into a single monthly summary for finance.',draw:()=>`
  ${[0,1,2].map(i=>`<path d="M${50+i*10} ${70+i*10}l60-24 50 20v80l-60 24-50-20z" fill="#fff" stroke="${C.line}"/>`).join('')}
  <path d="M80 100l60-24 50 20v80l-60 24-50-20z" fill="#fff" ${LS}/><path d="M96 118l40-16M96 132l40-16M96 146l26-10" ${LT}/>
  ${arrow(206,130,246)}
  <rect x="260" y="70" width="100" height="120" fill="#fff" ${LS}/><path d="M260 92h100" ${LT}/>${M(270,85,'Monthly')}
  ${[34,52,26,60].map((h,i)=>`<rect x="${274+i*20}" y="${176-h}" width="12" height="${h}" fill="${i===3?C.blue:C.tint}" stroke="${i===3?C.blue:C.line}"/>`).join('')}
  ${M(130,232,'Requests',{a:'middle',c:C.ink,op:.55})}${M(310,212,'Summary',{a:'middle',c:C.ink,op:.55})}`},
 alloc:{t:'Where it fits',d:'An advance is a small, bounded part of a month, never the whole of it.',draw:()=>`
  ${M(40,84,'One month of salary',{c:C.ink,op:.55})}
  ${(()=>{let x=40;return [['Rent',120,0],['Essentials',90,0],['Advance',40,1],['Savings',70,0]].map(([n,w,on])=>{const r=`<rect x="${x}" y="96" width="${w}" height="56" fill="${on?C.blue:C.tint}" stroke="${on?C.blue:C.line}"/>${on?'':M(x+6,170,n,{c:C.ink,op:.55})}`;x+=w;return r}).join('')})()}
  <path d="M270 96V66h40" ${LT}/>${dot(270,96,3)}${M(316,62,'Advance')}${T(316,77,'Within the limit',{fs:10})}
  <path d="M40 204h320" ${LT}/>${[0,1,2,3,4].map(i=>`<path d="M${40+i*80} 200v8" ${LT}/>`).join('')}
  ${M(40,222,'Day 1',{c:C.ink,op:.45})}${M(360,222,'Payday',{c:C.ink,op:.45,a:'end'})}`}
};
function scene(k){const s=SCENES[k];return `<svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${s.t}"><rect width="400" height="260" fill="#FAFCFF"/>${s.draw()}</svg>`}

// ---------- backgrounds · drawn at any size
const QD='{{QD}}';
function qMark(x,y,s,fill,op=1){return `<g transform="translate(${x} ${y}) scale(${s}) translate(-201.3 0)" fill="${fill}" opacity="${op}"><path d="${QD}"/></g>`}
const BGS={
 'liquid-light':{t:'Liquid light',d:'Night, lit from inside',draw:(w,h,id)=>`<defs><filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.min(w,h)*.09}"/></filter></defs><rect width="${w}" height="${h}" fill="${C.night}"/><g filter="url(#${id})"><ellipse cx="${w*.72}" cy="${h*.62}" rx="${w*.34}" ry="${h*.3}" fill="${C.blue}"/><ellipse cx="${w*.86}" cy="${h*.38}" rx="${w*.16}" ry="${h*.2}" fill="${C.day}" opacity=".85"/><ellipse cx="${w*.22}" cy="${h*1.02}" rx="${w*.3}" ry="${h*.2}" fill="${C.dusk}" opacity=".8"/></g>`},
 'dot-grid':{t:'Dot grid',d:'The working surface',draw:(w,h)=>{const g=Math.max(w,h)/72;let d='';for(let y=g/2;y<h;y+=g)for(let x=g/2;x<w;x+=g)d+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(g*.1).toFixed(2)}"/>`;return `<rect width="${w}" height="${h}" fill="${C.night}"/><g fill="#3D6BE0" opacity=".85">${d}</g>`}},
 hairline:{t:'Hairline',d:'Paper with a quiet grid',draw:(w,h)=>{const g=Math.max(w,h)/12;let d='';for(let x=g;x<w;x+=g)d+=`<path d="M${x.toFixed(1)} 0V${h}"/>`;for(let y=g;y<h;y+=g)d+=`<path d="M0 ${y.toFixed(1)}H${w}"/>`;return `<rect width="${w}" height="${h}" fill="#FAFCFF"/><g stroke="${C.line}" stroke-width="${Math.max(1,w/1600)}" opacity=".7">${d}</g>`}},
 daylight:{t:'Daylight',d:'Morning into day',draw:(w,h)=>`<defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${C.dawn}"/><stop offset="1" stop-color="${C.day}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#dg)"/>`},
 dusk:{t:'Dusk',d:'Day into night',draw:(w,h)=>`<defs><linearGradient id="du" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${C.day}"/><stop offset=".5" stop-color="${C.dusk}"/><stop offset="1" stop-color="${C.deep}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#du)"/>`},
 'big-q':{t:'Big Q',d:'The mark, cropped',draw:(w,h)=>{const s=h*1.25/186.69;return `<rect width="${w}" height="${h}" fill="${C.blue}"/>${qMark(w-183.36*s*.62,-h*.12,s,'#fff')}`}},
 'dot-q':{t:'Dot matrix',d:'The Q in points of light',draw:(w,h)=>{const g=Math.max(w,h)/64,cx=w*.6,cy=h*.5,R=Math.min(w,h)*.36;let d='';for(let y=g/2;y<h;y+=g)for(let x=g/2;x<w;x+=g){const r=Math.hypot(x-cx,y-cy)/R;let v=Math.max(0,1-Math.abs(r-.86)/.16);const tx=(x-cx)/R,ty=(y-cy)/R;if(tx>.3&&tx<1.15&&ty>.4&&ty<1.25)v=Math.max(v,1-Math.abs((tx-.3)-(ty-.4)*.95)/.12);const rad=g*(.08+.36*Math.max(0,Math.min(1,v)));d+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(2)}"/>`}return `<rect width="${w}" height="${h}" fill="${C.night}"/><g fill="${C.day}">${d}</g>`}},
 sweep:{t:'Sweep lines',d:'The level, repeated',draw:(w,h)=>{let p='';for(let i=0;i<22;i++){const y=h*(.1+i*.045);p+=`<path d="M${-w*.05} ${y+h*.06}C${w*.3} ${y-h*.1} ${w*.6} ${y+h*.12} ${w*1.05} ${y-h*.04}" fill="none" stroke="#fff" stroke-opacity="${.08+i*.02}" stroke-width="${Math.max(1.5,h*.004)}"/>`}return `<rect width="${w}" height="${h}" fill="${C.blue}"/>${p}`}},
 level:{t:'Level',d:'White above, blue below',draw:(w,h)=>`<rect width="${w}" height="${h}" fill="#fff"/><path d="M0 ${h*.58}C${w*.3} ${h*.44} ${w*.62} ${h*.66} ${w} ${h*.52}V${h}H0z" fill="${C.blue}"/><path d="M0 ${h*.42}H${w}" stroke="${C.sig}" stroke-width="${Math.max(2,h*.003)}" stroke-dasharray="${h*.004} ${h*.02}" stroke-linecap="round"/>`}
};
let bgId=0;
function bg(k,w,h){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${BGS[k].draw(w,h,'b'+(bgId++))}</svg>`}
