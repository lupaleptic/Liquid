// ---- animation stages: thread frames played as one-shot loops
const FRD=6000;
document.querySelectorAll('.st[data-frame]').forEach(st=>{const i=+st.dataset.frame;st.style.background=({navy:'#030b18',paper:'#fff',blue:'#004fff'})[THREAD[i].bg];
  st.innerHTML=threadSlide(THREAD[i],i,THREAD.length).replace('class="ts ','class="ts loop ')+`<p class="cap" style="display:none">${THREAD[i].sec}</p>`;
  const h=st.querySelector('.th');let k=0;h.innerHTML=h.innerHTML.split(/(<br>|<em>|<\/em>)/).map(part=>/^</.test(part)?part:part.split(/(\s+)/).map(w=>/^\s+$/.test(w)||!w?w:`<span class="w"><span style="--k:${k++}">${w}</span></span>`).join('')).join('')});
$('ptrack').innerHTML=THREAD.map((s,i)=>threadSlide(s,i,THREAD.length).replace('class="ts ','class="ts on done ')).join('');
// restart the one-shot frames every 6 s while they are on screen
const restart=st=>st.getAnimations({subtree:true}).forEach(a=>{a.currentTime=0;a.play()});
const vis=new Set();
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){vis.add(e.target);restart(e.target)}else vis.delete(e.target)}));
document.querySelectorAll('.st[data-frame]').forEach(s=>io.observe(s));
setInterval(()=>{if(!document.body.classList.contains('solo'))vis.forEach(restart)},FRD);

// ---- spec table + storyboard
$('animspec').innerHTML='<tr>'+['Piece','Length','Easing','Use'].map(h=>`<th class="mo" style="text-align:left;font-weight:300;opacity:.6;padding:0 0 calc(var(--u)*12)">${h}</th>`).join('')+'</tr>'+[
['The thread','15 s','Pour, linear','Deck openers, launch films, the site'],
['Logo reveal','6 s','Pour','Film openers and closers'],
['Opening','6 s','Pour','First frame of a deck or film'],
['Contained flow','6 s','Pour, settle','The brand idea, explainers'],
['Process','6 s','Pour','How it works, onboarding'],
['24 hours','6 s','Pour','Time promises, stats'],
['Repayment','6 s','Pour','Payroll and repayment stories'],
['Limits','6 s','Pour','Employer controls, sales decks'],
['Sign-off','6 s','Pour','Closers, end cards']
].map(r=>`<tr style="border-top:1px solid #0710191a">${r.map((c,i)=>`<td style="padding:calc(var(--u)*14) calc(var(--u)*10) calc(var(--u)*14) 0;${i==0?'font-weight:500':''}${i==1||i==2?';font-family:var(--mono);font-weight:300':''}">${c}</td>`).join('')}</tr>`).join('');
$('story').innerHTML=[['0.0 s','The line enters','st0'],['1.6 s','The drawing follows','st1'],['2.2 s','Words rise, labels fade up','st2'],['3.4 s','Hold','st3']].map(([tm,l,c])=>`<div><div class="sb ${c}" style="aspect-ratio:16/9;position:relative;overflow:hidden">${threadSlide(THREAD[0],0,10).replace('class="ts ','class="ts on done ')}</div><p class="mo mu" style="margin-top:calc(var(--u)*8)">${tm} · ${l}</p></div>`).join('');

// ---- infographics
const ico=(i,v=32)=>`<svg viewBox="0 0 ${v} ${v}" style="width:calc(var(--u)*56);height:calc(var(--u)*56);fill:none;stroke:currentColor;stroke-width:${1.5*v/24};stroke-linecap:round;stroke-linejoin:round"><use href="#i-${i}"/></svg>`;
$('hiw').innerHTML=[
['phone','Download and enter a company code','No separate account setup, nothing to figure out.','Minutes'],
['shield','Verified instantly, no paperwork','Identity, tenure, salary band and limit come from your HR platform.','Seconds'],
['limit','Request within the approved limit','Liquid underwrites and approves it instantly.','Instantly'],
['payroll','Funded in 24 hours, repaid through payroll','No invoices to issue, no repayments to chase.','Under 24 h']
].map(([i,t,d,time],n)=>`<div class="ig-step"><div class="ig-num" style="background:var(--blue)">${n+1}</div>${ico(i)}<p class="d4">${t}</p><p class="sm" style="opacity:.75">${d}</p><p class="mo" style="border:1px solid #fff;justify-self:start;padding:calc(var(--u)*6) calc(var(--u)*12)">${time}</p></div>`).join('');

