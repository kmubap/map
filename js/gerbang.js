/* Gerbang kode akses + pemuat data terenkripsi (sama dengan SCM versi GitHub).
   Data peta ada di data/peta.enc.json, terenkripsi AES-GCM dengan kunci dari kode akses (PBKDF2-SHA256). */
(function(){
  var unlock,DATA=null,of=window.fetch.bind(window);
  window.GATE=new Promise(function(r){unlock=function(){r(DATA)}});
  var b64=function(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})};
  async function decrypt(code,pkg){
    var km=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
    var key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(pkg.salt),iterations:pkg.iter||250000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
    var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(pkg.iv)},key,b64(pkg.ct));
    return JSON.parse(new TextDecoder().decode(pt))}
  /* unduh data lebih dulu selagi kode diketik; kemajuan dipakai di layar muat */
  var dl={p:0},PKG={};
  /* Kunci paket tamu memang terbuka: mode lihat saja tidak memakai kode, jadi datanya bukan rahasia. Hanya agar tidak terbaca mentah oleh mesin pencari. */
  var TAMU_KUNCI='webgis-lihat-saja';
  function load(f){return PKG[f]||(PKG[f]=(async function(){
    dl.p=0;var r=await of('data/'+f,{cache:'no-store'});if(!r.ok)throw new Error('nofile');
    var tot=+r.headers.get('content-length')||0,enc=r.headers.get('content-encoding');
    if(!r.body||!r.body.getReader){var j=await r.json();dl.p=1;return j}
    var rd=r.body.getReader(),ch=[],n=0;for(;;){var q=await rd.read();if(q.done)break;ch.push(q.value);n+=q.value.length;dl.p=Math.min(.97,n/(tot&&!enc?tot:630000))}
    dl.p=1;return JSON.parse(await new Blob(ch).text())})().catch(function(x){PKG[f]=null;throw x}))}
  load('peta.enc.json').catch(function(){});
  var css=`html.gl body>*:not(#gate){visibility:hidden!important}#gate{overflow:hidden}
#gate{--gb:#0f1115;--gs:#1a1d22;--gi:#22262c;--gl:rgba(255,255,255,.14);--gh:#e5e7eb;--gm:#a5abb5;--ga:#3c83d6;--ge:#f87171;--gp:#2a2e35;--gw:#fff;position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:var(--gb);color:var(--gh);font-family:Geist,Roboto,system-ui,-apple-system,"Segoe UI",sans-serif;transition:opacity .45s ease,visibility .45s}
#gate.li{--gb:#f6f7f8;--gs:#fff;--gi:#f3f4f6;--gl:#d1d5db;--gh:#1f232b;--gm:#4b5563;--ga:#1565c0;--ge:#b91c1c;--gp:#e5e7eb}
#gate *{box-sizing:border-box}
#gate .g-bx{width:min(420px,100%);display:flex;flex-direction:column;align-items:center;text-align:center}
#gate .g-lg{background:var(--gw);border-radius:14px;padding:12px 18px;line-height:0;box-shadow:0 1px 3px rgba(0,0,0,.18)}
#gate .g-lg img{height:64px;width:auto;display:block}
#gate h1{font-size:34px;line-height:1.1;font-weight:650;letter-spacing:-.02em;margin:24px 0 0;color:var(--gh)}
#gate .g-sb{font-size:14.5px;line-height:1.5;color:var(--gm);margin:8px 0 0;min-height:22px}
#gate .g-st{position:relative;width:100%;height:192px;margin-top:26px;transition:height .35s ease}#gate.go1 .g-st{height:178px}#gate .g-st .g-ld{--w:min(600px,calc(100vw - 40px));right:auto;left:50%;width:var(--w);margin-left:calc(var(--w)/-2)}
#gate form,#gate .g-ld{position:absolute;inset:0;transition:opacity .3s ease,transform .3s ease,visibility .3s}
#gate .g-f{position:relative}
#gate input{width:100%;height:48px;padding:0 50px 0 16px;border-radius:10px;border:1px solid var(--gl);background:var(--gi);color:var(--gh);font:inherit;font-size:16px;transition:border-color .15s,box-shadow .15s}
#gate input::placeholder{color:var(--gm)}
#gate input:focus{outline:0;border-color:var(--ga);box-shadow:0 0 0 3px color-mix(in srgb,var(--ga) 28%,transparent)}
#gate .g-ey{position:absolute;right:4px;top:4px;width:40px;height:40px;display:grid;place-items:center;border:0;border-radius:8px;background:none;color:var(--gm);cursor:pointer}
#gate .g-ey:hover{color:var(--gh)}#gate .g-ey[aria-pressed=true]{color:var(--ga)}
#gate .g-ey svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#gate .g-go{margin-top:12px;width:100%;height:46px;border:0;border-radius:10px;background:var(--ga);color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:filter .15s}
#gate .g-go:hover{filter:brightness(1.08)}#gate .g-go:disabled{opacity:.65;cursor:progress}
#gate .g-tm{margin-top:10px;width:100%;height:46px;border:1px solid var(--gl);border-radius:10px;background:none;color:var(--gh);font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:background .15s}#gate .g-tm:hover{background:var(--gi)}#gate .g-tm:disabled{opacity:.65;cursor:progress}
#gate button:focus-visible{outline:2px solid var(--ga);outline-offset:2px}
#gate .g-er{color:var(--ge);font-size:13.5px;min-height:20px;margin-top:8px}
#gate form.no .g-f{animation:gsh .36s ease}
@keyframes gsh{20%{transform:translateX(-7px)}45%{transform:translateX(6px)}70%{transform:translateX(-4px)}}
#gate .g-ld{opacity:0;visibility:hidden;transform:translateY(8px)}
#gate.go1 form{opacity:0;visibility:hidden;transform:translateY(-8px)}
#gate.go1 .g-ld{opacity:1;visibility:visible;transform:none}
#gate .g-pp{width:100%;height:auto;display:block;overflow:visible}
#gate .g-l{fill:none;stroke-linejoin:round}
#gate .g-w1{stroke:#4a525e}#gate .g-w2{stroke:#7b8592}#gate .g-w3{stroke:#a9b2bd}#gate .g-bo{stroke:#14171c}
#gate.li .g-w1{stroke:#8d97a4}#gate.li .g-w2{stroke:#b4bcc7}#gate.li .g-w3{stroke:#dfe4ea}#gate.li .g-bo{stroke:#3a424d}
#gate .g-a1{stroke:#1a5aa6}#gate .g-a2{stroke:#2a78cf}#gate .g-a3{stroke:#4c9bee}
#gate .g-f1{stroke:#c4e1ff;stroke-linecap:round;stroke-dasharray:16 34 6 44;opacity:.75;animation:gfl 1.1s linear infinite}
#gate .g-f2{stroke:#a6d1ff;stroke-linecap:round;stroke-dasharray:8 52 20 20;opacity:.55;animation:gfl .8s linear infinite}
@keyframes gfl{to{stroke-dashoffset:-100}}
#gate .g-hl{stroke:#fff;opacity:.13}
#gate .g-s1{stop-color:#4f5864}#gate .g-s2{stop-color:#c3cad3}#gate .g-s3{stop-color:#949eab}
#gate.li .g-s1{stop-color:#8590a0}#gate.li .g-s2{stop-color:#f4f6f8}#gate.li .g-s3{stop-color:#c6cdd6}
#gate .g-ce{fill:none;stroke:rgba(0,0,0,.35);stroke-width:.8}#gate .g-cs{stroke:rgba(0,0,0,.22);stroke-width:1;fill:none}
#gate .g-gr{stroke:var(--gl);stroke-width:1.5}
#gate .h-pl{fill:#8d8577}#gate .h-wl{fill:#f1e6cf}#gate .h-sh{fill:#d3c3a2}#gate .h-rf{fill:#b9552f}#gate .h-rs{fill:#c9653a}#gate .h-rd{fill:#7f3519}
#gate .h-tl path{stroke:#8f3f20;stroke-width:.9;opacity:.55}#gate .h-wd{fill:#7a4a26}#gate .h-dr{fill:#6b3d1d}#gate .h-ln{fill:none;stroke:#3f2210;stroke-width:.9}#gate .h-wn{fill:#ffd27a}
#gate .p-dg{fill:#c2ccd6}#gate .p-dl{stroke:#8996a4;stroke-width:1.2;fill:none}#gate .p-dt{fill:#7a8794}#gate .p-bl{fill:#e6ebf0}#gate .p-br{fill:#1f3f73}#gate .p-wn{fill:#7db7ee}#gate .p-dr{fill:#54657a}
#gate .p-tk{fill:#9fabb8}#gate .p-ts{fill:#7f8c9a}#gate .p-rm{fill:#d5dce3}#gate .p-em{fill:#3a424d}#gate .p-wa{fill:#3f9bef;opacity:0;transition:opacity .4s}#gate .on .p-wa{opacity:1}
#gate .p-ar{fill:#e9c23c}#gate .p-ct{fill:#5d6a78}#gate .p-tx{font:700 15px Geist,Arial,sans-serif;fill:#14233f;letter-spacing:.5px}
#gate .p-sk{animation:gsk 3.2s linear infinite}@keyframes gsk{to{transform:rotate(360deg)}}
#gate .g-pr{display:flex;justify-content:space-between;gap:12px;margin-top:14px;font-size:14px;color:var(--gm)}
#gate .g-pr b{color:var(--gh);font-weight:600;font-variant-numeric:tabular-nums}
#gate.out{opacity:0;visibility:hidden}
@media(max-height:500px){#gate{padding:12px}#gate .g-lg{padding:8px 14px}#gate .g-lg img{height:44px}#gate h1{font-size:24px;margin-top:12px}#gate .g-st{height:140px;margin-top:12px}#gate form{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;align-content:start}#gate .g-f,#gate .g-er{grid-column:1/-1}#gate .g-go,#gate .g-tm{margin-top:10px}}
@media(prefers-reduced-motion:reduce){#gate,#gate *{animation:none!important;transition:none!important}}`;
  document.documentElement.classList.add('gl');
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  /* pipa lurus: rumah khas Semarang (0%) -> instalasi pengolahan air limbah / WWTP (100%) */
  var PTH='M103 103H440';
  function pipe(){var l=function(c,w){return '<path class="'+c+'" d="'+PTH+'" stroke-width="'+w+'"/>'},j='',i,k,t='',u='';
    [126,196,275,354,424].forEach(function(x){j+='<g transform="translate('+x+' 103)"><rect x="-6.5" y="-18" width="13" height="36" rx="3" fill="url(#gcl)"/><rect class="g-ce" x="-6.5" y="-18" width="13" height="36" rx="3"/><path class="g-cs" d="M-2.2 -17V17M2.2 -17V17"/></g>'});
    for(i=0;i<5;i++)t+='<path d="M'+(22-i*4.4)+' '+(60+i*3.6)+'H'+(98+i*4.4)+'"/>';for(i=0;i<6;i++)u+='<path d="M'+(45.5-i*2.4)+' '+(29+i*4.6)+'H'+(74.5+i*2.4)+'"/>';
    var house='<g><path class="h-pl" d="M4 112H116V120H4Z"/><path class="h-wl" d="M14 76H106V112H14Z"/><path class="h-sh" d="M14 76H106V82H14Z"/>'+
      '<path class="h-rf" d="M26 57H94L118 78H2Z"/><path class="h-rs" d="M46 26H74L92 57H28Z"/><g class="h-tl">'+t+u+'</g><path class="h-rd" d="M43 23.5H77V27H43ZM24 55H96V58.5H24ZM1 76.5H119V80H1Z"/><path class="h-rd" d="M43 24q-5 -1 -6 -6q5 1 9 5.5ZM77 24q5 -1 6 -6q-5 1 -9 5.5Z"/>'+
      '<path class="h-wd" d="M17 80H20.5V112H17ZM99.5 80H103V112H99.5ZM38.5 80H41.5V112H38.5ZM78.5 80H81.5V112H78.5Z"/>'+
      '<path class="h-dr" d="M49 86H71V112H49Z"/><path class="h-ln" d="M60 86V112M52 89.5H57.5V97H52ZM62.5 89.5H68V97H62.5ZM52 100H57.5V109H52ZM62.5 100H68V109H62.5Z"/><path class="h-wn" d="M24.5 87H35V101H24.5ZM85 87H95.5V101H85Z"/><path class="h-ln" d="M24.5 87H35V101H24.5ZM85 87H95.5V101H85ZM29.75 87V101M90.25 87V101M24.5 91.7H35M24.5 96.4H35M85 91.7H95.5M85 96.4H95.5"/></g>';
    var wwtp='<g><path class="p-dg" d="M500 60a21 17 0 0 1 42 0V120H500Z"/><path class="p-dl" d="M500 60H542M500 78H542M500 96H542"/><path class="p-dt" d="M519 37H523V44H519Z"/><path class="p-bl" d="M526 82H558V120H526Z"/><path class="p-br" d="M523 78H561V83H523Z"/><path class="p-wn" d="M531 89H538V96H531ZM546 89H553V96H546Z"/><path class="p-dr" d="M538 102H547V120H538Z"/>'+
      '<path class="p-tk" d="M436 80V114a42 9 0 0 0 84 0V80Z"/><path class="p-ts" d="M436 80V114a42 9 0 0 0 18 7V84Z"/><ellipse class="p-rm" cx="478" cy="80" rx="42" ry="11"/><ellipse class="p-em" cx="478" cy="81" rx="37" ry="8.6"/><ellipse class="p-wa" cx="478" cy="81" rx="37" ry="8.6"/>'+
      '<g transform="translate(478 79) scale(1 .235)"><g class="p-sk"><path class="p-ar" d="M-38 -5H38V5H-38Z"/></g></g><path class="p-ct" d="M474.5 68H481.5V79a3.5 1.5 0 0 1 -7 0Z"/><text class="p-tx" x="478" y="110" text-anchor="middle">WWTP</text></g>';
    return '<svg class="g-pp" viewBox="0 0 562 132" aria-hidden="true"><defs><linearGradient id="gcl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g-s1"/><stop offset=".32" class="g-s2"/><stop offset=".55" class="g-s3"/><stop offset="1" class="g-s1"/></linearGradient><mask id="gmk" maskUnits="userSpaceOnUse" x="0" y="0" width="562" height="132"><path class="g-m" d="'+PTH+'" fill="none" stroke="#fff" stroke-width="24" pathLength="1000" stroke-dasharray="0 2000"/></mask></defs>'+
      '<path class="g-gr" d="M0 120.5H562"/>'+l('g-l g-w1',31)+l('g-l g-w2',27)+l('g-l g-w3',23)+l('g-l g-bo',21)+
      '<g mask="url(#gmk)">'+l('g-l g-a1',21)+l('g-l g-a2',16)+l('g-l g-a3',8)+'<path class="g-l g-f1" d="'+PTH+'" stroke-width="2.8" transform="translate(0 -4.5)"/><path class="g-l g-f2" d="'+PTH+'" stroke-width="2.2" transform="translate(0 4)"/></g>'+
      '<path class="g-l g-hl" d="'+PTH+'" stroke-width="2" transform="translate(0 -7.5)"/>'+j+house+wwtp+'</svg>'}
  /* terbang menembus pipa: kamera masuk ke pipa di layar muat, melaju di dalamnya, keluar di peta (sama dengan SCM) */
  function fly(g){
    var de=document.documentElement,bd=document.body,W=innerWidth,H=innerHeight,dp=Math.min(1.5,devicePixelRatio||1),pp=g.querySelector('.g-pp').getBoundingClientRect(),k=pp.width/562;
    var a=10.5*k,mx=pp.left+275*k,my=pp.top+103*k,DG=Math.hypot(W,H)*.56,LEN=.2,N=16,T1=720,T2=1250,li=g.classList.contains('li'),bx=g.querySelector('.g-bx'),t0=0,off=false;
    var c=document.createElement('canvas');c.id='gate_fly';c.width=W*dp;c.height=H*dp;c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:100000;pointer-events:none';
    de.appendChild(g);de.appendChild(c);var x=c.getContext('2d');x.scale(dp,dp);
    var r0=bx.getBoundingClientRect();bx.style.transformOrigin=(mx-r0.left)+'px '+(my-r0.top)+'px';bx.style.willChange='transform,opacity';
    bd.style.transformOrigin='50% '+(H/2)+'px';bd.style.willChange='scale';de.style.overflow='hidden';
    var io=function(u){return u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2},base=li?[188,197,208]:[96,106,119],bg=li?'246,247,248':'15,17,21';
    function ring(r,cx,cy,sh){var q=function(v){return Math.round(Math.min(255,v*sh))};
      x.fillStyle='rgb('+q(base[0])+','+q(base[1])+','+q(base[2])+')';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();}
    function frame(now){if(!t0)t0=now;var t=now-t0,u1=Math.min(1,t/T1),e1=u1*u1*(1.6-.6*u1),u2=Math.max(0,Math.min(1,(t-T1*.82)/T2)),e2=io(u2);
      /* jarak kamera ke mulut pipa (dm) dan ke ujung pipa (de2); jari-jari tampak = a/jarak */
      var rm=a*Math.pow(DG*1.25/a,e1),dm=a/rm,ex=LEN+dm;if(u2>0)ex=Math.min(ex,LEN*Math.pow((a/(DG*1.3))/LEN,e2));var re=a/ex,cam=1+LEN-ex;
      var cx=mx+(W/2-mx)*e1,cy=my+(H/2-my)*e1,i,z,r;x.clearRect(0,0,W,H);
      if(!off){var s=Math.min(rm/a,14);bx.style.transform='translate('+(cx-mx)+'px,'+(cy-my)+'px) scale('+s+')';if(rm>=DG){off=true;g.style.display='none'}}
      x.save();if(rm<DG*1.2){x.beginPath();x.arc(cx,cy,rm,0,7);x.clip()}
      ring(Math.min(rm,DG*1.3),cx,cy,.5);
      for(i=0;i<=N*2;i++){z=1+LEN*i/(N*2);if(z<=cam+1e-4)continue;r=a/(z-cam);if(r>DG*2.2)continue;if(r<re)break;
        ring(r,cx,cy,.52+.62*i/(N*2));if(i%4===0){x.strokeStyle='rgba(0,0,0,.38)';x.lineWidth=Math.max(.6,r*.022);x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=Math.max(.4,r*.008);x.beginPath();x.arc(cx,cy,r*.985,0,7);x.stroke()}}
      /* permukaan air: bidang datar dari dekat sampai ujung pipa, dengan riak yang ikut mendekat */
      var A0=.4,ro=Math.min(rm,DG*1.3),wg=x.createRadialGradient(cx,cy,re,cx,cy,Math.max(ro,re+1)),j;wg.addColorStop(0,'#7dbcf5');wg.addColorStop(.18,'#3f95e6');wg.addColorStop(1,'#154f93');
      x.save();x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,ro,A0,Math.PI-A0);x.closePath();x.clip();x.fillStyle=wg;x.fillRect(cx-ro,cy,ro*2,ro+2);x.lineCap='round';
      for(j=0;j<46;j++){z=1+LEN*((j*.6180339)%1);if(z<=cam+2e-4)continue;r=a/(z-cam);if(r<re||r>DG*3)continue;var yy=cy+r*Math.sin(A0),hw=r*Math.cos(A0),px=((j*.381966)%1)*2-1,ln=.1+.16*((j*.754877)%1);x.strokeStyle='rgba(214,235,255,'+(.2+.28*((j*.5698)%1))+')';x.lineWidth=Math.max(.6,r*.012);x.beginPath();x.moveTo(cx+hw*(px*.8-ln),yy);x.lineTo(cx+hw*(px*.8+ln),yy);x.stroke()}
      x.restore();x.strokeStyle='rgba(220,238,255,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(cx+re*Math.cos(A0),cy+re*Math.sin(A0));x.lineTo(cx+ro*Math.cos(A0),cy+ro*Math.sin(A0));x.moveTo(cx-re*Math.cos(A0),cy+re*Math.sin(A0));x.lineTo(cx-ro*Math.cos(A0),cy+ro*Math.sin(A0));x.stroke();
      x.globalCompositeOperation='destination-out';x.beginPath();x.arc(cx,cy,re,0,7);x.fill();x.globalCompositeOperation='source-over';
      /* cahaya di ujung pipa, memudar menjadi dashboard */
      var gl=off?Math.max(0,1-e2*2.2):1;if(gl>0){x.fillStyle='rgba('+(li?'255,255,255':'201,225,255')+','+gl+')';x.beginPath();x.arc(cx,cy,re+.6,0,7);x.fill()}
      x.restore();
      if(off)bd.style.scale=String(.9+.1*io(Math.min(1,u2*1.02)));
      if(u2<1&&t<4000)requestAnimationFrame(frame);else{c.remove();g.remove();bd.style.scale=bd.style.willChange=bd.style.transformOrigin='';de.style.overflow='';window.dispatchEvent(new Event('gerbang:lewat'))}}
    requestAnimationFrame(frame)}
  function show(){
    var g=document.createElement('div');g.id='gate';try{if(localStorage.getItem('c05_tema')==='terang')g.className='li'}catch(_){}
    g.innerHTML='<div class="g-bx"><div class="g-lg"><img src="img/logo_jo.png" width="147" height="64" alt="KMU-Abipraya Joint Operation"></div><h1>WEBGIS CWIS-05</h1><p class="g-sb" id="gate_s">Masukkan kode akses untuk membuka peta.</p><div class="g-st"><form autocomplete="off"><div class="g-f"><input type="password" id="gate_c" placeholder="Kode akses" aria-label="Kode akses" aria-describedby="gate_e" autofocus><button type="button" class="g-ey" aria-label="Tampilkan kode" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg></button></div><button type="submit" class="g-go">Buka</button><button type="button" class="g-tm">Masuk Tanpa Kode</button><div class="g-er" id="gate_e" role="alert"></div></form><div class="g-ld" role="progressbar" aria-label="Memuat peta" aria-valuemin="0" aria-valuemax="100">'+pipe()+'<div class="g-pr"><span id="gate_t">Membuka data</span><b id="gate_n">0%</b></div></div></div></div>';
    document.body.appendChild(g);
    var $=function(q){return g.querySelector(q)},f=$('form'),i=$('#gate_c'),e=$('#gate_e'),bt=$('.g-go'),tm=$('.g-tm'),ey=$('.g-ey'),L=$('.g-ld'),W=$('.g-m'),O=$('.g-pp');i.focus();
    ey.addEventListener('click',function(){var on=i.type==='password';i.type=on?'text':'password';ey.setAttribute('aria-pressed',String(on));ey.setAttribute('aria-label',on?'Sembunyikan kode':'Tampilkan kode');i.focus()});
    var ready=function(){return !!window.__petaSiap};
    /* layar muat: air mengisi pipa mengikuti tahap pemuatan yang sebenarnya */
    function run(){g.classList.add('go1');$('#gate_s').textContent='Sewerage Pipe Installation Genuk A';if(document.activeElement)document.activeElement.blur();
      var cur=0,tgt=.45,t0=performance.now(),end=0,last=t0,opened=false,rm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
      function open(){if(opened)return;opened=true;document.documentElement.classList.remove('gl');unlock()}
      var iv=setInterval(function(){var now=performance.now(),t=now-t0,dt=Math.min(.2,(now-last)/1000);last=now;
        if(t>350)open();if(opened)tgt=.88;if((opened&&ready()&&t>900)||t>9000)tgt=1;
        var v=(tgt-cur)*(rm?20:3.4);if(!rm)v=Math.min(v,.95);cur+=Math.max(v*dt,Math.min(tgt-cur,.12*dt));if(tgt-cur<.004)cur=tgt;
        W.setAttribute('stroke-dasharray',(1000*cur).toFixed(1)+' 2000');O.classList.toggle('on',cur>.97);var n=Math.round(cur*100);$('#gate_n').textContent=n+'%';L.setAttribute('aria-valuenow',n);
        $('#gate_t').textContent=cur>=1?'Selesai':cur>.42?'Menyiapkan peta':'Membuka data';
        if(cur>=1){clearInterval(iv);setTimeout(function(){if(rm){g.classList.add('out');g.remove();window.dispatchEvent(new Event('gerbang:lewat'))}else fly(g)},260)}},33)}
    f.addEventListener('submit',async function(ev){ev.preventDefault();e.textContent='';f.classList.remove('no');
      if(!i.value){e.textContent='Isi kode akses dulu.';i.focus();return}
      bt.disabled=tm.disabled=true;var tk=setInterval(function(){bt.textContent=dl.p<1?'Mengunduh data '+Math.round(dl.p*100)+'%':'Memeriksa kode…'},120);bt.textContent=dl.p<1?'Mengunduh data…':'Memeriksa kode…';var msg='';
      try{var pkg=await load('peta.enc.json');try{DATA=await decrypt(i.value,pkg)}catch(_){msg='Kode akses salah.'}}
      catch(x){msg=x&&x.message==='nofile'?'File data/peta.enc.json belum ada di repositori.':'Data gagal diunduh. Periksa koneksi lalu coba lagi.'}
      clearInterval(tk);bt.disabled=tm.disabled=false;bt.textContent='Buka';
      if(msg){e.textContent=msg;void f.offsetWidth;f.classList.add('no');i.value='';i.focus();return}
      run()});
    /* Masuk tanpa kode: mode lihat saja */
    tm.addEventListener('click',async function(){e.textContent='';bt.disabled=tm.disabled=true;tm.textContent='Mengunduh data…';
      var tk=setInterval(function(){tm.textContent=dl.p<1?'Mengunduh data '+Math.round(dl.p*100)+'%':'Membuka peta…'},120);
      try{DATA=await decrypt(TAMU_KUNCI,await load('peta.tamu.json'));DATA.tamu=true;clearInterval(tk);tm.textContent='Masuk Tanpa Kode';run()}
      catch(x){clearInterval(tk);bt.disabled=tm.disabled=false;tm.textContent='Masuk Tanpa Kode';e.textContent='Data gagal diunduh. Periksa koneksi lalu coba lagi.'}})}
  if(document.body)show();else document.addEventListener('DOMContentLoaded',show);
})();
