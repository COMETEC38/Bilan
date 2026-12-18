/* ================= Bilan 24 h réglementaire : assistant =================
   Écran plein (comme le simulateur) ouvert depuis un bilan chargé. Tout est calculé par B24M.model à chaque saisie ;
   les valeurs automatiques s'affichent en vert dans les champs et sont remplacées dès que l'on tape par-dessus.
   Brouillon par enregistrement (IndexedDB), organisme et stations mémorisés sur l'appareil. La démonstration n'est jamais mémorisée. */
const B24_TPL="%%B24TPL%%";
const b24DB={p:null,
  open(){ if(!this.p) this.p=new Promise(res=>{ try{ const r=indexedDB.open("cometec-b24",1); r.onupgradeneeded=()=>r.result.createObjectStore("kv"); r.onsuccess=()=>res(r.result); r.onerror=()=>res(null) }catch(e){ res(null) } }); return this.p },
  async get(k){ const db=await this.open(); if(!db) return null; return new Promise(res=>{ try{ const q=db.transaction("kv").objectStore("kv").get(k); q.onsuccess=()=>res(q.result||null); q.onerror=()=>res(null) }catch(e){ res(null) } }) },
  async set(k,v){ const db=await this.open(); if(!db) return; try{ db.transaction("kv","readwrite").objectStore("kv").put(v,k) }catch(e){} },
  async del(k){ const db=await this.open(); if(!db) return; try{ db.transaction("kv","readwrite").objectStore("kv").delete(k) }catch(e){} } };
const b24LS={ get(k,def){ try{ const v=JSON.parse(localStorage.getItem(k)||"null"); return v==null?def:v }catch(e){ return def } }, set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)) }catch(e){ toast("Mémoire de l'appareil pleine : réglages non mémorisés") } } };
const B24={d:null,step:0,M:null,demo:false,chart:null,t:null};
const B24_STEPS=[["Station","Station"],["Points de mesure et matériel","Points"],["Période de 24 heures","Période 24 h"],["Débitmètre : essais J1 et J2","Débitmètre"],["Préleveurs : essais J1 et J2","Préleveurs"],
  ["Conditions de la mesure","Conditions"],["Transport et laboratoire","Transport"],["Analyses et conformité","Analyses"],["Synthèse et conclusions","Synthèse"],["Rapport et fiches","Rapport"]];
const b24gp=(o,p)=>p.split(".").reduce((a,k)=>a==null?undefined:a[k],o);
function b24sp(o,p,v){ const ks=p.split("."); let a=o; for(let i=0;i<ks.length-1;i++){ const k=ks[i]; if(a[k]==null||typeof a[k]!=="object") a[k]=/^\d+$/.test(ks[i+1])?[]:{}; a=a[k] } a[ks[ks.length-1]]=v }
const b24has=v=>v!=null&&String(v).trim()!=="";

/* ---------- ouverture, brouillon, mémorisation ---------- */
function b24On(){ return document.body.classList.contains("onb24") }
function b24Key(){ const d=S.ds; return `${d.fileName}|${d.t[0]}|${d.t.length}` }
function b24Blank(){ return {v:1,fk:b24Key(),t:Date.now(),step:0,org:{},st:{nom:(S.ds.meta&&S.ds.meta.site)||""},rec:{pt:"A3",other:"same"},
  P:{A3:{},A4:{},A2:{},A5:{}},win:{},dj:{j1:{rows:[{},{},{},{}]},rc:{rows:[{},{},{},{}]},j2:{rows:[{},{},{},{}]}},pr:{},cond:{},tr:{},
  an:{e:{},s:{},b:{},norm:JSON.parse(JSON.stringify(B24C.NORM_DEF)),mode:"ou"},syn:{},concl:{}} }
const B24_DESC_DJ=["equip","plage","capteur","adapte","loi","ctrl","entretien","freq","planeite","position","fhyd","coherente","ctrlAdapte","lastVerif","lastEtal","matCtrl"];
const B24_DESC_PR=["implant","marque","type","flacons","bol","flacon","refrig","propTuyau","crepine","propCrepine","longueur","diam","haut"];
function b24Profile(d){ const P={}; for(const k of ["A3","A4","A2","A5"]){ const p=Object.assign({},(d.P||{})[k]); delete p.ph1; delete p.ph2; delete p.v; P[k]=p }
  const dj={}; for(const f of B24_DESC_DJ) if(b24has((d.dj||{})[f])) dj[f]=d.dj[f];
  const pr={}; for(const k in d.pr||{}){ pr[k]={}; for(const f of B24_DESC_PR) if(b24has(d.pr[k][f])) pr[k][f]=d.pr[k][f] }
  return {st:Object.assign({},d.st),rec:Object.assign({},d.rec,{otherV:""}),P,dj,pr,norm:d.an&&d.an.norm,mode:d.an&&d.an.mode,lab:(d.tr||{}).lab,agree:(d.tr||{}).agree,accred:(d.tr||{}).accred,t:Date.now()} }
function b24ApplyProfile(d,pf){ if(!pf) return d; d.st=Object.assign({},pf.st); d.rec=Object.assign({},d.rec,pf.rec); d.P=JSON.parse(JSON.stringify(pf.P||d.P));
  Object.assign(d.dj,pf.dj||{}); for(const k in pf.pr||{}) d.pr[k]=Object.assign({},d.pr[k],pf.pr[k]);
  if(pf.norm) d.an.norm=JSON.parse(JSON.stringify(pf.norm)); if(pf.mode) d.an.mode=pf.mode;
  for(const f of ["lab","agree","accred"]) if(b24has(pf[f])) d.tr[f]=pf[f]; return d }
function b24SaveProfile(){ const d=B24.d; if(B24.demo||!d||!b24has(d.st.nom)) return; const all=b24LS.get("cometecB24Sites",{}); all[d.st.nom.trim()]=b24Profile(d);
  const keys=Object.keys(all).sort((a,b)=>(all[b].t||0)-(all[a].t||0)); for(const k of keys.slice(40)) delete all[k]; b24LS.set("cometecB24Sites",all) }
function b24SaveOrg(){ if(B24.demo||!B24.d) return; b24LS.set("cometecB24Org",B24.d.org) }
function b24Save(){ clearTimeout(B24.t); if(B24.demo||!B24.d) return; B24.t=setTimeout(()=>{ B24.d.t=Date.now(); B24.d.step=B24.step; b24DB.set("d:"+B24.d.fk,B24.d) },350) }
async function showB24(push){
  if(!S.ds){ toast("Ouvrez d'abord l'enregistrement du bilan"); return }
  document.body.classList.remove("onhub","onprod","onsim","onctrl","onhydro"); $("hub").classList.remove("hub-anim"); document.body.classList.add("onb24");
  if(push!==false) try{ history.pushState({b24:1},"") }catch(e){} window.scrollTo({top:0});
  B24.demo=!!S.isExample;
  let d=B24.demo?null:await b24DB.get("d:"+b24Key());
  if(!d||d.v!==1){ d=b24Blank(); if(B24.demo) b24DemoFill(d);
    else { d.org=Object.assign({},b24LS.get("cometecB24Org",{})); const sites=b24LS.get("cometecB24Sites",{}), nm=(d.st.nom||"").trim().toLowerCase();
      const hit=Object.keys(sites).find(k=>k.toLowerCase()===nm); if(hit) b24ApplyProfile(d,sites[hit]) } }
  else d.org=Object.assign({},b24LS.get("cometecB24Org",{}),d.org);
  B24.d=d; b24Go(B24.demo?0:Math.min(d.step||0,B24_STEPS.length-1));
}
$("b24Back").onclick=()=>{ if(history.state&&history.state.b24) history.back(); else enterApp() };

/* ---------- calcul ---------- */
function b24Ctx(){ const d=S.ds, law=S.newLaw||S.siteLaw||null;
  const W=(S.anoms||[]).filter(a=>a.status==="open");
  return {t:d.t,h:d.h,qo:d.qo,V:S.vn,q:S.qn,step:d.step,hasQ:d.hasQ,law:law?{name:law.name,pts:law.pts}:null,ratios:RATIOS,anoms:W,openAnoms:0,fileName:d.fileName} }
function b24Calc(){ const ctx=b24Ctx(); let M=B24M.model(B24.d,ctx);
  if(M.win.ok&&ctx.anoms.length){ const t=ctx.t; ctx.openAnoms=ctx.anoms.filter(a=>t[a.i1]>=M.win.start&&t[a.i0]<=M.win.end).length; if(ctx.openAnoms) M=B24M.model(B24.d,ctx) }
  M.openAnoms=ctx.openAnoms; B24.M=M; return M }

/* ---------- briques d'écran ---------- */
const b24v=p=>{ const v=b24gp(B24.d,p); return v==null?"":String(v) };
const b24fmtA=v=>{ if(v==null||v==="") return ""; if(typeof v==="number") return isFinite(v)?v.toLocaleString("fr-FR",{maximumFractionDigits:3}):""; return String(v) };
function bT(p,label,o={}){ const list=o.list?` list="b24l-${o.list}"`:"";
  return `<label class="sim-field${o.full?" full":""}"><span>${label}${o.hint?` <small class="sim-hint">${o.hint}</small>`:""}</span><span class="sim-in"><input data-p="${p}" type="${o.type||"text"}"${o.dec?' inputmode="decimal"':""}${o.step?` step="${o.step}"`:""} autocomplete="off"${list} value="${esc(b24v(p))}" placeholder="${esc(o.ph||"")}">${o.u?`<em>${o.u}</em>`:""}</span></label>` }
