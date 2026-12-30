/* Sondes et transmetteurs : règles de compatibilité du configurateur, sans affichage.
   Sources : fiches techniques, guide des supports de sondes, versions des transmetteurs. Toute combinaison est contrôlée par un test qui les balaie toutes. */
(function (racine) {
  "use strict";
  var LIEUX = ["immersion", "conduite", "vanne", "derivation"], EAUX = ["claire", "usee", "boues", "indus"];
  var MESURES = ["ph", "pht", "mv", "us", "o2", "ntu", "mes", "cl"];
  var LONG = [570, 1070, 1570, 2070, 2570];

  /* Tubes d'immersion : référence par longueur ; une longueur absente n'existe pas */
  var TUBES = {
    "S315": { 570: "9500420000", 1070: "9500420001", 1570: "9500420002", 2070: "9500420011", 2570: "9500420010" },
    "S315/2": { 570: "9500430003", 1070: "9500430004", 1570: "9500430005", 2570: "9500430013" },
    "S315/3": { 570: "9500430010", 1070: "9500430011", 1570: "9500430012" },
    "S315/C": { 570: "9500430000", 1070: "9500430001", 1570: "9500430002", 2070: "9500430029", 2570: "9500430028" },
    "S315/IND": { 570: "9500430032", 1070: "9500430033", 1570: "9500430034", 2070: "9500430035", 2570: "9500430036" },
    "S315/F": { 570: "9500420005", 1070: "9500420006", 1570: "9500420007", 2070: "9500420015", 2570: "9500420016" },
    "S315/O": { 570: "9500420019", 1070: "9500420020", 1570: "9500420021", 2070: "9500420022", 2570: "9500420023" }
  };
  var PORTES = { "PSS3": ["1/2\" gaz mâle", "9900106670"], "SPP": ["1\" gaz femelle", "9400410084"], "SPP FIL": ["3/4\" ou 1\"1/4 gaz mâle", "9400410094"] };
  /* Chambres S305/M composées : nombre de sondes Ø 12 à côté du chlore */
  var S305M = { 1: "9710981100", 2: "9710982100", 3: "9710983100" };
  var CHLORE = {
    "libre-2": ["chlore libre, 0 à 2 mg/l", "9761121STE"], "libre-5": ["chlore libre, 0 à 5 mg/l", "9771121STE"], "libre-10": ["chlore libre, 0 à 10 mg/l", "9781121STE"], "libre-20": ["chlore libre, 0 à 20 mg/l", "9721121STE"],
    "total-2": ["chlore total, 0 à 2 mg/l", "9761122STE"], "total-5": ["chlore total, 0 à 5 mg/l", "9771122STE"], "total-10": ["chlore total, 0 à 10 mg/l", "9751122STE"], "total-20": ["chlore total, 0 à 20 mg/l", "9701122STE"]
  };
  function a(l, v) { return l.indexOf(v) > -1; }
  function elec(p) { return p === "ph" || p === "pht" || p === "mv"; }

  /* Mesure refusée dans une eau */
  function refusEau(p, eau) {
    if (p === "mes" && eau === "claire") return "Dans une eau claire, mesurez la turbidité";
    if (p === "ntu" && eau === "boues") return "Dans les boues, mesurez les MES";
    if (p === "cl" && eau === "boues") return "Pas de mesure du chlore dans les boues";
    if (p === "cl" && eau === "indus") return "Pas de chambre de passage avec un effluent chargé";
    return "";
  }
  /* Montages possibles pour une mesure dans une eau */
  function lieux(p, eau) {
    var d = eau === "claire" || eau === "usee"; /* chambres alimentées en tube de 8 × 12 mm : pas de boues ni d'effluent chargé */
    if (p === "cl") return d ? ["derivation"] : [];
    if (p === "mes") return ["immersion", "vanne"];
    if (p === "ntu") return d ? ["immersion", "vanne", "derivation"] : ["immersion", "vanne"];
    if (p === "o2") return d ? ["immersion", "derivation"] : ["immersion"];
    return d ? ["immersion", "conduite", "derivation"] : ["immersion", "conduite"];
  }
  var REPLI = { immersion: ["derivation", "conduite", "vanne"], conduite: ["vanne", "derivation", "immersion"], vanne: ["derivation", "conduite", "immersion"], derivation: ["vanne", "conduite", "immersion"] };
  function lieuDe(p, e) {
    var l = lieux(p, e.eau), choisi = e.montage[p];
    if (choisi && a(l, choisi)) return choisi;
    if (a(l, e.lieu)) return e.lieu;
    return REPLI[e.lieu].filter(function (x) { return a(l, x); })[0];
  }
  /* MES + turbidité en effluent chargé : une seule S461/ST donne les deux */
  function reunie(e) { return e.eau === "indus" && a(e.m, "mes") && a(e.m, "ntu"); }
  function sondesDe(e) { return e.m.filter(function (p) { return !(p === "ntu" && reunie(e)); }); }
  function pointsMax(e) {
    var k = sondesDe(e).length || 1;
    return a(e.m, "cl") ? 1 : Math.floor(8 / k);
  }

  /* Remet l'état dans le domaine du possible (appelé avant chaque calcul) */
  function normaliser(e) {
    e = { m: MESURES.filter(function (p) { return a(e.m || [], p); }), eau: e.eau || "usee", lieu: e.lieu || "immersion", pts: e.pts || 1, log: !!e.log, s414: !!e.s414, separe: !!e.separe, fort: !!e.fort, trouble: !!e.trouble,
      montage: e.montage || {}, longueur: e.longueur || {}, porte: e.porte || {}, chlore: CHLORE[e.chlore] ? e.chlore : "" };
    if (a(e.m, "ph") && a(e.m, "pht")) e.m = e.m.filter(function (p) { return p !== "ph"; });
    e.m = e.m.filter(function (p) { return !refusEau(p, e.eau); });
    if (e.m.length && !e.m.some(function (p) { return a(lieux(p, e.eau), e.lieu); })) e.lieu = lieux(e.m[0], e.eau)[0];
    e.pts = Math.max(1, Math.min(e.pts, pointsMax(e)));
    return e;
  }

  /* Ce que le client ne peut pas choisir, avec la raison */
  function verrous(e) {
    var v = { m: {}, eau: {}, lieu: {}, points: pointsMax(e) };
    MESURES.forEach(function (p) { v.m[p] = refusEau(p, e.eau); });
    EAUX.forEach(function (x) { v.eau[x] = e.m.map(function (p) { return refusEau(p, x); }).filter(Boolean)[0] || ""; });
    LIEUX.forEach(function (x) {
      v.lieu[x] = "";
      if (e.m.length && !e.m.some(function (p) { return a(lieux(p, e.eau), x); }))
        v.lieu[x] = x === "derivation" && (e.eau === "boues" || e.eau === "indus") ? "Pas avec cette eau : risque de colmatage" : e.m.length > 1 ? "Pas pour ces mesures" : "Pas pour cette mesure";
      else if (!e.m.length && x === "derivation" && (e.eau === "boues" || e.eau === "indus")) v.lieu[x] = "Pas avec cette eau : risque de colmatage";
    });
    return v;
  }

  /* Le pH avec température peut-il passer par S401/VG + S414 (support d'immersion S315/3, Série 46) ? */
  function s414Possible(e) {
    return a(e.m, "pht") && e.eau !== "indus" && e.pts === 1 && lieuDe("pht", e) === "immersion" && e.m.every(function (p) { return p === "pht" || p === "mv"; });
  }

  /* Transmetteur : le plus simple qui accepte toutes les sondes */
  function transmetteur(e) {
    var l = sondesDe(e), n = l.length * e.pts, chl = a(l, "cl");
    var pht414 = s414Possible(e) && e.s414, phtCl = l.length === 2 && a(l, "pht") && chl && lieuDe("pht", e) !== "conduite";
    function classe(p) { /* E électrode pH ou rédox, C cellule de conductivité, M chlore 4-20 mA, N sonde numérique admise seule sur le Série 46, X numérique seulement */
      if (p === "cl") return "M";
      if (p === "o2" || p === "ntu") return "N";
      if (p === "mes") return e.fort || reunie(e) ? "X" : "N";
      if (p === "us") return a(["immersion", "conduite"], lieuDe(p, e)) ? "C" : "X";
      if (p === "mv") return "E";
      if (e.eau === "indus") return "X";
      return p === "ph" || pht414 || phtCl ? "E" : "X";
    }
    var c = []; l.forEach(function (p) { for (var i = 0; i < e.pts; i++) c.push(classe(p)); });
    var s = c.slice().sort().join("");
    if (n === 1 && !e.log && !pht414 && (s === "E" || s === "C")) return { t: 30, v: s === "E" ? "pH ou rédox" : "conductivité", an: true };
    var V1 = { E: "pH ou rédox", C: "conductivité", M: "chlore", N: "sonde numérique" };
    if (n === 1 && V1[s]) return { t: 46, v: V1[s], an: true };
    var V2 = { EE: "deux électrodes de pH ou rédox", CE: "pH ou rédox et conductivité", EM: "pH ou rédox et chlore", CM: "conductivité et chlore" };
    if (n === 2 && V2[s]) return { t: 46, v: V2[s], an: true };
    if (!chl && n <= 4) return { t: 50, v: n <= 2 ? "2 voies" : "4 voies", an: false };
    return { t: 80, v: "", an: e.pts === 1 };
  }

  /* Tout le résultat : transmetteur, sondes, supports, notes. e doit être normalisé. */
  function configurer(e) {
    if (!e.m.length) return null;
    var T = transmetteur(e), l = sondesDe(e), chl = a(l, "cl"), lignes = [], supports = [], notes = [];
    var ph414 = T.t === 46 && T.an && a(l, "pht") && !chl; /* seule voie du pH + température analogique sans chlore */
    l.forEach(function (p) {
      var w = lieuDe(p, e), x = { p: p, lieu: w, lieux: lieux(p, e.eau), an: false };
      if (p === "ph" || p === "pht") {
        if (e.eau === "indus") { x.ref = "S401 DIFF/N"; x.code = "9701110097"; x.img = "s401-diff"; x.t = "pH différentiel et température"; }
        else if (T.an && (p === "ph" || T.t === 46)) {
          x.an = true; x.ref = "S401/VG"; x.code = "6000011160"; x.img = "s401-vg"; x.t = "pH, 0 à 14 pH";
          if (p === "pht") {
            if (chl && w === "derivation") { x.plus = "sonde de température Pt100 de la chambre S305PX494"; x.plusCode = "8100470003"; }
            else { x.plus = "sonde de température S414"; x.plusCode = "6002020041"; x.s414 = true; }
            x.t = "pH et température, avec la " + x.plus;
          }
        } else { x.ref = "S401 DIG/N"; x.code = w === "conduite" ? "9701010097" : "9701011097"; x.img = "s401-dig"; x.t = p === "pht" ? "pH et température avec une seule sonde" : "pH, 0 à 14 pH, température intégrée"; x.pg = w !== "conduite"; }
      }
      if (p === "mv") {
        if (T.an) { x.an = true; x.ref = "S406/VG"; x.code = "6001031160"; x.img = "s406-vg"; x.t = "Rédox, ± 999 mV"; }
        else { x.ref = "S406 DIG/N"; x.code = w === "conduite" ? "9711010097" : "9711011097"; x.img = "s406-dig"; x.t = "Rédox, ± 1 500 mV"; x.pg = w !== "conduite"; }
      }
      if (p === "us") {
        if (T.an && w !== "derivation") { x.an = true; x.ref = "S411/C"; x.code = "6100010444"; x.img = "s411"; x.t = "Conductivité, 0 à 20 000 µS/cm, température intégrée"; }
        else { x.ref = "S411 DIG/N"; x.code = w === "conduite" ? "9721010097" : "9721011097"; x.img = "s411-dig"; x.t = "Conductivité, 1 µS/cm à 200 mS/cm"; x.pg = w !== "conduite"; }
      }
      if (p === "o2") { x.ref = "S423/C/OPT"; x.code = "9700830067"; x.img = "s423"; x.t = "Oxygène dissous, 0 à 20 mg/l"; }
      if (p === "ntu") {
        var lt = e.eau === "claire"; x.img = lt ? "s461-lt" : "s461-tn"; x.t = lt ? "Turbidité, 0 à 10 ou 0 à 100 NTU" : "Turbidité, 0 à 1 000 ou 0 à 4 000 NTU";
        x.ref = (lt ? "S461/LT" : "S461/TN") + (w === "vanne" ? "/INS" : ""); x.code = lt ? { immersion: "9701072063", vanne: "970107B063", derivation: "9701075063" }[w] : { immersion: "9711072063", vanne: "9711078063", derivation: "9711072063" }[w];
        if (lt && w === "derivation") x.ver = "version pour chambre PSS8";
      }
      if (p === "mes") {
        if (reunie(e) || e.fort) { x.ref = "S461/ST"; x.code = w === "vanne" ? "9701082063" : "9701081063"; x.img = "s461-st"; x.t = reunie(e) ? "MES et turbidité avec une seule sonde" : "MES, jusqu’à 500 g/l selon les boues"; if (w === "vanne") x.ver = "version à insertion"; }
        else { x.ref = "S461/S" + (w === "vanne" ? "/INS" : ""); x.code = w === "vanne" ? "9720620063" : "9710620063"; x.img = "s461-s"; x.t = "MES, 0 à 30 g/l, ± 0,3 g/l"; }
        x.teneur = !reunie(e);
      }
      if (p === "cl") { x.ref = "S494N"; x.img = "s494n"; x.t = e.chlore ? CHLORE[e.chlore][0].replace("c", "C") : "Chlore libre ou total, jusqu’à 20 mg/l"; x.code = e.chlore ? CHLORE[e.chlore][1] : ""; x.chlore = true; }
      if (x.pg) x.ver = "version PG 13,5";
      lignes.push(x);
    });

    /* Supports */
    function de(w) { return lignes.filter(function (x) { return x.lieu === w; }); }
    function tube(modele, pour) { supports.push({ id: pour.map(function (x) { return x.p; }).join("+"), nom: modele, pour: pour, tubes: TUBES[modele], lieu: "immersion" }); }
    function autre(nom, pour, code, o) { var s = { id: pour.map(function (x) { return x.p; }).join("+"), nom: nom, pour: pour, code: code, lieu: pour[0].lieu }; for (var k in o || {}) s[k] = o[k]; supports.push(s); }
    var choix = null; /* { lieu, commun: texte, raison } : le choix support commun / un par sonde */
    var im = de("immersion"), paire = im.filter(function (x) { return elec(x.p) && x.an; });
    var avec414 = paire.some(function (x) { return x.s414; });
    var communIm = paire.length === 2;
    im.forEach(function (x) {
      if (communIm && !e.separe && a(paire, x)) { if (x === paire[0]) tube(avec414 ? "S315/3" : "S315/2", paire); return; }
      if (x.s414) tube("S315/3", [x]);
      else if (x.ref === "S401 DIFF/N") tube("S315/IND", [x]);
      else if (x.p === "us" && x.an) tube("S315/C", [x]);
      else if (x.p === "o2") tube("S315/O", [x]);
      else if (x.p === "ntu" || x.p === "mes") tube("S315/F", [x]);
      else tube("S315", [x]);
    });
    de("conduite").forEach(function (x) {
      if (elec(x.p) && x.an) { var q = PORTES[e.porte[x.p]] ? e.porte[x.p] : ""; autre(q ? "porte-sonde " + q + ", raccord " + PORTES[q][0] : "porte-sonde à visser", [x], q ? PORTES[q][1] : "", { portes: true, porte: q }); }
      else autre("vissage direct, " + (x.ref === "S401 DIFF/N" ? "1\"1/2 NPT" : x.an ? "1/2\" gaz" : "3/4\" NPT"), [x], "", { direct: true });
    });
    de("vanne").forEach(function (x) { autre("S305/INS, avec vanne", [x], "9700740060"); });
    var dv = de("derivation"), d12 = dv.filter(function (x) { return elec(x.p) || x.p === "us"; }), dcl = dv.filter(function (x) { return x.p === "cl"; })[0];
    var communDv = d12.length + (dcl ? 1 : 0) >= 2;
    if (communDv && !e.separe) {
      if (!dcl) autre("chambre PSS8-A", d12, "9900103087");
      else if (d12.length === 1 && d12[0].p !== "us") autre("chambre S305PX494", d12.concat(dcl), "9700470003");
      else autre("chambre S305/M composée", d12.concat(dcl), S305M[d12.length]);
    } else {
      d12.forEach(function (x) { autre("chambre PSS8-A", [x], "9900103087"); });
      if (dcl) autre("chambre S305PX494", [dcl], "9700470003");
    }
    dv.forEach(function (x) {
      if (x.p === "o2") autre("chambre PSS8-B1", [x], "9900103086");
      if (x.p === "ntu" && e.eau === "claire") autre("chambre PSS8-B1", [x], "9900103086");
      if (x.p === "ntu" && e.eau !== "claire") { if (e.trouble) autre("bac de dérivation, avec tube S315/F de 570 mm", [x], "9400410731 et 9500420005", { trouble: true }); else autre("chambre S305/M, jusqu’à 200 NTU", [x], "9710980001", { trouble: true }); }
    });
    var possible = communIm || communDv;
    if (lignes.length > 1) {
      choix = { possible: possible, separe: !possible || e.separe, raison: "" };
      if (!possible) choix.raison = im.length > 1 ? "Aucun tube commun n’existe pour ces sondes" : de("conduite").length + de("vanne").length > 1 ? "Sur une conduite, chaque sonde a son piquage" : dv.length > 1 ? "Ces sondes ont chacune leur chambre" : "Ces sondes n’ont pas le même montage";
    }
    supports.forEach(function (s) {
      s.commun = s.pour.length > 1;
      if (s.tubes) { var v = e.longueur[s.id]; s.longueur = v && s.tubes[v] ? +v : 0; s.code = s.longueur ? s.tubes[s.longueur] : ""; }
    });

    /* Notes utiles à la pose */
    if (lignes.some(function (x) { return x.an && elec(x.p); })) notes.push("Électrode analogique : placez le transmetteur à 10 m de câble au maximum.");
    if (im.length) notes.push("Longueur du tube : hauteur entre la fixation et le niveau d’eau le plus bas, plus 20 cm au moins. Fixation sur mur, garde-corps ou pied à définir ensemble.");
    if (de("conduite").length) notes.push("Sondes vissées : la conduite doit être isolée et purgée pour les retirer.");
    if (de("vanne").length) notes.push("Montage sous vanne : conduite de Ø 100 mm au minimum, toujours pleine, 4 bar au maximum.");
    if (dv.length) notes.push("En dérivation : pression de " + (dcl ? "1 à 3 bar" : "2 bar au maximum") + " et 40 °C au maximum dans la chambre.");
    if (a(l, "mes") && e.eau !== "boues" && !e.fort && !reunie(e)) notes.push("Pour de faibles teneurs en MES, avant un rejet par exemple, la turbidité est plus précise.");
    if (T.t === 50 && T.v === "2 voies" && l.length * e.pts === 1) notes.push("Le transmetteur Série 50 a une voie libre pour une seconde sonde.");
    if (chl) notes.push("Pour le chlore libre, l’analyseur Série 4001 est une autre solution : colorimétrie DPD, étalonnage automatique.");
    return { t: T.t, version: T.v, lignes: lignes, supports: supports, choix: choix, notes: notes, pts: e.pts, n: l.length * e.pts,
      alt414: s414Possible(e), a414: ph414, indiceTemp: a(l, "ph") && T.an && e.eau !== "indus" };
  }

  racine.PHYSICO = { LIEUX: LIEUX, EAUX: EAUX, MESURES: MESURES, LONG: LONG, TUBES: TUBES, PORTES: PORTES, CHLORE: CHLORE, lieux: lieux, normaliser: normaliser, verrous: verrous, configurer: configurer };
})(typeof window !== "undefined" ? window : globalThis);
