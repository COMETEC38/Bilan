/* Sondes et transmetteurs : filtre du catalogue et affichage du configurateur. Les règles de compatibilité sont dans physico-regles.js. */
(function () {
  "use strict";
  var P = window.PHYSICO, form = document.getElementById("pc-form"), res = document.getElementById("pc-res");
  function tous(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  /* ----- Filtre des sondes ----- */
  var boutons = tous(".pc-filtres button"), cartes = tous(".pc-sonde");
  boutons.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-f");
      boutons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      cartes.forEach(function (c) { c.hidden = !!f && c.getAttribute("data-p").split(" ").indexOf(f) < 0; });
    });
  });
  if (!P || !form || !res) return;

  /* ----- Configurateur ----- */
  var NOM = { ph: "pH", pht: "pH + température", mv: "Rédox", us: "Conductivité", o2: "Oxygène dissous", ntu: "Turbidité", mes: "MES", cl: "Chlore" };
  var IMG = "../assets/img/appareils/physico/";
  var MONTAGE = { immersion: "En immersion", conduite: "Vissée sur la conduite", vanne: "Sous vanne", derivation: "En dérivation" };
  var EAU = { claire: "Eau potable ou filtrée", usee: "Eau brute ou eaux usées", boues: "Boues", indus: "Effluent industriel chargé" };
  var TRANS = {
    30: "1 sonde. Affichage, 1 sortie 4-20 mA et 2 relais.",
    46: "Enregistreur, 2 sorties 4-20 mA, 4 relais, Modbus RTU et Wi-Fi.",
    50: "Écran couleur, enregistreur, 4 sorties 4-20 mA, 4 relais, Modbus RTU et USB.",
    80: "Jusqu’à 8 sondes. Écran tactile 7 pouces, enregistreur, 8 sorties 4-20 mA, 8 relais, Modbus RTU, USB et Wi-Fi."
  };
  var S = { m: [], eau: "usee", lieu: "immersion", pts: 1, log: false, s414: false, separe: false, fort: false, trouble: false, montage: {}, longueur: {}, porte: {}, chlore: "" };
  var R = null;
  function mm(n) { return String(n).replace(/(\d)(\d{3})$/, "$1\u202f$2") + " mm"; }
  function champ(s) { return form.querySelector(s); }
  function select(id, etiquette, options, valeur) {
    return '<label class="pc-champ"><span>' + etiquette + '</span><select id="' + id + '" data-pc="' + id + '">' + options.map(function (o) {
      return '<option value="' + o[0] + '"' + (String(o[0]) === String(valeur) ? " selected" : "") + (o[2] ? " disabled" : "") + ">" + o[1] + "</option>";
    }).join("") + "</select></label>";
  }

  function lire() {
    S.m = tous("[name=pc-m]:checked", form).map(function (c) { return c.value; });
    S.eau = champ("[name=pc-e]:checked").value;
    var l = champ("[name=pc-i]:checked").value;
    if (l !== S.lieu) S.montage = {};
    S.lieu = l; S.pts = parseInt(champ("#pc-n").value, 10) || 1;
    if (!champ("#pc-log").disabled) S.log = champ("#pc-log").checked;
  }

  /* Recopie l'état dans le formulaire et ferme les choix impossibles, avec la raison */
  function verrouiller() {
    var v = P.verrous(S), raisons = [];
    tous("[name=pc-m]", form).forEach(function (c) {
      c.checked = S.m.indexOf(c.value) > -1; c.disabled = !!v.m[c.value]; c.parentNode.title = v.m[c.value];
      if (v.m[c.value]) raisons.push("<b>" + NOM[c.value] + "</b> : " + v.m[c.value].charAt(0).toLowerCase() + v.m[c.value].slice(1) + ".");
    });
    document.getElementById("pc-aide-m").innerHTML = raisons.length ? raisons.join(" ") : "Plusieurs choix possibles.";
    [["pc-e", v.eau, S.eau], ["pc-i", v.lieu, S.lieu]].forEach(function (x) {
      tous("[name=" + x[0] + "]", form).forEach(function (c) {
        var em = c.parentNode.querySelector("em"), r = x[1][c.value];
        c.checked = c.value === x[2]; c.disabled = !!r && !c.checked; em.textContent = c.disabled ? r : em.getAttribute("data-texte");
      });
    });
    var n = champ("#pc-n"); n.value = S.pts; n.max = v.points;
    champ("[data-pc-pas='-1']").disabled = S.pts <= 1; champ("[data-pc-pas='1']").disabled = S.pts >= v.points;
    document.getElementById("pc-aide-n").textContent = S.m.indexOf("cl") > -1 ? "Avec le chlore : un point de mesure par transmetteur. Pour un second point, ajoutez la configuration une seconde fois." : S.pts >= v.points && S.m.length ? "Maximum atteint : 8 sondes par transmetteur." : "";
    var log = champ("#pc-log"), sans = S.m.length ? P.configurer(P.normaliser(Object.assign({}, S, { log: false }))) : null, inclus = !!sans && sans.t !== 30;
    log.disabled = inclus; log.checked = inclus || S.log; log.parentNode.classList.toggle("fixe", inclus);
    log.parentNode.querySelector("span").textContent = inclus ? "Enregistrement des mesures inclus dans ce transmetteur" : "Enregistrer les mesures dans le transmetteur";
  }

  function htmlLigne(x) {
    var c = "";
    if (R.lignes.length > 1 && x.lieux.length > 1) c += select("montage-" + x.p, "Montage", x.lieux.map(function (l) { return [l, MONTAGE[l]]; }), x.lieu);
    else if (x.lieu !== S.lieu) c += "<span>" + MONTAGE[x.lieu] + " : le seul montage possible pour cette mesure" + (x.lieux.length > 1 ? " ici" : "") + ".</span>";
    if (x.teneur) c += select("teneur", "Teneur attendue", [["", "Jusqu’à 30 g/l"], ["1", "Plus de 30 g/l"]], S.fort ? "1" : "");
    if (x.chlore) c += select("chlore", "Version", [["", "À définir ensemble"]].concat(Object.keys(P.CHLORE).map(function (k) { return [k, P.CHLORE[k][0].charAt(0).toUpperCase() + P.CHLORE[k][0].slice(1)]; })), S.chlore);
    var plus = "";
    if (x.p === "pht" && R.alt414) plus = S.s414 ? "Autre solution : S401 DIG/N, une seule sonde, sur un transmetteur Série 50.<button type=\"button\" data-pc-414=\"\">Revenir à cette solution</button>" : "Autre solution : S401/VG et sonde de température S414, sur un transmetteur Série 46.<button type=\"button\" data-pc-414=\"1\">Choisir cette solution</button>";
    if (x.p === "ph" && R.indiceTemp) {
      var test = P.normaliser(Object.assign({}, S, { m: S.m.map(function (q) { return q === "ph" ? "pht" : q; }) })), alt = P.configurer(test).alt414;
      plus = alt ? "Avec la température : ajoutez la sonde S414, sur " + (R.t === 46 ? "ce même" : "un") + " transmetteur Série 46.<button type=\"button\" data-pc-414=\"ajout\">Ajouter la température</button>" : "Besoin de la température ? Cochez « pH + température ».";
    }
    return '<div class="pc-ligne"><img src="' + IMG + x.img + '.webp" alt=""><div><b>' + (R.pts > 1 ? R.pts + " × " : "") + x.ref + (x.plus ? " + " + (x.s414 ? "S414" : "sonde Pt100") : "") + "</b><span>" + x.t + (x.ver ? " (" + x.ver + ")" : "") + "</span>" + c + (plus ? '<div class="pc-plus">' + plus + "</div>" : "") + "</div></div>";
  }
  function htmlSupport(s, i) {
    var h = '<div class="pc-support"><p>' + (R.pts > 1 ? R.pts + " × s" : "S") + "upport" + (s.commun ? " commun" : "") + " : " + s.nom + "</p>";
    if (s.tubes) h += select("longueur-" + i, "Longueur du tube", [["0", "À définir ensemble"]].concat(P.LONG.map(function (l) { return [l, mm(l) + (s.tubes[l] ? "" : " (n’existe pas)"), !s.tubes[l]]; })), s.longueur);
    if (s.portes) h += select("porte-" + s.pour[0].p, "Porte-sonde", [["", "À définir ensemble"]].concat(Object.keys(P.PORTES).map(function (k) { return [k, k + ", " + P.PORTES[k][0]]; })), s.porte);
    if (s.trouble) h += select("trouble", "Turbidité attendue", [["", "Jusqu’à 200 NTU"], ["1", "Plus de 200 NTU"]], S.trouble ? "1" : "");
    return h + "</div>";
  }

  function afficher() {
    verrouiller();
    R = P.configurer(S);
    if (!R) { res.innerHTML = '<div class="cfg-vide"><b>Votre configuration s’affiche ici</b><span>Choisissez au moins une mesure.</span></div>'; return; }
    var actif = document.activeElement && res.contains(document.activeElement) ? document.activeElement.id : "";
    var h = '<div class="cfg-carte"><p class="cfg-sur">Configuration proposée</p><div class="pc-maitre"><img src="' + IMG + "serie-" + R.t + '.webp" alt=""><div><b>Transmetteur Série ' + R.t + "</b><span>" + (R.version ? "Version " + R.version + ". " : "") + TRANS[R.t] + "</span></div></div>";
    if (R.choix) h += '<div class="pc-partage"><p>Installation des sondes</p><div>' + [["", "Support commun", !R.choix.possible], ["1", "Un support par sonde", false]].map(function (o) {
      return '<label><input type="radio" name="pc-separe" id="pc-separe-' + o[0] + '" value="' + o[0] + '"' + ((o[0] === "1") === R.choix.separe ? " checked" : "") + (o[2] ? " disabled" : "") + "><span>" + o[1] + "</span></label>";
    }).join("") + "</div>" + (R.choix.raison ? "<small>" + R.choix.raison + ".</small>" : "") + "</div>";
    h += R.supports.map(function (s, i) { return '<div class="pc-groupe">' + s.pour.map(htmlLigne).join("") + htmlSupport(s, i) + "</div>"; }).join("");
    var notes = R.notes.slice();
    if (R.pts > 1 && R.supports.some(function (s) { return s.tubes; })) notes.unshift("Chaque longueur vaut pour les " + R.pts + " points. Si elles diffèrent, ajoutez une configuration par longueur.");
    h += '<ul class="cfg-notes">' + notes.map(function (n) { return "<li>" + n + "</li>"; }).join("") + "</ul>";
    res.innerHTML = h + '<div class="cfg-actions"><button type="button" class="btn btn-rouge" id="pc-ajout">Ajouter au devis</button></div><p class="cfg-retour" aria-live="polite"></p></div>';
    if (actif) { var f = document.getElementById(actif); if (f) f.focus({ preventScroll: true }); }
  }
  function maj() { S = P.normaliser(S); afficher(); }

  function ajouter() {
    var k = R.pts > 1 ? R.pts + " × " : "", d = ["Transmetteur Série " + R.t + (R.version ? ", version " + R.version : "")];
    R.lignes.forEach(function (x) {
      d.push(k + x.ref + (x.ver ? ", " + x.ver : "") + (x.chlore && S.chlore ? ", " + P.CHLORE[S.chlore][0] : "") + (x.code ? ", réf. " + x.code : ""));
      if (x.plus) d.push(x.plus.charAt(0).toUpperCase() + x.plus.slice(1) + ", réf. " + x.plusCode);
    });
    R.supports.forEach(function (s) {
      d.push(k + "Support" + (s.commun ? " commun " : " ") + s.pour.map(function (x) { return x.ref; }).join(" et ") + " : " + s.nom + (s.tubes ? ", tube " + (s.longueur ? "de " + mm(s.longueur) : "à définir") : "") + (s.portes && !s.porte ? ", modèle à définir" : "") + (s.code ? ", réf. " + s.code : ""));
    });
    d.push(EAU[S.eau]);
    if (S.log && R.t !== 30) d.push("Enregistrement demandé");
    window.ajouterDemande({ produit: "Sondes et transmetteurs", details: d, qte: 1 });
    res.querySelector(".cfg-retour").innerHTML = 'Configuration ajoutée à votre demande. <a href="#devis">Voir le devis</a>';
  }

  form.addEventListener("change", function (e) {
    /* pH et pH + température : l'un ou l'autre */
    var autre = { ph: "pht", pht: "ph" }[e.target.name === "pc-m" && e.target.checked ? e.target.value : ""];
    if (autre) champ("[name=pc-m][value=" + autre + "]").checked = false;
    lire(); if (e.target.name === "pc-m") S.s414 = false; maj();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  tous("[data-pc-pas]", form).forEach(function (b) { b.addEventListener("click", function () { lire(); S.pts += +b.getAttribute("data-pc-pas"); maj(); }); });
  res.addEventListener("change", function (e) {
    var id = e.target.id, v = e.target.value;
    if (e.target.name === "pc-separe") S.separe = v === "1";
    else if (id.indexOf("montage-") === 0) S.montage[id.slice(8)] = v;
    else if (id.indexOf("longueur-") === 0) S.longueur[R.supports[+id.slice(9)].id] = +v;
    else if (id.indexOf("porte-") === 0) S.porte[id.slice(6)] = v;
    else if (id === "teneur") S.fort = v === "1";
    else if (id === "trouble") S.trouble = v === "1";
    else if (id === "chlore") S.chlore = v;
    maj();
  });
  res.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.id === "pc-ajout") { ajouter(); return; }
    var q = b.getAttribute("data-pc-414"); if (q === null) return;
    if (q === "ajout") S.m = S.m.map(function (x) { return x === "ph" ? "pht" : x; });
    S.s414 = q !== ""; maj();
  });
  lire(); maj();
})();