function bN(p,label,u,o={}){ return bT(p,label,Object.assign({dec:1,u},o)) }
function bD(p,label,o={}){ return `<label class="sim-field${o.full?" full":""}"><span>${label}</span><span class="sim-in"><input data-p="${p}" type="datetime-local" step="60" value="${esc(b24v(p).slice(0,16))}"></span>${o.live?`<small class="b24-mini" data-live="${o.live}"></small>`:""}</label>` }
function bA(p,label,o={}){ return `<label class="sim-field full"><span>${label}${o.hint?` <small class="sim-hint">${o.hint}</small>`:""}</span><textarea data-p="${p}" rows="${o.rows||3}" placeholder="${esc(o.ph||"")}">${esc(b24v(p))}</textarea>${o.auto?`<span class="b24-auto-act" data-autoact="${p}"></span>`:""}</label>` }
function bS(p,label,opts,o={}){ const v=b24v(p); return `<label class="sim-field${o.full?" full":""}"><span>${label}</span><span class="sim-in"><select data-p="${p}"><option value="">${o.none||"—"}</option>${opts.map(x=>{ const [val,t]=Array.isArray(x)?x:[x,x]; return `<option value="${esc(val)}"${val===v?" selected":""}>${esc(t)}</option>` }).join("")}</select></span></label>` }
function bY(p,label,o={}){ const opts=o.opts||["OUI","NON"]; return `<div class="b24-yn${o.full?" full":""}"><span>${label}</span><div class="b24-seg" data-seg="${p}" role="group" aria-label="${esc(label)}">${opts.map(x=>`<button type="button" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>` }
const bSec=(title,body,o={})=>`<section class="b24-sec"${o.id?` id="${o.id}"`:""}><h3>${title}${o.small?` <small>${o.small}</small>`:""}${o.pill?` <span class="b24-pill" data-live="${o.pill}"></span>`:""}</h3>${body}</section>`;
const bG=(h,c)=>`<div class="b24-grid${c?" "+c:""}">${h}</div>`;
function bPhoto(p,title,sub){ return `<div class="cv-photo" data-ph="${p}"><div class="cv-ph-head"><b>${title}</b>${sub?`<small>${sub}</small>`:""}</div><div class="b24-ph-box"></div></div>` }
const B24_LISTS={
  expl:["Régie","Délégation de Service Public","Prestation de Service"],
  milieu:["Cours d'eau","Fossé","Plan d'eau","Infiltration dans le sol","Mer / estuaire"],
  trait:["Boues activées en aération prolongée","Filtres plantés de roseaux","Lagunage naturel","Lit bactérien","Disques biologiques","Filtre à sable","Décanteur-digesteur et filtre"],
  boues:["Lits de séchage plantés de roseaux","Lits de séchage","Silo épaississeur","Filtres plantés de roseaux","Évacuation en boues liquides","Sans objet"],
  prel:["Préleveur portable réfrigéré","Préleveur fixe réfrigéré","Préleveur portable à pompe péristaltique","Préleveur portable à dépression"],
  deb:["Canal venturi et débitmètre bulle à bulle","Canal venturi et sonde à ultrasons","Déversoir et sonde à ultrasons","Débitmètre électromagnétique","Canal Parshall et sonde à ultrasons"],
  etat:["Propre","Correct","Sale","Nettoyé avant le bilan"],
  empl:["Poste de relèvement","Canal de mesure d'entrée","Après dégrillage","Canal de mesure de sortie","Sortie clarificateur","Regard de sortie"]};
const b24Lists=()=>Object.entries(B24_LISTS).map(([k,a])=>`<datalist id="b24l-${k}">${a.map(x=>`<option value="${esc(x)}">`).join("")}</datalist>`).join("");

/* ---------- les étapes ---------- */
const B24_R=[];
B24_R[0]=()=>{ const sites=b24LS.get("cometecB24Sites",{}), names=Object.keys(sites).sort((a,b)=>a.localeCompare(b,"fr"));
  return (names.length&&!B24.demo?`<div class="b24-note"><b>Station déjà enregistrée ?</b> <span class="sim-in" style="display:inline-flex;max-width:320px;vertical-align:middle;margin:0 8px"><select id="b24Site"><option value="">Choisir…</option>${names.map(n=>`<option>${esc(n)}</option>`).join("")}</select></span> sa fiche, ses points de mesure et son matériel sont repris en un clic.</div>`:"")
  +bSec("Organisme qui réalise le bilan",`<p class="b24-help">Apparaît sur la page de garde du rapport (en marque blanche : votre nom et votre logo). Mémorisé sur cet appareil pour les prochains bilans.</p>`
    +bG(bT("org.societe","Bureau d'études / exploitant")+bT("org.agent","Agent en charge du bilan")+bT("org.adresse","Adresse")+bT("org.mail","Mail",{type:"email"})+bT("org.tel","Téléphone",{type:"tel"}))
    +`<div class="b24-ph">${bPhoto("org.logo","Votre logo","Facultatif")}</div>`)
  +bSec("1. Descriptif de la STEU",bG(bT("st.nom","Nom de la station")+bT("st.commune","Commune d'implantation")+bT("st.insee","Code INSEE commune",{ph:"5 chiffres"})+bT("st.mo","Maître d'ouvrage")
    +bT("st.sandre","Code SANDRE station",{ph:"ex. 060938999001"})+bT("st.exploitant","Exploitant",{list:"expl"})+bT("st.mes","Date ou période de mise en service")+bT("st.milieuType","Type de milieu récepteur",{list:"milieu"})
    +bT("st.milieuNom","Nom du milieu récepteur")+bS("st.bassin","Bassin agence de l'eau",["Adour-Garonne","Artois-Picardie","Loire-Bretagne","Rhin-Meuse","Rhône-Méditerranée","Corse","Seine-Normandie"])
    +bT("st.arrete","Arrêté préfectoral",{ph:"référence et date"})+bT("st.paramsAP","Paramètres exigés par l'arrêté",{ph:"DBO5, DCO, MES…"})+bT("st.trait","Type de traitement des effluents",{list:"trait"})+bT("st.boues","Type de traitement des boues",{list:"boues"})
    +bS("st.reseau","Type de réseau de collecte majoritaire",["Séparatif","Unitaire","Mixte"])+bY("st.a7","Apports extérieurs acceptés (A7)")+bY("st.a8","Présence REUT (A8)")+bY("st.indus","Industries raccordées"))
    +`<h4 class="b24-h4">Capacités</h4>`+bG(bN("st.capEH","Capacité constructeur","EH")+bN("st.capKg","Capacité constructeur","kg DBO5/j")+bN("st.qnom","Débit nominal temps sec","m³/j")
    +bN("st.regEH","Capacité réglementaire (si différente)","EH")+bN("st.regKg","Capacité réglementaire","kg DBO5/j")+bN("st.regQ","Débit de référence réglementaire","m³/j"),"g3")
    +`<p class="b24-help">Les taux de charge sont calculés sur la capacité réglementaire si elle est renseignée, sinon sur la capacité constructeur (1 EH = 60 g de DBO5 par jour).</p>`
    +`<div class="b24-ph">${bPhoto("st.moLogo","Logo du maître d'ouvrage","Facultatif, page de garde")}</div>`)
  +bSec("2. Fonctionnement de la STEU",bA("st.fonct","Description succincte",{ph:"Filière, ouvrages, positionnement des points de mesure…",rows:4})+`<div class="b24-ph">${bPhoto("st.schema","Schéma, synoptique ou photo","Positionnement des points de mesure")}</div>`) };
B24_R[1]=()=>{ const d=B24.d, M=B24.M, rec=M.rec;
  const pt=k=>{ const P=M.P[k], b=`P.${k}`, deb=P.deb==="OUI", prel=P.prel==="OUI", main=k==="A3"||k==="A4";
    return bSec(M.PTS[k],
      bG(bY(b+".deb","Débitmétrie : équipement présent")+(deb?bT(b+".debType","Type d'équipement",{list:"deb"}):"")
        +(!main&&(deb||prel)?bN(b+".v","Volume 24 h mesuré à ce point","m³"):""))
      +bG(bY(b+".prel","Prélèvement : équipement présent")+(prel?bT(b+".prelType","Type de préleveur",{list:"prel"})+bS(b+".asserv","Type d'asservissement",["Débit","Temps","Ponctuel"])
        +(P.asserv==="Débit"?bN(b+".F","1 prélèvement tous les","m³"):P.asserv==="Temps"?bN(b+".T","1 prélèvement toutes les","min"):"")
        +bN(b+".vu","Volume d'un prélèvement","ml")+bT(b+".empl","Emplacement du point de prélèvement",{list:"empl"}):""))
      +(prel&&P.asserv!=="Ponctuel"?`<p class="b24-note" data-live="freq.${k}"></p>`:"")
      +((main||deb||prel)?bA(b+".com","Commentaire(s)",{rows:2,ph:"Bol de préleveur encrassé, préleveur non réfrigéré, aspect des effluents (couleur, odeur, limpidité)…"}):"")
      +((main||deb||prel)?`<div class="b24-ph">${bPhoto(b+".ph1","Photo : mesure de débit","Annexe 1 du rapport")}${bPhoto(b+".ph2","Photo : point de prélèvement","Annexe 1 du rapport")}</div>`:""),{pill:"pt."+k}) };
  return bSec("Point mesuré par cet enregistrement",`<div class="b24-radio b24-2">${["A3","A4"].map(k=>`<label><input type="radio" name="b24rec" data-p="rec.pt" value="${k}"${rec===k?" checked":""}><span><b>${M.PTS[k]}</b><small>Le débitmètre du bilan est installé ${k==="A3"?"en entrée":"en sortie"} de station.</small></span></label>`).join("")}</div>`
      +`<h4 class="b24-h4">Et le point ${M.oth} ?</h4><div class="b24-radio">${[["same","Canal de mesure unique","Les volumes d'entrée et de sortie sont considérés comme identiques (cahier des charges)."],["manual","Volume mesuré par un autre moyen","Vous saisissez le volume 24 h (débitmètre de la station, second appareil…)."],["none","Non mesuré",""]].map(([v,t,s])=>`<label><input type="radio" name="b24oth" data-p="rec.other" value="${v}"${M.other===v?" checked":""}><span><b>${t}</b>${s?`<small>${s}</small>`:""}</span></label>`).join("")}</div>`
      +(M.other==="manual"?bG(bN("rec.otherV",`Volume 24 h au point ${M.oth}`,"m³")+bT("rec.otherSrc","Origine de la mesure",{ph:"ex. débitmètre de la station"})):""))
    +`<p class="b24-help">Section 3 du rapport (matériel d'autosurveillance) et annexe 1 (photos). Les réglages des préleveurs servent aux fiches J1 / J2.</p>`
    +pt("A3")+pt("A4")+pt("A2")+pt("A5") };
B24_R[2]=()=>{ const M=B24.M;
  return bSec("Début et fin du bilan",`<p class="b24-help">Enregistrement du <b>${fmtDT(M.fileStart)}</b> au <b>${fmtDT(M.fileEnd)}</b> (${fmtDur((M.fileEnd-M.fileStart)/1000)}). Le bilan porte sur 24 heures exactement : choisissez l'heure de démarrage, la fin s'en déduit.</p>`
      +bG(bD("win.start","Démarrage du bilan")+`<div class="sim-field"><span>Fin du bilan</span><div class="b24-fixed" data-live="win.end"></div></div>`)+`<p class="b24-note" data-live="win.status"></p>`)
    +bSec("Débits et volume sur les 24 heures",`<div class="b24-kpis" data-live="win.kpis"></div><div class="b24-chart" id="b24Chart" role="img" aria-label="Débits horaires"></div><div data-live="win.table"></div>`) };
const b24Ess=(key,signed)=>{ const rows=[0,1,2,3].map(i=>{ const b=`dj.${key}.rows.${i}`;
  return `<tr><td><input type="datetime-local" step="60" data-p="${b}.t" value="${esc(b24v(b+".t").slice(0,16))}" aria-label="Heure de l'essai ${i+1}"></td>
  <td><input data-p="${b}.reglet" inputmode="decimal" value="${esc(b24v(b+".reglet"))}" aria-label="Réglet (mm)"></td><td><input data-p="${b}.sonde" inputmode="decimal" value="${esc(b24v(b+".sonde"))}" aria-label="Sonde (mm)"></td>
  <td data-o="${key}.rows.${i}.D|n1"></td><td data-o="${key}.rows.${i}.E|ynbad"></td>
  <td><input data-p="${b}.qth" inputmode="decimal" value="${esc(b24v(b+".qth"))}" aria-label="Débit théorique (m³/h)"></td><td><input data-p="${b}.qlu" inputmode="decimal" value="${esc(b24v(b+".qlu"))}" aria-label="Débit lu (m³/h)"></td>
  <td data-o="${key}.rows.${i}.J|pct1"></td><td data-o="${key}.rows.${i}.K|ynbad"></td></tr>` }).join("");
  return `<div class="b24-tw"><table class="b24-t b24-ess"><thead><tr><th>Heure de l'essai</th><th>Réglet<br>(mm)</th><th>Sonde<br>(mm)</th><th>Écart${signed?"":"<br>(mm)"}</th><th>&gt; 5 mm ?</th><th>Débit théorique<br>(m³/h)</th><th>Débit lu<br>(m³/h)</th><th>Écart à la<br>moyenne</th><th>&gt; 5 % ?</th></tr></thead><tbody>${rows}</tbody></table></div>` };
B24_R[3]=()=>{ const M=B24.M, F="dj";
  return bSec("Débitmètre utilisé pour le bilan",`<p class="b24-help">Fiches « débit à surface libre » J1 et J2 du point <b>${M.PTS[M.rec]}</b>. Les valeurs sur fond vert sont proposées automatiquement ; tapez par-dessus pour les remplacer.</p>`
      +bG(bT(F+".equip","Équipement utilisé pour le bilan")+bT(F+".plage","Plage de mesure",{u:"m³/h"})+bT(F+".qmoy","Débit moyen d'écoulement",{u:"m³/h",dec:1})+bT(F+".capteur","Type de capteur de mesure")
        +bT(F+".loi","Loi hydraulique utilisée")+bT(F+".ctrl","Dispositif de contrôle")+bT(F+".plageH","Plage horaire de mesure")+bT(F+".matCtrl","Matériel de contrôle de la hauteur")
        +bT(F+".position","Positionnement",{ph:"ex. conforme, en amont du col"})+bT(F+".fhyd","Fonctionnement hydraulique",{ph:"ex. écoulement libre, pas de mise en charge"})+bT(F+".entretien","Étanchéité, propreté, entretien",{list:"etat"})+bT(F+".freq","Fréquence de vérification sur site",{ph:"ex. hebdomadaire"})
        +bT(F+".lastVerif","Date de la dernière vérification",{ph:"JJ/MM/AAAA"})+bT(F+".lastEtal","Date du dernier étalonnage",{ph:"JJ/MM/AAAA"}))
      +bG(bY(F+".adapte","Adapté au type d'effluents")+bY(F+".planeite","Planéité, horizontalité")+bY(F+".coherente","Loi hydraulique cohérente")+bY(F+".ctrlAdapte","Dispositif de contrôle adapté"),"g4")
      +`<p class="b24-note" data-live="law"></p>`)
    +bSec("J1 : essais initiaux (pose)",`<p class="b24-help">Pour chaque contrôle, saisissez l'<b>heure</b> et la <b>hauteur lue au réglet</b> : la hauteur de la sonde et le débit lu sont repris de l'enregistrement à cette heure-là, le débit théorique est calculé avec la loi. Seuils : 5 mm et 5 % (écart à la moyenne, formule de la fiche officielle).</p>`
      +b24Ess("j1")+bG(bY(F+".recSonde","La sonde a-t-elle été recalée suite aux essais initiaux ?")+bY(F+".recLoi","La loi hydraulique a-t-elle été corrigée ?"))+`<div data-live="rcbox"></div>`,{pill:"deb.j1"})
    +bSec("J2 : essais de validation en fin de bilan",b24Ess("j2")+`<div class="b24-verdict" data-live="deb.valid"></div>`,{pill:"deb.j2"}) };
B24_R[4]=()=>{ const M=B24.M, prs=Object.values(M.pr);
  if(!prs.length) return `<p class="b24-note warn">Aucun préleveur n'est déclaré. Indiquez « Prélèvement : équipement présent » sur les points concernés à l'étape <button type="button" class="link" data-go="1">Points de mesure</button>.</p>`;
  return prs.map(p=>{ const k=p.k, b=`pr.${k}`, P=M.P[k];
    return bSec(`Préleveur ${M.PTS[k]}`,
      bG(bT(b+".implant","Implantation du point de prélèvement",{list:"empl"})+bT(b+".marque","Marque de l'échantillonneur")+bT(b+".type","Type d'échantillonneur")+bN(b+".flacons","Nombre de flacons","")
        +bN(b+".longueur","Longueur du tuyau","m")+bN(b+".diam","Diamètre du tuyau","mm")+bN(b+".haut","Hauteur d'aspiration","m")
        +bT(b+".propTuyau","État propreté tuyau",{list:"etat"})+bT(b+".bol","État propreté bol",{list:"etat"})+bT(b+".flacon","État propreté flacon(s)",{list:"etat"})+bT(b+".propCrepine","État propreté crépine",{list:"etat"}))
      +bG(bY(b+".refrig","Réfrigéré")+bY(b+".crepine","Présence crépine"),"g4")
      +`<p class="b24-mini" data-live="prdiam.${k}"></p>`
      +`<h4 class="b24-h4">J1 : répétabilité du volume unitaire <span class="b24-pill" data-live="prrep.${k}"></span></h4>`
      +`<div class="b24-tw"><table class="b24-t"><thead><tr><th>Volume programmé (ml)</th><th>Essai 1 (ml)</th><th>Essai 2 (ml)</th><th>Essai 3 (ml)</th><th>Volume moyen</th><th>Écart type</th><th>Répétabilité (≤ 5 %)</th></tr></thead><tbody><tr>
        <td><input data-p="${b}.vprog" inputmode="decimal" value="${esc(b24v(b+".vprog"))}"></td>${[0,1,2].map(i=>`<td><input data-p="${b}.ess.${i}" inputmode="decimal" value="${esc(b24v(`${b}.ess.${i}`))}"></td>`).join("")}
        <td data-o="pr.${k}.j1.vmoy|n1"></td><td data-o="pr.${k}.j1.sd|n2"></td><td data-o="pr.${k}.j1.rep|rep"></td></tr></tbody></table></div>`
      +`<h4 class="b24-h4">J1 : vitesse d'aspiration (≥ 0,5 m/s) <span class="b24-pill" data-live="prvit.${k}"></span></h4>`
      +`<div class="b24-tw"><table class="b24-t"><thead><tr><th class="l">Essais</th><th>1</th><th>2</th><th>3</th><th>Moyenne</th></tr></thead><tbody>
        <tr><td class="l">Temps de remontée (s)</td>${[0,1,2].map(i=>`<td><input data-p="${b}.tps.${i}" inputmode="decimal" value="${esc(b24v(`${b}.tps.${i}`))}"></td>`).join("")}<td data-o="pr.${k}.j1.tmoy|n1"></td></tr>
        <tr><td class="l">Vitesse (m/s)</td>${[0,1,2].map(i=>`<td data-o="pr.${k}.j1.vit.${i}|n2"></td>`).join("")}<td data-o="pr.${k}.j1.vmoyAsp|vit"></td></tr></tbody></table></div>`
      +`<p class="b24-mini">Vitesse = longueur du tuyau / temps de remontée de l'effluent (formule de la fiche officielle).</p>`
      +(P.asserv==="Ponctuel"?`<p class="b24-note">Prélèvement ponctuel : pas de validation de fréquence ni de volume sur 24 heures.</p>`:
       `<h4 class="b24-h4">J2 : fréquence de prélèvement (≥ 4 par heure) <span class="b24-pill" data-live="prnh.${k}"></span></h4>`
      +`<div class="b24-kpis" data-live="prj2.${k}"></div>`
      +(P.asserv==="Débit"?bG(bN(b+".V",`Volume mesuré par le débitmètre au point ${k}`,"m³")):"")
      +`<h4 class="b24-h4">J2 : volume prélevé en 24 heures (± 10 %) <span class="b24-pill" data-live="prec.${k}"></span></h4>`
      +bG(bN(b+".vp","Volume prélevé Vp (mesuré)","L")+`<div class="sim-field"><span>Volume théorique Vt</span><div class="b24-fixed" data-o="pr.${k}.j2.Vt|L2"></div></div><div class="sim-field"><span>Écart (Vp − Vt) / Vt</span><div class="b24-fixed" data-o="pr.${k}.j2.ecart|ec"></div></div>`))
      +`<h4 class="b24-h4">J2 : température de l'enceinte (5 ± 3 °C) <span class="b24-pill" data-live="prte.${k}"></span></h4>`
      +bG(bN(b+".tp","T° du préleveur en fin de cycle","°C")+bN(b+".te","T° lue sur l'étalon en parallèle","°C")),{pill:"pr."+k}) }).join("") };
B24_R[5]=()=>bSec("1. Conditions de la mesure",bG(bT("cond.rencontres","Personnes rencontrées et fonction(s)",{full:1})+bT("cond.techs","Technicien(s) en charge du bilan",{full:1})
    +bS("cond.meteo","Conditions météorologiques",["Temps sec","Temps de pluie","Neige","Gel","Orage"])+bS("cond.nappe","Nappe",["Nappe basse","Nappe haute"],{none:"Non précisé"})
    +bN("cond.pluie","Hauteur de précipitation 24 h","mm")+bN("cond.tExt","Température moyenne extérieure","°C"))
    +bG(bY("cond.impact","Conditions météo pouvant impacter le bilan ?")+bY("cond.dA2","Déversement constaté en A2")+bY("cond.dA5","Déversement constaté en A5"),"g4")
    +`<p class="b24-mini">Date et heure de démarrage et de fin de bilan : <b data-live="cond.win"></b> (étape Période 24 h).</p>`
    +bA("cond.obs","Observations lors de la visite",{rows:4,ph:"Champ libre. Préciser les conditions particulières : eaux claires parasites après de fortes pluies ou une fonte de neige, nappe haute…"}));
B24_R[6]=()=>bSec("Échantillons",bG(`<div class="sim-field"><span>Fin du cycle d'échantillonnage</span><div class="b24-fixed" data-live="tr.fin"></div></div>`+bD("tr.constit","Fin de constitution des échantillons"))
    +bA("tr.constitTxt","Constitution des échantillons selon les règles de l'art (manuelle ou mécanique)",{rows:2,ph:"ex. homogénéisation manuelle du flacon, répartition dans les flaconnages du laboratoire"})
    +bG(bY("tr.isotherme","Transport en enceinte isotherme et réfrigérée ?")+bN("tr.temp","Température à réception (bordereau)","°C")+bY("tr.tempOk","Température à réception comprise entre 5 ± 3 °C ?"),"g4"))
  +bSec("Laboratoire",bA("tr.lab","Nom et adresse du laboratoire",{rows:2})+bG(bY("tr.agree","Laboratoire agréé au titre du code de l'environnement ?")+bT("tr.accred","N° et date de validité de l'accréditation",{ph:"N° … valide jusqu'au …"}))
    +bG(bD("tr.recep","Réception des échantillons au laboratoire",{live:"tr.recep"})+bD("tr.mise","Mise en analyse par le laboratoire",{live:"tr.mise"}))
    +`<div data-live="tr.stab"></div>`+bA("tr.com","Commentaire(s)",{rows:2,ph:"Modalités de transport mises en œuvre (glacières, pains de glace, transporteur…)"}),{pill:"tr"});
B24_R[7]=()=>{ const P=B24C.PAR, b="an";
  const rows=P.map(p=>`<tr><td class="l"><b>${p.t}</b><small>${p.u||""}</small></td><td>${p.noIn?"/":`<input data-p="${b}.e.${p.k}" inputmode="decimal" value="${esc(b24v(`${b}.e.${p.k}`))}" aria-label="${p.t} entrée">`}</td><td><input data-p="${b}.s.${p.k}" inputmode="decimal" value="${esc(b24v(`${b}.s.${p.k}`))}" aria-label="${p.t} sortie"></td>
    <td data-o="an.by.${p.k}.fe|kg"></td><td data-o="an.by.${p.k}.fs|kg"></td><td data-o="an.by.${p.k}|rend"></td><td data-o="an.by.${p.k}|conf"></td></tr>`).join("");
  const nrows=P.filter(p=>p.charge).map(p=>`<tr><td class="l">${p.t}</td>${["c","r","rd"].map(f=>`<td><input data-p="${b}.norm.${p.k}.${f}" inputmode="decimal" value="${esc(b24v(`${b}.norm.${p.k}.${f}`))}"></td>`).join("")}</tr>`).join("");
  const bp=["A2","A5"].filter(k=>B24.M.P[k].active);
  return bSec("Résultats du laboratoire",`<p class="b24-help">Concentrations des échantillons moyens 24 h (mg/l). « &lt; » accepté pour les résultats sous la limite de quantification. Charges = concentration × volume 24 h du point ; NGL calculé (NTK + NO2 + NO3) si non saisi.</p><p class="b24-mini" data-live="an.vols"></p>`
      +`<div class="b24-tw"><table class="b24-t b24-an"><thead><tr><th class="l">Paramètre</th><th>Entrée<br>(mg/l)</th><th>Sortie<br>(mg/l)</th><th>Charge entrée<br>(kg/j)</th><th>Charge sortie<br>(kg/j)</th><th>Rendement</th><th>Conformité</th></tr></thead><tbody>${rows}</tbody></table></div>`,{pill:"an"})
    +bSec("Exigences de rejet",`<p class="b24-help">Pré-remplies avec l'arrêté du 21 juillet 2015 pour les stations de moins de 120 kg DBO5/j ; remplacez-les par celles de l'arrêté préfectoral de la station. Elles sont mémorisées avec la station.</p>`
      +`<div class="b24-tw"><table class="b24-t b24-norm"><thead><tr><th class="l">Paramètre</th><th>Concentration maximale<br>(mg/l)</th><th>Rendement minimal<br>(%)</th><th>Valeur rédhibitoire<br>(mg/l)</th></tr></thead><tbody>${nrows}</tbody></table></div>`
      +bG(bS("an.mode","Règle de conformité",[["ou","Concentration OU rendement (arrêté du 21/07/2015)"],["et","Concentration ET rendement"]],{none:"Concentration OU rendement"})))
    +bSec("Ratios et taux de charge",`<div class="b24-kpis" data-live="an.kpis"></div>`)
    +(bp.length?bSec("By-pass mesurés (A2 / A5)",bp.map(k=>`<h4 class="b24-h4">${B24.M.PTS[k]}</h4>`+bG(["dbo5","dco","mes"].map(p=>bN(`an.b.${k}.${p}`,{dbo5:"DBO5",dco:"DCO",mes:"MES"}[p],"mg/l")).join(""),"g3")).join("")+`<p class="b24-mini">Volume 24 h saisi à l'étape Points de mesure.</p>`):"") };
B24_R[8]=()=>{ const M=B24.M, SO={opts:["OUI","NON","Sans objet"]};
  return `<p class="b24-help">Réponses proposées d'après les fiches J1 / J2, le transport et le laboratoire (en vert clair). Touchez une réponse pour la confirmer ou la changer ; touchez-la à nouveau pour revenir à la proposition.</p>`
    +Object.values(M.syn).map(s=>{ const b=`syn.${s.k}`;
      return bSec(`Synthèse bilan 24 h – ${M.PTS[s.k]}`,`<h4 class="b24-h4">Débitmétrie</h4>`+bG(bY(b+".dInst","Dispositif installé selon les normes et les règles de l'art ?",SO)+bY(b+".dDys","Dysfonctionnement pendant la mesure 24 heures ?",SO))+bT(b+".dDysTxt","Si dysfonctionnement : cause",{full:1})
        +`<h4 class="b24-h4">Prélèvement et échantillonnage</h4>`+bG(bY(b+".pInst","Préleveur installé selon les normes et les règles de l'art ?",SO)+bY(b+".pDys","Dysfonctionnement pendant la mesure 24 heures ?",SO)+bY(b+".ech","Échantillons moyens 24 h constitués selon les règles de l'art ?",SO))+bT(b+".pDysTxt","Si dysfonctionnement : cause",{full:1})
        +`<h4 class="b24-h4">Transport et analyses</h4>`+bG(bY(b+".froid","Transport sans rupture de la chaîne du froid (5 ± 3 °C) ?",SO)+bY(b+".recep","Réception au laboratoire en moins de 24 heures ?",SO)+bY(b+".accr","Laboratoire accrédité pour l'ensemble des analyses ?",SO)+bY(b+".mise","Mise en analyse sous 24 heures ?",SO)+bY(b+".stab","Sinon, stabilisation des échantillons ?",SO))
        +bA(b+".faits","Faits marquants",{rows:3,auto:1}),{pill:"syn."+s.k}) }).join("")
    +bSec("4. Respect des exigences réglementaires",bA("concl.t41","4.1 Résultats analytiques et respect des exigences vis-à-vis du milieu récepteur",{rows:4,auto:1})+bA("concl.t42","4.2 Charges entrantes",{rows:4,auto:1})) };
B24_R[9]=()=>`<div class="b24-verd" data-live="gen.verd"></div>`
  +bSec("Avant de générer",`<ul class="b24-chk" data-live="gen.chk"></ul>`)
  +bSec("Fichiers à remettre",`<div class="b24-gen"><button type="button" id="b24Word"><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="3" width="30" height="34" rx="4" fill="#2B579A"/><path d="M12 13l3 14 5-10 5 10 3-14" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg><span><b>Rapport type (Word)</b><small>Annexe 3 du cahier des charges, complet : informations générales, réalisation, débits, rendements, conformité, annexes 1 à 5.</small></span></button>
    <button type="button" id="b24Xlsx"><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="3" width="30" height="34" rx="4" fill="#217346"/><path d="M13 12l14 16M27 12L13 28" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/></svg><span><b>Fiches de validation J1 / J2 (Excel)</b><small>Classeur officiel de l'annexe 4, rempli : débit à surface libre J1 / J2 et préleveurs J1 / J2, formules conservées.</small></span></button></div>
    <p class="b24-help">Rapport en marque blanche : votre nom et vos logos uniquement. Joignez les bordereaux du laboratoire (annexe 5) au moment de l'envoi. Le rapport est à transmettre dans les 2 mois suivant le bilan.</p>`)
  +(B24.demo?`<p class="b24-note">Bilan de démonstration : les données sont fictives et rien n'est mémorisé.</p>`:`<p class="b24-mini">La saisie de ce bilan est enregistrée sur cet appareil. <button type="button" class="link" id="b24Reset">Effacer la saisie de ce bilan</button></p>`);

/* ---------- valeurs affichées ---------- */
function b24Fmt(v,f,key){ const nf2=(x,d)=>isFinite(x)?x.toLocaleString("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:d}):"–";
  switch(f){
    case "n0": return [nf2(v,0)]; case "n1": return [nf2(v,1)]; case "n2": return [nf2(v,2)]; case "n3": return [nf2(v,3)];
    case "L2": return [isFinite(v)?nf2(v,2)+" L":"–"];
    case "kg": return [v==null?"–":nf2(v,v<1?3:v<10?2:1)];
    case "pct1": return [isFinite(v)?nf2(v*100,1)+" %":"–"];
    case "ynbad": return v===true?["OUI","ko"]:v===false?["NON","ok"]:["–","na"];
    case "rep": return isFinite(v)?[nf2(v*100,1)+" %",v<=0.05?"ok":"ko"]:["–","na"];
    case "vit": return isFinite(v)?[nf2(v,2),v>=0.5?"ok":"ko"]:["–","na"];
    case "ec": return isFinite(v)?[(v>0?"+":"")+nf2(v*100,1)+" %",Math.abs(v)<=0.1?"ok":"ko"]:["–","na"];
    case "rend": return v&&v.rend!=null?[(v.rendGt?"> ":"")+nf2(v.rend*100,1)+" %",v.rOk===true?"ok":v.rOk===false?"ko":""]:["–","na"];
    case "conf": return !v?["","na"]:v.bad?["Valeur illisible","ko"]:v.conf===true?["Conforme","ok"]:v.conf===false?[v.rdOk===false?"Rédhibitoire":"Non conforme","ko"]:(isFinite(v.cmax)||isFinite(v.rmin)||isFinite(v.rd))&&v.cs&&!v.cs.bad?["Indéterminé","na"]:["","na"];
  } return [String(v??"")] }
const b24pill=(el,txt,cls)=>{ if(!el) return; el.textContent=txt; el.className="b24-pill "+(cls||"na"); el.hidden=!txt };
function b24Live(){ const M=b24Calc(), f=$("b24Form"), d=B24.d;
  // valeurs automatiques : en vert dans le champ, tant que rien n'est saisi
  f.querySelectorAll("input[data-p]:not([type=radio]):not([type=datetime-local]),textarea[data-p]").forEach(el=>{ const a=M.A[el.dataset.p]; const s=b24fmtA(a);
    if(s){ el.placeholder=s; el.classList.add("has-auto") } else if(el.classList.contains("has-auto")){ el.placeholder=""; el.classList.remove("has-auto") } });
  // date proposée (démarrage du bilan) : affichée dans le champ tant qu'aucune date n'est saisie
  f.querySelectorAll("input[type=datetime-local][data-p]").forEach(el=>{ const a=M.A[el.dataset.p], own=b24has(b24v(el.dataset.p));
    if(!own&&a!=null&&isFinite(a)){ if(document.activeElement!==el) el.value=toInput(a).slice(0,16); el.classList.add("has-auto") } else el.classList.remove("has-auto") });
  f.querySelectorAll("[data-seg]").forEach(g=>{ const p=g.dataset.seg, v=b24v(p), a=M.A[p]; const eff=b24has(v)?v:(a||"");
    g.querySelectorAll("button").forEach(b=>{ const on=b.dataset.v===eff; b.setAttribute("aria-pressed",on); b.classList.toggle("auto",on&&!b24has(v)) }) });
  f.querySelectorAll("[data-autoact]").forEach(el=>{ const p=el.dataset.autoact, a=M.A[p]; el.innerHTML=a&&b24v(p)!==a?`<button type="button" class="link" data-copyauto="${p}">${b24has(b24v(p))?"Revenir au texte proposé":"Reprendre le texte proposé pour le modifier"}</button>`:"" });
  f.querySelectorAll("[data-o]").forEach(el=>{ const [path,fm]=el.dataset.o.split("|"); const v=b24gp(M,path); const [t,c]=b24Fmt(v,fm); el.textContent=t; el.className=c||"" ; if(el.classList.contains("b24-fixed")||el.closest(".sim-field")) el.classList.add("b24-fixed") });
  f.querySelectorAll("[data-ph]").forEach(b24PhotoUi);
  const L=k=>f.querySelector(`[data-live="${k}"]`);
  const st=B24.step;
  if(st===1){ for(const k of ["A3","A4","A2","A5"]){ const P=M.P[k], el=L("freq."+k); b24pill(L("pt."+k),P.active?"Équipé":"",P.active?"ok":"na");
      if(el){ const V=M.V[k]; let t="";
        if(P.asserv==="Débit"){ const F=B24C.num(P.F); if(isFinite(V)&&F>0){ const N=Math.trunc(V/F), nh=N/24; t=`Avec ${nf(V,1)} m³ en 24 h : <b>${N} prélèvements</b>, soit <b>${nf(nh,1)} par heure</b> ${nh>=4?"(≥ 4 : conforme)":"(< 4 : insuffisant)"}`+(B24C.num(P.vu)>0?`, environ ${nf(N*B24C.num(P.vu)/1000,1)} L prélevés.`:"."); el.className="b24-note "+(nh>=4?"ok":"ko") }
          else if(isFinite(V)){ t=`Pour 6 prélèvements par heure avec ${nf(V,1)} m³ en 24 h : <b>1 prélèvement tous les ${nf(V/144,V/144<1?3:2)} m³</b> environ (minimum 4 par heure : ${nf(V/96,V/96<1?3:2)} m³ au plus).`; el.className="b24-note" }
          else { t="Le volume 24 h de ce point n'est pas connu : la fréquence sera vérifiée sur la fiche J2."; el.className="b24-note" } }
        else if(P.asserv==="Temps"){ const T=B24C.num(P.T); if(T>0){ const nh=60/T; t=`<b>${Math.trunc(1440/T)} prélèvements</b> en 24 h, soit ${nf(nh,1)} par heure ${nh>=4?"(≥ 4 : conforme)":"(< 4 : insuffisant)"}. L'asservissement au temps est réservé aux cas prévus (sortie de lagune, entrée de filtre planté de roseaux).`; el.className="b24-note "+(nh>=4?"warn":"ko") } else { t="Indiquez l'intervalle entre deux prélèvements."; el.className="b24-note" } }
        el.innerHTML=t; el.hidden=!t } } }
  if(st===2) b24LiveWin(M,L);
  if(st===3){ const lw=L("law"); lw.className="b24-note "+(M.law?"ok":"warn"); lw.innerHTML=M.law?`Débits théoriques calculés avec la table « <b>${esc(M.law.name)}</b> » (${M.law.pts.length} points, jusqu'à ${nf(M.law.pts[M.law.pts.length-1][0],0)} mm).`:"Aucune table hauteur/débit du site n'est chargée dans le bilan : saisissez le débit théorique de chaque essai, ou chargez la table du site depuis « Changer la loi hauteur/débit ».";
    const pj=(T)=>T.status==="ok"?["Conforme","ok"]:T.status==="ko"?["Écart hors tolérance","ko"]:T.status==="partiel"?["Incomplet","part"]:["À saisir","na"];
    b24pill(L("deb.j1"),...pj(M.j1)); b24pill(L("deb.j2"),...pj(M.j2));
    const rb=L("rcbox"); if(M.rcNeeded&&!rb.dataset.on){ rb.dataset.on=1; rb.innerHTML=`<h4 class="b24-h4">Essais après recalage (sonde et/ou loi)</h4>`+b24Ess("rc",true); b24Live(); return } if(!M.rcNeeded&&rb.dataset.on){ delete rb.dataset.on; rb.innerHTML="" }
    const v=L("deb.valid"); v.className="b24-verdict "+(M.validite==="CONFORME"?"ok":M.validite==="NON CONFORME"?"ko":"na"); v.innerHTML=`<span>Validité totalisation débit</span><b>${M.validite}</b><small>conforme si les essais de hauteurs et de débit sont conformes</small>`;
    for(const T of [["j1",M.j1],["j2",M.j2],["rc",M.rc]]) T[1].rows.forEach((o,i)=>{ const tr=f.querySelectorAll(`.b24-ess input[data-p="dj.${T[0]}.rows.${i}.t"]`)[0]; if(tr) tr.classList.toggle("bad",!!o.timeBad) }) }
  if(st===4) for(const p of Object.values(M.pr)){ const k=p.k, j=p.j1, j2=p.j2;
    b24pill(L("prrep."+k),j.repOk===null?"":j.repOk?"Conforme":"Non conforme",j.repOk?"ok":"ko"); b24pill(L("prvit."+k),j.vitOk===null?"":j.vitOk?"Conforme":"Non conforme",j.vitOk?"ok":"ko");
    b24pill(L("prnh."+k),j2.nhOk===null?"":j2.nhOk?"Conforme":"Non conforme",j2.nhOk?"ok":"ko"); b24pill(L("prec."+k),j2.ecOk===null?"":j2.ecOk?"Conforme":"Non conforme",j2.ecOk?"ok":"ko");
    b24pill(L("prte."+k),j2.teOk===null?"":j2.teOk?"Conforme":"Non conforme",j2.teOk?"ok":"ko");
    const all=[j.repOk,j.vitOk,j2.nhOk,j2.ecOk,j2.teOk,j.diamOk,j.vuOk]; b24pill(L("pr."+k),all.some(x=>x===false)?"Non conforme":all.every(x=>x!==null)?"Conforme":"À compléter",all.some(x=>x===false)?"ko":all.every(x=>x!==null)?"ok":"part");
    const dm=L("prdiam."+k); if(dm){ const w=[j.diamOk===false&&"diamètre du tuyau inférieur à 9 mm",j.vuOk===false&&"volume unitaire inférieur à 50 ml"].filter(Boolean); dm.textContent=w.length?"Attention : "+w.join(" ; ")+" (cahier des charges).":""; dm.style.color=w.length?"var(--ko-ink)":"" }
    const kp=L("prj2."+k); if(kp){ const tm=j2.mode==="temps"; kp.innerHTML=[[tm?"Intervalle F":"Fréquence F",isFinite(j2.F)?`${nf(j2.F,tm?0:3)} ${tm?"min":"m³"}`:"–"],["Volume unitaire",isFinite(j2.vu)?`${nf(j2.vu,0)} ml`:"–"],[tm?"Durée V":"Volume V",isFinite(j2.V)?`${nf(j2.V,tm?0:3)} ${tm?"min":"m³"}`:"–"],["N = V / F",isFinite(j2.N)?nf(j2.N,0):"–"],["Par heure",isFinite(j2.nh)?nf(j2.nh,1):"–",j2.nhOk===true?"ok":j2.nhOk===false?"ko":""]].map(([a,b,c])=>`<div class="${c||""}"><span>${a}</span><b>${b}</b></div>`).join("")+`<div><span>Réglages</span><small><button type="button" class="link" data-go="1">modifier à l'étape Points</button></small></div>` } }
  if(st===5){ const w=L("cond.win"); if(w) w.textContent=M.period||"période non couverte" }
  if(st===6){ L("tr.fin").textContent=M.win.ok?fmtDT(M.win.end):"–"; const T=M.tr, dl=(x,k)=>{ const el=L(k); if(!el) return; if(!isFinite(x)){ el.textContent=""; return } const h=(x-T.fin)/3600000; el.textContent=`${nf(h,1)} h après la fin du bilan ${h<=24?"(≤ 24 h)":"(> 24 h)"}`; el.style.color=h<=24&&h>=0?"var(--ok-ink)":"var(--ko-ink)" };
    dl(T.recep,"tr.recep"); dl(T.mise,"tr.mise");
    const sb=L("tr.stab"); const need=T.a24===false; if(need&&!sb.dataset.on){ sb.dataset.on=1; sb.innerHTML=bG(bY("tr.stab","Mise en analyse au-delà de 24 h : stabilisation des échantillons ?")); b24Live(); return } if(!need&&sb.dataset.on){ delete sb.dataset.on; sb.innerHTML="" }
    const e=T.errs; b24pill(L("tr"),e.length?"Dates incohérentes":T.r24===false||T.a24===false?"Délai > 24 h":T.r24&&T.a24?"Délais conformes":"",e.length||T.r24===false||T.a24===false?"ko":"ok") }
  if(st===7){ const A=M.an; L("an.vols").innerHTML=`Volumes 24 h utilisés : entrée <b>${nf(M.V.A3,2)} m³</b>, sortie <b>${nf(M.V.A4,2)} m³</b>.`;
    b24pill(L("an"),A.global===true?"Rejet conforme":A.global===false?"Rejet non conforme":"",A.global===true?"ok":"ko");
    f.querySelectorAll(".b24-an input").forEach(el=>{ const c=B24C.conc(el.value); el.classList.toggle("bad",!!(c&&c.bad)) });
    const R=A.ratios, tc=A.tc, pc=x=>isFinite(x)?nf(x*100,0)+" %":"–";
    L("an.kpis").innerHTML=[["DCO / DBO5",isFinite(R.dcoDbo)?nf(R.dcoDbo,2):"–","eaux usées domestiques : 2 à 2,5"],["MES / DBO5",isFinite(R.mesDbo)?nf(R.mesDbo,2):"–",""],["DBO5 / NTK / Pt",isFinite(R.ntkR)&&isFinite(R.ptR)?`100 / ${nf(R.ntkR,R.ntkR<10?1:0)} / ${nf(R.ptR,1)}`:"–","minimum 100 / 5 / 1",R.nutOk===true?"ok":R.nutOk===false?"ko":""],
      ["Taux de charge organique",pc(tc.dboE),M.cap.kg>0?`capacité ${nf(M.cap.kg,1)} kg DBO5/j`:"capacité à renseigner (Station)"],["Taux de charge DCO",pc(tc.dcoE),isFinite(tc.kgDco)?`${nf(tc.kgDco,1)} kg DCO/j`:""],["Taux de charge hydraulique",pc(tc.hydE),M.cap.q>0?`référence ${nf(M.cap.q,0)} m³/j`:"débit nominal à renseigner (Station)"]]
      .map(([a,b,c,cl])=>`<div class="${cl||""}"><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join("") }
  if(st===8) for(const s of Object.values(M.syn)){ const pb=s.problems.length; b24pill(L("syn."+s.k),pb?`${pb} point${pb>1?"s":""} à signaler`:"",pb?"ko":"ok") }
  if(st===9){ const C=B24M.checklist(d,M), ko=C.filter(x=>x.l==="ko").length;
    L("gen.chk").innerHTML=C.length?C.map(x=>`<li class="${x.l==="ko"?"ko":"warn"}"><i>${x.l==="ko"?"!":"?"}</i><span>${esc(x.m)} <button type="button" class="link" data-go="${x.s}">${B24_STEPS[x.s][1]}</button></span></li>`).join(""):`<li><i>✓</i><span>Tout est renseigné : le rapport et les fiches sont complets.</span></li>`;
    const prs=Object.values(M.pr), pOk=prs.length?prs.every(p=>p.j1ok&&p.j2ok!==false):null, pKo=prs.some(p=>p.j1.repOk===false||p.j1.vitOk===false||p.j2ok===false);
    const tile=(t,v,c)=>`<div class="${c}"><span>${t}</span><b>${v}</b></div>`;
    L("gen.verd").innerHTML=tile("Débitmètre J1",M.debJ1ok?"Conforme":M.j1.status==="vide"?"À saisir":"Non conforme",M.debJ1ok?"":M.j1.status==="vide"?"na":"ko")+tile("Débitmètre J2",M.validite==="CONFORME"?"Conforme":M.validite==="NON CONFORME"?"Non conforme":"À compléter",M.validite==="CONFORME"?"":M.validite==="NON CONFORME"?"ko":"na")
      +tile("Préleveurs",!prs.length?"Aucun":pKo?"Non conforme":pOk?"Conforme":"À compléter",!prs.length?"na":pKo?"ko":pOk?"":"part")
      +tile("Transport",M.tr.errs.length||M.tr.r24===false||M.tr.a24===false?"Non conforme":M.tr.r24&&M.tr.a24?"Conforme":"À compléter",M.tr.errs.length||M.tr.r24===false||M.tr.a24===false?"ko":M.tr.r24&&M.tr.a24?"":"part")
      +tile("Rejet",M.an.global===true?"Conforme":M.an.global===false?"Non conforme":"À compléter",M.an.global===true?"":M.an.global===false?"ko":"part");
    void ko }
  b24Dots(M);
}
function b24LiveWin(M,L){ const W=M.win, d=B24.d;
  L("win.end").textContent=isFinite(W.end)?fmtDT(W.end):"–";
  const s=L("win.status"); s.className="b24-note "+(W.ok?"ok":"ko");
  s.innerHTML=W.ok?`Les 24 heures sont couvertes par l'enregistrement${M.openAnoms?` · <b>${M.openAnoms} anomalie${M.openAnoms>1?"s":""} non traitée${M.openAnoms>1?"s":""}</b> dans le diagnostic du bilan sur cette période`:""}.`:`La période choisie n'est pas entièrement couverte par l'enregistrement (${nf(Math.max(0,W.cover),1)} h sur 24). Choisissez un démarrage entre ${fmtDT(M.fileStart)} et ${fmtDT(M.fileEnd-86400000)}.`;
  const k=L("win.kpis"), t=L("win.table");
  if(!W.ok){ k.innerHTML=""; t.innerHTML=""; if(B24.chart){ B24.chart.dispose(); B24.chart=null } $("b24Chart").hidden=true; return }
  const h=W.hours[W.iMax], l=W.hours[W.iMin];
  k.innerHTML=[["Volume 24 h",`${nf(W.v24,2)} m³`,M.other==="same"?"entrée = sortie (canal unique)":`point ${M.rec}`],["Débit moyen",`${nf(W.qmoy,2)} m³/h`,`${nf(W.v24/24/3.6,2)} l/s`],["Heure la plus chargée",`${nf(h.v,2)} m³`,`${fmtHM(h.a)} – ${fmtHM(h.b)}`],["Heure la plus faible",`${nf(l.v,2)} m³`,`${fmtHM(l.a)} – ${fmtHM(l.b)}`],["Débit instantané max",`${nf(W.qinstMax,2)} m³/h`,""]]
    .map(([a,b,c])=>`<div><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join("");
  const H=M.hours; t.innerHTML=`<div class="b24-tw"><table class="b24-t b24-hours-t"><thead><tr>${[0,1,2].map(()=>"<th>Heures</th><th>Entrée (m³/h)</th><th>Sortie (m³/h)</th>").join("")}</tr></thead><tbody>${[0,1,2,3,4,5,6,7].map(i=>`<tr>${[0,1,2].map(c=>{ const x=H[c*8+i]; return x?`<td>${x.lab}</td><td>${isFinite(x.A3)?nf(x.A3,2):"–"}</td><td>${isFinite(x.A4)?nf(x.A4,2):"–"}</td>`:"<td></td><td></td><td></td>" }).join("")}</tr>`).join("")}</tbody></table></div>`;
  const el=$("b24Chart"); el.hidden=false; if(!B24.chart) B24.chart=echarts.init(el,null,{renderer:"canvas"});
  B24.chart.setOption(b24HourOpt(M,false),true); B24.chart.resize();
}
function b24HourOpt(M,print){ const H=M.hours, dark=!print&&matchMedia("(prefers-color-scheme: dark)").matches, ink=dark?"#A6BDBD":"#456161", line=dark?"#284040":"#D2DDDD";
  const ser=[]; const same=M.other==="same";
  if(same) ser.push({name:"Entrée = sortie (m³/h)",type:"bar",data:H.map(h=>h[M.rec]),itemStyle:{color:"#1F5F8B",borderRadius:[3,3,0,0]},barMaxWidth:26});
  else { if(H.some(h=>isFinite(h.A3))) ser.push({name:"Débit entrée (m³/h)",type:"bar",data:H.map(h=>isFinite(h.A3)?h.A3:null),itemStyle:{color:"#1F5F8B",borderRadius:[3,3,0,0]},barMaxWidth:22});
    if(H.some(h=>isFinite(h.A4))) ser.push({name:"Débit sortie (m³/h)",type:"bar",data:H.map(h=>isFinite(h.A4)?h.A4:null),itemStyle:{color:"#7FB3D5",borderRadius:[3,3,0,0]},barMaxWidth:22}) }
  ser.push({name:"Débit moyen",type:"line",data:H.map(()=>M.qmoy),symbol:"none",lineStyle:{type:"dashed",color:"#E3000B",width:1.5}});
  return {animation:!print,grid:{left:54,right:16,top:print?44:36,bottom:54},legend:{top:4,textStyle:{color:ink,fontSize:print?13:12}},tooltip:print?undefined:{trigger:"axis",valueFormatter:v=>v==null?"–":nf(v,2)+" m³/h"},
    xAxis:{type:"category",data:H.map(h=>h.lab.replace(" à ","–")),axisLabel:{color:ink,rotate:45,fontSize:print?12:11},axisLine:{lineStyle:{color:line}}},
    yAxis:{type:"value",name:"m³/h",nameTextStyle:{color:ink},axisLabel:{color:ink,formatter:v=>nf(v,v<10?1:0)},splitLine:{lineStyle:{color:line}}},series:ser} }
function b24TauxOpt(tc,title){ return {animation:false,grid:{left:50,right:16,top:46,bottom:30},legend:{top:6,textStyle:{fontSize:13}},title:title?{text:title,left:"center",top:24,textStyle:{fontSize:12}}:undefined,
  xAxis:{type:"category",data:["DBO5","DCO","Débit"],axisLabel:{fontSize:13}},yAxis:{type:"value",name:"%",axisLabel:{formatter:"{value} %"},splitLine:{lineStyle:{color:"#E3E8E8"}}},
  series:[{name:"Entrée",type:"bar",data:[tc.dboE,tc.dcoE,tc.hydE].map(x=>isFinite(x)?Math.round(x*1000)/10:null),itemStyle:{color:"#1F5F8B"},barMaxWidth:46,label:{show:true,position:"top",formatter:p=>p.value==null?"":nf(p.value,0)+" %"}},
    ...(tc.dboS!==undefined?[{name:"Sortie",type:"bar",data:[tc.dboS,tc.dcoS,tc.hydS].map(x=>isFinite(x)?Math.round(x*1000)/10:null),itemStyle:{color:"#7FB3D5"},barMaxWidth:46,label:{show:true,position:"top",formatter:p=>p.value==null?"":nf(p.value,0)+" %"}}]:[])]} }

/* ---------- navigation ---------- */
function b24Dots(M){ const C=B24M.checklist(B24.d,M), byStep=s=>C.filter(x=>x.s===s);
  $("b24Dots").innerHTML=B24_STEPS.map((s,i)=>{ const c=byStep(i), cl=i===9?"":c.some(x=>x.l==="ko")?"ko":c.length?"part":"ok"; return `<li><button type="button" data-go="${i}"${i===B24.step?' aria-current="step"':""}><i class="${cl}"></i>${s[1]}</button></li>` }).join("") }
function b24Go(i){ i=Math.max(0,Math.min(B24_STEPS.length-1,i)); if(B24.d&&(B24.step===0||B24.step===1||B24.step===3||B24.step===4||B24.step===7)) b24SaveProfile();
  B24.step=i; if(B24.chart){ B24.chart.dispose(); B24.chart=null }
  b24Calc();
  $("b24StepLab").textContent=B24_STEPS[i][0]; $("b24StepN").textContent=`Étape ${i+1} sur ${B24_STEPS.length}`; $("b24BarFill").style.width=((i+1)/B24_STEPS.length*100)+"%";
  $("b24File").innerHTML=`<b>${esc(B24.d.st.nom||S.ds.meta.site||"Bilan")}</b> · ${esc(S.ds.fileName)}${B24.demo?'<span class="b24-demo">Démonstration</span>':""}`;
  $("b24Form").innerHTML=B24_R[i]()+b24Lists();
  $("b24Prev").disabled=i===0; $("b24Next").textContent=i===B24_STEPS.length-1?"Retour au bilan":"Suivant";
  if(i===0){ const s=$("b24Site"); if(s) s.onchange=()=>{ const pf=b24LS.get("cometecB24Sites",{})[s.value]; if(pf&&confirm(`Reprendre la fiche de « ${s.value} » (station, points de mesure, matériel, exigences) ?`)){ b24ApplyProfile(B24.d,pf); b24Save(); b24Go(0) } s.value="" } }
  if(i===9){ $("b24Word").onclick=b24GenWord; $("b24Xlsx").onclick=b24GenXlsx; const r=$("b24Reset"); if(r) r.onclick=async()=>{ if(!confirm("Effacer toute la saisie de ce bilan 24 h ? La fiche de la station et votre organisme restent mémorisés.")) return; await b24DB.del("d:"+B24.d.fk); B24.d=null; showB24(false) } }
  b24Live(); B24.d.step=i; b24Save();
  window.scrollTo({top:0});
}
$("b24Prev").onclick=()=>b24Go(B24.step-1);
$("b24Next").onclick=()=>{ if(B24.step===B24_STEPS.length-1){ $("b24Back").click(); return } b24Go(B24.step+1) };
$("b24Dots").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(b) b24Go(+b.dataset.go) });

/* ---------- saisie ---------- */
const B24_REDRAW=new Set(["rec.pt","rec.other","P.A3.deb","P.A3.prel","P.A3.asserv","P.A4.deb","P.A4.prel","P.A4.asserv","P.A2.deb","P.A2.prel","P.A2.asserv","P.A5.deb","P.A5.prel","P.A5.asserv"]);
function b24Set(p,v){ b24sp(B24.d,p,v); if(p.startsWith("org.")) b24SaveOrg(); b24Save();
  if(B24_REDRAW.has(p)){ const y=window.scrollY; b24Go(B24.step); window.scrollTo({top:y}); return }
  if(p==="st.nom") $("b24File").querySelector("b").textContent=v||S.ds.meta.site||"Bilan";
  b24Live() }
$("b24Form").addEventListener("input",e=>{ const el=e.target.closest("[data-p]"); if(!el||el.type==="radio"||el.tagName==="SELECT") return; let v=el.value; if(el.type==="datetime-local"&&v) v=v.slice(0,16); b24Set(el.dataset.p,v) });
$("b24Form").addEventListener("change",e=>{ const el=e.target.closest("[data-p]"); if(!el) return; if(el.type==="radio"||el.tagName==="SELECT") b24Set(el.dataset.p,el.value) });
$("b24Form").addEventListener("click",e=>{
  const g=e.target.closest("[data-go]"); if(g){ b24Go(+g.dataset.go); return }
  const b=e.target.closest(".b24-seg button"); if(b){ const p=b.parentElement.dataset.seg, cur=b24v(p), eff=b.getAttribute("aria-pressed")==="true";
    // toucher la réponse proposée la confirme ; toucher une réponse saisie l'efface (retour à la proposition)
    void eff; b24Set(p,cur===b.dataset.v?"":b.dataset.v); return }
  const c=e.target.closest("[data-copyauto]"); if(c){ const p=c.dataset.copyauto; b24Set(p,""); const a=B24.M.A[p]; b24Set(p,a||""); const ta=$("b24Form").querySelector(`[data-p="${p}"]`); if(ta){ ta.value=a||""; ta.focus() } return }
  const ph=e.target.closest("[data-phdel]"); if(ph){ b24Set(ph.dataset.phdel,null); return }
});

/* ---------- photos et logos : réduits et ré-encodés (les métadonnées, dont la position GPS, disparaissent) ---------- */
function b24PhotoUi(box){ const p=box.dataset.ph, v=b24gp(B24.d,p), el=box.querySelector(".b24-ph-box");
  const key=v?v.data.length+":"+v.data.slice(-24):"0"; if(el.dataset.k===key) return; el.dataset.k=key;
  el.innerHTML=v?`<div class="cv-ph-full"><img src="${v.data}" alt=""><div class="cv-ph-act"><label class="cv-mini">Remplacer<input type="file" accept="image/*" data-phin="${p}"></label><button type="button" class="cv-mini" data-phdel="${p}">Retirer</button></div></div>`
    :`<label class="cv-pick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Ajouter une photo<input type="file" accept="image/*" data-phin="${p}"></label>`;
  el.querySelector("[data-phin]").onchange=async ev=>{ const f=ev.target.files[0]; ev.target.value=""; if(!f) return; try{ const logo=/logo/i.test(p); b24Set(p,await b24Img(f,logo?500:1600,logo?0.92:0.85)) }catch(err){ toast("Image illisible : "+(err.message||err)) } } }
function b24Img(file,max,q){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onerror=()=>rej(new Error("lecture impossible")); r.onload=()=>{ const img=new Image(); img.onerror=()=>rej(new Error("format non reconnu"));
  img.onload=()=>{ const sc=Math.min(1,max/Math.max(img.width,img.height)), c=document.createElement("canvas"); c.width=Math.max(1,Math.round(img.width*sc)); c.height=Math.max(1,Math.round(img.height*sc));
    const g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(img,0,0,c.width,c.height); res({data:c.toDataURL("image/jpeg",q),w:c.width,h:c.height}) }; img.src=r.result }; r.readAsDataURL(file) }) }

/* ---------- génération ---------- */
const b24Name=(kind,ext)=>{ const M=B24.M, st=(B24.d.st.nom||S.ds.meta.site||"Station").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w-]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"Station";
  const x=new Date(M.win.ok?M.win.start:S.ds.t[0]); return `${kind}_${st}_${x.getUTCFullYear()}${p2(x.getUTCMonth()+1)}${p2(x.getUTCDate())}.${ext}` };
function b24Busy(btn,on){ btn.disabled=on; btn.querySelector("b").dataset.t=btn.querySelector("b").dataset.t||btn.querySelector("b").textContent; btn.querySelector("b").textContent=on?"Génération…":btn.querySelector("b").dataset.t }
function b24KoFirst(){ const C=B24M.checklist(B24.d,B24.M).filter(x=>x.l==="ko"); return !C.length||confirm(`Il reste ${C.length} point${C.length>1?"s":""} bloquant${C.length>1?"s":""} :\n\n- ${C.map(x=>x.m).join("\n- ")}\n\nGénérer quand même ?`) }
async function b24GenWord(){ const btn=$("b24Word"); const M=b24Calc(); if(!b24KoFirst()) return; b24Busy(btn,true);
  try{ const d=B24.d, img={moLogo:d.st.moLogo,beLogo:d.org.logo,schema:d.st.schema,photos:{}};
    for(const k of ["A3","A4","A2","A5"]) img.photos[k]=[d.P[k]&&d.P[k].ph1,d.P[k]&&d.P[k].ph2];
    if(M.win.ok) img.hourly={data:chartImage(b24HourOpt(M,true),900,380),w:900,h:380};
    if(M.an.anyIn) img.taux={data:chartImage(b24TauxOpt(M.an.tc),720,330),w:720,h:330};
    const bp=Object.entries(M.bypass); if(bp.length){ const t=bp[0][1].tc; img.tauxBP={data:chartImage(b24TauxOpt({dboE:t.dboE,dcoE:t.dcoE,hydE:t.hydE},bp.map(x=>x[0]).join(" / ")),720,330),w:720,h:330} }
    const z=await B24W.build(JSZip,d,M,img);
    const blob=await z.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",compression:"DEFLATE"});
    b24SaveProfile(); await saveFile(b24Name("Rapport_bilan24h","docx"),blob) }
  catch(e){ console.error(e); toast("Rapport impossible : "+(e.message||e)) } finally{ b24Busy(btn,false) } }
async function b24GenXlsx(){ const btn=$("b24Xlsx"); const M=b24Calc(); if(!b24KoFirst()) return; b24Busy(btn,true);
  try{ const bin=atob(B24_TPL), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    const buf=await B24X.build(ExcelJS,u.buffer,B24.d,M);
    b24SaveProfile(); await saveFile(b24Name("Fiches_validation_bilan24h","xlsx"),new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})) }
  catch(e){ console.error(e); toast("Fiches impossibles : "+(e.message||e)) } finally{ b24Busy(btn,false) } }

/* ---------- démonstration SITE TEST : saisie complète et fictive (essais relevés sur l'enregistrement) ---------- */
function b24DemoFill(d){ const ds=S.ds, t0=ds.t[0], n=ds.t.length, law=S.newLaw||S.siteLaw;
  const at=ms=>{ let i=0; while(i<n-1&&ds.t[i]<ms) i++; return i }, iso=ms=>new Date(ms).toISOString().slice(0,16);
  Object.assign(d.org,{societe:"Bureau d'études X",agent:"Monsieur X",adresse:"1 rue de l'Exemple, 38000 Ville",mail:"contact@exemple.fr",tel:"04 00 00 00 00"});
  Object.assign(d.st,{nom:"SITE TEST",commune:"Commune X",insee:"38000",mo:"Communauté de Communes X",sandre:"060938000001",exploitant:"Régie",mes:"2005",milieuType:"Cours d'eau",milieuNom:"Ruisseau X",bassin:"Rhône-Méditerranée",
    arrete:"Arrêté préfectoral du 01/01/2015",paramsAP:"DBO5, DCO, MES",trait:"Filtres plantés de roseaux",boues:"Filtres plantés de roseaux",a7:"NON",a8:"NON",reseau:"Séparatif",indus:"NON",capEH:"500",qnom:"75",
    fonct:"Station de démonstration (données fictives). Filtres plantés de roseaux à deux étages ; canal de mesure venturi en sortie de station."});
  d.rec={pt:"A4",other:"same"};
  d.P={A3:{prel:"OUI",prelType:"Préleveur portable réfrigéré",asserv:"Débit",F:"0.25",vu:"50",empl:"Poste de relèvement"},A4:{prel:"OUI",prelType:"Préleveur portable réfrigéré",asserv:"Débit",F:"0.25",vu:"50",empl:"Canal de mesure de sortie"},A2:{},A5:{}};
  Object.assign(d.dj,{planeite:"OUI",position:"Conforme",fhyd:"Écoulement libre",coherente:"OUI",ctrlAdapte:"OUI",entretien:"Propre",freq:"Hebdomadaire",lastVerif:"01/09/2026",lastEtal:"15/03/2026"});
  const ess=(ms,dh)=>{ const i=at(ms), h=ds.h[i]; return {t:iso(ds.t[i]),reglet:String(Math.round(h)+dh)} };
  d.dj.j1.rows=[ess(t0+5*60000,0),ess(t0+12*60000,1),{},{}]; d.dj.j2.rows=[ess(ds.t[n-1]-2*60000,0),ess(ds.t[n-1]-60000,-1),{},{}];
  void law;
  d.pr={A3:{marque:"Marque X",type:"Portable réfrigéré",flacons:"1",refrig:"OUI",longueur:"3",diam:"10",haut:"2",crepine:"OUI",propTuyau:"Propre",bol:"Propre",flacon:"Propre",propCrepine:"Propre",ess:["50","51","49"],tps:["4.5","4.6","4.4"],vp:"9.1",tp:"4.2",te:"4.4"},
    A4:{marque:"Marque X",type:"Portable réfrigéré",flacons:"1",refrig:"OUI",longueur:"2",diam:"10",haut:"1.5",crepine:"OUI",propTuyau:"Propre",bol:"Propre",flacon:"Propre",propCrepine:"Propre",ess:["50","52","49"],tps:["3","3.1","2.9"],vp:"8.8",tp:"4.0",te:"4.6"}};
  d.cond={rencontres:"Monsieur Y (agent technique)",techs:"Monsieur X",meteo:"Temps sec",nappe:"Nappe basse",impact:"NON",pluie:"0",tExt:"16",obs:"Données fictives : bilan de démonstration de l'application."};
  const end=t0+86400000; const io=ms=>new Date(ms).toISOString().slice(0,16);
  d.tr={constit:io(end+20*60000),constitTxt:"Homogénéisation manuelle du flacon puis répartition dans les flaconnages du laboratoire.",isotherme:"OUI",temp:"4.8",lab:"Laboratoire X, 38000 Ville",agree:"OUI",accred:"N° X valide jusqu'au 31/12/2027",recep:io(end+2.5*3600000),mise:io(end+6*3600000),com:"Glacière réfrigérée avec pains de glace."};
  Object.assign(d.an.e,{ph:"7,6",dbo5:"280",dco:"650",mes:"320",ntk:"70",nh4:"55",no2:"<0,1",no3:"0,8",pt:"9",cond:"1150"});
  Object.assign(d.an.s,{ph:"7,4",dbo5:"12",dco:"60",mes:"<2",ntk:"6",nh4:"2",no2:"0,3",no3:"15",pt:"6",cond:"900",temp:"17"});
  for(const k of ["A3","A4"]) d.syn[k]={ech:"OUI",dDys:"NON"};
  return d }
