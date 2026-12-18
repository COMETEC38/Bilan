/* ================= Bilan 24 h réglementaire : fichiers produits =================
   B24X : fiches de validation J1 / J2 dans le classeur officiel (annexe 4), formules conservées et protégées des #DIV/0!.
   B24W : rapport type (annexe 3) au format Word, rédigé à partir du modèle du bilan. Sans DOM : testés à part. */
const B24X=(()=>{
  const PTS={A3:"Entrée station (A3)",A4:"Sortie station (A4)",A2:"By-pass en tête de station (A2)",A5:"By-pass en cours de traitement (A5)"};
  const numOr=v=>{ if(v==null||v==="") return null; const n=typeof v==="number"?v:parseFloat(String(v).replace(/\s/g,"").replace(",",".")); return isFinite(n)&&/^[-+]?[\d\s.,]+$/.test(String(v).trim())?n:String(v) };
  const RED={fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FFFFC7CE"}},font:{color:{argb:"FF9C0006"},bold:true}};
  const GREEN={fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FFC6EFCE"}},font:{color:{argb:"FF006100"},bold:true}};
  function dup(wb,ws,name){
    const cp=wb.addWorksheet(name,{properties:ws.properties,pageSetup:Object.assign({},ws.pageSetup),views:ws.views});
    const m=JSON.parse(JSON.stringify(ws.model)); const merges=m.merges||[]; m.name=name; m.id=cp.id; m.merges=[]; m.conditionalFormattings=[];
    cp.model=m; merges.forEach(r=>{ try{cp.mergeCells(r)}catch(e){} });
    ws.columns.forEach((c,i)=>{ cp.getColumn(i+1).width=c.width });
    ws.eachRow({includeEmpty:true},(r,i)=>{ cp.getRow(i).height=r.height });
    return cp;
  }
  // le style est recopié avant de changer le format : ExcelJS partage les objets de style entre cellules du modèle
  const fmtOf=(c,fmt)=>{ if(fmt) c.style=Object.assign({},c.style,{numFmt:fmt}) };
  const put=(ws,a,v,fmt)=>{ const c=ws.getCell(a); c.value=(v===""||v==null||(typeof v==="number"&&!isFinite(v)))?null:v; fmtOf(c,fmt) };
  const fx=(ws,a,f,res,fmt)=>{ const c=ws.getCell(a); c.value={formula:f,result:(res==null||(typeof res==="number"&&!isFinite(res)))?"":res}; fmtOf(c,fmt) };
  // mise en couleur conditionnelle (reste juste si la fiche est modifiée dans Excel) : règles par expression, comprises par Excel et LibreOffice
  const cf=(ws,ref,koExpr,okExpr)=>ws.addConditionalFormatting({ref,rules:[{type:"expression",formulae:[koExpr],style:RED,priority:1},{type:"expression",formulae:[okExpr],style:GREEN,priority:2}]});
  const yn=b=>b===true?"OUI":b===false?"NON":"";

  function header(ws,M,d,day){
    put(ws,"D4",(d.st||{}).mo||""); put(ws,"H4",M.ds(day));
    put(ws,"D5",PTS[M.rec]+(M.other==="same"?` (canal unique : volume commun A3 / A4)`:""));
    const o=d.org||{}; put(ws,"D6",[o.agent,o.societe].filter(Boolean).join(" / "));
  }
  function desc(ws,M){ const F=M.F;
    const map={D10:F.equip,H10:F.planeite,D11:F.plage,H11:numOr(F.qmoy),D12:F.capteur,H12:F.position,D13:F.adapte,H13:F.fhyd,D14:F.loi,H14:F.coherente,D15:F.ctrl,H15:F.ctrlAdapte,D16:F.entretien,H16:F.plageH,D17:F.freq,H17:F.lastVerif,H18:F.lastEtal,H19:F.matCtrl};
    for(const a in map) put(ws,a,map[a]);
    ws.getCell("H11").numFmt="0.000";
  }
  // une ligne d'essais : saisie en B, C, G, H, I ; écarts et OUI / NON en formules (protégées des cellules vides)
  function rows(ws,T,r0,signed){
    T.rows.forEach((o,i)=>{ const r=r0+i;
      const hasH=isFinite(o.B)&&isFinite(o.C), hasQ=isFinite(o.Hq)&&isFinite(o.I);
      put(ws,"B"+r,isFinite(o.B)?o.B:null,"General"); put(ws,"C"+r,isFinite(o.C)?o.C:null,"General");
      fx(ws,"D"+r,signed?`IF(OR(B${r}="",C${r}=""),"",C${r}-$B${r})`:`IF(OR(B${r}="",C${r}=""),"",ABS(C${r}-$B${r}))`,hasH?o.D:"","0.0");
      fx(ws,"E"+r,`IF(OR(B${r}="",C${r}=""),"",IF(ABS(C${r}-$B${r})>5,"OUI","NON"))`,hasH?(o.E?"OUI":"NON"):"");
      put(ws,"G"+r,isFinite(o.B)&&hasQ?o.B:null,"General");
      put(ws,"H"+r,isFinite(o.Hq)?o.Hq:null,"0.000"); put(ws,"I"+r,isFinite(o.I)?o.I:null,"0.000");
      fx(ws,"J"+r,`IF(OR(H${r}="",I${r}=""),"",IF(AVERAGE(H${r}:I${r})=0,0,(I${r}-AVERAGE(H${r}:I${r}))/AVERAGE(H${r}:I${r})))`,hasQ?o.J:"","0.0%");
      fx(ws,"K"+r,`IF(OR(H${r}="",I${r}=""),"",IF(ABS(J${r})>0.05,"OUI","NON"))`,hasQ?(o.K?"OUI":"NON"):"");
    });
    const a=r0, b=r0+3;
    for(const c of ["E","K"]) cf(ws,`${c}${a}:${c}${b}`,`${c}${a}="OUI"`,`${c}${a}="NON"`);
  }
  function prelJ1(ws,p){
    const t=ws.getCell("B4"); t.value=`ÉCHANTILLONNAGE UTILISE POUR LE BILAN – ${PTS[p.k]}`;
    const map={D6:p.implant,H6:p.asservTxt,D7:p.marque,H7:numOr(p.longueur),D8:p.type,H8:p.propTuyau,D9:numOr(p.flacons),H9:numOr(p.diam),D10:p.bol,H10:numOr(p.haut),D11:p.flacon,H11:p.crepine,D12:p.refrig,H12:p.propCrepine};
    for(const a in map) put(ws,a,map[a]);
    const j=p.j1; put(ws,"B16",isFinite(j.vu)?j.vu:numOr(p.vprog));
    ["C16","D16","E16"].forEach((a,i)=>put(ws,a,isFinite(j.ess[i])?j.ess[i]:null));
    fx(ws,"F16",'IF(C16>0,AVERAGE(C16:E16),"")',isFinite(j.vmoy)?j.vmoy:"","0.0");
    fx(ws,"G16",'IF(AND(C16>0,COUNT(C16:E16)=3),STDEVP(C16:E16),"")',isFinite(j.sd)?j.sd:"","0.00");
    fx(ws,"H16",'IF(AND(N(F16)>0,G16<>""),G16/F16,"")',isFinite(j.rep)?j.rep:"","0.0%");
    ["E19","F19","G19"].forEach((a,i)=>put(ws,a,j.tps[i]>0?j.tps[i]:null,"0.0"));
    fx(ws,"H19",'IF(E19>0,AVERAGE(E19:G19),"")',isFinite(j.tmoy)?j.tmoy:"","0.0");
    ["E","F","G"].forEach((c,i)=>fx(ws,c+"20",`IF(AND(${c}19>0,N($H$7)>0),$H$7/${c}19,"")`,isFinite(j.vit[i])?j.vit[i]:"","0.00"));
    fx(ws,"H20",'IF(COUNT(E20:G20)=3,AVERAGE(E20:G20),"")',isFinite(j.vmoyAsp)?j.vmoyAsp:"","0.00");
    cf(ws,"H16",'AND(H16<>"",H16>0.05)','AND(H16<>"",H16<=0.05)');
    cf(ws,"H20",'AND(H20<>"",H20<0.5)','AND(H20<>"",H20>=0.5)');
  }
  function prelJ2(ws,p,M){
    ws.getCell("B4").value=`ÉCHANTILLONNAGE UTILISE POUR LE BILAN – ${PTS[p.k]}`;
    const j=p.j2, temps=j.mode==="temps", none=j.mode==="aucun";
    if(temps){ ws.getCell("D6").value="Fréquence (F) d'asservissement au temps : intervalle entre deux prélèvements (min)"; ws.getCell("D8").value="Durée (V) du cycle de prélèvement (min)"; ws.getCell("D9").value="Nombre théorique (N) de prélèvements à effectuer (N = V / F)" }
    put(ws,"H6",none?null:(isFinite(j.F)?j.F:null),temps?"0":"0.000"); put(ws,"H7",isFinite(j.vu)?j.vu:null,"0");
    put(ws,"H8",none?null:(isFinite(j.V)?j.V:null),temps?"0":"0.000");
    fx(ws,"H9",'IF(AND(N(H6)>0,H8<>""),TRUNC(H8/H6,0),"")',isFinite(j.N)?j.N:"","0");
    put(ws,"D10",none?null:24); put(ws,"F10",none?null:p.plageC); { const c=ws.getCell("F10"); c.style=Object.assign({},c.style,{alignment:Object.assign({},c.alignment,{shrinkToFit:true,wrapText:false})}) }
    fx(ws,"H10",'IF(AND(N(D10)>0,H9<>""),H9/D10,"")',isFinite(j.nh)?j.nh:"","0.0");
    ws.getCell("E13").value="Vol  théorique en L (Vt = Vu x V / F)";
    put(ws,"D14",isFinite(j.Vp)?j.Vp:null,"0.00");
    fx(ws,"E14",'IF(AND(N(H6)>0,H8<>"",N(H7)>0),(H8/H6)*(H7/1000),"")',isFinite(j.Vt)?j.Vt:"","0.00");
    fx(ws,"F14",'IF(AND(N(D14)>0,N(E14)>0),(D14-E14)/E14,"")',isFinite(j.ecart)?j.ecart:"","0.0%");
    put(ws,"D19",isFinite(j.Tp)?j.Tp:null,"0.0"); put(ws,"E19",isFinite(j.Te)?j.Te:null,"0.0");
    fx(ws,"F19",'IF(E19="","",IF(AND(E19>=2,E19<=8),"OUI","NON"))',yn(j.teOk));
    cf(ws,"H10",'AND(H10<>"",H10<4)','AND(H10<>"",H10>=4)');
    cf(ws,"F14",'AND(F14<>"",ABS(F14)>0.1)','AND(F14<>"",ABS(F14)<=0.1)');
    cf(ws,"F19",'F19="NON"','F19="OUI"');
  }

  async function build(ExcelJS,tpl,d,M){
    const wb=new ExcelJS.Workbook(); await wb.xlsx.load(tpl);
    const g=n=>wb.getWorksheet(n);
    const ch=g("DEBIT CHARGE (J1)"); if(ch) wb.removeWorksheet(ch.id);   // l'enregistrement BUL'R2 est toujours à surface libre
    const D1=g("DEBIT LIBRE (J1)"), D2=g("VALIDATION DEBIT LIBRE (J2)"), P1=g("VERIF PRELEVEUR (J1)"), P2=g("VERIF PRELEVEUR (J2)");
    const prs=Object.values(M.pr);
    // copies des fiches préleveur à partir du modèle vierge, avant tout remplissage
    const sheets=prs.map((p,i)=>i===0?[P1,P2]:[dup(wb,P1,`VERIF PRELEVEUR (J1) ${p.k}`),dup(wb,P2,`VERIF PRELEVEUR (J2) ${p.k}`)]);
    if(!prs.length){ wb.removeWorksheet(P1.id); wb.removeWorksheet(P2.id) }
    else { P1.name=`VERIF PRELEVEUR (J1) ${prs[0].k}`; P2.name=`VERIF PRELEVEUR (J2) ${prs[0].k}` }
    D1.name=`DEBIT LIBRE (J1) ${M.rec}`; D2.name=`VALIDATION DEBIT LIBRE (J2) ${M.rec}`;
    // débitmètre J1
    header(D1,M,d,M.j1day); desc(D1,M);
    put(D1,"D21",M.dts(M.j1dt)); put(D1,"I21",M.dts(M.j1dt));
    rows(D1,M.j1,24,false);
    put(D1,"F28",M.recSonde); put(D1,"K28",M.recLoi);
    rows(D1,M.rcNeeded?M.rc:{rows:[{},{},{},{}]},33,true);   // sans recalage : lignes vides, sans #DIV/0!
    // débitmètre J2
    header(D2,M,d,M.j2day); desc(D2,M);
    D2.getCell("B21").value="Date et heure de la vérification de fin de bilan (J2) : "; D2.getCell("G21").value="Date et heure de la vérification de fin de bilan (J2) : ";
    put(D2,"D21",M.dts(M.j2dt)); put(D2,"I21",M.dts(M.j2dt));
    rows(D2,M.j2,24,false);
    fx(D2,"F30",'IF(COUNTIF(E24:E27,"OUI")+COUNTIF(K24:K27,"OUI")>0,"NON CONFORME",IF(AND(COUNTIF(E24:E27,"NON")>0,COUNTIF(K24:K27,"NON")>0),"CONFORME",""))',M.validite==="À COMPLÉTER"?"":M.validite);
    cf(D2,"F30",'F30="NON CONFORME"','F30="CONFORME"');
    // préleveurs
    prs.forEach((p,i)=>{ prelJ1(sheets[i][0],p); prelJ2(sheets[i][1],p,M) });
    wb.eachSheet(ws=>Object.assign(ws.pageSetup,{fitToPage:true,fitToWidth:1,fitToHeight:1,orientation:"portrait",paperSize:9,horizontalCentered:true}));
    wb.calcProperties=Object.assign(wb.calcProperties||{},{fullCalcOnLoad:true});
    const o=d.org||{}; wb.creator=o.societe||""; wb.lastModifiedBy=o.societe||""; wb.created=new Date(); wb.modified=new Date(); wb.company=o.societe||"";
    wb.title=`Fiches de validation du bilan 24 h – ${(d.st||{}).nom||""}`;
    return wb.xlsx.writeBuffer();
  }
  return {build,dup};
})();

const B24W=(()=>{
  const X=s=>String(s==null?"":s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const NAVY="1F3864", SOFT="DCE6F2", GREY="F2F2F2", LINE="A6A6A6", MUTE="595959";
  const OKF="C6EFCE", OKC="006100", KOF="FFC7CE", KOC="9C0006";
  const TW=9638; // largeur utile A4, marges de 2 cm (twips)
  const run=(t,o={})=>{ const pr=`${o.b?"<w:b/><w:bCs/>":""}${o.i?"<w:i/><w:iCs/>":""}${o.c?`<w:color w:val="${o.c}"/>`:""}${o.sz?`<w:sz w:val="${Math.round(o.sz*2)}"/><w:szCs w:val="${Math.round(o.sz*2)}"/>`:""}`;
    const rp=pr?`<w:rPr>${pr}</w:rPr>`:""; return String(t==null?"":t).split("\n").map((l,i)=>`${i?`<w:r>${rp}<w:br/></w:r>`:""}<w:r>${rp}<w:t xml:space="preserve">${X(l)}</w:t></w:r>`).join("") };
  const para=(c,o={})=>`<w:p><w:pPr>${o.style?`<w:pStyle w:val="${o.style}"/>`:""}${o.keep?"<w:keepNext/>":""}${o.pb?"<w:pageBreakBefore/>":""}${o.shd?`<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>`:""}<w:spacing w:before="${Math.round((o.sb??0)*20)}" w:after="${Math.round((o.sa??4)*20)}"${o.line?` w:line="${o.line}" w:lineRule="auto"`:""}/>${o.ind?`<w:ind w:left="${o.ind}"/>`:""}${o.al?`<w:jc w:val="${o.al}"/>`:""}</w:pPr>${c}</w:p>`;
  const P=(t,o={})=>para(run(t,o),o);
  function cell(c,w){ if(typeof c==="string"||typeof c==="number"||c==null) c={t:c==null?"":String(c)};
    const inner=c.x!=null?c.x:para(run(c.t,{b:c.b,c:c.c,sz:c.sz||9,i:c.i}),{al:c.al||"left",sa:0,sb:0});
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${c.span>1?`<w:gridSpan w:val="${c.span}"/>`:""}${c.vm?`<w:vMerge${c.vm==="start"?' w:val="restart"':""}/>`:""}${c.shd?`<w:shd w:val="clear" w:color="auto" w:fill="${c.shd}"/>`:""}<w:vAlign w:val="${c.va||"center"}"/></w:tcPr>${inner}</w:tc>` }
  function table(rows,widths,o={}){ const sum=widths.reduce((a,b)=>a+b,0), sc=TW/sum, W=widths.map(w=>Math.round(w*sc));
    const bd=o.noBorder?"nil":"single";
    const b=`<w:tblBorders>${["top","left","bottom","right","insideH","insideV"].map(k=>`<w:${k} w:val="${bd}" w:sz="4" w:space="0" w:color="${LINE}"/>`).join("")}</w:tblBorders>`;
    const body=rows.map(r=>{ const cells=r.cells||r; let i=0; const tcs=cells.map(c=>{ const sp=(c&&c.span)||1; const w=W.slice(i,i+sp).reduce((a,b)=>a+b,0); i+=sp; return cell(c,w) }).join("");
      return `<w:tr><w:trPr><w:cantSplit/>${r.head?"<w:tblHeader/>":""}${r.h?`<w:trHeight w:val="${r.h}"/>`:""}</w:trPr>${tcs}</w:tr>` }).join("");
    return `<w:tbl><w:tblPr><w:tblW w:w="${TW}" w:type="dxa"/>${b}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>${W.map(w=>`<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${body}</w:tbl>`+para("",{sa:6});
  }
  const H=(t,lvl,o={})=>P(t,Object.assign({style:"Heading"+lvl},o));
  const ynCell=(v,o={})=>{ const s=String(v||""); const ok=o.inv?s==="NON":s==="OUI", ko=o.inv?s==="OUI":s==="NON";
    return {t:s||"–",al:"center",b:true,shd:ok?OKF:ko?KOF:undefined,c:ok?OKC:ko?KOC:s?undefined:MUTE} };
  const fr=(x,d)=>(x==null||!isFinite(x))?"":x.toLocaleString("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:d});
  const frA=(x,d)=>{ const s=fr(x,d); return s||"–" };

  async function build(JSZip,d,M,img){
    img=img||{}; const media=[]; let did=1;
    const pic=(im,wcm,hcmMax)=>{ if(!im||!im.data) return ""; const k=media.length+1, rid="rIdImg"+k, ext=/^data:image\/png/.test(im.data)?"png":"jpeg";
      media.push({name:`image${k}.${ext}`,data:im.data.split(",")[1],rid,ext});
      let w=wcm, h=wcm*im.h/im.w; if(hcmMax&&h>hcmMax){ h=hcmMax; w=h*im.w/im.h }
      const cx=Math.round(w*360000), cy=Math.round(h*360000), id=did++;
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${id}" name="Image ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="image${k}.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>` };
    const st=d.st||{}, org=d.org||{}, cd=M.cond, an=M.an;
    const v=x=>x==null||x===""?"":String(x);
    const unit=(x,u)=>v(x)?`${x} ${u}`:"";
    const B=[];
    /* ---------- page de garde */
    B.push(table([[{x:(img.moLogo?para(pic(img.moLogo,5.5,2.6),{al:"center",sa:2}):para(run("« Logo Maître d'ouvrage »",{c:"BFBFBF",sz:9}),{al:"center",sa:2}))+P(v(st.mo)||"Maître d'ouvrage",{b:true,sz:11,al:"center",sa:0})},
      {x:(img.beLogo?para(pic(img.beLogo,5.5,2.6),{al:"center",sa:2}):para(run("« Logo bureau d'études / exploitant »",{c:"BFBFBF",sz:9}),{al:"center",sa:2}))+P(v(org.societe)||"Bureau d'études / exploitant",{b:true,sz:11,al:"center",sa:0})}]],[1,1],{noBorder:true}));
    B.push(P("",{sa:40}));
    B.push(P("Rapport de bilan d'Autosurveillance réglementaire de la station",{al:"center",sz:20,b:true,c:NAVY,sa:4}));
    B.push(P(`« ${v(st.nom)||"Nom de la station"} » - « ${v(st.sandre)||"code SANDRE STEU"} »`,{al:"center",sz:20,b:true,c:NAVY,sa:14}));
    B.push(P(M.visit,{al:"center",sz:12,sa:60}));
    B.push(table([[{t:"Agent en charge du bilan",b:true,shd:SOFT,span:2}],["Nom",v(org.agent)],["Adresse",v(org.adresse)],["Mail",v(org.mail)],["Téléphone",v(org.tel)],
      [{t:"Signature (ou son représentant)",va:"top"},{x:img.sig?para(pic(img.sig,5,2),{sa:0}):P("",{sa:0}),va:"top"}]].map((r,i)=>i===5?{cells:r,h:1100}:r),[30,70]));
    /* ---------- INFORMATIONS GENERALES */
    B.push(H("INFORMATIONS GENERALES",1,{pb:true}));
    B.push(H("1. DESCRIPTIF DE LA STEU",2));
    const capC=[unit(st.capEH,"EH"),unit(st.capKg||M.A["st.capKg"]||"","Kg de DBO5/j")].filter(Boolean).join("\n");
    const capR=[unit(st.regEH,"EH"),unit(st.regKg||(st.regEH?M.A["st.regKg"]:"")||"","Kg de DBO5/j"),unit(st.regQ,"m³/j")].filter(Boolean).join("\n");
    B.push(table([["Nom Station",v(st.nom)],["Commune d'implantation",v(st.commune)],["Code INSEE commune",v(st.insee)],["Maître d'ouvrage",v(st.mo)],["Code SANDRE station",v(st.sandre)],
      ["Exploitant (régie, Délégation Service Public, Prestation de Service)",v(st.exploitant)],["Date ou période de mise en service",v(st.mes)],["Type de milieu récepteur",v(st.milieuType)],["Nom du milieu récepteur",v(st.milieuNom)],
      ["Bassin agence de l'eau",v(st.bassin)],["Arrêté préfectoral",v(st.arrete)],["Paramètres physico-chimique exigés par l'arrêté préfectoral (MES, DCO, etc..)",v(st.paramsAP)],
      ["Type de traitement des effluents",v(st.trait)],["Type de traitement des boues d'épuration",v(st.boues)],["STEU acceptant les apports extérieurs (A7)",v(st.a7)],["Présence REUT (A8)",v(st.a8)],
      ["Type de réseau de collecte majoritaire",v(st.reseau)],["Présence d'industries raccordées",v(st.indus)],["Capacité constructeur",capC],["Débit nominal temps sec",unit(st.qnom,"m³/j")],
      ["Capacité réglementaire (si différent de la capacité constructeur)",capR]].map(r=>[{t:r[0],shd:GREY},{t:r[1]}]),[58,42]));
    B.push(H("2. FONCTIONNEMENT DE LA STEU",2,{keep:true}));
    B.push(P("Description succincte/schéma (avec positionnement des points de mesures) /synoptique de fonctionnement/photos",{i:true,c:MUTE,sz:9}));
    if(v(st.fonct)) B.push(P(st.fonct,{al:"both"}));
    if(img.schema) B.push(para(pic(img.schema,16,9),{al:"center"}));
    B.push(H("3. MATERIEL D'AUTOSURVEILLANCE EN PLACE STEU",2,{keep:true}));
    const matT=(a,b)=>{ const pa=M.P[a], pb=M.P[b], sec=t=>[{t,b:true,shd:SOFT,span:3}];
      return table([{head:true,cells:[{t:"",shd:SOFT},{t:pa.lab,b:true,al:"center",shd:SOFT},{t:pb.lab,b:true,al:"center",shd:SOFT}]},
        sec("DEBITMETRIE"),["Présence d'équipement",{t:pa.deb||"–",al:"center",b:true},{t:pb.deb||"–",al:"center",b:true}],["Type d'équipement",pa.deb==="OUI"?pa.debType:"",pb.deb==="OUI"?pb.debType:""],
        sec("PRELEVEMENT & ECHANTILLONNAGE"),["Présence d'équipement",{t:pa.prel||"–",al:"center",b:true},{t:pb.prel||"–",al:"center",b:true}],
        ["Type de préleveur",pa.prel==="OUI"?pa.prelType:"",pb.prel==="OUI"?pb.prelType:""],["Type d'asservissement",pa.prel==="OUI"?pa.asserv:"",pb.prel==="OUI"?pb.asserv:""],
        ["Asservissement",pa.prel==="OUI"?pa.asservTxt:"",pb.prel==="OUI"?pb.asservTxt:""],["Volume d'un prélèvement",pa.prel==="OUI"?pa.vuTxt:"",pb.prel==="OUI"?pb.vuTxt:""],
        ["Emplacement du point de prélèvement",pa.prel==="OUI"?pa.empl:"",pb.prel==="OUI"?pb.empl:""],["Commentaire(s) :",pa.com,pb.com]].map((r,i)=>Array.isArray(r)?r.map((c,j)=>j===0&&typeof c==="string"?{t:c,shd:GREY}:c):r),[40,30,30]) };
    B.push(matT("A3","A4")); B.push(matT("A2","A5"));
    /* ---------- DESCRIPTION DE LA REALISATION */
    B.push(H("DESCRIPTION DE LA REALISATION DU BILAN AUTOSURVEILLANCE REGLEMENTAIRE 24H",1,{pb:true}));
    B.push(H("1. CONDITIONS DE LA MESURE",2));
    const deb=x=>x?`${x}`:"–";
    B.push(table([["Nom des personnes rencontrées et fonction(s) :",v(cd.rencontres)],["Nom du ou des technicien(s) en charge de la réalisation du bilan d'autosurveillance :",v(cd.techs)],
      ["Date et heure de démarrage et de fin de bilan :",M.win.ok?`Du ${M.dts(M.win.start)} au ${M.dts(M.win.end)}`:""],["Conditions météorologiques :",v(cd.meteo)],
      ["Conditions météo pouvant impacter le bilan ?",{t:v(cd.impact)||"–",b:true}],["Hauteur de précipitation 24h :",v(cd.pluie)?`${cd.pluie} mm`:""],["Température moyenne extérieure (°C) :",v(cd.tExt)],
      ["Déversements constatés le jour du bilan :",{t:`A2 : ${deb(cd.dA2)}     A5 : ${deb(cd.dA5)}`,b:true}]].map(r=>[{t:r[0],shd:GREY},r[1]]),[55,45]));
    B.push(P("Observations lors de la visite :",{b:true,keep:true}));
    B.push(P(v(cd.obs)||"Néant.",{al:"both",sa:8}));
    B.push(H("2. SYNTHESE REALISATION DU BILAN 24 HEURES",2,{keep:true}));
    for(const s of Object.values(M.syn)){
      const sec=t=>[{t,b:true,shd:SOFT,span:2}], q=(l,val)=>[{t:l},ynCell(val)], txt=(l,val)=>[{t:l,i:true,c:MUTE},{t:val||"–"}];
      B.push(table([{head:true,cells:[{t:`SYNTHESE BILAN 24H – ${s.title}`,b:true,c:"FFFFFF",shd:NAVY,span:2}]},
        sec("DEBITMETRIE"),q("Dispositif utilisé dans le cadre du bilan installé selon les normes en vigueur et les règles de l'art ?",s.dInst),[{t:"Dysfonctionnement rencontrée pendant la mesure 24 heures ?"},ynCell(s.dDys,{inv:1})],txt("(si dysfonctionnement avéré, descriptif succinct de la cause",s.dDys==="OUI"?s.dDysTxt:""),
        sec("PRELEVEMENT & ECHANTILLONNAGE"),q("Préleveur utilisé dans le cadre du bilan installé selon les normes en vigueur et les règles de l'art ?",s.pInst),[{t:"Dysfonctionnement rencontrée pendant la mesure 24 heures ?"},ynCell(s.pDys,{inv:1})],txt("(si dysfonctionnement avéré, descriptif succinct de la cause",s.pDys==="OUI"?s.pDysTxt:""),q("Constitution des échantillons moyens 24h respectant les règles de l'art ?",s.ech),
        sec("TRANSPORT DES ECHANTILLONS"),q("Transport des échantillons sans rupture de la chaîne froid (5 ± 3 °C) ?",s.froid),q("Réception des échantillons par le laboratoire en moins de 24 heures ?",s.recep),
        sec("ANALYSES DES ECHANTILLONS"),q("Laboratoire accrédité pour l'ensemble des analyses ?",s.accr),q("Mise en analyse sous 24 heures ?",s.mise),q("(Le cas contraire), Une stabilisation a été mise en œuvre pour la conservation des échantillons ?",s.stab),
        sec("FAITS MARQUANTS"),[{t:s.faits||"",span:2}]],[80,20]));
    }
    B.push(H("3. CONCENTRATIONS, CHARGES, RENDEMENT ET RATIO ETABLIS LORS DU BILAN 24H",2,{keep:true}));
    B.push(H("3.1 Enregistrement des débits horaires :",3));
    const hr=M.hours, hv=x=>isFinite(x)?fr(x,2):"–";
    const hrows=[{head:true,cells:[0,1,2].flatMap(()=>[{t:"Heures",b:true,al:"center",shd:SOFT},{t:"Débit entrée\n(m³/h)",b:true,al:"center",shd:SOFT},{t:"Débit sortie\n(m³/h)",b:true,al:"center",shd:SOFT}])}];
    for(let i=0;i<8;i++) hrows.push([0,1,2].flatMap(k=>{ const h=hr[k*8+i]; return h?[{t:h.lab,al:"center",shd:GREY},{t:hv(h.A3),al:"center"},{t:hv(h.A4),al:"center"}]:["","",""] }));
    B.push(table(hrows,[12,11,11,12,11,11,12,11,11]));
    if(M.other==="none"||M.other==="manual") B.push(P(`Débits horaires mesurés au point ${M.rec} par l'enregistrement du débitmètre. ${M.other==="manual"?`Volume 24 h du point ${M.oth} : ${frA(M.V[M.oth],2)} m³${v((d.rec||{}).otherSrc)?` (${d.rec.otherSrc})`:""}.`:`Point ${M.oth} non mesuré.`}`,{sz:8.5,i:true,c:MUTE}));
    else B.push(P(`Canal de mesure unique : les volumes d'entrée et de sortie sont considérés comme identiques (débits mesurés au point ${M.rec}).`,{sz:8.5,i:true,c:MUTE}));
    B.push(H("3.2 Graphique des débits horaires :",3,{keep:true}));
    if(img.hourly) B.push(para(pic(img.hourly,16.5),{al:"center"}));
    B.push(H("3.3 Bilan eau :",3,{keep:true}));
    const Ve=M.V.A3, Vs=M.V.A4, ec=isFinite(Ve)&&isFinite(Vs)&&Ve>0?(Vs-Ve)/Ve:NaN;
    B.push(table([{head:true,cells:[{t:"",shd:SOFT},{t:"Entrée (m3/j)",b:true,al:"center",shd:SOFT},{t:"Sortie (m3/j)",b:true,al:"center",shd:SOFT},{t:"Ecart observé (%)",b:true,al:"center",shd:SOFT}]},
      [{t:"Volume cumulé 24h (m³)",shd:GREY},{t:frA(Ve,2),al:"center",b:true},{t:frA(Vs,2),al:"center",b:true},{t:isFinite(ec)?fr(ec*100,1)+" %":"–",al:"center"}]],[34,22,22,22]));
    B.push(H("3.4 Rendements STEU :",3,{keep:true}));
    const cs=x=>x&&!x.bad?`${x.lt?"< ":""}${x.v.toLocaleString("fr-FR",{maximumFractionDigits:x.v<10?2:x.v<100?1:0})}`:"–";
    const kg=x=>x==null?"–":fr(x,x<1?3:x<10?2:1);
    const arows=[{head:true,cells:[{t:"ANALYSES",b:true,al:"center",shd:SOFT,va:"center"},{t:"Concentration sur échantillon 24h",b:true,al:"center",shd:SOFT,span:3},{t:"Charges",b:true,al:"center",shd:SOFT,span:2},{t:"Rendement %",b:true,al:"center",shd:SOFT,span:2}]},
      {head:true,cells:["","entrée en mg/l","sortie en mg/l","Norme mg/l","entrée en Kg/j","sortie en Kg/j","Station","exigences épuratoires"].map(t=>({t,b:true,al:"center",shd:SOFT,sz:8}))}];
    for(const r of an.rows){ const p=r.p, cC=r.cOk===false||r.rdOk===false?{shd:KOF,c:KOC,b:true}:r.conf===true?{shd:OKF,c:OKC,b:true}:r.conf===false?{shd:KOF,c:KOC,b:true}:{};
      const rC=r.rOk===true?{shd:OKF,c:OKC,b:true}:r.rOk===false?{shd:KOF,c:KOC,b:true}:{};
      arows.push([{t:`${p.t}${p.u?` (${p.u})`:""}`,shd:GREY},{t:p.noIn?"/":cs(r.ce),al:"center"},Object.assign({t:cs(r.cs),al:"center"},cC),{t:isFinite(r.cmax)?fr(r.cmax,r.cmax<10?1:0):"",al:"center"},
        {t:p.charge?kg(r.fe):"",al:"center"},{t:p.charge?kg(r.fs):"",al:"center"},Object.assign({t:r.rend!=null?`${r.rendGt?"> ":""}${fr(r.rend*100,1)}`:"",al:"center"},rC),{t:isFinite(r.rmin)?fr(r.rmin,0):"",al:"center"}]) }
    B.push(table(arows,[22,11,11,10,12,12,11,11]));
    B.push(P(`Vert : exigence respectée ; rouge : exigence non respectée. Conformité appréciée ${an&&d.an&&d.an.mode==="et"?"sur la concentration ET le rendement":"sur la concentration OU le rendement"}, dans la limite des valeurs rédhibitoires (${an.rows.filter(r=>isFinite(r.rd)).map(r=>`${r.p.t} ${fr(r.rd,0)} mg/l`).join(", ")||"non renseignées"}). Charges calculées avec le volume 24 h de chaque point.`,{sz:8.5,i:true,c:MUTE}));
    B.push(H("3.5 Ratio :",3,{keep:true}));
    const R=an.ratios;
    B.push(table([{head:true,cells:["DCO / DBO5","MES / DBO5","DBO5/NTK/Pt","Minimum à respecter DBO5/NTK/Pt"].map(t=>({t,b:true,al:"center",shd:SOFT}))},
      [{t:frA(R.dcoDbo,2),al:"center"},{t:frA(R.mesDbo,2),al:"center"},Object.assign({t:isFinite(R.ntkR)&&isFinite(R.ptR)?`100/${fr(R.ntkR,R.ntkR<10?1:0)}/${fr(R.ptR,1)}`:"–",al:"center"},R.nutOk===true?{shd:OKF,c:OKC,b:true}:R.nutOk===false?{shd:KOF,c:KOC,b:true}:{}),{t:"100/5/1",al:"center"}]],[25,25,25,25]));
    B.push(H("3.6 Taux de charge* « Entrée et Sortie » :",3,{keep:true}));
    B.push(P("*Correspond, par paramètre de suivi, au ratio des charges entrantes ou sortantes par rapport à la capacité de la station considéré et fixé par son arrêté préfectoral d'exploitation.",{sz:8.5,i:true,c:MUTE}));
    if(img.taux) B.push(para(pic(img.taux,14),{al:"center"}));
    const tc=an.tc, pc=x=>isFinite(x)?fr(x*100,0)+" %":"–";
    B.push(table([{head:true,cells:["","DBO5","DCO","Débit"].map(t=>({t,b:true,al:"center",shd:SOFT}))},[{t:"Entrée",shd:GREY},{t:pc(tc.dboE),al:"center"},{t:pc(tc.dcoE),al:"center"},{t:pc(tc.hydE),al:"center"}],[{t:"Sortie",shd:GREY},{t:pc(tc.dboS),al:"center"},{t:pc(tc.dcoS),al:"center"},{t:pc(tc.hydS),al:"center"}]],[25,25,25,25]));
    B.push(P(`Capacité de référence : ${[M.cap.kg>0?`${fr(M.cap.kg,1)} kg DBO5/j`:"",isFinite(tc.kgDco)?`${fr(tc.kgDco,1)} kg DCO/j`:"",M.cap.q>0?`${fr(M.cap.q,0)} m³/j`:""].filter(Boolean).join(" ; ")||"non renseignée"}.`,{sz:8.5,i:true,c:MUTE}));
    B.push(H("3.7 Taux de charge « A2 et A5 » :",3,{keep:true}));
    const bp=Object.entries(M.bypass);
    if(!bp.length) B.push(P("Sans objet : pas de point by-pass (A2 / A5) mesuré pendant le bilan 24 heures.",{}));
    else { if(img.tauxBP) B.push(para(pic(img.tauxBP,14),{al:"center"}));
      B.push(table([{head:true,cells:["","DBO5","DCO","Débit"].map(t=>({t,b:true,al:"center",shd:SOFT}))},...bp.map(([k,a])=>[{t:k,shd:GREY},{t:pc(a.tc.dboE),al:"center"},{t:pc(a.tc.dcoE),al:"center"},{t:pc(a.tc.hydE),al:"center"}])],[25,25,25,25])) }
    B.push(H("4. Respect des exigences réglementaires",2,{keep:true}));
    B.push(H("4.1 Résultats analytique / Impact sur le milieu / respect des exigences réglementaires vis-à-vis du milieu récepteur :",3,{keep:true}));
    B.push(P(M.t41||"",{al:"both"}));
    B.push(H("4.2 Charges entrantes :",3,{keep:true}));
    for(const l of String(M.t42||"").split("\n")) B.push(P(l,{ind:/^-/.test(l)?360:0,sa:2}));
    B.push(H("Liste des annexes",2,{sb:10}));
    B.push(table([{head:true,cells:[{t:"N° annexe",b:true,al:"center",shd:SOFT},{t:"Descriptif",b:true,shd:SOFT}]},["1","Présentation des points de mesure du bilan (avec photos)"],["2","Fiches validation bilan (J1 – installation du matériel utilisé pour le bilan 24h)"],["3","Fiches validation bilan (J2 – Validation du bon fonctionnement du matériel utilisé pour le bilan 24h)"],["4","Fiches validation bilan (transport des échantillon et analyses physico-chimiques des effluents)"],["5","Bordereaux d'analyses du bilan 24 heures"]].map((r,i)=>i?[{t:r[0],al:"center"},r[1]]:r),[15,85]));
    /* ---------- Annexe 1 : photos */
    const ann=(n,t)=>{ B.push(H(`Annexe ${n}`,1,{pb:true})); B.push(P(t,{b:true,sz:11,c:NAVY,sa:8})) };
    ann(1,"Présentation des points de mesure du bilan (avec photos)");
    B.push(P("PRESENTATION DES POINTS DE MESURES DU BILAN :",{b:true}));
    for(const k of ["A3","A4","A2","A5"]){ const p=M.P[k]; if(!p.active&&!(k===M.rec)) continue; const ph=(img.photos||{})[k]||[];
      B.push(P(p.lab,{b:true,keep:true,sb:6}));
      const c1=ph[0]?para(pic(ph[0],8,7),{al:"center",sa:2}):P("(pas de photo)",{al:"center",c:"BFBFBF",sz:9}), c2=ph[1]?para(pic(ph[1],8,7),{al:"center",sa:2}):P("(pas de photo)",{al:"center",c:"BFBFBF",sz:9});
      const lw={A3:"en entrée",A4:"en sortie",A2:"au by-pass A2",A5:"au by-pass A5"}[k];
      B.push(table([[{x:c1},{x:c2}],[{t:`Mesure du débit ${lw}`,al:"center",i:true},{t:"Point de prélèvement",al:"center",i:true}]],[1,1],{noBorder:true})) }
    /* ---------- Annexes 2 et 3 : fiches J1 / J2 */
    const F=M.F, grid=(pairs)=>{ const rows=[]; for(let i=0;i<pairs.length;i+=2){ const a=pairs[i], b=pairs[i+1]||["",""]; rows.push([{t:a[0],shd:GREY,sz:8},{t:v(a[1]),sz:8.5},{t:b[0],shd:GREY,sz:8},{t:v(b[1]),sz:8.5}]) } return table(rows,[24,26,24,26]) };
    const head=(title,day)=>[P(title,{b:true,c:"FFFFFF",shd:NAVY,al:"center",sa:4,keep:true}),table([[{t:"Maître d'ouvrage :",shd:GREY},v(st.mo),{t:"Date d'intervention :",shd:GREY},M.ds(day)],[{t:"Point de mesure :",shd:GREY},{t:M.P[M.rec].lab+(M.other==="same"?" (canal unique A3 / A4)":""),span:3}],[{t:"Opérateur / Organisme :",shd:GREY},{t:[org.agent,org.societe].filter(Boolean).join(" / "),span:3}]],[22,28,22,28])];
    const descD=()=>grid([["Équipement utilisé pour le bilan :",F.equip],["Planéité, horizontalité :",F.planeite],["Plage de mesure (m3/h) :",F.plage],["Débit moyen d'écoulement (m3/h) :",isFinite(+F.qmoy)?fr(+F.qmoy,3):F.qmoy],["Type de capteur de mesure :",F.capteur],["Positionnement :",F.position],["Adapté au type d'effluents :",F.adapte],["Fonctionnement hydraulique :",F.fhyd],["Loi hydraulique utilisée :",F.loi],["Cohérente :",F.coherente],["Dispositif de contrôle :",F.ctrl],["Adapté :",F.ctrlAdapte],["Étanchéité, propreté, entretien :",F.entretien],["Plage horaire de mesure :",F.plageH],["Fréquence de vérification sur site :",F.freq],["Date de la dernière vérification :",F.lastVerif],["Date du dernier étalonnage :",F.lastEtal],["Matériel de contrôle de la hauteur :",F.matCtrl]]);
    const essT=(T,signed)=>{ const hd=["Valeur lue sur le réglet de contrôle (mm)","Valeur lue par la sonde de hauteur (mm)","Ecart observé (mm)","Ecart > 5 mm ?","Hauteur mesurée","Débit théorique selon loi hydraulique (m3/h)","Débit lu sur site (m3/h)","Ecart à la moyenne observé","Ecart > 5 % ?"];
      const rows=[{head:true,cells:hd.map(t=>({t,b:true,al:"center",shd:SOFT,sz:7.5}))}];
      const used=T.rows.filter(o=>o.filled); (used.length?used:[{}]).forEach(o=>{ const hasH=isFinite(o.B)&&isFinite(o.C), hasQ=isFinite(o.Hq)&&isFinite(o.I);
        rows.push([{t:isFinite(o.B)?fr(o.B,o.B%1?1:0):"",al:"center"},{t:isFinite(o.C)?fr(o.C,o.C%1?1:0):"",al:"center"},{t:hasH?fr(o.D,1):"",al:"center"},hasH?ynCell(o.E?"OUI":"NON",{inv:1}):"",
          {t:isFinite(o.B)&&hasQ?fr(o.B,o.B%1?1:0):"",al:"center"},{t:isFinite(o.Hq)?fr(o.Hq,3):"",al:"center"},{t:isFinite(o.I)?fr(o.I,3):"",al:"center"},{t:hasQ?fr(o.J*100,1)+" %":"",al:"center"},hasQ?ynCell(o.K?"OUI":"NON",{inv:1}):""]) });
      return table(rows,[11,11,10,9,10,13,11,13,9]) };
    ann(2,"Fiches validation bilan (J1 – installation du matériel utilisé pour le bilan 24h)");
    B.push(P("Fiches de contrôle déclinées par point SANDRE et selon l'écoulement (surface libre). Fiches également fournies au format Excel (fichier joint).",{i:true,sz:9,c:MUTE}));
    B.push(...head("FICHE DE VERIFICATION BILAN 24H DES POINTS DE MESURE A ECOULEMENT A SURFACE LIBRE (JOUR 1)",M.j1day));
    B.push(P("MESURE DE DÉBIT - ECOULEMENT A SURFACE LIBRE",{b:true,c:NAVY,keep:true})); B.push(descD());
    B.push(P("VERIFICATION ORGANE DE MESURE DE HAUTEUR",{b:true,c:NAVY,keep:true}));
    B.push(P(`Date et heure de la vérification initiale (J1) : ${M.dts(M.j1dt)||"–"}`,{sz:9,keep:true}));
    B.push(P("Vérification des hauteurs d'eau en mm et des débits en m3/h (essais initiaux)",{sz:9,b:true,keep:true})); B.push(essT(M.j1));
    B.push(table([[{t:"La sonde de hauteur a-t-elle fait l'objet d'un recalage suite aux essais initiaux ?",sz:8.5},{t:M.recSonde||"–",b:true,al:"center"},{t:"La loi hydraulique a-t-elle fait l'objet d'une correction suite aux essais initiaux ?",sz:8.5},{t:M.recLoi||"–",b:true,al:"center"}]],[38,12,38,12]));
    if(M.rcNeeded){ B.push(P("Essais suite à recalage (sonde / loi hydraulique)",{sz:9,b:true,keep:true})); B.push(essT(M.rc,true)) }
    const pDesc=p=>grid([["Implantation point de prélèvement :",p.implant],["Asservissement :",p.asservTxt],["Marque échantillonneur :",p.marque],["Longueur tuyau (m) :",p.longueur],["Type échantillonneur :",p.type],["Etat propreté tuyau :",p.propTuyau],["Nombre de flacons :",p.flacons],["Diamètre du tuyau (mm) :",p.diam],["Etat propreté bol de prélèvement",p.bol],["Hauteur d'aspiration (m) :",p.haut],["Etat propreté flacon(s) :",p.flacon],["Présence crépine ?",p.crepine],["Réfrigéré :",p.refrig],["Etat propreté crépine :",p.propCrepine]]);
    for(const p of Object.values(M.pr)){ const j=p.j1;
      B.push(P(`FICHE DE VERIFICATION BILAN 24H DES POINTS DE MESURE - ECHANTILLONNAGE (JOUR 1) – ${p.lab}`,{b:true,c:"FFFFFF",shd:NAVY,al:"center",sa:4,keep:true,pb:true}));
      B.push(pDesc(p));
      B.push(P("Vérification de la répétabilité du volume unitaire de prélèvement",{b:true,c:NAVY,keep:true}));
      B.push(table([{head:true,cells:["Volume programmé en ml","Essai 1 en ml","Essai 2 en ml","Essai 3 en ml","Volume moyen Vmoyen en ml","Écart type","Répétabilité EMT ± 5%"].map(t=>({t,b:true,al:"center",shd:SOFT,sz:8}))},
        [{t:isFinite(j.vu)?fr(j.vu,0):"",al:"center"},...[0,1,2].map(i=>({t:isFinite(j.ess[i])?fr(j.ess[i],j.ess[i]%1?1:0):"",al:"center"})),{t:frA(j.vmoy,1),al:"center"},{t:frA(j.sd,2),al:"center"},Object.assign({t:isFinite(j.rep)?fr(j.rep*100,1)+" %":"–",al:"center"},j.repOk===true?{shd:OKF,c:OKC,b:true}:j.repOk===false?{shd:KOF,c:KOC,b:true}:{})]],[16,12,12,12,16,14,18]));
      B.push(P("Vérification de la vitesse d'aspiration (m/s) – objectif ≥ 0,5 m/s",{b:true,c:NAVY,keep:true}));
      B.push(table([{head:true,cells:["Essais","1","2","3","Moyenne"].map(t=>({t,b:true,al:"center",shd:SOFT}))},[{t:"Temps (s)",shd:GREY},...[0,1,2].map(i=>({t:j.tps[i]>0?fr(j.tps[i],1):"",al:"center"})),{t:frA(j.tmoy,1),al:"center"}],
        [{t:"Vitesse (m/s)",shd:GREY},...[0,1,2].map(i=>({t:frA(j.vit[i],2),al:"center"})),Object.assign({t:frA(j.vmoyAsp,2),al:"center"},j.vitOk===true?{shd:OKF,c:OKC,b:true}:j.vitOk===false?{shd:KOF,c:KOC,b:true}:{})]],[28,18,18,18,18])) }
    ann(3,"Fiches validation bilan (J2 – Validation du bon fonctionnement du matériel utilisé pour le bilan 24h)");
    B.push(...head("FICHE DE VERIFICATION BILAN 24H DES POINTS DE MESURE A ECOULEMENT A SURFACE LIBRE (JOUR 2)",M.j2day));
    B.push(P("VERIFICATION ORGANE DE MESURE DE HAUTEUR",{b:true,c:NAVY,keep:true}));
    B.push(P(`Date et heure de la vérification de fin de bilan (J2) : ${M.dts(M.j2dt)||"–"}`,{sz:9,keep:true}));
    B.push(P("Vérification des hauteurs d'eau en mm et des débits en m3/h (essais de validation fin de bilan)",{sz:9,b:true,keep:true})); B.push(essT(M.j2));
    const val=M.validite;
    B.push(table([[{t:"VALIDITE TOTALISATION DEBIT\nconforme si les essais de hauteurs et de débit sont conformes",b:true,sz:9},{t:val,b:true,al:"center",sz:11,shd:val==="CONFORME"?OKF:val==="NON CONFORME"?KOF:undefined,c:val==="CONFORME"?OKC:val==="NON CONFORME"?KOC:MUTE}]],[65,35]));
    for(const p of Object.values(M.pr)){ const j=p.j2, tm=j.mode==="temps";
      B.push(P(`FICHE DE VERIFICATION BILAN 24H DES POINTS DE MESURE - ECHANTILLONNAGE (JOUR 2) – ${p.lab}`,{b:true,c:"FFFFFF",shd:NAVY,al:"center",sa:4,keep:true,pb:false,sb:8}));
      if(j.mode==="aucun"){ B.push(P("Prélèvement ponctuel : pas de validation de fréquence ni de volume prélevé sur 24 heures.",{i:true})) }
      else {
      B.push(P("Validation de la fréquence de prélèvement – objectif ≥ 4 / heure",{b:true,c:NAVY,keep:true}));
      B.push(table([[{t:tm?"Fréquence (F) d'asservissement au temps (min)":"Fréquence (F) d'asservissement par impulsion débitmétrique (m3)",shd:GREY},{t:frA(j.F,tm?0:3),al:"center"}],[{t:"Volume unitaire (mL)",shd:GREY},{t:frA(j.vu,0),al:"center"}],
        [{t:tm?"Durée (V) du cycle de prélèvement (min)":"Volume (V) d'effluent mesuré par le débitmètre (m3)",shd:GREY},{t:frA(j.V,tm?0:3),al:"center"}],[{t:"Nombre théorique (N) de prélèvements à effectuer (N = V / F)",shd:GREY},{t:frA(j.N,0),al:"center",b:true}],
        [{t:`Durée en heure : 24 – Plage horaire : ${p.plage}`,shd:GREY},Object.assign({t:isFinite(j.nh)?`${fr(j.nh,1)} / heure`:"–",al:"center"},j.nhOk===true?{shd:OKF,c:OKC,b:true}:j.nhOk===false?{shd:KOF,c:KOC,b:true}:{})]],[72,28]));
      B.push(P("Vérification du volume prélevé 24 heures",{b:true,c:NAVY,keep:true}));
      B.push(table([{head:true,cells:["Volume prélevé (Vp) en litre","Volume théorique en litre (Vt = Vu x V / F)","Écart (Vp - Vt) / Vt en % EMT ± 10%"].map(t=>({t,b:true,al:"center",shd:SOFT,sz:8}))},
        [{t:frA(j.Vp,2),al:"center"},{t:frA(j.Vt,2),al:"center"},Object.assign({t:isFinite(j.ecart)?fr(j.ecart*100,1)+" %":"–",al:"center"},j.ecOk===true?{shd:OKF,c:OKC,b:true}:j.ecOk===false?{shd:KOF,c:KOC,b:true}:{})]],[33,34,33])) }
      B.push(P("Vérification de la température de l'enceinte de prélèvement",{b:true,c:NAVY,keep:true}));
      B.push(table([{head:true,cells:["T°C du préleveur en fin de cycle de prélèvement","T°C contrôlé par dispositif étalon installé en parallèle (°C)","T°C lu par étalon compris entre 5 ± 3 °C ?"].map(t=>({t,b:true,al:"center",shd:SOFT,sz:8}))},
        [{t:frA(j.Tp,1),al:"center"},{t:frA(j.Te,1),al:"center"},j.teOk===null?{t:"–",al:"center"}:ynCell(j.teOk?"OUI":"NON")]],[33,34,33])) }
    /* ---------- Annexe 4 : transport et analyses */
    ann(4,"Fiches validation bilan (transport des échantillon et analyses physico-chimiques des effluents)");
    const tv=M.trv, tr=d.tr||{};
    B.push(table([{head:true,cells:[{t:"Critères de validation - transport et analyses physico-chimiques des effluents pour le bilan d'autosurveillance",b:true,shd:SOFT,span:2}]},
      ["Date et heure fin du cycle d'échantillonnage",M.win.ok?M.dts(M.win.end):""],["Date et heure fin de constitution des échantillons",M.dts(M.tr.constit)],
      ["Constitution des échantillons à analyser selon les règles de l'art (manuelle ou mécanique) avec description succincte :",v(tv.constitTxt)],
      ["Transport des échantillons dans enceinte isotherme et réfrigérée ?",ynCell(tv.isotherme)],["Nom et adresse du laboratoire retenu pour analyse :",v(tv.lab)],
      ["Analyses réalisées par un laboratoire agrée au titre du code de l'environnement ?",ynCell(tv.agree)],["Le cas échéant (n° et date de validité de l'accréditation)",v(tv.accred)],
      ["Date et heure réception des échantillons au laboratoire :",M.dts(M.tr.recep)],["Température à réception comprise entre 5 ± 3 °C ?",ynCell(tv.tempOk)],
      ["Date et heure de mise en analyse par le laboratoire",M.dts(M.tr.mise)],["Commentaire(s) :",v(tv.com)]].map(r=>Array.isArray(r)?[{t:r[0],shd:GREY},r[1]]:r),[62,38]));
    const dl=x=>isFinite(x)?`${fr(x/3600000,1)} h`:"";
    if(isFinite(M.tr.recep)||isFinite(M.tr.mise)) B.push(P(`Délais après la fin du bilan : réception ${dl(M.tr.recep-M.tr.fin)||"–"}, mise en analyse ${dl(M.tr.mise-M.tr.fin)||"–"} (24 heures au maximum).`,{sz:8.5,i:true,c:MUTE}));
    ann(5,"Bordereaux d'analyses du bilan 24 heures");
    B.push(P(`Bordereau(x) d'analyses joint(s) au présent rapport${v(tv.lab)?` (laboratoire : ${String(tv.lab).split(/\n/)[0]})`:""}.`,{}));
    /* ---------- assemblage */
    const ns='xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    const sect='<w:sectPr><w:headerReference w:type="default" r:id="rIdH1"/><w:footerReference w:type="default" r:id="rIdF1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr>';
    const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}><w:body>${B.join("")}${sect}</w:body></w:document>`;
    const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="${NAVY}"/></w:pBdr><w:spacing w:before="120" w:after="200"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:caps/><w:color w:val="${NAVY}"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="${NAVY}"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:bCs/><w:color w:val="404040"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
    const hdr=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${ns}>${para(run(`Bilan d'autosurveillance réglementaire 24 h – ${v(st.nom)||"Station"}${v(st.sandre)?` (${st.sandre})`:""}`,{sz:8,c:"808080"}),{al:"right",sa:0})}</w:hdr>`;
    const fld=(f)=>`<w:r><w:rPr><w:sz w:val="16"/><w:color w:val="808080"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="808080"/></w:rPr><w:instrText xml:space="preserve"> ${f} </w:instrText></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="808080"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="808080"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="808080"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>`;
    const ftr=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${ns}><w:p><w:pPr><w:spacing w:after="0"/><w:jc w:val="right"/></w:pPr>${run(`${v(org.societe)?org.societe+"  ·  ":""}Page `,{sz:8,c:"808080"})}${fld("PAGE")}${run(" / ",{sz:8,c:"808080"})}${fld("NUMPAGES")}</w:p></w:ftr>`;
    const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${media.map(m=>`<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join("")}</Relationships>`;
    const settings=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
    const ct=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
    const now=new Date().toISOString().replace(/\.\d+Z$/,"Z");
    const core=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(`Rapport de bilan d'autosurveillance réglementaire – ${v(st.nom)}`)}</dc:title><dc:creator>${X(org.societe||"")}</dc:creator><cp:lastModifiedBy>${X(org.societe||"")}</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
    const app=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Office Word</Application><Company>${X(org.societe||"")}</Company></Properties>`;
    const z=new JSZip();
    z.file("[Content_Types].xml",ct,{createFolders:false});
    z.file("_rels/.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`,{createFolders:false});
    z.file("word/document.xml",doc,{createFolders:false}); z.file("word/styles.xml",styles,{createFolders:false}); z.file("word/settings.xml",settings,{createFolders:false}); z.file("word/header1.xml",hdr,{createFolders:false}); z.file("word/footer1.xml",ftr,{createFolders:false});
    z.file("word/_rels/document.xml.rels",rels,{createFolders:false}); z.file("docProps/core.xml",core,{createFolders:false}); z.file("docProps/app.xml",app,{createFolders:false});
    for(const m of media) z.file("word/media/"+m.name,m.data,{base64:true,createFolders:false});
    return z;
  }
  return {build};
})();
if(typeof module!=="undefined") module.exports={B24X,B24W};
