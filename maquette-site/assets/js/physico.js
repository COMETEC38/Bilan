/* Sondes et transmetteurs : filtre du catalogue et configurateur (mesure, eau, montage, nombre de points). */
(function () {
  "use strict";
  var form = document.getElementById("pc-form"), res = document.getElementById("pc-res");

  /* ----- Filtre des sondes ----- */
  var boutons = [].slice.call(document.querySelectorAll(".pc-filtres button")), cartes = [].slice.call(document.querySelectorAll(".pc-sonde"));
  function filtrer(f) {
    boutons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-f") === f ? "true" : "false"); });
    cartes.forEach(function (c) { c.hidden = !!f && c.getAttribute("data-p").split(" ").indexOf(f) < 0; });
  }
  boutons.forEach(function (b) { b.addEventListener("click", function () { filtrer(b.getAttribute("data-f")); }); });
  if (!form || !res) return;

  /* ----- Configurateur ----- */
  var NOM = { ph: "pH", pht: "pH + température", mv: "Rédox", us: "Conductivité", o2: "Oxygène dissous", ntu: "Turbidité", mes: "MES", cl: "Chlore" };
  var IMG = "../assets/img/appareils/physico/";
  var INST = { immersion: "En immersion", conduite: "Vissée sur la conduite", vanne: "Sous vanne", derivation: "En dérivation" };
  var TRANS = {
    30: ["Série 30 : 1 sonde", "Affichage, 1 sortie 4-20 mA et 2 relais."],
    46: ["Série 46 : 1 ou 2 sondes", "Enregistreur, 2 sorties 4-20 mA, 4 relais, Modbus RTU et Wi-Fi."],
    50: ["Série 50 : 2 à 4 sondes", "Écran couleur, enregistreur, 4 sorties 4-20 mA, 4 relais, Modbus RTU et USB."],
    80: ["Série 80 : jusqu’à 8 sondes", "Écran tactile 7 pouces, enregistreur, 8 sorties 4-20 mA, 8 relais, Modbus RTU, USB et Wi-Fi."]
  };
  function a(l, v) { return l.indexOf(v) > -1; }

  /* Règle de Hugo (30/12/2026) : ce qui convient techniquement, au plus économique. pH seul = S401/VG ; pH + température = S401 DIG/N.
     La sonde de chaque mesure : version numérique (d), version pour transmetteur analogique (an) */
  function sondes(m, eau) {
    var l = [], double = a(m, "mes") && a(m, "ntu") && eau !== "claire";
    /* avec une sonde de chlore, le pH et la température passent par l'électrode analogique et sa Pt100 : le Série 46 suffit */
    var avecChlore = m.length === 2 && a(m, "cl");
    m.forEach(function (p) {
      if (p === "ph") l.push(eau === "indus" ? { p: p, d: "S401 DIFF/N", img: "s401-diff", t: "pH différentiel, 0 à 14 pH" } : { p: p, d: "S401 DIG/N", an: "S401/VG", img: "s401-dig", ian: "s401-vg", t: "pH, 0 à 14 pH" });
      if (p === "pht") {
        if (eau === "indus") l.push({ p: "ph", d: "S401 DIFF/N", img: "s401-diff", t: "pH différentiel et température" });
        else {
          var x = { p: "ph", d: "S401 DIG/N", img: "s401-dig", t: "pH et température avec une seule sonde" };
          if (avecChlore) { x.an = "S401/VG et sonde de température S414"; x.ian = "s401-vg"; x.tan = "pH, 0 à 14 pH, et température, 0 à 50 °C"; x.t414 = 1; }
          l.push(x);
        }
      }
      if (p === "mv") l.push({ p: p, d: "S406 DIG/N", an: "S406/VG", img: "s406-dig", ian: "s406-vg", t: "Rédox, ± 1 500 mV", tan: "Rédox, ± 999 mV" });
      if (p === "us") l.push({ p: p, d: "S411 DIG/N", an: "S411/C", img: "s411-dig", ian: "s411", t: "Conductivité, 1 µS/cm à 200 mS/cm", tan: "Conductivité, 0 à 20 000 µS/cm, température intégrée" });
      if (p === "o2") l.push({ p: p, d: "S423/C/OPT", an: "S423/C/OPT, sortie 4-20 mA", img: "s423", t: "Oxygène dissous, 0 à 20 mg/l" });
      if (p === "ntu" && !double) l.push(eau === "claire" ? { p: p, d: "S461/LT", an: "S461/LT, sortie 4-20 mA", img: "s461-lt", t: "Turbidité, 0 à 10 ou 0 à 100 NTU" } : { p: p, d: "S461/TN", an: "S461/TN, sortie 4-20 mA", img: "s461-tn", t: "Turbidité, 0 à 1 000 ou 0 à 4 000 NTU" });
      if (p === "mes") l.push(double || eau === "indus" ? { p: p, d: "S461/ST", img: "s461-st", t: double ? "MES et turbidité avec une seule sonde" : "MES, jusqu’à 500 g/l" } : { p: p, d: "S461/S", an: "S461/S, sortie 4-20 mA", img: "s461-s", t: "MES, 0 à 30 g/l" });
      if (p === "cl") l.push({ p: p, d: "S494N", an: "S494N", img: "s494n", t: "Chlore libre ou total, jusqu’à 20 mg/l" });
    });
    return l;
  }

  function transmetteur(l, n, log, lieu) {
    var chlore = l.some(function (s) { return s.p === "cl"; });
    /* la cellule analogique S411 n'a pas de chambre de passage : version numérique en dérivation */
    var analogique = l.every(function (s) { return s.an && !(s.p === "us" && (lieu === "derivation" || lieu === "vanne")); });
    if (n === 1 && !log && analogique && a(["ph", "mv", "us"], l[0].p)) return 30;
    if (n === 1 && analogique) return 46;
    if (n === 2 && analogique) return 46;
    if (n <= 4 && !chlore) return 50;
    return 80;
  }

  /* Support de chaque sonde (s) ; r = montage à retenir quand le montage demandé n'existe pas pour elle */
  function support(s, lieu, an, l) {
    var pg = !an && a(["ph", "mv", "us"], s.p) && s.d !== "S401 DIFF/N";
    var px = l.filter(function (x) { return a(["ph", "mv", "us"], x.p) && x.d !== "S401 DIFF/N"; });
    function chambre() {
      if (s.p === "o2") return "PSS8-B1";
      if (s.p === "ntu") return s.d === "S461/LT" ? "PSS8-B1" : "S305/M, jusqu’à 200 NTU";
      if (!l.some(function (x) { return x.p === "cl"; })) return "PSS8-A";
      /* le pH ou le rédox ne partage la chambre du chlore que s'il est lui aussi en dérivation */
      var avec = lieu === "derivation" || lieu === "vanne" ? px : [];
      return !avec.length || (avec.length === 1 && avec[0].p !== "us") ? "S305PX494" : "S305/M";
    }
    if (s.p === "cl") return { s: chambre(), r: lieu === "derivation" ? "" : "derivation" };
    if (lieu === "immersion") {
      if (s.p === "o2") return { s: "S315/O, coudé à 45°" };
      if (s.p === "ntu" || s.p === "mes") return { s: "S315/F" };
      if (s.d === "S401 DIFF/N") return { s: "S315/IND" };
      if (an && s.p === "us") return { s: "S315/C" };
      return an && s.t414 ? { s: "S315/3, avec logement pour la température" } : { s: "S315", pg: pg };
    }
    if (s.d === "S401 DIFF/N") return { s: "vissage direct, 1\"1/2 NPT", r: lieu === "conduite" ? "" : "conduite" };
    if (s.p === "mes" || (s.p === "ntu" && lieu !== "derivation")) return { s: "S305/INS, avec sonde en version à insertion", r: lieu === "vanne" ? "" : "vanne" };
    if (lieu === "conduite" && s.p !== "o2") {
      if (!an) return { s: "vissage direct, 3/4\" NPT" };
      return { s: s.p === "us" ? "vissage direct, 1/2\" gaz" : "porte-sonde PSS3, SPP ou SPP FIL" };
    }
    return { s: chambre(), r: lieu === "derivation" ? "" : "derivation", pg: pg };
  }

  var ETAT = null;
  function calcul() {
    var m = [].slice.call(form.querySelectorAll("[name=pc-m]:checked")).map(function (c) { return c.value; });
    var eau = form.querySelector("[name=pc-e]:checked").value, lieu = form.querySelector("[name=pc-i]:checked").value;
    var pts = Math.min(8, Math.max(1, parseInt(form.querySelector("#pc-n").value, 10) || 1)), log = form.querySelector("#pc-log").checked;
    if (!m.length) { ETAT = null; res.innerHTML = '<div class="cfg-vide"><b>Votre configuration s’affiche ici</b><span>Choisissez au moins une mesure.</span></div>'; return; }
    var l = sondes(m, eau), n = l.length * pts, t = transmetteur(l, n, log, lieu), an = t < 50, nb = Math.ceil(n / 8), notes = [], change = {};
    /* pH + température en numérique : la solution analogique équivalente tient-elle sur un Série 46 ?
       La S414 se monte dans un support d'immersion ou une chambre de passage, pas vissée sur la conduite (sa fiche ne le prévoit pas). */
    var alt46 = t === 50 && lieu !== "conduite" && n <= 2 && eau !== "indus" && a(m, "pht") && l.every(function (s) { return s.p === "ph" || (s.an && !(s.p === "us" && (lieu === "derivation" || lieu === "vanne"))); });
    var lignes = l.map(function (s) {
      var u = support(s, lieu, an, l);
      if (u.r) (change[u.r] = change[u.r] || []).push(NOM[s.p]);
      return { ref: (an ? s.an : s.d) + (u.pg ? ", version PG 13,5" : ""), t: an && s.tan ? s.tan : s.t, sup: u.s, img: an && s.ian ? s.ian : s.img,
        plus: s.p !== "ph" ? "" : an && !s.t414 && lieu === "conduite" ? "Avec la température : choisissez « pH + température »." : an && !s.t414 ? "Avec la température : ajoutez la sonde S414, " + (t === 46 ? "sur ce même transmetteur Série 46." : "sur un transmetteur Série 46.") : alt46 ? "Autre solution : S401/VG et sonde de température S414, sur un transmetteur Série 46." : "" };
    });
    var DIT = { derivation: "montage en dérivation", vanne: "montage sous vanne, sur une conduite de Ø 100 mm au minimum", conduite: "montage vissé, sur une conduite que l’on peut isoler" };
    Object.keys(change).forEach(function (r) { notes.push(change[r].join(", ") + " : " + DIT[r] + ", car celui que vous demandez n’existe pas pour cette mesure."); });
    function compte(v) { return lignes.filter(function (x) { return x.sup === v; }).length; }
    if (compte("PSS8-A") > 1) notes.push("Une seule chambre PSS8-A reçoit ces " + compte("PSS8-A") + " sondes.");
    if (compte("S305PX494") > 1) notes.push("Une seule chambre S305PX494 reçoit ces deux sondes.");
    if (compte("S305/M") > 1) notes.push("Une seule chambre S305/M, composée pour votre point de mesure, reçoit ces " + compte("S305/M") + " sondes.");
    if (an && lieu === "immersion" && a(m, "ph") && a(m, "mv") && eau !== "indus") notes.push("Un seul tube, le S315/2, peut porter les deux électrodes de pH et de rédox.");
    if (t === 50 && n === 1) notes.push("Le transmetteur Série 50 accepte jusqu’à 4 sondes : vous pourrez en ajouter.");
    if (t === 46 && n === 2 && !a(m, "cl")) notes.push("Pour ajouter d’autres sondes plus tard, le transmetteur Série 50 en accepte jusqu’à 4, en version numérique.");
    if (nb > 1) notes.push(n + " sondes au total : la répartition sur " + nb + " transmetteurs est à étudier avec votre interlocuteur.");
    else if (a(m, "cl") && pts > 2) notes.push("Au-delà de 2 sondes de chlore, le raccordement est à étudier avec votre interlocuteur.");
    if (a(m, "cl")) notes.push(eau === "boues" ? "La mesure du chlore dans les boues est à étudier avec votre interlocuteur." : "Pour le chlore libre, l’analyseur Série 4001 est une autre solution : colorimétrie DPD, étalonnage automatique.");
    if (a(m, "mes") && eau === "claire") notes.push("Dans une eau claire, la turbidité est plus adaptée que les MES.");
    ETAT = { t: t, nb: nb, lieu: lieu, m: m, lignes: lignes, pts: pts };
    res.innerHTML = '<div class="cfg-carte"><p class="cfg-sur">Configuration proposée</p>' +
      '<div class="pc-bloc maitre"><img src="' + IMG + "serie-" + t + '.webp" alt=""><div><b>' + (nb > 1 ? nb + " × " : "") + "Transmetteur Série " + t + "</b><span>" + TRANS[t][1] + "</span></div></div>" +
      lignes.map(function (x) { return '<div class="pc-bloc"><img src="' + IMG + x.img + '.webp" alt=""><div><b>' + (pts > 1 ? pts + " × " : "") + x.ref + "</b><span>" + x.t + '</span><span class="pc-sup">Support : ' + x.sup + "</span>" + (x.plus ? '<span class="pc-plus">' + x.plus + "</span>" : "") + "</div></div>"; }).join("") +
      (notes.length ? '<ul class="cfg-notes">' + notes.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : "") +
      '<div class="cfg-actions"><button type="button" class="btn btn-rouge" data-pc-devis>Ajouter au devis</button></div><p class="cfg-retour" aria-live="polite"></p></div>';
    res.querySelector("[data-pc-devis]").addEventListener("click", ajouter);
  }

  function ajouter() {
    var comp = document.querySelector(".composeur"), zone = document.getElementById("c-lignes"), E = ETAT;
    if (!comp || !zone || !E) return;
    var mesures = [].slice.call(comp.querySelectorAll("[name=Mesures]"));
    document.getElementById("c-trans").value = TRANS[E.t][0];
    document.getElementById("c-installation").value = INST[E.lieu];
    mesures.forEach(function (c) { c.checked = false; });
    var l = E.lignes.map(function (x) { return (E.pts > 1 ? E.pts + " × " : "") + x.ref + " (support : " + x.sup + ")"; });
    if (E.nb > 1) l.push(E.nb + " transmetteurs, répartition à étudier");
    zone.innerHTML = "";
    l.forEach(function (v) { var c = document.createElement("input"); c.type = "checkbox"; c.checked = true; c.value = v; zone.appendChild(c); });
    var envoi = comp.querySelector("[type=submit]");
    if (comp.requestSubmit) comp.requestSubmit(envoi); else envoi.click();
    zone.innerHTML = "";
    mesures.forEach(function (c) { c.checked = E.m.some(function (k) { return NOM[k] === c.value; }); });
    res.querySelector(".cfg-retour").innerHTML = 'Configuration ajoutée à votre demande. <a href="#devis">Voir le devis</a>';
  }

  [].forEach.call(form.querySelectorAll("[data-pc-pas]"), function (b) {
    b.addEventListener("click", function () { var c = form.querySelector("#pc-n"); c.value = Math.min(8, Math.max(1, (parseInt(c.value, 10) || 1) + (+b.getAttribute("data-pc-pas")))); calcul(); });
  });
  /* pH et pH + température : l'un ou l'autre */
  form.addEventListener("change", function (e) {
    var autre = { ph: "pht", pht: "ph" }[e.target.name === "pc-m" && e.target.checked ? e.target.value : ""];
    if (autre) form.querySelector("[name=pc-m][value=" + autre + "]").checked = false;
  });
  form.addEventListener("input", calcul);
  form.addEventListener("change", calcul);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  calcul();
})();
