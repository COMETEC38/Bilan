/* ================= Bilan 24 h réglementaire (STEU 200 à 2 000 EH) : calculs =================
   Référentiel : cahier des charges national inter-agences « bilan d'autosurveillance < 2 000 EH »,
   annexe 3 (rapport type) et annexe 4 (fiches de validation J1 / J2). Les formules des fiches sont
   reprises à l'identique du fichier officiel « Annexe_4_ fiches_validation-bilan.xls ».
   Ce bloc ne touche pas au DOM : il est testé à part (node). */
const B24C=(()=>{
  const H=3600000, DAY=24*H;
  // nombre saisi : virgule ou point, espaces tolérés ; tout le reste est refusé (NaN)
  const num=v=>{ if(v==null) return NaN; if(typeof v==="number") return isFinite(v)?v:NaN;
    const s=String(v).trim().replace(/[\s\u00a0\u202f]/g,"").replace(",","."); if(!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN; return parseFloat(s) };
  // résultat d'analyse : « 12,5 », « <3 » ou « ≤ 3 » (inférieur à la limite de quantification)
  const conc=v=>{ const s=String(v==null?"":v).trim(); if(!s) return null; const lt=/^[<≤]/.test(s); const n=num(s.replace(/^[<≤]\s*/,""));
    return (!isFinite(n)||n<0)?{bad:true}:{v:n,lt} };
  const ok=c=>!!(c&&!c.bad&&isFinite(c.v));
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;

  /* ---------- Volume et débits sur la fenêtre de 24 h ---------- */
  // Volume cumulé (m³) à l'instant x, par interpolation linéaire du cumul enregistré.
  // Hors de l'enregistrement, on tolère au plus un pas (prolongé au débit de la mesure en bord).
  function vAt(t,V,q,step,x){
    const n=t.length; if(!n) return NaN; const tol=step*1000+500;
    if(x<t[0]){ if(t[0]-x>tol) return NaN; return V[0]-(isFinite(q[0])?q[0]:0)*(t[0]-x)/H }
    if(x>t[n-1]){ if(x-t[n-1]>tol) return NaN; return V[n-1]+(isFinite(q[n-1])?q[n-1]:0)*(x-t[n-1])/H }
    let lo=0,hi=n-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(t[m]<=x) lo=m; else hi=m }
    if(t[hi]===t[lo]) return V[lo];
    return V[lo]+(V[hi]-V[lo])*(x-t[lo])/(t[hi]-t[lo]);
  }
  // Début proposé : l'heure ronde qui permet 24 h complètes dans l'enregistrement (début ou heure suivante), sinon le début du fichier
  function defaultStart(t,step){
    const n=t.length; if(n<2) return null; const t0=t[0], tN=t[n-1], tol=step*1000+500;
    const fits=s=>s>=t0-tol&&s+DAY<=tN+tol;
    const r=Math.round(t0/H)*H, c=Math.ceil(t0/H)*H;
    for(const s of [r,c]) if(fits(s)) return s;
    return t0;
  }
  function window24(t,V,q,step,start){
    const n=t.length, end=start+DAY;
    const va=vAt(t,V,q,step,start), vb=vAt(t,V,q,step,end);
    const res={start,end,ok:isFinite(va)&&isFinite(vb),cover:(Math.min(end,t[n-1])-Math.max(start,t[0]))/H,hours:[],v24:NaN,qmoy:NaN,qmaxH:NaN,qminH:NaN,iMax:-1,iMin:-1};
    if(!res.ok) return res;
    let prev=va;
    for(let k=1;k<=24;k++){ const v=vAt(t,V,q,step,start+k*H); res.hours.push({a:start+(k-1)*H,b:start+k*H,v:Math.max(0,v-prev)}); prev=v }
    res.v24=Math.max(0,vb-va); res.qmoy=res.v24/24;
    res.hours.forEach((h,i)=>{ if(res.iMax<0||h.v>res.hours[res.iMax].v) res.iMax=i; if(res.iMin<0||h.v<res.hours[res.iMin].v) res.iMin=i });
    res.qmaxH=res.hours[res.iMax].v; res.qminH=res.hours[res.iMin].v;
    // débit instantané maximal dans la fenêtre
    let qx=0; for(let i=0;i<n;i++) if(t[i]>=start&&t[i]<=end&&isFinite(q[i])&&q[i]>qx) qx=q[i]; res.qinstMax=qx;
    return res;
  }
  // Mesure enregistrée la plus proche d'un instant (contrôle au réglet) : au plus un pas d'écart
  function sampleAt(t,step,x){
    const n=t.length; if(!n||!isFinite(x)) return -1;
    let lo=0,hi=n-1; if(x<=t[0]) lo=hi=0; else if(x>=t[n-1]) lo=hi=n-1; else { while(hi-lo>1){ const m=(lo+hi)>>1; if(t[m]<=x) lo=m; else hi=m } }
    const i=Math.abs(t[lo]-x)<=Math.abs(t[hi]-x)?lo:hi;
    return Math.abs(t[i]-x)<=Math.max(step,60)*1000+500?i:-1;
  }

  /* ---------- Fiches débit à surface libre (J1 / J2) : formules de l'annexe 4 ---------- */
  // D = |sonde − réglet| (essais initiaux et de fin de bilan) ; après recalage : D = sonde − réglet (sans valeur absolue)
  // J = (débit lu − moyenne(théorique, lu)) / moyenne(théorique, lu) ; seuils : 5 mm et 5 %
  function debitRow(r,signed){
    const B=num(r.reglet), C=num(r.sonde), Hq=num(r.qth), I=num(r.qlu);
    const o={B,C,G:B,Hq,I,D:NaN,E:null,J:NaN,K:null,hOk:null,qOk:null,filled:isFinite(B)||isFinite(C)||isFinite(Hq)||isFinite(I)};
    if(isFinite(B)&&isFinite(C)){ o.D=signed?C-B:Math.abs(C-B); o.E=Math.abs(C-B)>5; o.hOk=!o.E }
    if(isFinite(Hq)&&isFinite(I)){ const m=(Hq+I)/2; o.J=m===0?(I===Hq?0:NaN):(I-m)/m; if(isFinite(o.J)){ o.K=Math.abs(o.J)>0.05; o.qOk=!o.K } }
    o.complete=o.hOk!==null&&o.qOk!==null;
    return o;
  }
  function debitTable(rows,signed){
    const R=(rows||[]).map(r=>debitRow(r,signed)); const used=R.filter(o=>o.hOk!==null||o.qOk!==null);
    const bad=used.some(o=>o.hOk===false||o.qOk===false), nH=R.filter(o=>o.hOk!==null).length, nQ=R.filter(o=>o.qOk!==null).length;
    return {rows:R,nH,nQ,bad,status:!used.length?"vide":bad?"ko":(nH&&nQ?"ok":"partiel")};
  }
  // « VALIDITE TOTALISATION DEBIT : conforme si les essais de hauteurs et de débit sont conformes » (essais de fin de bilan, J2)
  function validite(j2){ return j2.status==="ok"?"CONFORME":j2.status==="ko"?"NON CONFORME":"À COMPLÉTER" }

  /* ---------- Fiches préleveur (J1 / J2) : formules de l'annexe 4 ---------- */
  function prelJ1(p){
    const ess=[0,1,2].map(i=>num((p.ess||[])[i])), tps=[0,1,2].map(i=>num((p.tps||[])[i])), L=num(p.longueur), d=num(p.diam), vu=num(p.vu);
    const o={ess,tps,L,diam:d,vu,vmoy:NaN,sd:NaN,rep:NaN,repOk:null,vit:[NaN,NaN,NaN],tmoy:NaN,vmoyAsp:NaN,vitOk:null,diamOk:isFinite(d)?d>=9:null,vuOk:isFinite(vu)?vu>=50:null};
    if(ess.every(isFinite)&&ess[0]>0){ o.vmoy=mean(ess); const m=o.vmoy; o.sd=Math.sqrt(mean(ess.map(x=>(x-m)**2))); o.rep=o.sd/m; o.repOk=o.rep<=0.05 }  // STDEVP / moyenne
    if(tps.some(x=>x>0)) o.tmoy=mean(tps.filter(x=>x>0));
    if(isFinite(L)&&L>0){ o.vit=tps.map(x=>x>0?L/x:NaN); const v=o.vit.filter(isFinite); if(v.length===3){ o.vmoyAsp=mean(v); o.vitOk=o.vmoyAsp>=0.5 } }
    return o;
  }
  // mode « debit » : F en m³ par prélèvement ; mode « temps » : un prélèvement toutes les T minutes
  function prelJ2(p,V){
    const mode=p.asserv==="Temps"?"temps":p.asserv==="Débit"?"debit":"aucun";
    const vu=num(p.vu), Vp=num(p.vp), Tp=num(p.tp), Te=num(p.te), nR=num(p.nreel);
    const o={mode,vu,Vp,Tp,Te,F:NaN,V:NaN,N:NaN,nh:NaN,Vt:NaN,ecart:NaN,nhOk:null,ecOk:null,teOk:isFinite(Te)?(Te>=2&&Te<=8):null,nReel:nR};
    if(mode==="debit"){ o.F=num(p.F); o.V=V; if(o.F>0&&isFinite(V)&&V>=0){ const x=V/o.F; o.N=Math.trunc(x); o.nh=o.N/24; if(vu>0) o.Vt=x*(vu/1000) } }
    else if(mode==="temps"){ o.F=num(p.T); o.V=1440; if(o.F>0){ const x=1440/o.F; o.N=Math.trunc(x); o.nh=o.N/24; if(vu>0) o.Vt=x*(vu/1000) } }
    if(isFinite(o.nh)) o.nhOk=o.nh>=4;
    if(o.Vt>0&&isFinite(Vp)){ o.ecart=(Vp-o.Vt)/o.Vt; o.ecOk=Math.abs(o.ecart)<=0.10 }
    if(isFinite(nR)&&o.N>0) o.nEcart=(nR-o.N)/o.N;
    return o;
  }

  /* ---------- Transport et laboratoire ---------- */
  function transport(fin,tr){
    const r=+tr.recep, a=+tr.mise, c=+tr.constit;
    const o={fin,recep:isFinite(r)?r:NaN,mise:isFinite(a)?a:NaN,constit:isFinite(c)?c:NaN,r24:null,a24:null,errs:[]};
    if(isFinite(o.recep)){ o.r24=o.recep-fin<=DAY; if(o.recep<fin) o.errs.push("la réception au laboratoire est antérieure à la fin du bilan") }
    if(isFinite(o.mise)){ o.a24=o.mise-fin<=DAY; if(isFinite(o.recep)&&o.mise<o.recep) o.errs.push("la mise en analyse est antérieure à la réception") }
    if(isFinite(o.constit)&&o.constit<fin) o.errs.push("la constitution des échantillons est antérieure à la fin du cycle d'échantillonnage");
    return o;
  }

  /* ---------- Analyses, charges, rendements, conformité ---------- */
  const PAR=[
    {k:"ph",t:"pH",u:"",charge:false},
    {k:"dbo5",t:"DBO5",u:"mg O2/L",charge:true},
    {k:"dco",t:"DCO",u:"mg O2/L",charge:true},
    {k:"mes",t:"MES",u:"mg/L",charge:true},
    {k:"ntk",t:"NTK",u:"mg N/L",charge:true},
    {k:"nh4",t:"N-NH4",u:"mg N-NH4/L",charge:true},
    {k:"no2",t:"N-NO2",u:"mg N-NO2/L",charge:true,noRend:true},
    {k:"no3",t:"N-NO3",u:"mg N-NO3/L",charge:true,noRend:true},
    {k:"ngl",t:"NGL",u:"mg N/L",charge:true},
    {k:"pt",t:"Ptot",u:"mg P/L",charge:true},
    {k:"cond",t:"Conductivité",u:"µS/cm",charge:false},
    {k:"temp",t:"Température",u:"°C",charge:false,noIn:true}];
  // exigences par défaut : arrêté du 21 juillet 2015 modifié, STEU < 120 kg DBO5/j (concentration OU rendement ; valeurs rédhibitoires)
  const NORM_DEF={dbo5:{c:"35",r:"60",rd:"70"},dco:{c:"200",r:"60",rd:"400"},mes:{c:"",r:"50",rd:"85"}};
  function ngl(m){ const a=conc(m.ntk),b=conc(m.no2),c=conc(m.no3); if(!(ok(a)&&ok(b)&&ok(c))) return null;
    return {v:a.v+b.v+c.v,lt:a.lt&&b.lt&&c.lt,auto:true} }
  function analyses(A,Ve,Vs,cap,ratios,mode){
    A=A||{}; const E=A.e||{}, S=A.s||{}, N=A.norm||{};
    const rows=PAR.map(p=>{
      let ce=p.noIn?null:conc(E[p.k]), cs=conc(S[p.k]);
      if(p.k==="ngl"){ if(ce==null) ce=ngl(E); if(cs==null) cs=ngl(S) }
      const fe=p.charge&&ok(ce)&&isFinite(Ve)?ce.v*Ve/1000:null, fs=p.charge&&ok(cs)&&isFinite(Vs)?cs.v*Vs/1000:null;
      let rend=null, rendGt=false;
      if(p.charge&&!p.noRend&&fe!=null&&fe>0&&!ce.lt&&fs!=null){ rend=(fe-fs)/fe; rendGt=!!cs.lt }
      const n=N[p.k]||{}, cmax=num(n.c), rmin=num(n.r), rd=num(n.rd);
      let conf=null, cOk=null, rOk=null, rdOk=null;
      const has=isFinite(cmax)||isFinite(rmin)||isFinite(rd);
      if(has&&ok(cs)){
        if(isFinite(cmax)) cOk=cs.v<=cmax?true:(cs.lt?null:false);
        if(isFinite(rmin)) rOk=rend==null?null:(rend*100>=rmin-1e-9?true:(rendGt?null:false));
        if(isFinite(rd)) rdOk=cs.v<=rd?true:(cs.lt?null:false);
        const set=[isFinite(cmax)?cOk:undefined,isFinite(rmin)?rOk:undefined].filter(x=>x!==undefined);
        if(rdOk===false) conf=false;
        else if(mode==="et"){ conf=set.some(x=>x===false)?false:set.every(x=>x===true)?true:null; if(!set.length) conf=rdOk }
        else { conf=set.some(x=>x===true)?true:(set.length&&set.every(x=>x===false))?false:null; if(!set.length) conf=rdOk }
      }
      return {p,ce,cs,fe,fs,rend,rendGt,cmax,rmin,rd,conf,cOk,rOk,rdOk,bad:!!((ce&&ce.bad)||(cs&&cs.bad))};
    });
    const by={}; rows.forEach(r=>by[r.p.k]=r);
    const g=k=>by[k].ce&&ok(by[k].ce)&&!by[k].ce.lt?by[k].ce.v:NaN;
    const dbo=g("dbo5"), dco=g("dco"), mes=g("mes"), ntk=g("ntk"), pt=g("pt");
    const ratios_={dcoDbo:dbo>0&&isFinite(dco)?dco/dbo:NaN, mesDbo:dbo>0&&isFinite(mes)?mes/dbo:NaN,
      ntkR:dbo>0&&isFinite(ntk)?ntk/dbo*100:NaN, ptR:dbo>0&&isFinite(pt)?pt/dbo*100:NaN};
    ratios_.nutOk=isFinite(ratios_.ntkR)&&isFinite(ratios_.ptR)?(ratios_.ntkR>=5&&ratios_.ptR>=1):null;
    // taux de charge : capacité réglementaire si elle est renseignée, sinon capacité constructeur
    const tc={};
    const kg=cap.kg, qn=cap.q, eh=cap.eh;
    tc.hydE=qn>0&&isFinite(Ve)?Ve/qn:NaN; tc.hydS=qn>0&&isFinite(Vs)?Vs/qn:NaN;
    tc.dboE=kg>0&&by.dbo5.fe!=null?by.dbo5.fe/kg:NaN; tc.dboS=kg>0&&by.dbo5.fs!=null?by.dbo5.fs/kg:NaN;
    const kgDco=eh>0?eh*ratios.dco/1000:NaN;
    tc.dcoE=kgDco>0&&by.dco.fe!=null?by.dco.fe/kgDco:NaN; tc.dcoS=kgDco>0&&by.dco.fs!=null?by.dco.fs/kgDco:NaN; tc.kgDco=kgDco;
    const ehOrg=by.dbo5.fe!=null?by.dbo5.fe*1000/60:NaN, ehHyd=isFinite(Ve)?Ve*1000/ratios.vol:NaN;
    const anyIn=rows.some(r=>r.fe!=null), anyOut=rows.some(r=>r.fs!=null);
    const evals=rows.filter(r=>r.conf!==null);
    const global=!evals.length?null:evals.some(r=>r.conf===false)?false:rows.some(r=>(isFinite(r.cmax)||isFinite(r.rmin)||isFinite(r.rd))&&ok(r.cs)&&r.conf===null)?null:true;
    return {rows,by,ratios:ratios_,tc,ehOrg,ehHyd,anyIn,anyOut,global,bad:rows.some(r=>r.bad)};
  }

  return {H,DAY,num,conc,ok,vAt,defaultStart,window24,sampleAt,debitRow,debitTable,validite,prelJ1,prelJ2,transport,PAR,NORM_DEF,analyses,mean,qLaw};
  // débit théorique d'une loi hauteur/débit (table de points) : interpolation linéaire ; NaN hors table
  function qLaw(pts,h){ if(!pts||pts.length<2||!isFinite(h)) return NaN; if(h<pts[0][0]||h>pts[pts.length-1][0]) return NaN;
    for(let i=1;i<pts.length;i++) if(h<=pts[i][0]){ const [h0,q0]=pts[i-1],[h1,q1]=pts[i]; return h1===h0?q1:q0+(q1-q0)*(h-h0)/(h1-h0) } return NaN }
})();
if(typeof module!=="undefined") module.exports=B24C;