const F='<i class="dot" style="background:var(--blue)"></i>',O='<i class="dot" style="border:2px solid var(--blue)"></i>';
$('matrix').innerHTML='<tr><th></th>'+['Your company','Liquid','Employee'].map(h=>`<th class="mo" style="font-weight:300;opacity:.6;padding:0 calc(var(--u)*10) calc(var(--u)*16);text-align:center">${h}</th>`).join('')+'</tr>'+[
['Approve a company limit',F,'',''],['Share the company code',F,'',''],['Download the app and request','','',F],
['Verify identity, tenure and salary','',F,''],['Underwrite and approve',O,F,''],['Disburse funds','',F,''],
['Deduct repayment through payroll','',F,''],['Reconcile into payroll','',F,'']
].map(r=>`<tr style="border-top:1px solid #0710191a">${r.map((c,i)=>`<td style="padding:calc(var(--u)*17) calc(var(--u)*10);${i?'text-align:center':''}">${c}</td>`).join('')}</tr>`).join('');

const tl=[['Day 0','Request','Approved instantly',1200,'var(--blue)'],['Day 1','Funded','Within 24 hours',1200,'var(--signal)']];
for(let k=1;k<=6;k++)tl.push([`Payday ${k}`,'−$200','Deducted automatically',1200-200*k,'var(--s2)']);
tl.push(['Done','$0','Nothing to chase',0,'var(--ink)']);
$('tl').innerHTML=tl.map(([d,t,s,b,c])=>`<div style="display:grid;gap:calc(var(--u)*10);height:100%;grid-template-rows:auto auto 1fr auto"><p class="mo">${d}</p><p class="d4" style="font-size:calc(var(--u)*30)">${t}</p><div style="display:flex;align-items:end"><div style="width:100%;height:${Math.max(b/1200*100,1.2)}%;background:${c};border-radius:calc(var(--u)*8) calc(var(--u)*8) 0 0"></div></div><p class="mo mu">$${b.toLocaleString('en-US')} · ${s}</p></div>`).join('');

$('vizorder').innerHTML=[['Liquid Blue','#004FFF'],['Dusk','#2165CD'],['Day','#77AFF2'],['Deep','#102B55'],['Dawn','#E7F1FF'],['Signal · highlight only','#FF5A36']].map(([n,h])=>`<div style="display:flex;gap:calc(var(--u)*14);align-items:center"><i style="width:calc(var(--u)*56);height:calc(var(--u)*24);border-radius:calc(var(--u)*4);background:${h};box-shadow:inset 0 0 0 1px #07101914"></i><span class="sm">${n}</span><span class="mo mu" style="margin-left:auto">${h}</span></div>`).join('');
$('bars').innerHTML=[['Jan',38],['Feb',46],['Mar',52],['Apr',49],['May',64],['Jun',81]].map(([m,v],i,a)=>`<div style="flex:1;display:grid;gap:calc(var(--u)*6);height:100%;grid-template-rows:auto 1fr auto"><span class="mo" style="text-align:center">${v}</span><div style="display:flex;align-items:end"><div style="width:100%;height:${v/81*100}%;background:${i==a.length-1?'var(--signal)':'var(--blue)'};border-radius:calc(var(--u)*4) calc(var(--u)*4) 0 0"></div></div><span class="mo mu" style="text-align:center">${m}</span></div>`).join('');

