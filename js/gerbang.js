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
#gate .g-go{margin-top:12px;width:100%;height:46px;border:0;border-radius:10px;background:#2b6fc0;color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:filter .15s}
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
#gate.mz .g-pp>.g-l,#gate.mz .g-pp>g[mask],#gate.mz .g-jn,#gate.mz .g-hs{display:none}#gate .g-gr{stroke:var(--gl);stroke-width:1.5}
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
    [126,196,275,354,424].forEach(function(x){j+='<g class="g-jn" transform="translate('+x+' 103)"><rect x="-6.5" y="-18" width="13" height="36" rx="3" fill="url(#gcl)"/><rect class="g-ce" x="-6.5" y="-18" width="13" height="36" rx="3"/><path class="g-cs" d="M-2.2 -17V17M2.2 -17V17"/></g>'});
    for(i=0;i<5;i++)t+='<path d="M'+(22-i*4.4)+' '+(60+i*3.6)+'H'+(98+i*4.4)+'"/>';for(i=0;i<6;i++)u+='<path d="M'+(45.5-i*2.4)+' '+(29+i*4.6)+'H'+(74.5+i*2.4)+'"/>';
    var house='<g class="g-hs"><path class="h-pl" d="M4 112H116V120H4Z"/><path class="h-wl" d="M14 76H106V112H14Z"/><path class="h-sh" d="M14 76H106V82H14Z"/>'+
      '<path class="h-rf" d="M26 57H94L118 78H2Z"/><path class="h-rs" d="M46 26H74L92 57H28Z"/><g class="h-tl">'+t+u+'</g><path class="h-rd" d="M43 23.5H77V27H43ZM24 55H96V58.5H24ZM1 76.5H119V80H1Z"/><path class="h-rd" d="M43 24q-5 -1 -6 -6q5 1 9 5.5ZM77 24q5 -1 6 -6q-5 1 -9 5.5Z"/>'+
      '<path class="h-wd" d="M17 80H20.5V112H17ZM99.5 80H103V112H99.5ZM38.5 80H41.5V112H38.5ZM78.5 80H81.5V112H78.5Z"/>'+
      '<path class="h-dr" d="M49 86H71V112H49Z"/><path class="h-ln" d="M60 86V112M52 89.5H57.5V97H52ZM62.5 89.5H68V97H62.5ZM52 100H57.5V109H52ZM62.5 100H68V109H62.5Z"/><path class="h-wn" d="M24.5 87H35V101H24.5ZM85 87H95.5V101H85Z"/><path class="h-ln" d="M24.5 87H35V101H24.5ZM85 87H95.5V101H85ZM29.75 87V101M90.25 87V101M24.5 91.7H35M24.5 96.4H35M85 91.7H95.5M85 96.4H95.5"/></g>';
    var wwtp='<g class="g-wt"><path class="p-dg" d="M500 60a21 17 0 0 1 42 0V120H500Z"/><path class="p-dl" d="M500 60H542M500 78H542M500 96H542"/><path class="p-dt" d="M519 37H523V44H519Z"/><path class="p-bl" d="M526 82H558V120H526Z"/><path class="p-br" d="M523 78H561V83H523Z"/><path class="p-wn" d="M531 89H538V96H531ZM546 89H553V96H546Z"/><path class="p-dr" d="M538 102H547V120H538Z"/>'+
      '<path class="p-tk" d="M436 80V114a42 9 0 0 0 84 0V80Z"/><path class="p-ts" d="M436 80V114a42 9 0 0 0 18 7V84Z"/><ellipse class="p-rm" cx="478" cy="80" rx="42" ry="11"/><ellipse class="p-em" cx="478" cy="81" rx="37" ry="8.6"/><ellipse class="p-wa" cx="478" cy="81" rx="37" ry="8.6"/>'+
      '<g transform="translate(478 79) scale(1 .235)"><g class="p-sk"><path class="p-ar" d="M-38 -5H38V5H-38Z"/></g></g><path class="p-ct" d="M474.5 68H481.5V79a3.5 1.5 0 0 1 -7 0Z"/><text class="p-tx" x="478" y="110" text-anchor="middle">WWTP</text></g>';
    return '<svg class="g-pp" viewBox="0 0 562 132" aria-hidden="true"><defs><linearGradient id="gcl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g-s1"/><stop offset=".32" class="g-s2"/><stop offset=".55" class="g-s3"/><stop offset="1" class="g-s1"/></linearGradient><mask id="gmk" maskUnits="userSpaceOnUse" x="0" y="0" width="562" height="132"><path class="g-m" d="'+PTH+'" fill="none" stroke="#fff" stroke-width="24" pathLength="1000" stroke-dasharray="0 2000"/></mask></defs>'+
      '<path class="g-gr" d="M0 120.5H562"/>'+l('g-l g-w1',31)+l('g-l g-w2',27)+l('g-l g-w3',23)+l('g-l g-bo',21)+
      '<g mask="url(#gmk)">'+l('g-l g-a1',21)+l('g-l g-a2',16)+l('g-l g-a3',8)+'<path class="g-l g-f1" d="'+PTH+'" stroke-width="2.8" transform="translate(0 -4.5)"/><path class="g-l g-f2" d="'+PTH+'" stroke-width="2.2" transform="translate(0 4)"/></g>'+
      '<path class="g-l g-hl" d="'+PTH+'" stroke-width="2" transform="translate(0 -7.5)"/>'+j+house+wwtp+'</svg>'}
  /* pipa progress yang sama berputar menghadap layar, kamera masuk lewat ujung kiri (hulu), mengikuti aliran, keluar di peta (sama dengan SCM).
     Digambar di worker supaya tetap mulus saat peta masih dimuat; laju kamera satu kurva tanpa berhenti. */
  function mesin(c,o,kirim){
    var W=o.W,H=o.H,dp=o.dp,k=o.k,mx=o.mx,my=o.my,li=o.li,DG=Math.hypot(W,H)*.56,F=DG*1.3,XL=103,XR=440,XC=275,RI=10.5,RO=15.5,A0=.28,D0=F/k,D2=F*RI/(DG*1.35),off=false,minta=false,fade0=null,d=D0,dS=D0,t=0,tf=0,last=0,CC=17,ps=0,pt=0,go=false,jalan=false,siap=false,oyM=my,HS=1.25;
    var RM=[[new Path2D('M4 112H116V120H4Z'),'#8d8577'],[new Path2D('M14 76H106V112H14Z'),'#f1e6cf'],[new Path2D('M14 76H106V82H14Z'),'#d3c3a2'],[new Path2D('M26 57H94L118 78H2Z'),'#b9552f'],[new Path2D('M46 26H74L92 57H28Z'),'#c9653a'],[new Path2D('M22 60H98M17.6 63.6H102.4M13.2 67.2H106.8M8.8 70.8H111.2M4.4 74.4H115.6M45.5 29H74.5M43.1 33.6H76.9M40.7 38.2H79.3M38.3 42.8H81.7M35.9 47.4H84.1M33.5 52H86.5'),0,'#8f3f20',0.9,0.55],[new Path2D('M43 23.5H77V27H43ZM24 55H96V58.5H24ZM1 76.5H119V80H1Z'),'#7f3519'],[new Path2D('M43 24q-5 -1 -6 -6q5 1 9 5.5ZM77 24q5 -1 6 -6q-5 1 -9 5.5Z'),'#7f3519'],[new Path2D('M17 80H20.5V112H17ZM99.5 80H103V112H99.5ZM38.5 80H41.5V112H38.5ZM78.5 80H81.5V112H78.5Z'),'#7a4a26'],[new Path2D('M49 86H71V112H49Z'),'#6b3d1d'],[new Path2D('M60 86V112M52 89.5H57.5V97H52ZM62.5 89.5H68V97H62.5ZM52 100H57.5V109H52ZM62.5 100H68V109H62.5Z'),0,'#3f2210',0.9],[new Path2D('M24.5 87H35V101H24.5ZM85 87H95.5V101H85Z'),'#ffd27a'],[new Path2D('M24.5 87H35V101H24.5ZM85 87H95.5V101H85ZM29.75 87V101M90.25 87V101M24.5 91.7H35M24.5 96.4H35M85 91.7H95.5M85 96.4H95.5'),0,'#3f2210',0.9]],J=[126,196,275,354,424],SH=li?[[15.5,'#8d97a4'],[13.5,'#b4bcc7'],[11.5,'#dfe4ea']]:[[15.5,'#4a525e'],[13.5,'#7b8592'],[11.5,'#a9b2bd']],WT=[[10.5,'#1a5aa6'],[8,'#2a78cf'],[4,'#4c9bee']],CL=li?['#8590a0','#f4f6f8','#c6cdd6']:['#4f5864','#c3cad3','#949eab'],base=li?[196,204,214]:[104,114,127];
    var x=c.getContext('2d'),cl=function(v){return v<0?0:v>1?1:v},ss=function(u){return u*u*u*(u*(6*u-15)+10)},raf=self.requestAnimationFrame?self.requestAnimationFrame.bind(self):function(f){return setTimeout(function(){f(performance.now())},16)},LG=1,LE=Math.asinh(30/CC);
    function maju(dt){var n=Math.max(1,Math.ceil(dt/4)),h=dt/n/1000,i;for(i=0;i<n;i++){tf+=h*1000;var dp1=d-60,v1=8.8*Math.sqrt(d*d+CC*CC),v3=6.6*Math.sqrt(dp1*dp1+24*24),v2=8*(XR-XL+d),v=1/(1/v1+1/Math.max(1,v2)+(d>-40?cl((d+40)/60)/v3:0));d-=v*h*ss(cl((tf+60)/330))}}
    function frame(now){if(!last)last=now-16;var dt=Math.min(34,Math.max(1,now-last)),q=1;last=now;t+=dt;
      if(!jalan){ps+=(pt-ps)*(1-Math.exp(-dt/110));if(pt-ps<.0006)ps=pt;q=ps*ps*(1.7-.7*ps);d=D0*Math.pow(.9,q);if(go&&ps>=1){jalan=true;dS=d;LG=Math.asinh(dS/CC)}}else maju(dt);
      var rem=XR-XL+d,e=q,cc=jalan?(d>0?ss(cl((LG-Math.asinh(d/CC))/(LG-LE))):1):0,XF=XL+(XR-XL)*ps,ph=e*Math.PI/2,sn=Math.sin(ph),cs=Math.cos(ph),tx=XC+(XL-XC)*e,cxw=tx-sn*d,czw=-cs*d,ox=mx+(W/2-mx)*e,oy=my+(oyM-my)*e+(H/2-oyM)*cc,e2=cl(1-Math.log(rem/D2)/Math.log((XR-XL)/D2));
      var HX=60-17*q,pintu=jalan?ss(cl((tf-40)/520)):0,dep=function(X,Z){return(X-cxw)*sn+(Z-czw)*cs},P=function(X,Y,Z){var q=dep(X,Z),s=F/q;return[ox+((X-cxw)*cs-(Z-czw)*sn)*s,oy+Y*s,s]};
      var el=function(X,R,add){var p=P(X,0,0);x[add?'ellipse':'ellipse'](p[0],p[1],Math.max(.01,R*sn*p[2]),R*p[2],0,0,7)},NEAR=2.5,out=dep(XL,0)>NEAR,i,j,p,q,z;
      x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);x.globalAlpha=1;
      /* rumah: digambar vektor, pintunya terbuka saat terbang */
      function poly(a,f){x.fillStyle=f;x.beginPath();a.forEach(function(v,i){i?x.lineTo(v[0],v[1]):x.moveTo(v[0],v[1])});x.closePath();x.fill()}
      function bukaan(){var a=P(HX,-16.3,13.75),b=P(HX,16.3,-13.75);x.beginPath();x.rect(a[0],a[1],b[0]-a[0],b[1]-a[1]);x.clip()}
      function ruang(){x.save();var luar=dep(HX,0)>NEAR,n=luar?HX:cxw+NEAR,T=-29,B=16.2,Z=50,q8=function(X,Y,z){return P(X,Y,z)},i,u,v;if(luar)bukaan();
        var a=q8(n,T,Z),b=q8(n,T,-Z),c1=q8(n,B,-Z),d1=q8(n,B,Z),e1=q8(XL,T,Z),f1=q8(XL,T,-Z),g1=q8(XL,B,-Z),h1=q8(XL,B,Z),lg=function(p0,p1,c0,c9){var g=x.createLinearGradient(p0[0],p0[1],p1[0],p1[1]);g.addColorStop(0,c0);g.addColorStop(1,c9);return g};
        poly([a,b,f1,e1],lg([0,a[1]],[0,e1[1]],'#5b3a20','#8a5d36'));poly([a,e1,h1,d1],lg([a[0],0],[e1[0],0],'#b99c6c','#efdcb4'));poly([b,f1,g1,c1],lg([b[0],0],[f1[0],0],'#b99c6c','#efdcb4'));poly([d1,c1,g1,h1],lg([0,d1[1]],[0,h1[1]],'#6d4426','#a9743f'));poly([e1,f1,g1,h1],'#f3e3c0');
        x.lineCap='butt';for(i=-4;i<=4;i++){u=q8(n,B,i*10);v=q8(XL,B,i*10);x.strokeStyle='rgba(50,26,10,.45)';x.lineWidth=Math.max(.5,.35*v[2]);x.beginPath();x.moveTo(u[0],u[1]);x.lineTo(v[0],v[1]);x.stroke()}
        for(i=0;i<5;i++){var X=HX+7+i*12;if(X<n)continue;u=q8(X,T,Z);v=q8(X,T,-Z);x.fillStyle='#6b4325';x.fillRect(u[0],u[1],v[0]-u[0],2.6*u[2])}
        [[Z,1],[-Z,1]].forEach(function(w){var X0=Math.max(n,HX+20),X1=HX+42;if(X0>=X1)return;poly([q8(X0,-19,w[0]),q8(X1,-19,w[0]),q8(X1,-1,w[0]),q8(X0,-1,w[0])],'#ffd98c');x.strokeStyle='#6b4325';x.lineWidth=Math.max(.6,1.1*q8(X1,0,w[0])[2]);x.stroke();u=q8((X0+X1)/2,-19,w[0]);v=q8((X0+X1)/2,-1,w[0]);x.beginPath();x.moveTo(u[0],u[1]);x.lineTo(v[0],v[1]);x.stroke()});
        /* bingkai pipa di dinding belakang */
        u=P(XL,0,0);x.fillStyle='rgba(60,35,12,.28)';x.beginPath();x.arc(u[0]+.8*u[2],u[1]+1.2*u[2],19.5*u[2],0,7);x.fill();var gg=x.createLinearGradient(0,u[1]-19*u[2],0,u[1]+19*u[2]);gg.addColorStop(0,CL[1]);gg.addColorStop(1,CL[0]);x.fillStyle=gg;x.beginPath();x.arc(u[0],u[1],19*u[2],0,7);x.fill();x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=.5*u[2];x.stroke();
        for(i=0;i<12;i++){x.fillStyle='#39424d';x.beginPath();x.arc(u[0]+17.2*u[2]*Math.cos(i*Math.PI/6+.26),u[1]+17.2*u[2]*Math.sin(i*Math.PI/6+.26),.75*u[2],0,7);x.fill()}
        x.restore()}
      function rumah(){var p=P(HX,0,0),S=1+(HS-1)*e,yc=103-4*e,i;
        if(pintu>.001){var th=pintu*1.5,w=13.75;[1,-1].forEach(function(g){var X2=HX+w*Math.sin(th),z2=g*(w-w*Math.cos(th)),a=P(HX,-16.25,g*w),b=P(X2,-16.25,z2),c=P(X2,16.25,z2),e=P(HX,16.25,g*w),m=function(s,t){var t0=[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s],b0=[e[0]+(c[0]-e[0])*s,e[1]+(c[1]-e[1])*s];return[t0[0]+(b0[0]-t0[0])*t,t0[1]+(b0[1]-t0[1])*t]};x.save();bukaan();poly([a,b,c,e],'#6b3d1d');x.strokeStyle='#3f2210';x.lineWidth=Math.max(.5,.9*p[2]);x.stroke();[[.14,.45],[.54,.9]].forEach(function(v){x.beginPath();[m(.22,v[0]),m(.76,v[0]),m(.76,v[1]),m(.22,v[1])].forEach(function(n,i){i?x.lineTo(n[0],n[1]):x.moveTo(n[0],n[1])});x.closePath();x.stroke()});x.restore()})}
        x.save();x.translate(p[0],p[1]);x.scale(p[2]*S,p[2]*S);x.translate(-60,-yc);
        if(pintu>.001){x.beginPath();x.rect(-400,-400,900,900);x.rect(49,86,22,26);x.clip('evenodd')}
        for(i=0;i<RM.length;i++){var h=RM[i];if(h[1]){x.fillStyle=h[1];x.fill(h[0])}else{x.globalAlpha=h[4]||1;x.strokeStyle=h[2];x.lineWidth=h[3];x.stroke(h[0]);x.globalAlpha=1}}
        x.strokeStyle='#4d2c14';x.lineWidth=1.1;x.strokeRect(48.6,85.6,22.8,27);x.restore()}
      if(jalan&&out)ruang();
      if(out&&!jalan){ /* badan pipa dari samping: warna dan sambungan sama dengan layar muat */
        var strip=function(a,b,R,col){var u=P(a,0,0),v=P(b,0,0);x.fillStyle=col;x.beginPath();x.moveTo(u[0],u[1]-R*u[2]);x.lineTo(v[0]+.6,v[1]-R*v[2]);x.lineTo(v[0]+.6,v[1]+R*v[2]);x.lineTo(u[0],u[1]+R*u[2]);x.fill()};
        var seg=function(a,b){SH.concat([[10.5,li?'#3a424d':'#14171c']]).forEach(function(l){strip(a,b,l[0],l[1])});var bw=Math.min(b,XF);if(bw<=a)return;WT.forEach(function(l){strip(a,bw,l[0],l[1])});
          [[-4.5,2.8,.75,'196,225,255',.09,0],[4,2.2,.55,'166,209,255',.12,31]].forEach(function(f){for(var m=XL-60+((t*f[4]+f[5])%53);m<XF;m+=53){var a1=Math.max(a,m),b1=Math.min(bw,m+17);if(b1<=a1)continue;var u=P(a1,f[0],0),v=P(b1,f[0],0);x.strokeStyle='rgba('+f[3]+','+f[2]+')';x.lineWidth=f[1]*(u[2]+v[2])/2;x.lineCap='round';x.beginPath();x.moveTo(u[0],u[1]);x.lineTo(v[0],v[1]);x.stroke()}})};
        var joint=function(X){var a=P(X-6.5,0,0),b=P(X+6.5,0,0),R=18,gr=x.createLinearGradient(0,a[1]-R*a[2],0,a[1]+R*a[2]);gr.addColorStop(0,CL[0]);gr.addColorStop(.32,CL[1]);gr.addColorStop(.55,CL[2]);gr.addColorStop(1,CL[0]);x.fillStyle=gr;
          x.beginPath();el(X+6.5,R);x.fill();x.beginPath();x.moveTo(a[0],a[1]-R*a[2]);x.lineTo(b[0],b[1]-R*b[2]);x.lineTo(b[0],b[1]+R*b[2]);x.lineTo(a[0],a[1]+R*a[2]);x.fill();x.beginPath();el(X-6.5,R);x.fill();x.strokeStyle='rgba(0,0,0,.3)';x.lineWidth=.8*a[2];x.stroke()};
        for(i=J.length;i>=0;i--){var a=i?J[i-1]:XL,b=i<J.length?J[i]:XR;if(dep(a,0)>NEAR)seg(a,b);if(i&&dep(J[i-1]-6.5,0)>NEAR)joint(J[i-1])}
      }
      if(sn>.02){x.save();if(jalan&&dep(HX,0)>NEAR)bukaan();
        if(out){ /* bibir pipa */
          p=P(XL,0,0);var gl=x.createLinearGradient(0,p[1]-RO*p[2],0,p[1]+RO*p[2]);gl.addColorStop(0,CL[0]);gl.addColorStop(.35,CL[1]);gl.addColorStop(1,CL[0]);x.fillStyle=gl;x.beginPath();el(XL,RO);x.fill();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=.5*p[2];x.stroke();x.beginPath();el(XL,RI);x.clip()}
        x.fillStyle='rgb('+base.map(function(v){return Math.round(v*.5)}).join()+')';x.fillRect(0,0,W,H);
        var N=24,al=sn>.9995,sh=function(i){var s=.5+.66*i/N;return 'rgb('+base.map(function(v){return Math.min(255,Math.round(v*s))}).join()+')'};
        if(al){var pf=P(XR,0,0),rn=DG*1.6,rf=RI*pf[2],gd=x.createRadialGradient(pf[0],pf[1],Math.min(rf,rn*.99),pf[0],pf[1],rn);for(i=N;i>=0;i--){z=XL+(XR-XL)*i/N;if(dep(z,0)<NEAR)break;var rr=RI*P(z,0,0)[2];if(rr>rn)break;gd.addColorStop(cl((rr-Math.min(rf,rn*.99))/(rn-Math.min(rf,rn*.99))),sh(i))}x.fillStyle=gd;x.fillRect(0,0,W,H)}
        for(i=0;i<=N;i++){z=XL+(XR-XL)*i/N;if(dep(z,0)<NEAR)continue;p=P(z,0,0);if(RI*p[2]>DG*1.7)continue;x.beginPath();el(z,RI);if(!al){x.fillStyle=sh(i);x.fill()}
          if(i%3===0){var fo=cl(2.2-RI*p[2]/DG*1.4);x.strokeStyle='rgba(0,0,0,'+.36*fo+')';x.lineWidth=Math.max(.5,.2*p[2]);x.stroke();x.strokeStyle='rgba(255,255,255,'+.15*fo+')';x.lineWidth=Math.max(.3,.09*p[2]);x.beginPath();el(z,RI*.985);x.stroke()}}
        /* air */
        var yw=RI*Math.sin(A0),zw=RI*Math.cos(A0),n0=out?XL:cxw+NEAR,L1=P(n0,yw,zw),R1=P(n0,yw,-zw),L2=P(Math.max(n0+.5,XF),yw,zw),R2=P(Math.max(n0+.5,XF),yw,-zw),pe=P(XR,0,0),re=RI*pe[2],rg=x.createRadialGradient(pe[0],pe[1],Math.max(.1,re*.6),pe[0],pe[1],Math.max(re*1.4,Math.min(DG*1.5,RI*P(n0,0,0)[2])));rg.addColorStop(0,'#8cc6f7');rg.addColorStop(.16,'#4c9bee');rg.addColorStop(.55,'#2a78cf');rg.addColorStop(1,'#1a5aa6');
        if(ps>.004){x.fillStyle=rg;x.beginPath();x.moveTo(L2[0],L2[1]);x.lineTo(R2[0],R2[1]);x.lineTo(R1[0],R1[1]);var far=Math.max(H*2,R1[1]+10);x.lineTo(R1[0],far);x.lineTo(L1[0],far);x.lineTo(L1[0],L1[1]);x.fill();
        if(out){var ex=(R1[0]-L1[0])*3,ey=(R1[1]-L1[1])*3;x.beginPath();x.moveTo(L1[0]-ex,L1[1]-ey);x.lineTo(R1[0]+ex,R1[1]+ey);x.lineTo(R1[0]+ex,far);x.lineTo(L1[0]-ex,far);x.fill()}
        }x.lineCap='round';for(j=0;j<54;j++){z=XL+(XR-XL)*(((j*.6180339)+t*.00006)%1);if(dep(z,0)<NEAR*1.3||z>XF)continue;var px=((j*.381966)%1)*2-1,ln=.1+.16*((j*.754877)%1);p=P(z,yw,zw*Math.max(-1,px*.8-ln));q=P(z,yw,zw*Math.min(1,px*.8+ln));x.strokeStyle='rgba(214,235,255,'+(.2+.3*((j*.5698)%1))+')';x.lineWidth=Math.max(.5,.12*p[2]);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke()}
        /* ujung hilir: cahaya, lalu dashboard */
        x.globalCompositeOperation='destination-out';x.beginPath();el(XR,RI);x.fill();x.globalCompositeOperation='source-over';
        if(off&&fade0==null)fade0=e2;var gw=off?1-cl((e2-Math.max(.14,fade0))/.3):1;if(gw>0){x.fillStyle='rgba('+(li?'255,255,255':'201,225,255')+','+gw+')';x.beginPath();el(XR,RI*1.01);x.fill()}
        x.restore()}
      if(dep(HX,0)>NEAR)rumah();
      x.globalAlpha=1;
      if(!minta&&jalan&&dep(HX,0)<=NEAR){minta=true;kirim('tutup')}
      if(rem>D2&&tf<7000)raf(frame);else{x.clearRect(0,0,W,H);kirim('selesai')}
      if(!siap){siap=true;kirim('siap')}}
    raf(frame);return function(m){if(m.p!=null)pt=m.p;if(m.go){pt=1;go=true}if(m.buka)off=true}}
  /* siapkan mesin sejak loading dimulai; hasil: {maju(persen), terbang()} */
  function pipa3(g){
    var de=document.documentElement,W=innerWidth,H=innerHeight,sv=g.querySelector('.g-pp'),pp=sv.getBoundingClientRect(),k=pp.width/562,kirim,wk,c=document.createElement('canvas'),F=Math.hypot(W,H)*.56*1.3,D0=F/k,ps=0,lt=0;
    var dp=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2.2e6/(W*H))),o={W:W,H:H,dp:dp,k:k,mx:pp.left+275*k,my:pp.top+103*k,li:g.classList.contains('li')},hs=g.querySelector('.g-hs'),wt=g.querySelector('.g-wt'),gr=g.querySelector('.g-gr');
    c.id='gate_fly';c.width=Math.round(W*dp);c.height=Math.round(H*dp);c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:100000;pointer-events:none;will-change:transform';de.appendChild(c);
    function terima(m){if(m==='siap')g.classList.add('mz');else if(m==='tutup'){g.style.display='none';requestAnimationFrame(function(){requestAnimationFrame(function(){kirim({buka:1})})})}else{c.remove();g.remove();de.style.overflow='';if(wk)wk.terminate();window.dispatchEvent(new Event('gerbang:lewat'))}}
    try{if(!c.transferControlToOffscreen||!window.Worker)throw 0;
      var u=URL.createObjectURL(new Blob(['var M='+mesin.toString()+',b;onmessage=function(e){if(e.data.c)b=M(e.data.c,e.data.o,function(m){postMessage(m)});else b(e.data)}'],{type:'text/javascript'}));
      wk=new Worker(u);var of1=c.transferControlToOffscreen();wk.onmessage=function(e){terima(e.data)};wk.onerror=function(){terima('selesai')};kirim=function(m){wk.postMessage(m)};wk.postMessage({c:of1,o:o},[of1])}
    catch(_){wk=null;kirim=mesin(c,o,terima)}
    /* rumah dan WWTP ikut perspektif pipa */
    function tempel(el,X,q){var ph=q*Math.PI/2,tx=275-172*q,d=D0*Math.pow(.9,q),z=F/((X-tx)*Math.sin(ph)+d),sx=o.mx+(W/2-o.mx)*q+(X-tx)*Math.cos(ph)*z,sy=o.my;el.setAttribute('transform','translate('+((sx-pp.left)/k).toFixed(2)+' '+((sy-pp.top)/k).toFixed(2)+') scale('+(z/k).toFixed(4)+') translate('+(-X-58*q).toFixed(2)+' -103)')}
    var cl=function(v){return v<0?0:v>1?1:v};
    return{maju:function(p){var n=performance.now(),dt=lt?Math.min(50,n-lt):16;lt=n;ps+=(p-ps)*(1-Math.exp(-dt/110));var q=ps*ps*(1.7-.7*ps);kirim({p:p});tempel(wt,440,q);wt.style.opacity=1-cl((q-.86)/.12);gr.style.opacity=1-cl(q/.3)},
      terbang:function(){de.appendChild(g);de.appendChild(c);de.style.overflow='hidden';wt.style.opacity=0;g.querySelectorAll('.g-lg,h1,.g-sb,.g-pr').forEach(function(e){e.style.transition='opacity .24s linear';e.style.opacity=0});kirim({go:1})}}}
  function show(){
    var g=document.createElement('div');g.id='gate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-label','Kode akses WEBGIS');try{if(localStorage.getItem('c05_tema')==='terang')g.className='li'}catch(_){}
    g.innerHTML='<div class="g-bx"><div class="g-lg"><img src="img/logo_jo.png" width="147" height="64" alt="KMU-Abipraya Joint Operation"></div><h1>WEBGIS CWIS-05</h1><p class="g-sb" id="gate_s">Masukkan kode akses untuk membuka peta.</p><div class="g-st"><form autocomplete="off"><div class="g-f"><input type="password" id="gate_c" placeholder="Kode akses" aria-label="Kode akses" aria-describedby="gate_e" autofocus><button type="button" class="g-ey" aria-label="Tampilkan kode" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg></button></div><button type="submit" class="g-go">Buka</button><button type="button" class="g-tm">Masuk Sebagai Tamu</button><div class="g-er" id="gate_e" role="alert"></div></form><div class="g-ld" role="progressbar" aria-label="Memuat peta" aria-valuemin="0" aria-valuemax="100">'+pipe()+'<div class="g-pr"><span id="gate_t">Membuka data</span><b id="gate_n">0%</b></div></div></div></div>';
    document.body.appendChild(g);
    var $=function(q){return g.querySelector(q)},f=$('form'),i=$('#gate_c'),e=$('#gate_e'),bt=$('.g-go'),tm=$('.g-tm'),ey=$('.g-ey'),L=$('.g-ld'),W=$('.g-m'),O=$('.g-pp');i.focus();
    ey.addEventListener('click',function(){var on=i.type==='password';i.type=on?'text':'password';ey.setAttribute('aria-pressed',String(on));ey.setAttribute('aria-label',on?'Sembunyikan kode':'Tampilkan kode');i.focus()});
    var ready=function(){return !!window.__petaSiap};
    /* layar muat: air mengisi pipa mengikuti tahap pemuatan yang sebenarnya */
    function run(){g.classList.add('go1');$('#gate_s').textContent='Sewerage Pipe Installation Genuk A';if(document.activeElement)document.activeElement.blur();
      var cur=0,tgt=.45,mz=null,t0=performance.now(),end=0,last=t0,opened=false,rm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
      function open(){if(opened)return;opened=true;document.documentElement.classList.remove('gl');unlock()}
      (function langkah(){var now=performance.now(),t=now-t0,dt=Math.min(.05,(now-last)/1000);last=now;if(!rm&&!mz&&t>400)mz=pipa3(g);if(!rm&&t<430)dt=0;
        if(t>350)open();if(opened)tgt=.88;if((opened&&ready()&&t>900)||t>9000)tgt=1;
        var v=(tgt-cur)*(rm?20:3.4);if(!rm)v=Math.min(v,.62);cur+=Math.max(v*dt,Math.min(tgt-cur,(tgt===1?.34:.12)*dt));if(tgt-cur<.004)cur=tgt;
        if(mz)mz.maju(cur);W.setAttribute('stroke-dasharray',(1000*cur).toFixed(1)+' 2000');O.classList.toggle('on',cur>.97);var n=Math.round(cur*100);$('#gate_n').textContent=n+'%';L.setAttribute('aria-valuenow',n);
        $('#gate_t').textContent=cur>=1?'Selesai':cur>.42?'Menyiapkan peta':'Membuka data';
        if(cur>=1){if(rm)setTimeout(function(){g.classList.add('out');g.remove();window.dispatchEvent(new Event('gerbang:lewat'))},120);else{var n0=now;(function tunggu(){mz.maju(1);if(performance.now()-n0<30)requestAnimationFrame(tunggu);else mz.terbang()})()}}else requestAnimationFrame(langkah)})()}
    f.addEventListener('submit',async function(ev){ev.preventDefault();e.textContent='';f.classList.remove('no');
      if(!i.value){e.textContent='Isi kode akses dulu.';i.focus();return}
      bt.disabled=tm.disabled=true;var tk=setInterval(function(){bt.textContent=dl.p<1?'Mengunduh data '+Math.round(dl.p*100)+'%':'Memeriksa kode…'},120);bt.textContent=dl.p<1?'Mengunduh data…':'Memeriksa kode…';var msg='';
      try{var pkg=await load('peta.enc.json');try{DATA=await decrypt(i.value,pkg);DATA.kode=i.value/* dipakai app.js untuk mengirim foto & progress; hanya di memori */}catch(_){msg='Kode akses salah.'}}
      catch(x){msg=x&&x.message==='nofile'?'File data/peta.enc.json belum ada di repositori.':'Data gagal diunduh. Periksa koneksi lalu coba lagi.'}
      clearInterval(tk);bt.disabled=tm.disabled=false;bt.textContent='Buka';
      if(msg){e.textContent=msg;void f.offsetWidth;f.classList.add('no');i.value='';i.focus();return}
      run()});
    /* Masuk tanpa kode: mode lihat saja */
    tm.addEventListener('click',async function(){e.textContent='';bt.disabled=tm.disabled=true;tm.textContent='Mengunduh data…';
      var tk=setInterval(function(){tm.textContent=dl.p<1?'Mengunduh data '+Math.round(dl.p*100)+'%':'Membuka peta…'},120);
      try{DATA=await decrypt(TAMU_KUNCI,await load('peta.tamu.json'));DATA.tamu=true;clearInterval(tk);tm.textContent='Masuk Sebagai Tamu';run()}
      catch(x){clearInterval(tk);bt.disabled=tm.disabled=false;tm.textContent='Masuk Sebagai Tamu';e.textContent='Data gagal diunduh. Periksa koneksi lalu coba lagi.'}})}
  if(document.body)show();else document.addEventListener('DOMContentLoaded',show);
})();
