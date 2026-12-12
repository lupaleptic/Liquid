// The Liquid thread: ten 16:9 frames joined by one blue line.
// Each frame is 1600 x 900. Its line enters on the left at the height the last one left on the right,
// so laid side by side the frames read as one continuous thread.
const TH_QD='{{QD}}';
const THREAD=[
 {bg:'navy',sec:'Liquid',h:'Access to money,<br><em>without giving up control.</em>',
  line:'M0 700C420 700 820 700 1230 690A260 260 0 1 1 1232 690C1330 700 1450 760 1600 800',
  art:`<path class="tf fillq" d="M987 520C1070 490 1150 550 1231 520S1390 490 1475 520A260 260 0 0 1 987 520Z"/><path class="ta" d="M987 520C1070 490 1150 550 1231 520S1390 490 1475 520" pathLength="1"/><g class="tf" style="--i:2"><text x="1500" y="525" class="tl">Level</text></g>`},
 {bg:'paper',sec:'The problem',h:'Payday is monthly.<br><em>Life isn’t.</em>',
  line:'M0 800L150 800L150 520C300 525 420 540 520 560L640 560L640 650C800 670 1000 710 1300 760L1600 800',
  art:`<circle class="tf sg" cx="640" cy="650" r="9"/><g class="tf"><text x="660" y="700" class="tl sg">Car repair</text><text x="170" y="500" class="tl">Payday</text><text x="1300" y="730" class="tl mu">Day 30</text></g><path class="ta thin" d="M150 840H1500M150 828v24M1500 828v24" pathLength="1"/>`},
 {bg:'paper',sec:'Today',h:'Most fixes cost<br><em>more than they solve.</em>',
  line:'M0 800C600 800 980 720 1180 480S1450 120 1600 120',
  art:`<g class="tf"><circle class="sg" cx="905" cy="700" r="9"/><text x="925" y="735" class="tl">Overdraft fees</text><circle class="sg" cx="1180" cy="480" r="9"/><text x="1200" y="515" class="tl">Payday loans</text><circle class="sg" cx="1428" cy="200" r="9"/><text x="1300" y="260" class="tl">Rollover</text></g>`},
 {bg:'blue',sec:'The idea',h:'Contained<br><em>flow.</em>',
  line:'M0 120H900V620A160 160 0 0 0 1060 780H1240A160 160 0 0 0 1400 620V250C1400 160 1450 120 1600 120',
  art:`<path class="tf fillw" d="M902 540C980 500 1060 580 1150 540S1320 500 1398 540V620A158 158 0 0 1 1240 778H1060A158 158 0 0 1 902 620Z"/><path class="ta" d="M902 540C980 500 1060 580 1150 540S1320 500 1398 540" pathLength="1"/><path class="ta dash" d="M860 400H1440" pathLength="1"/><g class="tf"><text x="1460" y="410" class="tl">Limit</text><text x="1460" y="550" class="tl">Level</text></g>`},
 {bg:'paper',sec:'How it works',h:'Request. Approve.<br><em>Funded.</em>',
  line:'M0 120H1600',
  art:`${[[960,'Employee','requests'],[1200,'Employer','approves'],[1440,'Liquid','funds']].map(([x,a,b],i)=>`<g class="tf" style="--i:${i}"><circle cx="${x}" cy="120" r="20" class="node"/><circle cx="${x}" cy="120" r="8" class="nodein"/><path d="M${x} 140V600" class="thin"/><rect x="${x-105}" y="600" width="210" height="150" class="card"/><text x="${x-85}" y="640" class="tl mu">0${i+1}</text><text x="${x-85}" y="700" class="tm">${a}</text><text x="${x-85}" y="732" class="tm">${b}</text></g>`).join('')}`},
 {bg:'navy',sec:'Speed',h:'Twenty-four<br><em>hours.</em>',
  line:'M0 120H1600',
  art:`<path d="M1150 120V140" class="thin"/><circle cx="1150" cy="400" r="260" class="tf ring0"/><circle cx="1150" cy="400" r="260" class="ta ringp" pathLength="1" transform="rotate(-90 1150 400)"/>${Array.from({length:24},(_,i)=>{const a=i/24*Math.PI*2,r1=i%6?228:214;return `<path class="tf tick" d="M${(1150+Math.sin(a)*r1).toFixed(1)} ${(400-Math.cos(a)*r1).toFixed(1)}L${(1150+Math.sin(a)*242).toFixed(1)} ${(400-Math.cos(a)*242).toFixed(1)}"/>`}).join('')}<text x="1150" y="440" text-anchor="middle" class="tbig" data-count="24" data-suf="h">24h</text>`},
 {bg:'paper',sec:'Repayment',h:'Repaid from<br><em>payroll.</em>',
  line:'M0 120H900V220H1000V320H1100V420H1200V520H1300V620H1400V720H1600',
  art:`<g class="tf"><text x="905" y="90" class="tl">$1,200</text><text x="1420" y="700" class="tl">$0</text>${[1,2,3,4,5,6].map(k=>`<text x="${850+k*100}" y="${120+k*100+40}" class="tl mu" text-anchor="middle">P${k}</text>`).join('')}</g>`},
 {bg:'blue',sec:'For employers',h:'You set<br><em>the limits.</em>',
  line:'M0 720C400 720 600 800 800 800S1200 800 1600 800',
  art:`${[['Maximum advance','25% of pay',.62],['Requests a month','2',.35],['Approval','Automatic',.88]].map(([a,b,v],i)=>{const y=330+i*110;return `<g class="tf" style="--i:${i}"><text x="900" y="${y-26}" class="tl">${a}</text><text x="1500" y="${y-26}" class="tl" text-anchor="end">${b}</text><path d="M900 ${y}H1500" class="track"/><path d="M900 ${y}H${900+600*v}" class="trackon slide" pathLength="1"/><circle cx="${900+600*v}" cy="${y}" r="13" class="knob"/></g>`}).join('')}`},
 {bg:'paper',sec:'For finance',h:'One report.<br><em>Every month.</em>',
  line:'M0 800H1000V250H1360V800H1600',
  art:`<g class="tf"><path class="thin" d="M1040 320H1250M1040 360H1300M1040 400H1200"/>${[90,150,70,190].map((h,i)=>`<rect x="${1050+i*70}" y="${740-h}" width="40" height="${h}" class="${i===3?'bar on':'bar'}"/>`).join('')}<text x="1040" y="290" class="tl mu">Monthly summary</text></g>`},
 {bg:'navy',sec:'Liquid',h:'You set the limits.<br><em>Liquid runs the rest.</em>',
  line:'M0 800C500 800 900 790 1180 760S1440 735 1500 730',
  art:`<g transform="translate(1040 230) scale(2.5) translate(-201.3 0)"><g class="tf qend"><path d="${TH_QD}"/></g></g>`}
];
function threadSlide(s,i,n){
  return `<article class="ts ${s.bg}" aria-label="Frame ${i+1} of ${n}">
  <svg class="tsv" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true"><path class="thr" d="${s.line}" pathLength="1"/>${s.art}</svg>
  <div class="tin"><div class="ttop"><span>${String(i+1).padStart(2,'0')} / ${n} · ${s.sec}</span><svg class="twm lg" viewBox="0 0 846 186.69"><use href="#wmg"/></svg></div>
  <h3 class="th">${s.h}</h3><div class="tbot"><span>Liquid · 2026</span><span>useliquid.com</span></div></div></article>`;
}