// ---- presentation slides
const SW=(s)=>`<svg class="wmk" viewBox="0 0 846 186.69" style="--s:${s}" aria-hidden="true"><use href="#wmg"/></svg>`;
const SQ=(st)=>`<svg class="lg" viewBox="201.3 0 183.36 186.69" style="${st}" aria-hidden="true"><use href="#qg"/></svg>`;
$('slides').innerHTML=[
['slide-cover','Cover','background:var(--blue);color:#fff',`${SQ('position:absolute;height:120%;right:-26%;top:-42%')}<div class="p">${SW(170)}<p class="tw" style="--s:96;margin-top:auto">Liquid Assist</p><p class="tm" style="--s:22;margin-top:calc(var(--t)*16)">Partner briefing · Month 2027</p></div>`],
['slide-section','Section divider','background:linear-gradient(180deg,#2165cd,#030b18);color:#fff',`<div class="p"><p class="tm" style="--s:22">Section</p><p class="tw" style="--s:110;margin-top:auto">How it works</p></div>`],
['slide-statement','Statement','background:#fff;color:var(--ink)',`<div class="p" style="justify-content:center"><p class="tw" style="--s:76">Your finance team doesn't review individual requests unless you want it to.</p><svg viewBox="0 0 600 40" style="width:60%;margin-top:calc(var(--t)*30)"><path d="M0 34C150 4 450 4 600 34" fill="none" stroke="#004fff" stroke-width="3"/></svg></div>`],
['slide-stat','Big number','background:var(--blue);color:#fff',`<div class="p"><p class="tm" style="--s:22">Funding time</p><p style="font:300 calc(var(--t)*300)/1 var(--mono);letter-spacing:-.05em;margin-top:auto">24h</p><p class="tb" style="--s:28">Approved funds reach the employee within 24 hours.</p></div>`],
['slide-content','Two columns','background:#fff;color:var(--ink)',`<div class="p" style="display:grid;grid-template-columns:1fr 1.2fr;gap:calc(var(--t)*50)"><p class="tw" style="--s:64">Why it works</p><div style="display:grid;gap:calc(var(--t)*26);align-content:start">${['Fair, transparent credit for employees','No credit risk for the company','Repayments reconciled into payroll'].map(t=>`<div style="display:flex;gap:calc(var(--t)*16);align-items:start"><svg viewBox="0 0 24 24" style="width:calc(var(--t)*40);flex:none;fill:none;stroke:#004fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><use href="#i-check"/></svg><p class="tb" style="--s:30">${t}</p></div>`).join('')}</div></div>`],
['slide-close','Closing','background:var(--ink);color:#fff',`<div class="p" style="align-items:center;justify-content:center;gap:calc(var(--t)*40)">${SQ('height:calc(var(--t)*140)')}<p class="tm" style="--s:26">hello@useliquid.com</p></div>`]
].map(([id,l,bg,body])=>`<div><div class="tpl" data-export="${id}" style="aspect-ratio:16/9;${bg}">${body}</div><p class="tlab">${l}</p></div>`).join('');

$('storysteps').innerHTML=['Enter your company code','Verified in seconds','Request within your limit','Funded in 24 hours'].map((t,i)=>`<div style="display:flex;gap:calc(var(--t)*30);align-items:baseline;color:${i>1?'#fff':'var(--ink)'}"><span class="tm" style="--s:40">${i+1}</span><span class="tw" style="--s:78">${t}</span></div>`).join('');
$('bannerflow').innerHTML=flow(8,1000,250,'e',13);
$('herorain').innerHTML=rain(50,1000,625,22,.5).replaceAll('#fff','#2165cd');
$('opflow').innerHTML=flow(8,1000,260,'f',17);
$('nlstats').innerHTML=[['24h','to funding'],['0','invoices to issue'],['1','limit to approve']].map(([n,l])=>`<div style="background:var(--mist);border-radius:calc(var(--t)*14);padding:calc(var(--t)*20)"><p style="font:300 calc(var(--t)*54)/1 var(--mono);color:var(--blue)">${n}</p><p class="tb" style="--s:22;opacity:.7">${l}</p></div>`).join('');
$('opcols').innerHTML=[['For employees','Fair, transparent credit when they need it.'],['For the company','A benefit without credit risk or a new process.'],['For finance','Requests, approvals and repayments run themselves.']].map(([h,t])=>`<div><p class="tm" style="--s:20;color:var(--blue)">${h}</p><p class="tb" style="--s:26;margin-top:calc(var(--t)*10)">${t}</p></div>`).join('');

// ---- product templates
const scr=(inner)=>`<div style="width:78%;margin:0 auto;aspect-ratio:9/19;border-radius:calc(var(--t)*80);background:#0b0f14;padding:calc(var(--t)*16)"><div style="height:100%;border-radius:calc(var(--t)*66);background:#fff;color:var(--ink);padding:calc(var(--t)*80) calc(var(--t)*44) calc(var(--t)*44);display:flex;flex-direction:column;gap:calc(var(--t)*26);overflow:hidden">${inner}</div></div>`;
$('stores').innerHTML=[
['store-1','Request in a minute','background:#fff;color:var(--ink)',scr(`<p class="tm" style="--s:26;opacity:.6">Company code</p><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:calc(var(--t)*10)">${'LQ2480'.split('').map(c=>`<span style="border:1px solid #dce1e5;border-radius:calc(var(--t)*14);aspect-ratio:3/4;display:grid;place-items:center;font:400 calc(var(--t)*44) var(--mono)">${c}</span>`).join('')}</div><p style="margin-top:auto;background:#004fff;color:#fff;border-radius:99px;padding:calc(var(--t)*26);text-align:center;font:400 calc(var(--t)*30) var(--sans)">Continue</p>`)],
['store-2','Always within your limit','background:var(--blue);color:#fff',scr(`<p class="tm" style="--s:26;opacity:.6">Approved limit</p><p style="font:300 calc(var(--t)*60) var(--mono)">$2,500</p><div style="flex:1;border-radius:calc(var(--t)*30);background:var(--mist);position:relative;overflow:hidden"><div style="position:absolute;inset:auto 0 0;height:48%;background:#004fff"></div><p style="position:absolute;left:calc(var(--t)*30);bottom:calc(var(--t)*30);color:#fff;font:300 calc(var(--t)*76) var(--mono)">$1,200</p></div>`)],
['store-3','Repaid through payroll','background:var(--s5);color:#fff',scr(`<p class="tm" style="--s:26;opacity:.6">Repayments</p>${[1,2,3,4,5,6].map(k=>`<div style="display:flex;justify-content:space-between;border-top:1px solid #dce1e5;padding-top:calc(var(--t)*16)"><span class="tb" style="--s:28">Payday ${k}</span><span class="tm" style="--s:28">$200</span></div>`).join('')}`)]
].map(([id,h,bg,body])=>`<div><div class="tpl" data-export="${id}" style="width:calc(var(--u)*270);aspect-ratio:1290/2796;${bg}"><p class="tw" style="--s:110;padding:calc(var(--t)*90) calc(var(--t)*70) calc(var(--t)*70)">${h}</p>${body}</div><p class="tlab" style="color:#fff">${h}</p></div>`).join('');
const AI='<svg viewBox="0 0 1024 1024" style="width:calc(var(--u)*56);flex:none" aria-hidden="true"><rect width="1024" height="1024" rx="230" fill="#004fff"/><svg x="261" y="266" width="502" height="512" viewBox="201.3 0 183.36 186.69"><use href="#qg" fill="#fff"/></svg></svg>';
$('pushes').innerHTML='<p class="mo" style="opacity:.75">Notifications · say what happened, then the number</p>'+[
['Request approved','$1,200, within your limit.'],['Funds on the way','Arriving within 24 hours.'],['Funds received','$1,200 is in your account.'],['Repayment on payday','$200 will be deducted on Friday.'],['All repaid','Nothing left to pay. Your limit is available again.']
].map(([t,b])=>`<div style="background:#ffffffee;color:var(--ink);border-radius:calc(var(--u)*22);padding:calc(var(--u)*18) calc(var(--u)*20);display:flex;gap:calc(var(--u)*16);align-items:center">${AI}<div><p class="sm" style="font-weight:500">${t}</p><p class="sm mu">${b}</p></div><span class="mo mu" style="margin-left:auto;align-self:start">now</span></div>`).join('');
