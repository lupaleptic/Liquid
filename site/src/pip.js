// Pip, the Liquid character: a drop of money that knows its limit.
// pip(opts) returns an SVG string. viewBox 0 0 240 260; the body sits on y=236.
// opts: mood (happy|wink|wow|think|sleep|cheer|calm|love), pose (stand|wave|cheer|hold|point|sit),
//       turn (0 front, 1 three-quarter, 2 side, 3 back), skin (blue|white|ink|signal), prop (svg string drawn in hand)
const PIP_SKINS={
  blue:{b:'#004FFF',d:'#0038C2',l:'#5C8DFF',f:'#071019',e:'#fff',c:'#FF5A36'},
  white:{b:'#FFFFFF',d:'#C9D9F2',l:'#FFFFFF',f:'#004FFF',e:'#fff',c:'#FF5A36'},
  ink:{b:'#163A73',d:'#0E2A57',l:'#3D6BC0',f:'#FFFFFF',e:'#163A73',c:'#FF5A36'},
  sky:{b:'#77AFF2',d:'#4F8FDB',l:'#B9D6F8',f:'#071019',e:'#fff',c:'#FF5A36'},
  signal:{b:'#FF5A36',d:'#D9401F',l:'#FF8F75',f:'#071019',e:'#fff',c:'#004FFF'}
};
// the drop: round belly, tip leaning right like the tail of the Q
const PIP_BODY='M126 18C121 44 196 92 196 156C196 202 162 236 120 236C78 236 44 202 44 156C44 100 104 64 126 18Z';
function pip(o={}){
  const s=PIP_SKINS[o.skin||'blue'],mood=o.mood||'happy',pose=o.pose||'stand',turn=o.turn||0,uid='p'+Math.random().toString(36).slice(2,8);
  const fx=[0,16,22,0][turn];           // how far the face slides right as Pip turns
  const sq=[1,.86,.6,1][turn];          // eye spacing squeeze
  const ex=d=>120+fx+d*22*sq, ey=150;
  const ink=s.f;
  let arms='',feet='',face='',extra='';
  // feet
  const fy=238;
  feet=turn===2?`<ellipse cx="${132}" cy="${fy}" rx="20" ry="9" fill="${s.d}"/><ellipse cx="${104}" cy="${fy-1}" rx="17" ry="8" fill="${s.d}" opacity=".7"/>`
    :pose==='sit'?`<ellipse cx="92" cy="${fy-4}" rx="18" ry="11" fill="${s.d}" transform="rotate(-18 92 ${fy-4})"/><ellipse cx="148" cy="${fy-4}" rx="18" ry="11" fill="${s.d}" transform="rotate(18 148 ${fy-4})"/>`
    :`<ellipse cx="${98+fx*.3}" cy="${fy}" rx="19" ry="9" fill="${s.d}"/><ellipse cx="${142+fx*.3}" cy="${fy}" rx="19" ry="9" fill="${s.d}"/>`;
  // arms: soft rounded strokes in the darker tone
  const A=(d)=>`<path d="${d}" fill="none" stroke="${s.d}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hand=(x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="${s.d}"/>`;
  const L={stand:A('M50 172C36 182 32 196 38 206'),wave:A('M50 168C34 172 30 186 36 196'),cheer:A('M52 150C36 136 28 112 34 92')+hand(34,90),hold:A('M58 168C58 190 76 198 96 194'),point:A('M50 170C38 180 34 194 40 204'),sit:A('M60 176C58 196 70 206 86 204')};
  const R={stand:A('M190 172C204 182 208 196 202 206'),wave:A('M192 150C208 134 214 112 206 92')+hand(206,90),cheer:A('M188 150C204 136 212 112 206 92')+hand(206,90),hold:A('M182 168C182 190 164 198 144 194'),point:A('M192 158C204 152 214 146 222 136')+hand(222,136),sit:A('M180 176C182 196 170 206 154 204')};
  if(turn===3){arms=A('M50 172C36 182 32 196 38 206')+A('M190 172C204 182 208 196 202 206')}
  else if(turn===2){arms=A('M150 176C168 186 172 198 166 208')}
  else arms=`<g class="pa-l">${L[pose]||L.stand}</g><g class="pa-r">${R[pose]||R.stand}</g>`;
  // eyes
  const eye=(x,big)=>{const rx=big?12:10,ry=big?16:14;return `<g class="pe" style="transform-origin:${x}px ${ey}px"><ellipse cx="${x}" cy="${ey}" rx="${rx*(turn===2?.8:1)}" ry="${ry}" fill="${ink}"/><circle cx="${x-3.5}" cy="${ey-6}" r="${big?4.5:3.6}" fill="${s.e}"/></g>`};
  const shut=(x,up)=>`<path d="M${x-10} ${ey+(up?3:-1)}Q${x} ${ey+(up?-9:9)} ${x+10} ${ey+(up?3:-1)}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`;
  const mx=120+fx, my=180;
  const smile=`<path d="M${mx-11} ${my-2}Q${mx} ${my+10} ${mx+11} ${my-2}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`;
  const open=`<path d="M${mx-13} ${my-4}Q${mx} ${my-6} ${mx+13} ${my-4}Q${mx+11} ${my+14} ${mx} ${my+14}Q${mx-11} ${my+14} ${mx-13} ${my-4}Z" fill="${ink}"/><path d="M${mx-7} ${my+9}Q${mx} ${my+4} ${mx+7} ${my+9}Q${mx} ${my+14} ${mx-7} ${my+9}Z" fill="${s.c}"/>`;
  const cheeks=turn===2?`<ellipse cx="${ex(1)-2}" cy="${ey+20}" rx="9" ry="5.5" fill="${s.c}" opacity=".45"/>`:`<ellipse cx="${ex(-1)-12}" cy="${ey+20}" rx="10" ry="6" fill="${s.c}" opacity=".45"/><ellipse cx="${ex(1)+12}" cy="${ey+20}" rx="10" ry="6" fill="${s.c}" opacity=".45"/>`;
  if(turn===3) face='';
  else if(turn===2) face=eye(ex(1),false)+`<path d="M${mx+18} ${my-2}Q${mx+26} ${my+6} ${mx+33} ${my-3}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`+cheeks;
  else {
    const E={
      happy:eye(ex(-1))+eye(ex(1))+smile,
      calm:shut(ex(-1),true)+shut(ex(1),true)+smile,
      wink:eye(ex(-1))+shut(ex(1),true)+smile,
      wow:eye(ex(-1),true)+eye(ex(1),true)+`<ellipse cx="${mx}" cy="${my+3}" rx="7" ry="9" fill="${ink}"/>`,
      think:`<ellipse cx="${ex(-1)+3}" cy="${ey-2}" rx="10" ry="14" fill="${ink}"/><circle cx="${ex(-1)+6}" cy="${ey-9}" r="3.6" fill="${s.e}"/><ellipse cx="${ex(1)+3}" cy="${ey-2}" rx="10" ry="14" fill="${ink}"/><circle cx="${ex(1)+6}" cy="${ey-9}" r="3.6" fill="${s.e}"/><path d="M${mx-6} ${my+2}L${mx+10} ${my-1}" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`,
      sleep:shut(ex(-1),false)+shut(ex(1),false)+`<ellipse cx="${mx}" cy="${my+2}" rx="5" ry="4" fill="${ink}"/>`,
      cheer:shut(ex(-1),true)+shut(ex(1),true)+open,
      love:`<path d="M${ex(-1)} ${ey+10}c-14-9-14-22-6-22 3 0 5 2 6 5 1-3 3-5 6-5 8 0 8 13-6 22z" fill="${s.c}"/><path d="M${ex(1)} ${ey+10}c-14-9-14-22-6-22 3 0 5 2 6 5 1-3 3-5 6-5 8 0 8 13-6 22z" fill="${s.c}"/>`+smile
    };
    face=(E[mood]||E.happy)+(mood==='love'?'':cheeks);
  }
  // the shine: the sweep of the Q, drawn as a highlight on the belly
  const shine=turn===3?`<path d="M168 128C176 144 178 162 172 180" fill="none" stroke="${s.l}" stroke-width="9" stroke-linecap="round" opacity=".9"/>`
    :`<path d="M66 132C70 112 84 92 100 80" fill="none" stroke="${s.l}" stroke-width="9" stroke-linecap="round" opacity=".9"/><circle cx="62" cy="152" r="5" fill="${s.l}" opacity=".9"/>`;
  const front=(pose==='hold'||pose==='sit')&&turn<2;
  const bodyT=turn===2?' transform="translate(120 0) scale(.86 1) translate(-120 0)"':'';
  const outline=o.skin==='white'?` stroke="${s.d}" stroke-width="3"`:'';
  if(mood==='sleep'&&turn!==3) extra+=`<g fill="${ink}" font-family="Mozilla Text,Arial" font-weight="500"><text x="192" y="70" font-size="26">z</text><text x="212" y="44" font-size="18">z</text></g>`;
  if(mood==='think'&&turn!==3) extra+=`<circle cx="200" cy="74" r="6" fill="${s.d}" opacity=".5"/><circle cx="214" cy="52" r="9" fill="${s.d}" opacity=".5"/>`;
  return `<svg viewBox="0 0 240 260" xmlns="http://www.w3.org/2000/svg" class="${o.cls||''}" role="img" aria-label="${o.label||'Pip'}">`+
   `<ellipse cx="120" cy="246" rx="70" ry="8" fill="#071019" opacity=".08"/>`+
   `<g class="pip-feet">${feet}</g>${front?'':`<g class="pip-arms">${arms}</g>`}`+
   `<g class="pip-body"><path d="${PIP_BODY}" fill="${s.b}"${outline}${bodyT}/>${shine}<g class="pip-face">${face}</g></g>${o.prop||''}${front?`<g class="pip-arms">${arms}</g>`:''}${extra}</svg>`;
}

// place an SVG string inside a larger drawing
function at(svg,x,y,w,h){return svg.replace('<svg ',`<svg x="${x}" y="${y}" width="${w}" height="${h||w*260/240}" `)}
