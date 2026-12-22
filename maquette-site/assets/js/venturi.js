/* Configurateur des canaux Venturi AMV : du débit et du mode d'approche à la référence à commander. */
(function () {
  "use strict";
  var racine = document.getElementById("configurateur");
  if (!racine) return;
  var form = racine.querySelector(".cfg-form"), res = racine.querySelector(".cfg-res");

  /* Valeurs de la documentation AMV : débits en m³/h, largeurs en mm, longueurs de canal en mm. */
  var M = [
    { n: "AMV 6", t: ["0,08", "4,95", "6,79"], qmin: 0.08, qnom: 4.95, qmax: 6.79, B: 50, cfg: ["long"] },
    { n: "AMV 15", t: ["0,73", "15,4", "21"], qmin: 0.73, qnom: 15.4, qmax: 21, B: 100, cfg: ["court", "long"] },
    { n: "AMV 40", t: ["7,00", "47", "65"], qmin: 7.00, qnom: 47, qmax: 65, B: 156, cfg: ["venturi", "court", "long"], m: 780 },
    { n: "AMV 100", t: ["7,55", "89", "123"], qmin: 7.55, qnom: 89, qmax: 123, B: 220, cfg: ["venturi", "court", "long"], m: 1100 },
    { n: "AMV 200", t: ["11,67", "200", "273"], qmin: 11.67, qnom: 200, qmax: 273, B: 340, cfg: ["venturi", "court", "long"], m: 1700 },
    { n: "AMV 300", t: ["14,41", "290", "402"], qmin: 14.41, qnom: 290, qmax: 402, B: 420, cfg: ["venturi", "court", "long"], m: 2100 },
    { n: "AMV 600", t: ["19,37", "600", "829"], qmin: 19.37, qnom: 600, qmax: 829, B: 450, cfg: ["venturi"] },
    { n: "AMV 1000", t: ["31,44", "982", "1\u202f355"], qmin: 31.44, qnom: 982, qmax: 1355, B: 540, cfg: ["venturi"] },
    { n: "AMV 3000", t: ["78,33", "2\u202f483", "3\u202f317"], qmin: 78.33, qnom: 2483, qmax: 3317, B: 900, cfg: ["venturi"] }
  ];
  var NOM = { venturi: "Venturi", court: "Court", long: "Long" };
  var NOM_LONG = { venturi: "Venturi seul", court: "Court", long: "Long" };

  function nb(x, d) {
    var s = (d == null ? (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.round(x).toString()) : x.toFixed(d)).replace(".", ",");
    s = s.replace(/,0+$/, "").replace(/(,\d*?)0+$/, "$1");
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  }
  function m(mm) { return (mm / 1000).toFixed(2).replace(".", ",") + "\u00a0m"; }
  function k(x) { return x.n.split(" ")[1]; }

  function compo(x, c) {
    var n = k(x);
    if (c === "long") return x.n === "AMV 6" ? "AMV 6 monobloc : approche, canal de mesure et Venturi en un seul élément"
      : x.n === "AMV 15" ? "Canal d’approche A 15 + MV 15 (Venturi avec canal de mesure intégré)"
      : "Canal d’approche A " + n + " + canal de mesure M " + n + " + Venturi V " + n + ", boulonnés";
    if (c === "court") return x.n === "AMV 15" ? "MV 15 : Venturi avec canal de mesure, puits et échelle intégrés"
      : "Canal de mesure M " + n + " (puits et échelle graduée) + Venturi V " + n;
    return x.n === "AMV 3000" ? "Entrée de contraction VP 3000 : col et décharge à réaliser en béton" : "Venturi V " + n + " (la contraction)";
  }
  function devisCfg(x, c) {
    var n = k(x);
    if (c === "long") return "Long : " + (x.n === "AMV 6" ? "Monobloc A + M + V" : x.n === "AMV 15" ? "A 15 + MV 15" : "A " + n + " + M " + n + " + V " + n);
    if (c === "court") return "Court : " + (x.n === "AMV 15" ? "MV 15" : "M " + n + " + V " + n);
    return "Venturi seul : " + (x.n === "AMV 3000" ? "VP 3000" : "V " + n);
  }
  function approche(x, c) {
    var L = 10 * x.B;
    if (c === "long") return "Approche préconisée de 10 B (" + m(L) + ") : entièrement livrée.";
    if (c === "court") return x.n === "AMV 15"
      ? "Approche préconisée de 10 B (" + m(L) + ") : le MV 15 en porte une partie ; le complément (longueur du canal d’approche A 15, 450 mm) est à réaliser en amont."
      : "Approche préconisée de 10 B (" + m(L) + ") : " + m(x.m) + " livrés avec le canal de mesure, " + m(L - x.m) + " à réaliser en amont, de même largeur B.";
    return "Approche préconisée de 10 B (" + m(L) + ") à réaliser en amont, de largeur " + x.B + " mm, avec le point de mesure de niveau.";
  }

  function lire(id) { var v = parseFloat((form.querySelector(id).value || "").replace(",", ".")); return isFinite(v) && v > 0 ? v : null; }

  var signature = "";
  function calcul() {
    var sig = Array.prototype.map.call(form.querySelectorAll("input"), function (e) { return e.type === "radio" ? e.checked : e.value; }).join("|");
    if (sig === signature) return;
    signature = sig;
    var u = form.querySelector("[name=cfg-u]:checked").value, f = u === "ls" ? 3.6 : 1;
    racine.querySelectorAll(".cfg-u-rappel").forEach(function (e, i) { if (i === 0) e.textContent = u === "ls" ? "l/s" : "m³/h"; });
    var qmax = lire("#cfg-qmax"), qmin = lire("#cfg-qmin"), larg = lire("#cfg-larg");
    var choix = form.querySelector("[name=cfg-app]:checked").value;
    if (!qmax) { res.innerHTML = '<div class="cfg-vide"><b>Votre référence s’affiche ici</b><span>Indiquez au moins votre débit maximal.</span></div>'; return; }
    qmax *= f; if (qmin) qmin *= f;
    var i = 0; while (i < M.length && M[i].qmax < qmax) i++;
    if (i === M.length) {
      res.innerHTML = '<div class="cfg-carte"><p class="cfg-sur">Au-delà de la gamme</p><p class="cfg-ref">Nous consulter</p><p class="cfg-compo">Votre débit maximal (' + nb(qmax) + ' m³/h) dépasse celui de l’AMV 3000 (3 317 m³/h). Votre interlocuteur étudie la solution avec vous.</p><div class="cfg-actions"><button type="button" class="btn btn-rouge" data-cfg-devis="À définir selon mes débits">Ajouter au devis</button></div></div>';
      brancher(); return;
    }
    var x = M[i], notes = [], c = choix;
    if (choix === "nsp") {
      c = x.cfg.indexOf("long") > -1 ? "long" : "venturi";
      notes.push(c === "long" ? "Proposition : la configuration Long, la plus simple, sans approche à construire."
        : "Pour ce débit, seul le Venturi est livré : l’approche est réalisée en béton, maçonnée ou préfabriquée.");
    } else if (x.cfg.indexOf(choix) < 0) {
      if (choix === "venturi") {
        c = x.cfg[0];
        notes.push("Le Venturi seul existe à partir de l’AMV 40. Pour ce débit, " + (x.n === "AMV 6"
          ? "l’AMV 6 est livré en monobloc : approche et canal de mesure intégrés, 733 mm de long."
          : "le plus petit élément livré est le MV 15, Venturi avec canal de mesure intégré."));
      } else if (x.n === "AMV 6") {
        c = "long"; notes.push("L’AMV 6 est livré en monobloc : approche et canal de mesure intégrés, 733 mm de long.");
      } else {
        c = "venturi";
        notes.push("Au-delà de l’AMV 300, seul le Venturi est livré : l’approche de " + m(10 * x.B) + " serait trop encombrante à transporter. Elle est réalisée en béton, maçonnée ou préfabriquée.");
      }
    }
    if (qmax > 0.9 * x.qmax && i < M.length - 1)
      notes.push("Votre débit maximal atteint " + Math.round(qmax / x.qmax * 100) + " % du Qmax de l’" + x.n + " : l’" + M[i + 1].n + " laisse plus de marge.");
    if (qmin != null) {
      if (qmin > qmax) notes.push("Le débit minimal saisi dépasse le débit maximal : vérifiez les valeurs.");
      else if (qmin < x.qmin) notes.push("Votre débit minimal (" + nb(qmin) + " m³/h) est sous le Qmin du modèle (" + x.t[0] + " m³/h) : il reste mesuré, avec une précision de 3 à 1 %.");
      else if (qmin <= x.qnom) notes.push("Votre débit minimal est dans la plage de précision 1 % du modèle.");
      else notes.push("Votre débit minimal est au-dessus du Qnom : un modèle plus petit serait plus précis, si son Qmax suffit.");
    }
    if (larg) {
      if (Math.abs(larg - x.B) <= 5) notes.push("La largeur B du modèle (" + x.B + " mm) correspond à votre canal.");
      else notes.push("Votre canal fait " + nb(larg, 0) + " mm, la largeur B du modèle " + x.B + " mm : la transition est à étudier avec votre interlocuteur.");
    }
    if (x.n === "AMV 6" || x.n === "AMV 15") notes.push("Géométrie issue de la norme ISO 4359, avec une largeur de col inférieure aux 100 mm qu’elle impose.");

    var pc = function (q) { return Math.max(0, Math.min(100, q / x.qmax * 100)); };
    var marque = function (q, t, cl) { if ((cl === "min" && pc(q) < 12) || (cl === "max" && pc(q) < 28)) cl += " g"; return '<span class="cfg-m ' + cl + '" style="left:' + pc(q).toFixed(1) + '%"><i></i><b>' + t + '</b></span>'; };
    var barre = '<div class="cfg-barre"><span class="pl-barre"><i class="z0" style="width:' + Math.max(pc(x.qmin), .6).toFixed(2) + '%"></i><i class="z1" style="width:' + (pc(x.qnom) - pc(x.qmin)).toFixed(2) + '%"></i><i class="z2" style="width:' + (100 - pc(x.qnom)).toFixed(2) + '%"></i></span>' +
      marque(qmax, "Votre Qmax", "max") + (qmin != null && qmin <= qmax ? marque(qmin, "Votre Qmin", "min") : "") +
      '<span class="cfg-ech"><span>0 m³/h</span><span>' + x.t[2] + ' m³/h</span></span></div>';

    res.innerHTML = '<div class="cfg-carte"><p class="cfg-sur">Référence à commander</p><p class="cfg-ref">' + x.n + '-' + NOM[c] + '</p>' +
      '<p class="cfg-compo">' + compo(x, c) + '</p>' + barre +
      '<dl class="cfg-dl"><div><dt>Qmin</dt><dd>' + x.t[0] + ' m³/h</dd></div><div><dt>Qnom</dt><dd>' + x.t[1] + ' m³/h</dd></div><div><dt>Qmax</dt><dd>' + x.t[2] + ' m³/h</dd></div><div><dt>Largeur B</dt><dd>' + x.B + ' mm</dd></div></dl>' +
      '<p class="cfg-app">' + approche(x, c) + '</p>' +
      (notes.length ? '<ul class="cfg-notes">' + notes.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" : "") +
      '<div class="cfg-actions"><button type="button" class="btn btn-rouge" data-cfg-devis="' + x.n + '" data-cfg-config="' + devisCfg(x, c) + '">Ajouter au devis</button><a class="btn btn-trait" href="#caracteristiques">Voir les dimensions</a></div>' +
      '<p class="cfg-retour" aria-live="polite"></p></div>';
    brancher();
  }

  function brancher() {
    var b = res.querySelector("[data-cfg-devis]");
    if (!b) return;
    b.addEventListener("click", function () {
      var comp = document.querySelector(".composeur"), sm = document.getElementById("c-modele"), sc = document.getElementById("c-config");
      if (!comp || !sm) return;
      sm.value = b.getAttribute("data-cfg-devis");
      sm.dispatchEvent(new Event("change"));
      if (sc && b.getAttribute("data-cfg-config")) sc.value = b.getAttribute("data-cfg-config");
      var envoi = comp.querySelector("[type=submit]");
      if (comp.requestSubmit) comp.requestSubmit(envoi); else envoi.click();
      var r = res.querySelector(".cfg-retour");
      if (r) r.innerHTML = "Ajouté à votre demande : " + sm.value + (sc && sc.value ? ", " + sc.value.charAt(0).toLowerCase() + sc.value.slice(1) : "") + ". <a href=\"#devis\">Voir le devis</a>";
    });
  }

  form.addEventListener("input", calcul);
  form.addEventListener("change", calcul);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  calcul();
})();
