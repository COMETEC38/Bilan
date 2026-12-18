/* ================= Bilan 24 h réglementaire : modèle complet du bilan =================
   À partir de la saisie (brouillon « d ») et de l'enregistrement (« ctx »), construit TOUTES les valeurs du rapport
   et des fiches : valeurs saisies, sinon valeurs automatiques (calculées ou proposées). Sans DOM : testé à part. */
const B24M=(()=>{
  const C=(typeof B24C!=="undefined")?B24C:require("./b24core.js");
  const PTS={A3:"Entrée station (A3)",A4:"Sortie station (A4)",A2:"By-pass en tête de station (A2)",A5:"By-pass en cours de traitement (A5)"};
  const PTS_SYN={A3:"ENTREE STATION (POINT SANDRE A3)",A4:"SORTIE STATION (POINT SANDRE A4)",A2:"BY-PASS EN-TETE (POINT SANDRE A2)",A5:"BY-PASS EN COURS DE TRAITEMENT (POINT SANDRE A5)"};
  const p2=n=>String(n).padStart(2,"0");
  const dts=ms=>{ if(!isFinite(ms)) return ""; const x=new Date(ms); return `${p2(x.getUTCDate())}/${p2(x.getUTCMonth()+1)}/${x.getUTCFullYear()} à ${p2(x.getUTCHours())}h${p2(x.getUTCMinutes())}` };
  const dsh=ms=>{ const x=new Date(ms); return `${p2(x.getUTCDate())}/${p2(x.getUTCMonth()+1)}/${String(x.getUTCFullYear()).slice(2)} ${p2(x.getUTCHours())}:${p2(x.getUTCMinutes())}` };
  const ds=ms=>{ if(!isFinite(ms)) return ""; const x=new Date(ms); return `${p2(x.getUTCDate())}/${p2(x.getUTCMonth()+1)}/${x.getUTCFullYear()}` };
  const parseDT=v=>{ if(v==null||v==="") return NaN; if(typeof v==="number") return v; const s=String(v); return Date.parse((s.length===16?s+":00":s)+"Z") };
  const fr=(x,dg)=>(x==null||!isFinite(x))?"":x.toLocaleString("fr-FR",{minimumFractionDigits:dg,maximumFractionDigits:dg});
  const r1=x=>isFinite(x)?Math.round(x*10)/10:NaN, r3=x=>isFinite(x)?Math.round(x*1000)/1000:NaN;
  const has=v=>v!=null&&String(v).trim()!=="";
  const gp=(o,p)=>p.split(".").reduce((a,k)=>a==null?undefined:a[k],o);

  function model(d,ctx){
    const A={}; // valeurs automatiques : chemin → valeur proposée
    const ev=(p,auto)=>{ if(auto!==undefined&&auto!==null&&auto!==""&&!(typeof auto==="number"&&!isFinite(auto))) A[p]=auto; const v=gp(d,p); return has(v)?v:(A[p]!==undefined?A[p]:"") };
    const M={A,ev,PTS,PTS_SYN,dts,ds,fr,warn:[],todo:[]};
    const rec=d.rec&&d.rec.pt==="A4"?"A4":"A3", oth=rec==="A3"?"A4":"A3";
    M.rec=rec; M.oth=oth;
    /* ---- fenêtre de 24 h et volumes */
    const n=ctx.t.length, step=ctx.step;
    const def=C.defaultStart(ctx.t,step);
    const start=isFinite(parseDT(d.win&&d.win.start))?parseDT(d.win.start):def;
    A["win.start"]=def;
    const W=C.window24(ctx.t,ctx.V,ctx.q,step,start); M.win=W;
    M.fileStart=ctx.t[0]; M.fileEnd=ctx.t[n-1]; M.defStart=def;
    M.period=W.ok?`du ${dts(W.start)} au ${dts(W.end)}`:"";
    const other=(d.rec&&d.rec.other)||"same";
    const Vrec=W.ok?W.v24:NaN, Voth=other==="same"?Vrec:other==="manual"?C.num(d.rec.otherV):NaN;
    M.V={A3:rec==="A3"?Vrec:Voth,A4:rec==="A4"?Vrec:Voth,A2:C.num(gp(d,"P.A2.v")),A5:C.num(gp(d,"P.A5.v"))};
    M.other=other;
    // débits horaires (m³/h = volume de chaque heure) ; le second point : identiques en canal unique, sinon non mesurés heure par heure
    M.hours=(W.hours||[]).map(h=>{ const a=new Date(h.a).getUTCHours(), b=(a+1)%24;
      const lab=`${a} à ${b===0?24:b} h`;
      const v=r3(h.v); return {a:h.a,b:h.b,lab,[rec]:v,[oth]:other==="same"?v:NaN} });
    M.qmoy=W.ok?W.qmoy:NaN;
    /* ---- loi hauteur/débit */
    const law=ctx.law&&ctx.law.pts&&ctx.law.pts.length>=2?ctx.law:null; M.law=law;
    /* ---- points de mesure */
    const P=d.P||{}; M.P={};
    for(const k of ["A3","A4","A2","A5"]){ const p=P[k]||{};
      const o={k,lab:PTS[k],deb:ev(`P.${k}.deb`,k==="A2"||k==="A5"?"NON":(k===rec||other==="same"?"OUI":"")),prel:ev(`P.${k}.prel`,k==="A2"||k==="A5"?"NON":"")};
      o.debType=ev(`P.${k}.debType`,k===rec||(other==="same"&&k===oth)?(k===rec?"Débitmètre bulle à bulle BUL'R2 sur canal de mesure":`Débitmètre commun au point ${rec} (canal unique)`):"");
      o.prelType=ev(`P.${k}.prelType`); o.asserv=ev(`P.${k}.asserv`,o.prel==="OUI"?"Débit":"");
      o.F=ev(`P.${k}.F`); o.T=ev(`P.${k}.T`); o.vu=ev(`P.${k}.vu`); o.empl=ev(`P.${k}.empl`); o.com=ev(`P.${k}.com`);
      o.asservTxt=o.asserv==="Débit"&&has(o.F)?`1 prélèv. tous les ${fr(C.num(o.F),C.num(o.F)<1?3:2).replace(/,?0+$/,"").replace(/,$/,"")} m³`:o.asserv==="Temps"&&has(o.T)?`1 prélèv. toutes les ${o.T} min`:o.asserv==="Ponctuel"?"Prélèvement ponctuel":"";
      o.vuTxt=has(o.vu)?`${o.vu} ml`:"";
      o.active=o.deb==="OUI"||o.prel==="OUI";
      M.P[k]=o }
    /* ---- fiche débitmètre (point enregistré) */
    const dj=d.dj||{}; const F={};
    const lawQmax=law?law.pts[law.pts.length-1][1]:NaN;
    F.equip=ev("dj.equip","Débitmètre bulle à bulle BUL'R2"); F.plage=ev("dj.plage",isFinite(lawQmax)?`0 à ${fr(lawQmax,lawQmax<10?2:1)}`:"");
    F.qmoy=ev("dj.qmoy",isFinite(M.qmoy)?r3(M.qmoy):""); F.capteur=ev("dj.capteur","Bulle à bulle (capteur de pression)");
    F.adapte=ev("dj.adapte","OUI"); F.loi=ev("dj.loi",law?law.name:""); F.ctrl=ev("dj.ctrl","Réglet"); F.entretien=ev("dj.entretien");
    F.freq=ev("dj.freq"); F.planeite=ev("dj.planeite"); F.position=ev("dj.position"); F.fhyd=ev("dj.fhyd"); F.coherente=ev("dj.coherente");
    F.ctrlAdapte=ev("dj.ctrlAdapte"); F.plageH=ev("dj.plageH",W.ok?`${dts(W.start)} au ${dts(W.end)}`:""); F.lastVerif=ev("dj.lastVerif"); F.lastEtal=ev("dj.lastEtal");
    F.matCtrl=ev("dj.matCtrl","Réglet gradué");
    M.F=F;
    const rowsOf=(key,signed)=>{
      const R=((dj[key]||{}).rows||[]).slice(0,4); while(R.length<4) R.push({});
      const out=R.map((r,i)=>{ const base=`dj.${key}.rows.${i}`, t=parseDT(r.t), ix=C.sampleAt(ctx.t,step,t);
        const aS=ix>=0?r1(ctx.h[ix]):NaN, aQ=ix>=0&&ctx.hasQ?r3(ctx.qo[ix]):NaN, reg=C.num(r.reglet), aT=law&&isFinite(reg)?r3(C.qLaw(law.pts,reg)):NaN;
        if(isFinite(aS)) A[base+".sonde"]=aS; if(isFinite(aQ)) A[base+".qlu"]=aQ; if(isFinite(aT)) A[base+".qth"]=aT;
        const pick=(k,a)=>has(r[k])?C.num(r[k]):a;
        const o=C.debitRow({reglet:r.reglet,sonde:pick("sonde",aS),qth:pick("qth",aT),qlu:pick("qlu",aQ)},signed);
        o.t=t; o.ix=ix; o.tSample=ix>=0?ctx.t[ix]:NaN; o.timeBad=isFinite(t)&&ix<0; o.lawOut=law&&isFinite(reg)&&!isFinite(aT);
        return o });
      const T=C.debitTable([],signed); T.rows=out; const used=out.filter(o=>o.hOk!==null||o.qOk!==null);
      T.bad=used.some(o=>o.hOk===false||o.qOk===false); T.nH=out.filter(o=>o.hOk!==null).length; T.nQ=out.filter(o=>o.qOk!==null).length;
      T.status=!used.length?"vide":T.bad?"ko":(T.nH&&T.nQ?"ok":"partiel"); return T };
    M.j1=rowsOf("j1",false); M.j2=rowsOf("j2",false); M.rc=rowsOf("rc",true);
    const firstT=tb=>{ const x=tb.rows.find(o=>isFinite(o.t)); return x?x.t:NaN };
    M.j1dt=isFinite(parseDT(gp(d,"dj.j1.dt")))?parseDT(gp(d,"dj.j1.dt")):firstT(M.j1); A["dj.j1.dt"]=firstT(M.j1);
    M.j2dt=isFinite(parseDT(gp(d,"dj.j2.dt")))?parseDT(gp(d,"dj.j2.dt")):firstT(M.j2); A["dj.j2.dt"]=firstT(M.j2);
    const j1hKo=M.j1.rows.some(o=>o.hOk===false), j1qKo=M.j1.rows.some(o=>o.qOk===false);
    M.recSonde=ev("dj.recSonde",M.j1.status==="vide"?"":j1hKo?"OUI":"NON"); M.recLoi=ev("dj.recLoi",M.j1.status==="vide"?"":j1qKo?"OUI":"NON");
    M.rcNeeded=M.recSonde==="OUI"||M.recLoi==="OUI";
    // après recalage, les essais de fin de bilan font foi ; sans recalage, J1 doit être conforme
    M.debJ1ok=M.j1.status==="ok"||(M.rcNeeded&&M.rc.status==="ok");
    M.validite=C.validite(M.j2);
    /* ---- préleveurs */
    const pr=d.pr||{}; M.pr={};
    for(const k of ["A3","A4","A2","A5"]){ const P_=M.P[k]; if(P_.prel!=="OUI") continue; const b=`pr.${k}`;
      const o={k,lab:PTS[k]};
      o.implant=ev(`${b}.implant`,P_.empl); o.asservTxt=ev(`${b}.asservTxt`,P_.asserv==="Débit"?`Débit (1 prélèvement / ${has(P_.F)?P_.F+" m³":"… m³"})`:P_.asserv==="Temps"?`Temps (1 prélèvement / ${has(P_.T)?P_.T+" min":"… min"})`:P_.asserv||"");
      for(const f of ["marque","type","flacons","bol","flacon","refrig","propTuyau","crepine","propCrepine"]) o[f]=ev(`${b}.${f}`);
      o.longueur=ev(`${b}.longueur`); o.diam=ev(`${b}.diam`); o.haut=ev(`${b}.haut`); o.vprog=ev(`${b}.vprog`,P_.vu);
      const q=pr[k]||{};
      o.j1=C.prelJ1({ess:q.ess||[],tps:q.tps||[],longueur:o.longueur,diam:o.diam,vu:o.vprog});
      const Vp=M.V[k];
      o.V=ev(`${b}.V`,isFinite(Vp)?r3(Vp):"");
      o.j2=C.prelJ2({asserv:P_.asserv,F:P_.F,T:P_.T,vu:P_.vu,vp:q.vp,tp:q.tp,te:q.te},P_.asserv==="Temps"?1440:C.num(o.V));
      o.tp=q.tp; o.te=q.te; o.vp=q.vp; o.duree=24; o.plage=W.ok?`${dts(W.start)} au ${dts(W.end)}`:""; o.plageC=W.ok?`${dsh(W.start)} – ${dsh(W.end)}`:"";
      o.j1ok=[o.j1.repOk,o.j1.vitOk,o.j1.diamOk,o.j1.vuOk].every(x=>x!==false)&&[o.j1.repOk,o.j1.vitOk].every(x=>x===true);
      o.j2ok=P_.asserv==="Ponctuel"?null:(o.j2.nhOk!==false&&o.j2.ecOk!==false&&o.j2.teOk!==false&&o.j2.ecOk===true);
      M.pr[k]=o }
    /* ---- conditions de mesure */
    const cd=d.cond||{};
    M.cond={rencontres:ev("cond.rencontres"),techs:ev("cond.techs",gp(d,"org.agent")||""),meteo:ev("cond.meteo"),impact:ev("cond.impact"),pluie:ev("cond.pluie"),
      tExt:ev("cond.tExt"),dA2:ev("cond.dA2",M.P.A2.deb==="OUI"||M.P.A2.prel==="OUI"?"":"NON"),dA5:ev("cond.dA5",M.P.A5.deb==="OUI"||M.P.A5.prel==="OUI"?"":"NON"),obs:ev("cond.obs")};
    /* ---- transport et laboratoire */
    const tr=d.tr||{};
    const T=C.transport(W.ok?W.end:NaN,{recep:parseDT(tr.recep),mise:parseDT(tr.mise),constit:parseDT(tr.constit)}); M.tr=T;
    const tRec=C.num(tr.temp);
    M.trv={isotherme:ev("tr.isotherme"),lab:ev("tr.lab"),agree:ev("tr.agree"),accred:ev("tr.accred"),tempOk:ev("tr.tempOk",isFinite(tRec)?(tRec>=2&&tRec<=8?"OUI":"NON"):""),
      stab:ev("tr.stab",T.a24===true?"Sans objet":""),constitTxt:ev("tr.constitTxt"),com:ev("tr.com")};
    /* ---- analyses */
    const cap={eh:C.num(gp(d,"st.regEH"))>0?C.num(d.st.regEH):C.num(gp(d,"st.capEH")),kg:C.num(gp(d,"st.regKg"))>0?C.num(d.st.regKg):C.num(gp(d,"st.capKg")),q:C.num(gp(d,"st.regQ"))>0?C.num(d.st.regQ):C.num(gp(d,"st.qnom"))};
    if(!(cap.kg>0)&&cap.eh>0) cap.kg=cap.eh*0.06; // 1 EH = 60 g DBO5/j
    for(const [e,k] of [["capEH","capKg"],["regEH","regKg"]]){ const x=C.num(gp(d,"st."+e)); if(x>0) A["st."+k]=Math.round(x*0.06*10)/10 }
    M.cap=cap;
    const an=d.an||{}; M.an=C.analyses({e:an.e||{},s:an.s||{},norm:an.norm||C.NORM_DEF},M.V.A3,M.V.A4,cap,{dco:(ctx.ratios&&ctx.ratios.dco)||120,vol:(ctx.ratios&&ctx.ratios.vol)||150},an.mode==="et"?"et":"ou");
    for(const w of ["e","s"]){ const c=M.an.by.ngl[w==="e"?"ce":"cs"]; if(c&&c.auto) A[`an.${w}.ngl`]=(c.lt?"<":"")+String(Math.round(c.v*100)/100).replace(".",",") }
    M.bypass={};
    for(const k of ["A2","A5"]){ const e=(an.b||{})[k]||{}; if(!(M.P[k].active)) continue;
      M.bypass[k]=C.analyses({e,s:{},norm:{}},M.V[k],NaN,cap,{dco:(ctx.ratios&&ctx.ratios.dco)||120,vol:(ctx.ratios&&ctx.ratios.vol)||150},"ou") }
    /* ---- synthèse par point : réponses proposées d'après les fiches */
    const yn=b=>b===true?"OUI":b===false?"NON":"";
    const anyOpen=ctx.openAnoms||0;
    M.syn={};
    for(const k of ["A3","A4","A2","A5"]){ const P_=M.P[k]; if(!(k==="A3"||k==="A4"||P_.active)) continue; const b=`syn.${k}`, s={k,title:PTS_SYN[k]};
      const debHere=k===rec||(k===oth&&other==="same"), debSO=P_.deb!=="OUI"&&!debHere;
      s.dInst=ev(`${b}.dInst`,debSO?"Sans objet":debHere?(M.j1.status==="vide"?"":yn(M.debJ1ok)):"");
      s.dDys=ev(`${b}.dDys`,debSO?"Sans objet":debHere?(M.j2.status==="ko"?"OUI":(M.j2.status==="ok"&&!anyOpen?"NON":"")):"");
      s.dDysTxt=ev(`${b}.dDysTxt`,debHere&&M.j2.status==="ko"?"Écart constaté lors des essais de validation de fin de bilan (voir fiche J2).":"");
      const p=M.pr[k];
      s.pInst=ev(`${b}.pInst`,!p?"Sans objet":(p.j1.repOk===null&&p.j1.vitOk===null?"":yn(p.j1ok)));
      s.pDys=ev(`${b}.pDys`,!p?"Sans objet":(p.j2ok===null?"":p.j2ok?"NON":"OUI"));
      s.pDysTxt=ev(`${b}.pDysTxt`,p&&p.j2ok===false?[p.j2.ecOk===false?`écart de volume prélevé de ${fr(p.j2.ecart*100,1)} % (tolérance ± 10 %)`:"",p.j2.nhOk===false?`fréquence de ${fr(p.j2.nh,1)} prélèvements par heure (minimum 4)`:"",p.j2.teOk===false?`température du préleveur de ${fr(p.j2.Te,1)} °C (5 ± 3 °C attendus)`:""].filter(Boolean).join(" ; ").replace(/^./,c=>c.toUpperCase())+".":"");
      s.ech=ev(`${b}.ech`,!p?"Sans objet":"");
      s.froid=ev(`${b}.froid`,!p?"Sans objet":M.trv.tempOk==="NON"||(p.j2.teOk===false)?"NON":(M.trv.tempOk==="OUI"&&M.trv.isotherme!=="NON"&&p.j2.teOk!==false?"OUI":""));
      s.recep=ev(`${b}.recep`,!p?"Sans objet":yn(T.r24));
      s.accr=ev(`${b}.accr`,!p?"Sans objet":M.trv.agree);
      s.mise=ev(`${b}.mise`,!p?"Sans objet":yn(T.a24));
      s.stab=ev(`${b}.stab`,!p?"Sans objet":T.a24===true?"Sans objet":"");
      const pb=[s.dInst==="NON"&&"débitmètre non conforme à l'installation",s.dDys==="OUI"&&"dysfonctionnement de la mesure de débit",s.pInst==="NON"&&"préleveur non conforme à l'installation",s.pDys==="OUI"&&"dysfonctionnement du prélèvement",s.froid==="NON"&&"rupture de la chaîne du froid",s.recep==="NON"&&"réception au laboratoire au-delà de 24 heures",s.mise==="NON"&&s.stab!=="OUI"&&"mise en analyse au-delà de 24 heures sans stabilisation"].filter(Boolean);
      s.faits=ev(`${b}.faits`,(debSO&&!p)?"Aucun équipement à ce point pendant le bilan.":pb.length?`Points à signaler : ${pb.join(", ")}.`:"Aucun problème n'a été rencontré pendant le bilan 24 heures : le matériel a fonctionné correctement et les essais de validation sont conformes.");
      s.problems=pb; M.syn[k]=s }
    /* ---- textes de la partie 4 */
    const rows=M.an.rows.filter(r=>r.conf!==null);
    const ko=rows.filter(r=>r.conf===false);
    const mil=[gp(d,"st.milieuType"),gp(d,"st.milieuNom")].filter(has).join(" – ");
    const crit=r=>[isFinite(r.cmax)?`${fr(r.cmax,0)} mg/l`:"",isFinite(r.rmin)?`${fr(r.rmin,0)} %`:""].filter(Boolean).join(M.an.mode==="et"?" et ":" ou ");
    const desc=r=>`${r.p.t} : ${r.cs.lt?"< ":""}${fr(r.cs.v,r.cs.v<10?1:0)} mg/l${r.rend!=null?`, rendement ${r.rendGt?"> ":""}${fr(r.rend*100,1)} %`:""} (exigence ${crit(r)}${isFinite(r.rd)?`, valeur rédhibitoire ${fr(r.rd,0)} mg/l`:""})`;
    M.t41=ev("concl.t41",!rows.length?"":`Le milieu récepteur est ${mil||"…"}. ${ko.length?`Pendant le bilan 24 heures, les exigences de rejet de l'arrêté préfectoral n'ont pas été respectées pour : ${ko.map(desc).join(" ; ")}.`:`Pendant le bilan 24 heures, les valeurs maximales de rejet et les rendements minimaux exigés ont été respectés (${rows.map(r=>r.p.t).join(", ")}).`}`);
    const cond=[M.cond.meteo,gp(d,"cond.nappe")].filter(has).join(" – ").toLowerCase();
    M.tauxOrg=M.an.tc.dboE, M.tauxHyd=M.an.tc.hydE;
    M.t42=ev("concl.t42",isFinite(M.tauxOrg)||isFinite(M.tauxHyd)?`Lors de ce bilan d'autosurveillance${cond?` (${cond})`:""}, la station a fonctionné à :\n- ${isFinite(M.tauxOrg)?fr(M.tauxOrg*100,0):"…"} % de sa capacité organique ;\n- ${isFinite(M.tauxHyd)?fr(M.tauxHyd*100,0):"…"} % de sa capacité hydraulique.`:"");
    /* ---- visite, titre */
    const j1d=isFinite(M.j1dt)?M.j1dt:W.start, j2d=isFinite(M.j2dt)?M.j2dt:W.end;
    M.visit=isFinite(j1d)&&isFinite(j2d)?`Visite réalisée du ${ds(j1d)} au ${ds(j2d)}`:"";
    M.j1day=j1d; M.j2day=j2d;
    return M;
  }

  /* Liste de contrôle avant génération : [niveau "ko" | "warn", message, étape] */
  function checklist(d,M){
    const L=[], add=(l,m,s)=>L.push({l,m,s});
    if(!has(gp(d,"st.nom"))) add("warn","Nom de la station non renseigné",0);
    if(!has(gp(d,"st.sandre"))) add("warn","Code SANDRE de la station non renseigné",0);
    if(!(M.cap.kg>0)) add("warn","Capacité de la station (EH ou kg DBO5/j) non renseignée : pas de taux de charge organique",0);
    if(!(M.cap.q>0)) add("warn","Débit nominal non renseigné : pas de taux de charge hydraulique",0);
    if(!M.win.ok) add("ko","La période de 24 heures n'est pas entièrement couverte par l'enregistrement",2);
    if(M.other==="manual"&&!isFinite(M.V[M.oth])) add("warn",`Volume 24 h du point ${M.oth} à saisir`,1);
    if(!M.law) add("warn","Aucune table hauteur/débit du site : débits théoriques des fiches à saisir à la main",3);
    if(M.j1.status==="vide") add("ko","Essais initiaux du débitmètre (J1) non saisis",3);
    else if(M.j1.status==="partiel") add("warn","Essais initiaux du débitmètre (J1) incomplets (hauteur et débit)",3);
    if(M.j1.status==="ko"&&!M.rcNeeded) add("warn","Écart J1 > tolérance : indiquez si un recalage a été fait",3);
    if(M.j2.status==="vide") add("ko","Essais de fin de bilan du débitmètre (J2) non saisis",3);
    else if(M.j2.status==="partiel") add("warn","Essais de fin de bilan (J2) incomplets (hauteur et débit)",3);
    for(const r of [...M.j1.rows,...M.j2.rows,...M.rc.rows]) if(r.timeBad){ add("warn","Une heure d'essai est hors de l'enregistrement : la valeur de la sonde est à saisir",3); break }
    for(const r of [...M.j1.rows,...M.j2.rows,...M.rc.rows]) if(r.lawOut){ add("warn","Une hauteur de réglet est hors de la table hauteur/débit : débit théorique à saisir",3); break }
    const prs=Object.values(M.pr);
    if(!prs.length) add("warn","Aucun préleveur déclaré (étape Points de mesure)",1);
    for(const p of prs){
      if(p.j1.repOk===null) add("ko",`Préleveur ${p.k} : essais de volume (J1) non saisis`,4);
      if(p.j1.vitOk===null) add("warn",`Préleveur ${p.k} : vitesse d'aspiration (J1) non saisie`,4);
      if(M.P[p.k].asserv==="Débit"&&!(C.num(M.P[p.k].F)>0)) add("ko",`Préleveur ${p.k} : volume d'asservissement F (m³) non renseigné`,1);
      if(M.P[p.k].asserv==="Temps"&&!(C.num(M.P[p.k].T)>0)) add("ko",`Préleveur ${p.k} : intervalle de prélèvement (min) non renseigné`,1);
      if(!(C.num(M.P[p.k].vu)>0)) add("ko",`Préleveur ${p.k} : volume unitaire (ml) non renseigné`,1);
      if(M.P[p.k].asserv!=="Ponctuel"&&p.j2.ecOk===null) add("ko",`Préleveur ${p.k} : volume prélevé en 24 h (J2) non saisi`,4);
      if(p.j2.teOk===null) add("warn",`Préleveur ${p.k} : température de l'étalon (J2) non saisie`,4);
    }
    if(!isFinite(M.tr.recep)) add("warn","Date et heure de réception au laboratoire non saisies",6);
    if(!isFinite(M.tr.mise)) add("warn","Date et heure de mise en analyse non saisies",6);
    for(const e of M.tr.errs) add("ko","Transport : "+e,6);
    if(!M.an.anyIn) add("ko","Aucune analyse d'entrée saisie",7);
    if(!M.an.anyOut) add("warn","Aucune analyse de sortie saisie : pas de rendement ni de conformité",7);
    if(M.an.bad) add("ko","Une valeur d'analyse est illisible (nombre attendu, « < » accepté)",7);
    if(!has(M.cond.meteo)) add("warn","Conditions météorologiques non renseignées",5);
    for(const s of Object.values(M.syn)) for(const [f,l] of [["dInst","débitmètre installé selon les règles de l'art"],["dDys","dysfonctionnement du débitmètre"],["pInst","préleveur installé selon les règles de l'art"],["pDys","dysfonctionnement du préleveur"],["ech","constitution des échantillons"],["froid","chaîne du froid"]])
      if(!has(s[f])){ add("warn",`Synthèse ${s.k} : « ${l} » sans réponse`,8); break }
    return L;
  }
  return {model,checklist,PTS,PTS_SYN,dts,ds,parseDT,fr};
})();
if(typeof module!=="undefined") module.exports=B24M;
