/* =========================================================
   COMETEC — interactions du site (maquette)
   ========================================================= */
(function () {
  "use strict";
  var doc = document, win = window;
  var calme = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var racine = doc.body.getAttribute("data-racine") || "";
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var norm = function (s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); };
  var echap = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---------- Fluidité : pages et photos préparées à l'avance ---------- */
  (function () {
    /* Sur ordinateur, une fois la page affichée, toutes ses photos sont chargées d'avance :
       en descendant ou en cliquant, elles sont déjà là, nettes, sans attente. */
    var reseau = win.navigator.connection || {};
    if (win.innerWidth > 900 && !reseau.saveData && !/2g|3g/.test(reseau.effectiveType || "")) {
      var preparer = function () {
        var file = $$('img[loading="lazy"]');
        (function suite() {
          file.splice(0, 6).forEach(function (im) {
            var l = im.getBoundingClientRect().width;
            if (/^auto/.test(im.sizes)) { if (!l) return; im.sizes = Math.ceil(l / win.innerWidth * 10000) / 100 + "vw"; }
            im.decoding = "sync"; im.loading = "eager";
          });
          if (file.length) setTimeout(suite, 60);
        })();
      };
      var lancer = function () { setTimeout(preparer, 150); };
      if (doc.readyState === "complete") lancer(); else win.addEventListener("load", lancer);
    }

    /* Lien survolé : la page est demandée tout de suite ; au clic, elle est déjà prête */
    var base = new URL(racine || "./", win.location.href).pathname;
    var exclus = "[target=_blank], [download], [href^='#'], [href$='.pdf']";
    if (win.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
      var regle = { where: { and: [{ href_matches: base + "*" }, { not: { selector_matches: exclus } }] } };
      var sr = doc.createElement("script");
      sr.type = "speculationrules";
      sr.textContent = JSON.stringify({
        prefetch: [Object.assign({ eagerness: "moderate" }, regle)],
        prerender: [Object.assign({ eagerness: "conservative" }, regle)]
      });
      doc.head.appendChild(sr);
    } else {
      var vus = {};
      var prevoir = function (e) {
        var a = e.target.closest && e.target.closest("a[href]");
        if (!a || a.matches(exclus) || a.origin !== win.location.origin || a.pathname.indexOf(base) !== 0) return;
        var u = a.href.split("#")[0];
        if (vus[u] || u === win.location.href.split("#")[0]) return;
        vus[u] = 1;
        var l = doc.createElement("link"); l.rel = "prefetch"; l.href = u; doc.head.appendChild(l);
      };
      doc.addEventListener("mouseover", prevoir, { passive: true });
      doc.addEventListener("touchstart", prevoir, { passive: true });
    }
  })();

  /* ---------- Index des appareils ---------- */
  var APPAREILS = [];
  /* Liens entre pages : fichiers séparés (site final) ou routes internes (aperçu en un seul fichier) */
  function url(chemin, ancre) {
    if (win.ROUTEUR) return win.ROUTEUR.lien(chemin || "", ancre || "");
    return racine + (chemin || "index.html") + (ancre ? "#" + ancre : "");
  }
  var CATALOGUE = "appareils/index.html";
  function slugDe(nom) { return norm(nom).replace(/ /g, "-"); }
  function lienApp(it) { return it[2] ? url(it[2]) : url(CATALOGUE, "a-" + slugDe(it[0])); }
  function img(nom) { return (win.IMAGES_INTEGREES && win.IMAGES_INTEGREES[nom]) || racine + "assets/img/appareils/" + nom + ".webp"; }
  /* Version demi-taille préparée à la publication (window.VARIANTES) : le navigateur prend celle qui suffit */
  function jeu(nom) {
    var v = win.VARIANTES && win.VARIANTES["appareils/" + nom];
    if (!v || (win.IMAGES_INTEGREES && win.IMAGES_INTEGREES[nom])) return "";
    return ' srcset="' + racine + "assets/img/appareils/" + nom + "-" + v[0] + "w.webp " + v[0] + "w, " + img(nom) + " " + v[1] + 'w" sizes="auto, 100vw" decoding="async"';
  }
  (win.FAMILLES || []).forEach(function (f) {
    f.groupes.forEach(function (g) {
      g.items.forEach(function (it) {
        APPAREILS.push({ nom: it[0], type: it[1], url: lienApp(it), fiche: !!it[2], slug: slugDe(it[0]), famille: f.nom, familleId: f.id, groupe: g.nom });
      });
    });
  });
  var parNom = {};
  APPAREILS.forEach(function (a) { parNom[a.nom] = a; });

  /* ---------- Secteurs ---------- */
  var depVersSecteur = {};
  (win.SECTEURS || []).forEach(function (s) {
    if (s.deps !== "*") s.deps.split(" ").forEach(function (d) { depVersSecteur[d] = s; });
  });
  var secteurDefaut = (win.SECTEURS || []).filter(function (s) { return s.deps === "*"; })[0];
  function portrait(s) {
    return s.photo ? '<img class="visage" src="' + racine + "assets/img/equipe/" + s.photo + '.webp?v=2" alt="" width="76" height="76" loading="lazy" decoding="async">' : "";
  }
  function telDe(s) { return "tel:+33" + s.tel.replace(/\s/g, "").slice(1); }
  function secteurDe(dep) {
    if (!dep) return null;
    var d = String(dep).trim().toUpperCase();
    if (/^\d$/.test(d)) d = "0" + d;
    if (/^97\d$/.test(d)) return { s: secteurDefaut, d: d };
    if (!/^(\d{2}|2A|2B)$/.test(d)) return null;
    if (d === "20") return null;
    var n = parseInt(d, 10);
    if (!isNaN(n) && (n < 1 || n > 95)) return null;
    return { s: depVersSecteur[d] || secteurDefaut, d: d };
  }

  /* ---------- En-tête ---------- */
  var entete = $(".entete");
  function surDefile() { if (entete) entete.classList.toggle("pose", win.scrollY > 4); }
  win.addEventListener("scroll", surDefile, { passive: true }); surDefile();

  /* Liens LinkedIn : adresse unique, définie dans donnees.js */
  if (win.LINKEDIN) $$("[data-linkedin]").forEach(function (l) { l.href = win.LINKEDIN; l.target = "_blank"; l.rel = "noopener"; });

  /* Méga-menus générés depuis les données */
  var megaApp = $("#mega-appareils .mega-in");
  if (megaApp) {
    /* Colonnes équilibrées : les débitmètres sur deux sous-colonnes, les petites familles empilées */
    var parId = {}; win.FAMILLES.forEach(function (f) { parId[f.id] = f; });
    var colonnes = (win.MEGA_COLONNES || win.FAMILLES.map(function (f) { return [f.id]; }));
    var famille = function (f) {
      var large = f.groupes.length > 3;
      return '<div class="mega-fam' + (large ? " mega-large" : "") + '"><h3><a href="' + url(CATALOGUE, f.id) + '">' + echap(f.nom) + "</a></h3>" +
        (large ? '<div class="mega-groupes">' : "") + f.groupes.map(function (g) {
        return '<div class="mega-groupe">' + (f.groupes.length > 1 ? "<h4>" + (g.page ? '<a href="' + url(g.page) + '">' + echap(g.nom) + "<small>Comparer</small></a>" : echap(g.nom)) + "</h4>" : "") + "<ul>" + g.items.map(function (it) {
          var pr = (win.MENU_PRECISION || {})[it[0]];
          return '<li><a href="' + lienApp(it) + '">' + echap(it[0]) + (pr ? '<small class="mega-pr' + (pr.length > 34 ? " dessous" : "") + '">' + echap(pr) + "</small>" : "") + "</a></li>";
        }).join("") + "</ul></div>";
      }).join("") + (large ? "</div>" : "") + "</div>";
    };
    megaApp.innerHTML = colonnes.map(function (col) {
      var fams = col.map(function (id) { return parId[id]; }).filter(Boolean);
      var large = fams.some(function (f) { return f.groupes.length > 3; });
      return '<div class="mega-col' + (large ? " mega-col-large" : "") + '">' + fams.map(famille).join("") + "</div>";
    }).join("");
    /* Plaquette de la gamme, en bas du menu */
    megaApp.insertAdjacentHTML("afterend", '<div class="conteneur"><a class="mega-plaquette" href="' + racine + 'assets/docs/plaquette-cometec.pdf" download="COMETEC - Plaquette - Instrumentation des eaux.pdf"><img src="' + racine + 'assets/img/plaquette/couverture-120w.webp" alt="" width="120" height="170"><b>Plaquette COMETEC</b><small>Toute la gamme en 6 pages · PDF · 2,4 Mo</small><em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/></svg>Télécharger</em></a></div>');
  }
  var megaTer = $("#mega-applications .mega-in");
  if (megaTer) {
    var ordreMenu = win.TERRAINS_MENU || [];
    megaTer.innerHTML = win.TERRAINS.slice().sort(function (a, b) { return ordreMenu.indexOf(a.id) - ordreMenu.indexOf(b.id); }).map(function (t) {
      return '<a class="mega-app" href="' + (t.page ? url(t.page) : url("", "parcours")) + '"><span style="background-image:url(' + (t.vignette.indexOf("https:") ? racine + "assets/img/" : "") + t.vignette + ')"></span><div><b>' + echap(t.nom) + "</b><em>" + echap(t.texte.split(".")[0]) + ".</em></div></a>";
    }).join("");
  }
  var boutonsMega = $$("[data-mega]");
  var minuteur;
  function fermerMegas(sauf) {
    boutonsMega.forEach(function (b) {
      if (b === sauf) return;
      b.setAttribute("aria-expanded", "false");
      var p = doc.getElementById(b.getAttribute("data-mega")); if (p) p.classList.remove("ouvert");
    });
  }
  function ouvrirMega(b) {
    fermerMegas(b);
    b.setAttribute("aria-expanded", "true");
    doc.getElementById(b.getAttribute("data-mega")).classList.add("ouvert");
  }
  boutonsMega.forEach(function (b) {
    var p = doc.getElementById(b.getAttribute("data-mega"));
    b.addEventListener("click", function () {
      if (b.tagName === "A") return; /* « Appareils » mène à la page catalogue ; le menu s'ouvre au survol */
      if (b.getAttribute("aria-expanded") === "true") fermerMegas(); else ouvrirMega(b);
    });
    if (win.matchMedia("(hover:hover)").matches) {
      /* Ouverture après un court survol (évite les ouvertures en traversant l'en-tête),
         fermeture rapide dès que la souris quitte le bouton ou le panneau */
      b.addEventListener("mouseenter", function () {
        clearTimeout(minuteur);
        minuteur = setTimeout(function () { ouvrirMega(b); }, $(".mega.ouvert") ? 0 : 90);
      });
      p.addEventListener("mouseenter", function () { clearTimeout(minuteur); });
      [b, p].forEach(function (el) {
        el.addEventListener("mouseleave", function (e) {
          clearTimeout(minuteur);
          /* du bouton vers son panneau : on laisse le temps de descendre */
          var versPanneau = el === b && e.clientY > b.getBoundingClientRect().bottom - 2;
          minuteur = setTimeout(fermerMegas, versPanneau ? 160 : 60);
        });
      });
    }
  });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") { fermerMegas(); fermerTiroir(); etat.fermerDevis(); } });
  doc.addEventListener("click", function (e) { if (!e.target.closest(".mega,[data-mega]")) fermerMegas(); });
  doc.documentElement.addEventListener("mouseleave", function () { clearTimeout(minuteur); fermerMegas(); });
  var yMega = 0;
  win.addEventListener("scroll", function () { if (Math.abs(win.scrollY - yMega) > 60) { yMega = win.scrollY; if ($(".mega.ouvert")) fermerMegas(); } }, { passive: true });

  /* Entrée de menu de la page courante (site en fichiers séparés) */
  if (!win.ROUTEUR) {
    var ici = win.location.href.split("#")[0].replace(/index\.html$/, "");
    $$(".nav a, .tiroir a").forEach(function (a) {
      var h = a.href.split("#")[0].replace(/index\.html$/, "");
      if (a.getAttribute("href").charAt(0) !== "#" && h === ici && ici.replace(/\/$/, "") !== racineAbs()) a.setAttribute("aria-current", "page");
      if (/\/appareils\//.test(ici) && /\/appareils\/$/.test(h)) a.setAttribute("aria-current", "page");
      if (/\/services\//.test(ici) && /#service$/.test(a.getAttribute("href"))) a.setAttribute("aria-current", "page");
    });
  }
  function racineAbs() { var r = doc.createElement("a"); r.href = racine || "./"; return r.href.replace(/\/$/, ""); }

  /* Menu mobile */
  var burger = $(".burger"), tiroir = $(".tiroir");
  function fermerTiroir() { if (tiroir) { tiroir.classList.remove("ouvert"); burger.setAttribute("aria-expanded", "false"); burger.textContent = "Menu"; } }
  if (burger && tiroir) {
    burger.addEventListener("click", function () {
      var o = tiroir.classList.toggle("ouvert");
      burger.setAttribute("aria-expanded", o); burger.textContent = o ? "Fermer" : "Menu";
    });
    tiroir.addEventListener("click", function (e) { if (e.target.tagName === "A") fermerTiroir(); });
  }

  var etat = { fermerDevis: function () {} };

  /* ---------- « Ma demande » : lignes de devis gardées d'une fiche à l'autre ---------- */
  var CLE = "cometec-demande";
  function lireDemande() { try { return JSON.parse(win.localStorage.getItem(CLE)) || []; } catch (e) { return etat.demande || []; } }
  function ecrireDemande(l) { etat.demande = l; try { win.localStorage.setItem(CLE, JSON.stringify(l)); } catch (e) {} majBadge(); majFin(); }
  win.ajouterDemande = function (x) { var l = lireDemande(); l.push(x); ecrireDemande(l); }; /* utilisé par le configurateur physico-chimique */
  var badge = null;
  if (entete) {
    var zone = $(".entete-actions");
    if (zone) {
      zone.insertAdjacentHTML("afterbegin", '<button class="ma-demande" type="button" data-ouvrir-demande hidden aria-label="Ma demande de devis"><span class="lib">Ma demande</span><b>0</b></button>');
      badge = $(".ma-demande", zone);
    }
  }
  function majBadge() {
    var n = lireDemande().length;
    if (badge) { badge.hidden = n === 0; $("b", badge).textContent = n; }
    $$(".devis-panier").forEach(function (p) { p.hidden = n === 0; $(".nb-demande", p).textContent = n; });
  }
  /* ---------- Financement : achat ou leasing (un seul choix pour toute la demande) ---------- */
  var CLE_FIN = "cometec-financement";
  var LEASING = win.LEASING || { durees: [3, 4, 5], page: "services/leasing.html", partenaire: "notre partenaire financier" };
  var MODES = [["Achat", "Achat"], ["Leasing", "Leasing"]];
  function lireFin() {
    var f = null; try { f = JSON.parse(win.localStorage.getItem(CLE_FIN)); } catch (e) {}
    f = f || etat.fin || {};
    var d = LEASING.durees.indexOf(+f.duree) > -1 ? +f.duree : LEASING.durees[0];
    return { mode: f.mode === "Leasing" ? "Leasing" : "Achat", duree: d };
  }
  function ecrireFin(f) { etat.fin = f; try { win.localStorage.setItem(CLE_FIN, JSON.stringify(f)); } catch (e) {} majFin(); }
  function texteFin(f) { return f.mode === "Achat" ? "achat" : "leasing sur " + f.duree + "\u00a0ans"; }
  var nFin = 0;
  function htmlFin(lieu) {
    var k = ++nFin, idB = "bulle-leasing-" + k;
    return '<fieldset class="financement" data-lieu="' + lieu + '">' +
      '<legend>Financement<button type="button" class="info-leasing" aria-expanded="false" aria-controls="' + idB + '" title="Le leasing, en bref"><span aria-hidden="true">?</span><span class="sr">Le leasing, en bref</span></button></legend>' +
      '<div class="segment" role="radiogroup" aria-label="Mode de financement">' +
      MODES.map(function (m) { return '<label><input type="radio" name="fin-' + k + '" value="' + m[0] + '"><span>' + m[1] + "</span></label>"; }).join("") + "</div>" +
      '<div class="duree" hidden><span class="duree-lib" id="lib-duree-' + k + '">Durée souhaitée</span><div class="segment petit" role="radiogroup" aria-labelledby="lib-duree-' + k + '">' +
      LEASING.durees.map(function (a) { return '<label><input type="radio" name="duree-' + k + '" value="' + a + '"><span>' + a + "\u00a0ans</span></label>"; }).join("") + "</div></div>" +
      '<p class="financement-note" aria-live="polite"></p>' +
      '<div class="bulle-leasing" id="' + idB + '" hidden>' +
        '<p class="bulle-titre">Le leasing, en bref</p>' +
        "<p>Vous utilisez l’appareil dès sa livraison et le réglez par mensualités, avec notre partenaire financier " + echap(LEASING.partenaire) + ".</p>" +
        "<ul><li>Trésorerie préservée : pas de gros décaissement à la commande</li><li>Mensualité connue dès le devis</li><li>Pour une entreprise, des loyers en charges</li></ul>" +
        "<p>Au terme du contrat : du matériel neuf en gardant votre mensualité, ou le rachat de l’appareil pour 1\u00a0% de son prix neuf.</p>" +
        '<a class="lien" href="' + url(LEASING.page) + '">Tout savoir sur le leasing</a>' +
      "</div></fieldset>";
  }
  function noteFin(f) {
    if (f.mode === "Achat") return "Votre devis indiquera le prix d’achat.";
    return "Votre devis indiquera la mensualité sur " + f.duree + "\u00a0ans.";
  }
  function majFin() {
    var f = lireFin();
    $$(".financement").forEach(function (fs) {
      $$(".segment:not(.petit) input", fs).forEach(function (i) { i.checked = i.value === f.mode; });
      $$(".petit input", fs).forEach(function (i) { i.checked = +i.value === f.duree; });
      $(".duree", fs).hidden = f.mode === "Achat";
      $(".financement-note", fs).textContent = noteFin(f) + (lireDemande().length && fs.getAttribute("data-lieu") === "composeur" ? " Ce choix vaut pour toute votre demande." : "");
      fs.classList.toggle("en-leasing", f.mode !== "Achat");
    });
  }
  function basculerBulle(b, ouvrir) {
    var bulle = doc.getElementById(b.getAttribute("aria-controls"));
    if (!bulle) return;
    b.setAttribute("aria-expanded", ouvrir ? "true" : "false"); bulle.hidden = !ouvrir;
  }
  doc.addEventListener("change", function (e) {
    var fs = e.target.closest && e.target.closest(".financement");
    if (!fs || e.target.type !== "radio") return;
    var f = lireFin(), avant = f.mode;
    if (e.target.closest(".petit")) f.duree = +e.target.value; else f.mode = e.target.value;
    ecrireFin(f);
    /* Premier passage au leasing : la bulle d'explication s'ouvre d'elle-même */
    if (avant === "Achat" && f.mode !== "Achat" && !fs.getAttribute("data-bulle-vue")) {
      fs.setAttribute("data-bulle-vue", "1"); basculerBulle($(".info-leasing", fs), true);
    }
  });
  doc.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".info-leasing");
    if (b) { e.preventDefault(); b.closest(".financement").setAttribute("data-bulle-vue", "1"); basculerBulle(b, b.getAttribute("aria-expanded") !== "true"); }
  });

  doc.body.insertAdjacentHTML("beforeend",
    '<div class="voile voile-demande" role="dialog" aria-modal="true" aria-labelledby="t-demande"><div class="fenetre">' +
    '<div class="fenetre-tete"><div><h2 id="t-demande">Ma demande de devis</h2><p style="color:var(--encre-2);margin-top:6px">Elle est transmise au technico-commercial du département de votre site.</p></div><button class="fermer" type="button" aria-label="Fermer">×</button></div>' +
    '<div class="recap-lignes"></div>' +
    '<div class="recap-fin">' + htmlFin("recap") + '</div>' +
    '<form class="formulaire" novalidate>' +
    '<div class="champ"><label for="d-nom">Nom</label><input id="d-nom" autocomplete="name" required></div>' +
    '<div class="champ"><label for="d-org">Société ou collectivité</label><input id="d-org" autocomplete="organization" required></div>' +
    '<div class="champ"><label for="d-mail">E-mail</label><input id="d-mail" type="email" autocomplete="email" required></div>' +
    '<div class="champ"><label for="d-tel">Téléphone</label><input id="d-tel" type="tel" autocomplete="tel"></div>' +
    '<div class="champ"><label for="d-dep">Département du site</label><input id="d-dep" maxlength="3" required></div>' +
    '<div class="champ"><label for="d-delai">Échéance</label><select id="d-delai"><option>Sans urgence</option><option>Sous un mois</option><option>Projet chiffré pour un marché</option></select></div>' +
    '<div class="champ large"><label for="d-msg">Précisions</label><textarea id="d-msg" placeholder="Point de mesure, accès, alimentation disponible…"></textarea></div>' +
    '<p class="mention-donnees">Ces informations servent à établir votre devis. <a href="' + url("politique-de-confidentialite/index.html") + '">Données personnelles</a></p>' +
    '<p class="retour" aria-live="polite"></p>' +
    '<button class="btn btn-rouge" type="submit">Envoyer la demande</button></form></div></div>');
  var voileD = $(".voile-demande"), dernierD = null;
  /* Une demande qui ne contient que des prestations (contrôle sur site…) n'a pas de financement à choisir */
  function quePrestations() { var l = lireDemande(); return l.length > 0 && l.every(function (x) { return x.service; }); }
  /* Une demande qui ne contient que des documents (notice…) : ni devis, ni échéance */
  function queDocuments() { var l = lireDemande(); return l.length > 0 && l.every(function (x) { return x.document; }); }
  function dessinerRecap(neuve) {
    var l = lireDemande(), zoneL = $(".recap-lignes", voileD), docs = queDocuments();
    $("#t-demande", voileD).textContent = docs ? "Ma demande" : "Ma demande de devis";
    $("#d-delai", voileD).closest(".champ").hidden = docs;
    $("label[for=d-msg]", voileD).textContent = docs ? "Votre message (facultatif)" : "Précisions";
    $("#d-msg", voileD).placeholder = docs ? "Une question, une précision, un autre besoin…" : "Point de mesure, accès, alimentation disponible…";
    $(".mention-donnees", voileD).firstChild.nodeValue = docs ? "Ces informations servent à traiter votre demande. " : "Ces informations servent à établir votre devis. ";
    $(".recap-fin", voileD).hidden = quePrestations();
    zoneL.innerHTML = l.length ? l.map(function (x, i) {
      var q = x.document ? "<em></em>" : x.service ? '<span class="recap-qte"><button type="button" data-ligne="' + i + '" data-pas="-1" aria-label="Un ' + echap(x.unite) + ' de moins"' + (x.qte < 2 ? " disabled" : "") + ">−</button><em>" + x.qte + "\u00a0" + echap(x.unite) + (x.qte > 1 ? "s" : "") + '</em><button type="button" data-ligne="' + i + '" data-pas="1" aria-label="Un ' + echap(x.unite) + ' de plus">+</button></span>' : "<em>× " + x.qte + "</em>";
      return '<div class="recap-ligne' + (i === neuve ? " neuve" : "") + '"><div><b>' + echap(x.produit) + "</b><span>" + echap(x.details.join(" · ")) + "</span></div>" + q + '<button type="button" data-retirer="' + i + '" aria-label="Retirer ' + echap(x.produit) + '">×</button></div>';
    }).join("") : '<p class="recap-vide">Votre demande est vide. Composez-la depuis la fiche d’un appareil.</p>';
  }
  function ouvrirDemande(dep, neuve) {
    $(".retour", voileD).textContent = ""; dessinerRecap(neuve); majFin(); dernierD = doc.activeElement; voileD.classList.add("ouvert");
    var dd = $("#d-dep", voileD); if (dep && !dd.value) dd.value = dep;
    setTimeout(function () { var c = $("#d-nom", voileD); if (c) c.focus(); }, 60);
  }
  function fermerDemande() { if (voileD.classList.contains("ouvert")) { voileD.classList.remove("ouvert"); if (dernierD) dernierD.focus(); } }
  doc.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ouvrir-demande]");
    if (b) { e.preventDefault(); var dep = $("#dep-fiche"); ouvrirDemande(dep && dep.value); return; }
    /* Prestation ou notice demandée depuis une fiche : une seule ligne, puis la demande s'ouvre */
    var p = e.target.closest("[data-service]");
    if (!p) return;
    e.preventDefault();
    var l = lireDemande(), nom = p.getAttribute("data-service"), i = l.findIndex(function (x) { return x.service && x.produit === nom; });
    if (i < 0) { i = l.length; l.push({ produit: nom, details: [p.getAttribute("data-details")], qte: 1, service: true, document: p.hasAttribute("data-document"), unite: p.getAttribute("data-unite") || "point" }); ecrireDemande(l); }
    var d = $("#dep-fiche"); ouvrirDemande(d && d.value, i);
  });
  /* Notice par modèle (canal Venturi) : le bouton ouvre le choix, un modèle cliqué l'ajoute à la demande */
  function fermerModeles(sauf) {
    $$(".choix-modele > .btn[aria-expanded=true]").forEach(function (b) { if (b !== sauf) { b.setAttribute("aria-expanded", "false"); b.nextElementSibling.hidden = true; } });
  }
  doc.addEventListener("click", function (e) {
    var b = e.target.closest(".choix-modele > .btn");
    if (!b) { if (!e.target.closest(".modeles p, .modeles:not([hidden]) > :not(button)")) fermerModeles(); return; }
    var ouvre = b.getAttribute("aria-expanded") !== "true";
    fermerModeles(b); b.setAttribute("aria-expanded", ouvre ? "true" : "false"); b.nextElementSibling.hidden = !ouvre;
    if (ouvre) { var r = b.nextElementSibling.getBoundingClientRect(); var bas = win.innerHeight - (win.innerWidth < 900 ? 90 : 24); if (r.bottom > bas) win.scrollBy({ top: r.bottom - bas, behavior: calme ? "auto" : "smooth" }); }
  });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") { var b = $(".choix-modele > .btn[aria-expanded=true]"); if (b) { fermerModeles(); b.focus(); } } });
  voileD.addEventListener("click", function (e) {
    if (e.target === voileD || e.target.closest(".fermer")) fermerDemande();
    var k = e.target.closest("[data-pas]");
    if (k) {
      var lq = lireDemande(), x = lq[+k.getAttribute("data-ligne")], pas = k.getAttribute("data-pas");
      x.qte = Math.max(1, x.qte + (+pas)); ecrireDemande(lq); dessinerRecap();
      var suite = $('[data-ligne="' + k.getAttribute("data-ligne") + '"][data-pas="' + pas + '"]', voileD); if (suite) (suite.disabled ? $('[data-pas="1"]', suite.parentNode) : suite).focus();
      return;
    }
    var r = e.target.closest("[data-retirer]");
    if (r) { var l = lireDemande(); l.splice(+r.getAttribute("data-retirer"), 1); ecrireDemande(l); dessinerRecap(); }
  });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") fermerDemande(); });
  $("form", voileD).addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, retour = $(".retour", f);
    if (!lireDemande().length) { retour.textContent = "Ajoutez d’abord un appareil depuis sa fiche."; return; }
    var manque = $$("[required]", f).filter(function (c) { return !c.value.trim() || !c.checkValidity(); })[0];
    if (manque) { retour.textContent = "Renseignez le champ «\u00a0" + $("label[for=" + manque.id + "]", f).textContent + "\u00a0»."; manque.focus(); return; }
    var r = secteurDe($("#d-dep", f).value);
    retour.textContent = "Demande prête" + (quePrestations() ? "" : " (" + texteFin(lireFin()) + ")") + (r ? ", elle sera transmise à " + r.s.nom + " (" + r.s.zone + ")" : "") + ". Sur cette maquette, l’envoi n’est pas encore branché.";
  });
  majBadge();
  $$("[data-annee]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Aller à un élément de la page (ancre), sous l'en-tête fixe */
  function allerA(id, doux) {
    var cible = id && doc.getElementById(id);
    if (!cible) return false;
    cible.scrollIntoView({ behavior: doux && !calme ? "smooth" : "instant", block: "start" });
    if (cible.classList.contains("app-carte")) {
      $$(".app-carte.repere").forEach(function (c) { c.classList.remove("repere"); });
      cible.classList.add("repere");
    }
    return true;
  }

  /* =========================================================
     Contenu de la page (relancé à chaque changement de page
     dans l'aperçu en un seul fichier)
     ========================================================= */
  function initPage(signal) {
  var O = signal ? { signal: signal } : {};
  var OP = signal ? { signal: signal, passive: true } : { passive: true };
  function finir(fn) { if (signal) signal.addEventListener("abort", fn); }

  /* ---------- Recherche d'appareil ---------- */
  $$(".recherche").forEach(function (bloc) {
    var champ = $("input", bloc), liste = $(".resultats", bloc), choix = -1, trouves = [];
    if (!liste) return;
    function afficher() {
      var q = norm(champ.value);
      if (q.length < 2) { liste.classList.remove("ouvert"); champ.setAttribute("aria-expanded", "false"); return; }
      var mots = q.split(" ");
      trouves = APPAREILS.filter(function (a) {
        var h = norm(a.nom + " " + a.type + " " + a.famille + " " + a.groupe + " " + ((win.MOTS_RECHERCHE || {})[a.nom] || ""));
        return mots.every(function (m) { return h.indexOf(m) > -1; });
      }).slice(0, 8);
      choix = -1;
      liste.innerHTML = trouves.length ? trouves.map(function (a, i) {
        return '<a role="option" id="res-' + i + '" href="' + a.url + '"><b>' + echap(a.nom) + "</b><span>" + echap(a.type) + "</span></a>";
      }).join("") : "<p>Aucun appareil ne correspond. Votre interlocuteur peut vous orienter : " + echap(win.CONTACT.tel) + ".</p>";
      liste.classList.add("ouvert"); champ.setAttribute("aria-expanded", "true");
    }
    function marquer() {
      $$("a", liste).forEach(function (a, i) { a.setAttribute("aria-selected", i === choix); });
      champ.setAttribute("aria-activedescendant", choix > -1 ? "res-" + choix : "");
    }
    champ.addEventListener("input", afficher);
    champ.addEventListener("focus", afficher);
    champ.addEventListener("keydown", function (e) {
      if (!liste.classList.contains("ouvert") || !trouves.length) return;
      if (e.key === "ArrowDown") { choix = Math.min(choix + 1, trouves.length - 1); marquer(); e.preventDefault(); }
      if (e.key === "ArrowUp") { choix = Math.max(choix - 1, 0); marquer(); e.preventDefault(); }
      if (e.key === "Enter" && choix > -1) { win.location.href = trouves[choix].url; e.preventDefault(); }
    });
    bloc.addEventListener("submit", function (e) {
      e.preventDefault();
      if (trouves[0]) win.location.href = trouves[Math.max(choix, 0)].url;
    });
    doc.addEventListener("click", function (e) { if (!bloc.contains(e.target)) liste.classList.remove("ouvert"); }, O);
  });

  /* ---------- Familles (accueil) : schémas de principe animés quand ils sont à l'écran ---------- */
  var listesTech = $$(".techs");
  if (listesTech.length) {
    if ("IntersectionObserver" in win && !calme) {
      var ioT = new IntersectionObserver(function (en) {
        en.forEach(function (x) { x.target.classList.toggle("anim", x.isIntersecting); });
      }, { rootMargin: "60px 0px" });
      listesTech.forEach(function (l) { ioT.observe(l); });
      finir(function () { ioT.disconnect(); });
    }
  }

  /* ---------- Variante d'accueil : la rangée des familles sert d'onglets aux principes de mesure ---------- */
  var racc = $(".raccourcis");
  if (racc && $(".panneaux", racc)) {
    var ongletsFam = $$('[role="tab"]', racc), panneauxFam = $$(".panneaux .famille", racc);
    racc.classList.add("en-onglets");
    var barreFam = $(".barre-familles", racc), listeFam = $(".raccourcis-liste", racc), zoneFam = $(".panneaux", racc);
    var liensBarre = barreFam ? $$("a", barreFam) : [];
    var ouvrirFam = function (id) {
      ongletsFam.forEach(function (o) { var on = o.getAttribute("data-fam") === id; o.setAttribute("aria-selected", on ? "true" : "false"); o.tabIndex = on ? 0 : -1; });
      panneauxFam.forEach(function (p) { p.classList.toggle("ouvert", p.id === "f-" + id); });
      liensBarre.forEach(function (a) {
        if (a.getAttribute("data-fam") !== id) { a.removeAttribute("aria-current"); return; }
        a.setAttribute("aria-current", "true");
        var ul = a.parentNode.parentNode; if (ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: Math.max(0, a.parentNode.offsetLeft - 16), behavior: calme ? "auto" : "smooth" });
      });
    };
    /* descend jusqu'au titre de la famille, juste sous l'en-tête et la petite barre */
    var allerFam = function (id) {
      var p = $("#f-" + id); if (!p) return;
      var haut = p.getBoundingClientRect().top + win.scrollY - (entete ? entete.offsetHeight : 0) - (barreFam ? barreFam.offsetHeight : 0) - 10;
      win.scrollTo({ top: Math.max(0, haut), behavior: calme ? "auto" : "smooth" });
    };
    liensBarre.forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); ouvrirFam(a.getAttribute("data-fam")); allerFam(a.getAttribute("data-fam")); });
    });
    /* la barre apparaît quand la rangée des grandes cartes est passée, et disparaît après les familles */
    if (barreFam) {
      var majBarre = function () {
        var h = entete ? entete.offsetHeight : 0;
        var visible = listeFam.getBoundingClientRect().bottom < h + barreFam.offsetHeight + 30 && zoneFam.getBoundingClientRect().bottom > h + barreFam.offsetHeight + 60;
        barreFam.classList.toggle("visible", visible);
      };
      var attenteBarre = false;
      win.addEventListener("scroll", function () { if (!attenteBarre) { attenteBarre = true; requestAnimationFrame(function () { attenteBarre = false; majBarre(); }); } }, OP);
      win.addEventListener("resize", majBarre, O);
      majBarre();
    }
    ongletsFam.forEach(function (o, i) {
      o.addEventListener("click", function (e) {
        e.preventDefault(); ouvrirFam(o.getAttribute("data-fam")); allerFam(o.getAttribute("data-fam"));
      });
      o.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault(); var s = ongletsFam[(i + d + ongletsFam.length) % ongletsFam.length];
        ouvrirFam(s.getAttribute("data-fam")); s.focus();
      });
    });
    var demandeFam = (location.hash || "").replace("#f-", "");
    ouvrirFam(ongletsFam.some(function (o) { return o.getAttribute("data-fam") === demandeFam; }) ? demandeFam : ongletsFam[0].getAttribute("data-fam"));
  }

  /* ---------- Le parcours de l'eau (accueil) ---------- */
  var parcours = $(".parcours");
  if (parcours) {
    var piste = $(".piste", parcours), epingle = $(".parcours-epingle", parcours);
    piste.innerHTML = win.TERRAINS.map(function (t, i) {
      return '<article class="terrain" id="t-' + t.id + '">' +
        '<div class="terrain-photo"><img src="' + win.PHOTO(t.photo, 1400) + '" srcset="' + win.PHOTO(t.photo, 700) + " 700w, " + win.PHOTO(t.photo, 1400) + ' 1400w" sizes="' + (i < 2 ? "100vw" : "auto, 100vw") + '" alt="" loading="' + (i < 2 ? "eager" : "lazy") + '"></div>' +
        '<div class="terrain-texte">' + (t.badge ? '<p class="terrain-badge">' + echap(t.badge) + "</p>" : "") + "<h3>" + echap(t.nom) + "</h3><p>" + echap(t.texte) + "</p><ul>" +
        t.appareils.map(function (n) { var a = parNom[n]; return '<li><a href="' + (a ? a.url : "#") + '">' + echap(n) + "</a></li>"; }).join("") +
        '</ul>' + (t.page ? '<a class="lien" href="' + url(t.page) + '">' + echap(t.lien) + "</a> " : "") + '<a class="lien" href="' + url(CATALOGUE) + '">Tous les appareils</a></div></article>';
    }).join("") + '<div class="piste-fin" aria-hidden="true"></div>';
    var etapes = $(".etapes-eau", parcours);
    etapes.innerHTML = win.TERRAINS.map(function (t, i) { return '<button type="button" data-i="' + i + '">' + echap(t.court) + "</button>"; }).join("") +
      '<span class="boucle" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M15 6.5A6.5 6.5 0 1 0 16.5 11"/><path d="M15.5 2.5v4h-4"/></svg>Retour au réseau</span>';
    var cheminFond = $(".ligne-eau .fond", parcours), cheminPlein = $(".ligne-eau .plein", parcours), bouee = $(".ligne-eau .bouee", parcours), svgLigne = $(".ligne-eau svg", parcours);
    var terrains = $$(".terrain", piste), boutons = $$("button", etapes);
    var decalageMax = 0, longueur = 0, actifPrec = -1, horizontal = false;

    function dessinerLigne() {
      var w = svgLigne.clientWidth || 1000, h = 48, n = 7, d = "M0 " + h / 2;
      for (var i = 0; i < n; i++) {
        var x0 = w * i / n, x1 = w * (i + 1) / n, xm = (x0 + x1) / 2;
        d += " Q" + (x0 + (xm - x0) / 2) + " " + (h / 2 - 10) + " " + xm + " " + h / 2 + " T" + x1 + " " + h / 2;
      }
      svgLigne.setAttribute("viewBox", "0 0 " + w + " " + h);
      cheminFond.setAttribute("d", d); cheminPlein.setAttribute("d", d);
      longueur = cheminPlein.getTotalLength();
      cheminPlein.style.strokeDasharray = longueur;
    }
    function mesurer() {
      horizontal = !win.matchMedia("(max-width:900px),(max-height:560px),(prefers-reduced-motion:reduce)").matches;
      if (!horizontal) { parcours.style.height = ""; piste.style.transform = ""; terrains.forEach(function (t) { t.classList.add("actif"); }); return; }
      decalageMax = Math.max(0, piste.scrollWidth - win.innerWidth);
      parcours.style.height = (epingle.offsetHeight + decalageMax) + "px";
      dessinerLigne(); maj();
    }
    function progression() {
      var haut = parcours.getBoundingClientRect().top + win.scrollY - (entete ? entete.offsetHeight : 0);
      var p = (win.scrollY - haut) / Math.max(1, decalageMax);
      return Math.min(1, Math.max(0, p));
    }
    function maj() {
      if (!horizontal) return;
      var p = progression();
      piste.style.transform = "translate3d(" + (-p * decalageMax).toFixed(1) + "px,0,0)";
      cheminPlein.style.strokeDashoffset = longueur * (1 - p);
      var pt = cheminPlein.getPointAtLength(longueur * p);
      bouee.setAttribute("cx", pt.x); bouee.setAttribute("cy", pt.y);
      var actif = Math.min(terrains.length - 1, Math.round(p * (terrains.length - 1)));
      if (actif !== actifPrec) {
        terrains.forEach(function (t, i) { t.classList.toggle("actif", i === actif); });
        boutons.forEach(function (b, i) { b.classList.toggle("actif", i === actif); });
        actifPrec = actif;
      }
    }
    boutons.forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-i");
        var haut = parcours.getBoundingClientRect().top + win.scrollY - (entete ? entete.offsetHeight : 0);
        win.scrollTo({ top: haut + decalageMax * i / (terrains.length - 1), behavior: calme ? "auto" : "smooth" });
      });
    });
    var enAttente = false;
    win.addEventListener("scroll", function () { if (!enAttente) { enAttente = true; requestAnimationFrame(function () { enAttente = false; maj(); }); } }, OP);
    win.addEventListener("resize", mesurer, O);
    win.addEventListener("load", mesurer, O);
    mesurer(); setTimeout(mesurer, 400);
  }

  /* Accueil : exemples de recherche qui se relaient dans le champ, tant qu'il est vide et sans focus */
  var champQ = $(".accueil #q");
  if (champQ && !calme) {
    var exemples = ["Débitmètre radar sans contact", "Débitmètre électromagnétique multipoint", "Préleveur réfrigéré", "Sonde pH, redox, oxygène dissous", "Détecteur d’hydrocarbures", "RAVEN-EYE, TORPEE-MAG, BUL’R2…"], iEx = 0;
    var tourEx = setInterval(function () {
      if (doc.activeElement === champQ || champQ.value) return;
      champQ.classList.add("change");
      setTimeout(function () { iEx = (iEx + 1) % exemples.length; champQ.placeholder = exemples[iEx]; champQ.classList.remove("change"); }, 350);
    }, 3200);
    champQ.placeholder = exemples[0];
    finir(function () { clearInterval(tourEx); });
  }

  /* ---------- Héros : l'eau en mouvement (WebGL) ---------- */
  var heros = $(".heros-media");
  if (heros && !calme) {
    var imgHeros = $("img", heros), toile = $("canvas", heros);
    var gl = toile.getContext("webgl", { premultipliedAlpha: false, antialias: false });
    if (gl) {
      var source = new Image(); source.crossOrigin = "anonymous"; source.src = imgHeros.currentSrc || imgHeros.src;
      source.onload = function () { if (signal && signal.aborted) return; try { demarrerGL(source); } catch (e) { /* image non autorisée ou WebGL indisponible : la photo fixe reste */ if (win.console) console.warn("Héros animé désactivé :", e.message); } };
    }
  }
  function demarrerGL(image) {
    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var vs = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
    var fs = [
      "precision mediump float;",
      "uniform sampler2D tx;uniform vec2 r;uniform vec2 ir;uniform float tm;uniform vec2 m;uniform float mi;varying vec2 v;",
      "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
      "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}",
      "vec2 cover(vec2 uv){float ra=r.x/r.y,ia=ir.x/ir.y;vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);return (uv-.5)*s/1.04+.5;}",
      "void main(){",
      " vec2 c=cover(v);float t=tm*.11;",
      " vec3 base=texture2D(tx,c).rgb;float lum=dot(base,vec3(.299,.587,.114));float masque=mix(.25,1.,smoothstep(.35,.85,lum));",
      " vec2 q=vec2(n(c*vec2(9.,3.5)+vec2(0.,-t*2.2)),n(c*vec2(9.,3.5)+vec2(5.2,-t*2.2+1.7)));",
      " vec2 q2=vec2(n(c*vec2(22.,8.)+vec2(0.,-t*4.)),n(c*vec2(22.,8.)+vec2(3.1,-t*4.)));",
      " vec2 d=((q-.5)*.009+(q2-.5)*.004)*masque;",
      " vec2 dm=(c-m)*vec2(r.x/r.y,1.);float l=length(dm);",
      " d+=normalize(dm+1e-5)*sin(l*70.-tm*5.)*exp(-l*10.)*.005*mi;",
      " gl_FragColor=vec4(texture2D(tx,c+d).rgb,1.);",
      "}"
    ].join("\n");
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    var U = {}; ["r", "ir", "tm", "m", "mi"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    gl.uniform2f(U.ir, image.naturalWidth, image.naturalHeight);
    var toile = $(".heros-media canvas"), zone = $(".heros");
    var mx = .5, my = .5, cible = 0, inten = 0, visible = true, t0 = performance.now();
    function taille() {
      var dpr = Math.min(win.devicePixelRatio || 1, 1.75);
      toile.width = Math.round(toile.clientWidth * dpr); toile.height = Math.round(toile.clientHeight * dpr);
      gl.viewport(0, 0, toile.width, toile.height); gl.uniform2f(U.r, toile.width, toile.height);
    }
    taille(); win.addEventListener("resize", taille, O);
    zone.addEventListener("pointermove", function (e) {
      var b = toile.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width; my = 1 - (e.clientY - b.top) / b.height; cible = 1;
    });
    zone.addEventListener("pointerleave", function () { cible = 0; });
    var ioGL = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }); ioGL.observe(zone);
    var arret = false;
    finir(function () { arret = true; ioGL.disconnect(); var ext = gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); });
    function image_() {
      if (arret) return;
      if (visible) {
        inten += (cible - inten) * .05;
        gl.uniform1f(U.tm, (performance.now() - t0) / 1000);
        gl.uniform2f(U.m, mx, my); gl.uniform1f(U.mi, inten);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(image_);
    }
    image_(); toile.classList.add("pret");
  }

  /* ---------- Apparitions au défilement ---------- */
  if ("IntersectionObserver" in win && !calme) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vu"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".leve").forEach(function (el) { io.observe(el); });
    finir(function () { io.disconnect(); });
  } else { $$(".leve").forEach(function (el) { el.classList.add("vu"); }); }

  /* ---------- Carte des secteurs ---------- */
  var carte = $("#carte");
  var listeSecteurs = $("#secteurs");
  var icone = {
    tel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    rdv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
  };
  function lienContact(s) {
    return '<a class="act-tel" href="' + telDe(s) + '" title="Appeler ' + echap(s.nom) + '" aria-label="Appeler ' + echap(s.nom) + " au " + s.tel + '">' + icone.tel + '<em class="num">' + s.tel + "</em></a>" +
      '<a href="mailto:' + s.mail + '" title="' + s.mail + '" aria-label="Écrire à ' + echap(s.nom) + '">' + icone.mail + "</a>" +
      '<a href="' + win.CONTACT.rdv + '" target="_blank" rel="noopener" class="act-visio" title="Réserver une visio" aria-label="Réserver une visio avec COMETEC">' + icone.rdv + "<em>Visio</em></a>";
  }
  if (listeSecteurs) {
    listeSecteurs.innerHTML = win.SECTEURS.map(function (s) {
      return '<li class="secteur" data-s="' + s.id + '"><i style="background:' + s.couleur + '"></i>' + portrait(s) + '<div><b>' + echap(s.nom) + "</b><span>" + echap(s.zone) + '</span></div><div class="actions">' + lienContact(s) + "</div></li>";
    }).join("");
  }
  var bulle = $(".bulle");
  function choisirSecteur(r) {
    var svg = carte && $("svg", carte);
    $$(".secteur").forEach(function (li) { li.classList.toggle("choisi", !!r && li.getAttribute("data-s") === r.s.id); });
    if (svg) {
      svg.classList.toggle("focus", !!r);
      $$("path", svg).forEach(function (p) {
        p.classList.toggle("on", !!r && p.classList.contains("s-" + r.s.id));
        p.classList.toggle("dep-sel", !!r && p.getAttribute("data-dep") === r.d);
      });
    }
    var msg = $("#dep-message");
    if (msg) msg.textContent = r ? "Département " + r.d + " : " + r.s.nom + ", " + r.s.zone + "." : "";
  }
  if (carte && win.FRANCE) {
    var F = win.FRANCE;
    carte.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 ' + F.w + " " + F.h + '" role="img" aria-label="Carte des secteurs commerciaux COMETEC par département">' +
      Object.keys(F.d).map(function (code) {
        var s = (depVersSecteur[code] || secteurDefaut);
        return '<path class="s-' + s.id + '" data-dep="' + code + '" d="' + F.d[code].p + '"><title>' + code + " " + echap(F.d[code].n) + " : " + echap(s.nom) + "</title></path>";
      }).join("") + "</svg>");
    var svgC = $("svg", carte);
    svgC.addEventListener("mousemove", function (e) {
      var p = e.target.closest("path"); if (!p) { bulle.classList.remove("vu"); return; }
      var code = p.getAttribute("data-dep"), s = depVersSecteur[code] || secteurDefaut, b = carte.getBoundingClientRect();
      bulle.innerHTML = "<b>" + code + " " + echap(F.d[code].n) + "</b><br>" + echap(s.nom);
      bulle.style.left = (e.clientX - b.left) + "px"; bulle.style.top = (e.clientY - b.top) + "px"; bulle.classList.add("vu");
    });
    svgC.addEventListener("mouseleave", function () { bulle.classList.remove("vu"); });
    svgC.addEventListener("click", function (e) {
      var p = e.target.closest("path"); if (!p) return;
      var r = secteurDe(p.getAttribute("data-dep")); choisirSecteur(r);
      var champ = $("#dep"); if (champ) champ.value = r.d;
    });
  }
  $$("[data-dep-champ]").forEach(function (champ) {
    var cible = champ.getAttribute("data-dep-champ");
    champ.addEventListener("input", function () {
      var r = secteurDe(champ.value);
      if (cible === "carte") choisirSecteur(r);
      else majInterloc(r);
    });
  });

  /* Page Contact : le département saisi dans le formulaire désigne l'interlocuteur */
  var formC = $("#form-contact");
  if (formC) {
    var depC = $("#c-dep"), quiC = $("#c-qui"), quiDefaut = quiC.innerHTML;
    var majQui = function () {
      var r = secteurDe(depC.value);
      quiC.innerHTML = r ? portrait(r.s) + "<p>Votre message est pour <b>" + echap(r.s.nom) + "</b><span>" + echap(r.s.zone) + "</span></p>" : quiDefaut;
      quiC.classList.toggle("trouve", !!r);
      choisirSecteur(r);
    };
    depC.addEventListener("input", majQui);
    /* Photos jointes : 3 au plus, aperçu et retrait */
    var champP = $("#c-photos"), vuesP = $("#c-vues"), photos = [];
    var dessinerP = function () {
      vuesP.innerHTML = photos.map(function (f, i) {
        return '<li><img src="' + f.url + '" alt="' + echap(f.nom) + '"><button type="button" data-i="' + i + '" aria-label="Retirer ' + echap(f.nom) + '">×</button></li>';
      }).join("");
      $(".ct-joindre", formC).classList.toggle("plein", photos.length >= 3);
    };
    champP.addEventListener("change", function () {
      Array.prototype.forEach.call(champP.files, function (f) {
        if (photos.length < 3 && /^image\//.test(f.type)) photos.push({ nom: f.name, fichier: f, url: URL.createObjectURL(f) });
      });
      champP.value = ""; dessinerP();
    });
    vuesP.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      URL.revokeObjectURL(photos.splice(+b.getAttribute("data-i"), 1)[0].url); dessinerP(); champP.focus();
    });
    formC.addEventListener("submit", function (e) {
      e.preventDefault();
      var retour = $(".retour", formC), manque = $$("[required]", formC).filter(function (c) { return c.type === "checkbox" ? !c.checked : !c.value.trim() || !c.checkValidity(); })[0];
      if (manque) { retour.textContent = manque.type === "checkbox" ? "Cochez la case d’accord pour envoyer votre message." : "Renseignez le champ «\u00a0" + $("label[for=" + manque.id + "]", formC).textContent.replace(/\s*\*$/, "") + "\u00a0»."; manque.focus(); return; }
      var r = secteurDe(depC.value);
      retour.textContent = "Message prêt" + (photos.length ? " avec " + photos.length + " photo" + (photos.length > 1 ? "s" : "") : "") + (r ? ", il sera transmis à " + r.s.nom : "") + ". Sur cette maquette, l’envoi n’est pas encore branché.";
    });
  }

  /* Bloc interlocuteur de la fiche appareil */
  function majInterloc(r) {
    var res = $("#interloc-res"); if (!res) return;
    res.innerHTML = r ? '<div class="interloc-qui">' + portrait(r.s) + "<div><b>" + echap(r.s.nom) + "</b><span>Technico-commercial " + echap(r.s.zone) + "</span></div></div>" +
      '<div class="actions"><a class="btn btn-clair num" href="' + telDe(r.s) + '" aria-label="Appeler ' + echap(r.s.nom) + '">' + r.s.tel + '</a><a class="btn btn-trait" href="' + win.CONTACT.rdv + '" target="_blank" rel="noopener">Rendez-vous en visio</a></div>'
      : "<span>Saisissez le numéro de département de votre site.</span>";
  }

  /* ---------- Sous-navigation de la fiche ---------- */
  /* La barre tient toujours dans la largeur : elle se resserre, puis se replie en menu déroulant */
  var barreF = $(".sous-nav-fiche"), nommerNav = null;
  if (barreF) {
    var listeF = $("ul", barreF), boutonF = doc.createElement("button");
    boutonF.type = "button"; boutonF.className = "nav-repli"; boutonF.setAttribute("aria-expanded", "false");
    boutonF.innerHTML = '<small>Sur cette page</small><b>Toutes les rubriques</b><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    barreF.insertBefore(boutonF, listeF);
    nommerNav = function (n) { $("b", boutonF).textContent = n; };
    var ouvrirNav = function (o) { barreF.classList.toggle("ouverte", o); boutonF.setAttribute("aria-expanded", o ? "true" : "false"); };
    boutonF.addEventListener("click", function () { ouvrirNav(!barreF.classList.contains("ouverte")); });
    listeF.addEventListener("click", function (e) { if (e.target.closest("a")) ouvrirNav(false); });
    doc.addEventListener("click", function (e) { if (!barreF.contains(e.target)) ouvrirNav(false); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && barreF.classList.contains("ouverte")) { ouvrirNav(false); boutonF.focus(); } });
    var ajusterNav = function () {
      ["serree", "tres-serree", "repliee"].forEach(function (c) { barreF.classList.remove(c); });
      if (listeF.scrollWidth <= listeF.clientWidth) { ouvrirNav(false); return; }
      barreF.classList.add("serree"); if (listeF.scrollWidth <= listeF.clientWidth) { ouvrirNav(false); return; }
      barreF.classList.add("tres-serree"); if (listeF.scrollWidth <= listeF.clientWidth) { ouvrirNav(false); return; }
      barreF.classList.add("repliee");
    };
    var largF = 0; win.addEventListener("resize", function () { if (barreF.clientWidth !== largF) { largF = barreF.clientWidth; ajusterNav(); } }, { passive: true });
    ajusterNav(); largF = barreF.clientWidth;
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(ajusterNav);
  }
  var sousNav = $$(".sous-nav a[href^='#'], .onglets a[href^='#']");
  if (sousNav.length && "IntersectionObserver" in win) {
    var parId = {}; sousNav.forEach(function (a) {
      parId[a.getAttribute("href").slice(1)] = a;
      (a.getAttribute("data-avec") || "").split(" ").forEach(function (id) { if (id) parId[id] = a; }); /* rubriques réunies sous le même onglet */
    });
    var ioNav = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) { sousNav.forEach(function (a) { a.classList.remove("actif"); }); var a = parId[e.target.id]; if (a) { a.classList.add("actif"); if (nommerNav) nommerNav(a.textContent); } }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(parId).forEach(function (id) { var s = doc.getElementById(id); if (s) ioNav.observe(s); });
    finir(function () { ioNav.disconnect(); });
  }
  /* Clic dans la barre des rubriques d'une fiche : le titre de la rubrique arrive juste sous la barre */
  $$(".sous-nav-fiche a[href^='#']").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href").slice(1), sec = doc.getElementById(id); if (!sec) return;
      var titre = sec.querySelector("h2") || sec, barre = a.closest(".sous-nav-fiche");
      var entete = parseFloat(getComputedStyle(doc.documentElement).getPropertyValue("--entete")) || 70;
      var haut = titre.getBoundingClientRect().top + win.pageYOffset - entete - (barre ? barre.offsetHeight : 0) - 18;
      e.preventDefault();
      win.scrollTo({ top: Math.max(0, haut), behavior: calme ? "auto" : "smooth" });
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    });
  });

  /* ---------- Demande de devis ---------- */
  var voile = $(".voile:not(.voile-demande):not(.voile-acces)");
  etat.fermerDevis = fermerDevis;
  function fermerDevis() { if (voile && voile.classList.contains("ouvert")) { voile.classList.remove("ouvert"); if (dernierFocus) dernierFocus.focus(); } }
  var dernierFocus = null;
  var composeur = $(".composeur");
  $$("[data-financement]").forEach(function (z) { if (!z.firstChild) z.innerHTML = htmlFin(z.getAttribute("data-financement")); });
  majFin();
  if (composeur) {
    /* Listes qui dépendent d'un autre champ (ex. longueur de câble selon le raccordement) */
    $$("select[data-selon]", composeur).forEach(function (s) {
      var source = doc.getElementById(s.getAttribute("data-selon")), v = {};
      try { v = JSON.parse(s.getAttribute("data-variantes")); } catch (e) {}
      if (!source || !v["*"]) return;
      function remplir() {
        var liste = v[source.value] || v["*"], avant = s.value;
        if (s.getAttribute("data-liste") === liste.join("|")) return;
        s.setAttribute("data-liste", liste.join("|"));
        s.innerHTML = liste.map(function (o) { return "<option>" + echap(o) + "</option>"; }).join("");
        s.value = liste.indexOf(avant) > -1 ? avant : liste[0];
      }
      source.addEventListener("change", remplir); remplir();
    });
    /* Options à sous-choix : la case ouvre la liste en retrait juste en dessous */
    $$("input[data-sous]", composeur).forEach(function (c) {
      var sous = doc.getElementById(c.getAttribute("data-sous"));
      if (!sous) return;
      function maj() { sous.hidden = !c.checked; c.setAttribute("aria-expanded", c.checked); }
      c.addEventListener("change", maj); maj();
    });
    var qte = $("#c-qte", composeur), retourC = $(".composeur-retour", composeur);
    $$("[data-qte]", composeur).forEach(function (b) {
      b.addEventListener("click", function () { qte.value = Math.max(1, (parseInt(qte.value, 10) || 1) + (+b.getAttribute("data-qte"))); });
    });
    /* Options retirées selon le modèle coché (ex. sondes BFM : pas de 30, 400 ni 500 m) */
    if ($("option[data-sauf]", composeur)) {
      var filtrer = function () {
        var r = $("input[data-choix]:checked", composeur), m = r ? r.getAttribute("data-choix") : "";
        $$("option[data-sauf]", composeur).forEach(function (o) {
          var non = !!m && o.getAttribute("data-sauf") === m;
          o.disabled = o.hidden = non;
          if (non && o.selected) o.parentNode.selectedIndex = $$("option", o.parentNode).findIndex(function (x) { return x.getAttribute("data-sauf") !== m; });
        });
      };
      composeur.addEventListener("change", filtrer); filtrer();
    }
    composeur.addEventListener("submit", function (e) {
      e.preventDefault();
      var vide = $$("select", composeur).filter(function (s) { return !s.value; })[0];
      if (vide) { retourC.textContent = "Choisissez : " + $("label[for=" + vide.id + "]", composeur).textContent.toLowerCase() + "."; vide.focus(); return; }
      var details = $$("select", composeur).map(function (s) { return /^(Oui|Non)$/.test(s.value) ? s.name + " : " + s.value.toLowerCase() : s.value; });
      $$("input[type=checkbox]:checked, input[type=radio]:checked", composeur).forEach(function (c) {
        if (c.closest(".financement")) return; /* le financement est choisi une fois pour toute la demande */
        var sous = c.closest(".sous-coches");
        if (c.hasAttribute("data-premier")) { details.unshift(c.value); return; } /* modèle en tête de la ligne de devis */
        if (!sous) {
          var liee = c.getAttribute("data-sous") && doc.getElementById(c.getAttribute("data-sous"));
          if (!(liee && $("input:checked", liee))) details.push(c.value);
          return;
        }
        if (sous.hidden) return;
        var parent = $("[data-sous=" + sous.id + "]", composeur);
        details.push(parent ? parent.value + " : " + c.value.charAt(0).toLowerCase() + c.value.slice(1) : c.value);
      });
      var l = lireDemande();
      l.push({ produit: composeur.getAttribute("data-produit"), details: details, qte: Math.max(1, parseInt(qte.value, 10) || 1) });
      ecrireDemande(l);
      retourC.textContent = "Ajouté à votre demande.";
      setTimeout(function () { retourC.textContent = ""; }, 2600);
    });
    majBadge();
    var barre = $(".barre-devis"), panneauD = doc.getElementById("devis");
    if (barre && panneauD && "IntersectionObserver" in win) {
      var ioB = new IntersectionObserver(function (en) { barre.classList.toggle("cachee", en[0].isIntersecting); }, { threshold: .15 });
      ioB.observe(panneauD); finir(function () { ioB.disconnect(); });
    }
  }
  $$("[data-devis]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      if (!voile) {
        var panneau = doc.getElementById("devis");
        if (panneau) { panneau.scrollIntoView({ behavior: calme ? "auto" : "smooth", block: "start" }); var c = $("select, input", panneau); if (c) setTimeout(function () { c.focus({ preventScroll: true }); }, 400); }
        return;
      }
      dernierFocus = b; voile.classList.add("ouvert");
      setTimeout(function () { var c = $("input,select", voile); if (c) c.focus(); }, 60);
    });
  });
  if (voile) {
    voile.addEventListener("click", function (e) { if (e.target === voile || e.target.closest(".fermer")) fermerDevis(); });
    var form = $("form", voile);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var retour = $(".retour", form), manque = $$("[required]", form).filter(function (c) { return !c.value.trim() || !c.checkValidity(); })[0];
      if (manque) { retour.textContent = "Renseignez le champ « " + $("label[for=" + manque.id + "]", form).textContent + " »."; manque.focus(); return; }
      var r = secteurDe($("#f-dep", form).value);
      retour.textContent = "Demande prête (" + texteFin(lireFin()) + ")" + (r ? ", elle sera transmise à " + r.s.nom + " (" + r.s.zone + ")" : "") + ". Sur cette maquette, l’envoi n’est pas encore branché.";
    });
  }


  /* ---------- Fiche TORPEE-MAG : votre conduite ---------- */
  var curseur = $("#dn");
  if (curseur) {
    var svgDn = $(".dn-coupe svg"), tuyau = $(".tuyau", svgDn), isos = $$(".iso", svgDn), canne = $(".canne", svgDn), groupe = $(".elecs", svgDn), txt = $(".dn-txt", svgDn), cote = $(".cote", svgDn);
    var res = $("#dn-res"), val = $("#dn-val");
    function paires15(dn) { return dn <= 150 ? 2 : dn <= 250 ? 3 : dn <= 1500 ? 5 : 0; }
    function paires2(dn) { return dn < 1000 ? 0 : dn <= 1450 ? 5 : 7; }
    var tete = $(".tete", svgDn);
    function majDn() {
      var dn = +curseur.value, p15 = paires15(dn), p2 = paires2(dn);
      var r = 40 + 92 * Math.log(dn / 100) / Math.log(25), cy = -95 + r;   /* la tête de sonde (≈ 100 u) tient au-dessus */
      val.textContent = dn;
      curseur.style.setProperty("--p", ((dn - 100) / 2400 * 100) + "%");
      tuyau.setAttribute("r", r); tuyau.setAttribute("cy", cy);
      isos.forEach(function (c, i) { c.setAttribute("r", r * (0.75 - i * 0.25)); c.setAttribute("cy", cy); });
      canne.setAttribute("y", cy - r - 2); canne.setAttribute("height", 2 * r - r * 0.06 + 2);
      if (tete) tete.setAttribute("transform", "translate(0," + (cy - r) + ")");
      cote.setAttribute("x1", -r); cote.setAttribute("x2", r); cote.setAttribute("y1", cy + r + 20); cote.setAttribute("y2", cy + r + 20);
      txt.setAttribute("y", cy + r + 40); txt.textContent = "DN " + dn;
      var n = dn > 1000 && dn <= 1500 ? p15 : (p15 || p2), lignes = "";
      var html = "";
      /* Électrodes non équidistantes : chaque paire couvre une même part de la section, donc resserrées vers les parois */
      for (var i = 0; i < n; i++) {
        var e = 2 * i - (n - 1), y = cy + (e < 0 ? -1 : 1) * r * (n === 2 ? .42 : .94 * Math.sqrt(Math.abs(e) / n)); /* 2 paires : position d'origine gardée (Hugo, 29/12) */
        html += '<circle class="elec" cx="-5.5" cy="' + y.toFixed(1) + '" r="4.2"/><circle class="elec" cx="5.5" cy="' + y.toFixed(1) + '" r="4.2"/>';
      }
      groupe.innerHTML = html;
      if (dn <= 300) {
        lignes += "<div><dt>Sonde</dt><dd>1″ ou 1½″</dd></div><div><dt>Paires d’électrodes</dt><dd>" + p15 + "</dd></div><div><dt>Vanne</dt><dd>1″ ou 1½″ selon la sonde, sur piquage</dd></div>";
      } else if (dn < 1000) {
        lignes += "<div><dt>Sonde</dt><dd>1½″</dd></div><div><dt>Paires d’électrodes</dt><dd>" + p15 + "</dd></div><div><dt>Vanne</dt><dd>1½″, sur piquage</dd></div>";
      } else if (dn <= 1500) {
        lignes += "<div><dt>Sonde</dt><dd>1½″ ou 2″</dd></div><div><dt>Paires d’électrodes</dt><dd>" + p15 + " en 1½″<em>" + p2 + " en 2″</em></dd></div><div><dt>Vanne</dt><dd>1½″ ou 2″ selon la sonde, sur piquage</dd></div>";
      } else {
        lignes += "<div><dt>Sonde</dt><dd>2″</dd></div><div><dt>Paires d’électrodes</dt><dd>" + p2 + "</dd></div><div><dt>Vanne</dt><dd>2″, sur piquage</dd></div>";
      }
      res.innerHTML = lignes;
    }
    curseur.addEventListener("input", majDn); majDn();
  }
  /* ---------- torpee-longueurs:debut — Fiche TORPEE-MAG : longueurs droites, dessin à l'échelle du diamètre ---------- */
  var ld = $("#ld");
  if (ld) {
    var LD = JSON.parse($("#ld-data").textContent), D = 46, Y0 = 176, ldCas = "coude", ldCond = 0;
    var ldVues = $$(".ld-vue", ld), ldCondG = $(".ld-cond", ld), ldDn = $("#ld-dn");
    var TR = "#1A4D4D", EAU = "#E3EFEE", nbsp = "\u00a0";
    var f1 = function (v) { return (Math.round(v * 10) / 10); };
    /* Conduites : un tracé épais (paroi) puis un tracé plus fin (eau). s = -1 en amont, +1 en aval ; x = face de la perturbation côté sonde */
    var raccord = function (cas, cond, x, s) {
      var c = [], sup = "", plus = "", R = D * .95, X = function (d) { return f1(x + s * d); };
      var arc = function (x1, y1, x2, y2, sw) { return "M" + f1(x1) + " " + f1(y1) + "A" + f1(R) + " " + f1(R) + " 0 0 " + sw + " " + f1(x2) + " " + f1(y2); };
      var face = '<path d="M' + X(0) + " " + (Y0 - D / 2 - 5) + "V" + (Y0 + D / 2 + 5) + '" stroke="' + TR + '" stroke-width="1.6"/>';
      if (cas === "coude") c.push(arc(x, Y0, x + s * R, Y0 + R, s > 0 ? 1 : 0) + "V" + f1(Y0 + R + 26));
      else if (cas === "double") c.push(arc(x, Y0, x + s * R, Y0 + R, s > 0 ? 1 : 0) + "A" + f1(R) + " " + f1(R) + " 0 0 " + (s > 0 ? 0 : 1) + " " + X(2 * R) + " " + f1(Y0 + 2 * R) + "H" + X(2 * R + 18));
      else if (cas === "te") {
        c.push("M" + X(0) + " " + Y0 + "H" + X(D * 1.75));
        c.push("M" + X(D * .85) + " " + Y0 + "V" + (Y0 + 74));
      } else if (cas === "y") {
        c.push("M" + X(0) + " " + Y0 + "H" + X(D * 2.75));
        c.push("M" + X(D * .75) + " " + Y0 + "L" + X(D * .75 + 112 * Math.cos(.66)) + " " + f1(Y0 + 112 * Math.sin(.66)));
      } else if (cas === "reduction" || cas === "expansion") {
        /* rapport des rayons côté extérieur : plus large en amont d'une réduction ou en aval d'une expansion */
        var h = D / 2, H = ((cas === "reduction") === (s < 0)) ? h * 1.6 : h * .62, a = X(0), b = X(D * .85), e = X(D * 1.6);
        sup = '<path d="M' + a + " " + (Y0 - h) + "L" + b + " " + (Y0 - H) + "H" + e + "V" + (Y0 + H) + "H" + b + "L" + a + " " + (Y0 + h) + 'Z" fill="' + EAU + '"/><path d="M' + a + " " + (Y0 - h - 1.5) + "L" + b + " " + (Y0 - H - 1.5) + "H" + e + "M" + a + " " + (Y0 + h + 1.5) + "L" + b + " " + (Y0 + H + 1.5) + "H" + e + '" fill="none" stroke="' + TR + '" stroke-width="3"/>';
      } else {
        c.push("M" + X(0) + " " + Y0 + "H" + X(D * 1.5));
        var l = cas === "guillotine" ? 24 : 28, m = x + s * l / 2, br = function (q) { return '<rect x="' + f1(q - 2.5) + '" y="' + (Y0 - D / 2 - 9) + '" width="5" height="' + (D + 18) + '" rx="1.5" fill="' + TR + '"/>'; };
        face = br(x + s * 2.5) + br(x + s * (l - 2.5));
        if (cas === "guillotine") {
          var bas = cond === 0 ? Y0 - D / 2 - 6 : Y0 + 3;
          plus = '<rect x="' + f1(m - 7) + '" y="' + (Y0 - D / 2 - 42) + '" width="14" height="42" rx="2" fill="#D5E0E0" stroke="' + TR + '" stroke-width="1.6"/><rect x="' + f1(m - 3.2) + '" y="' + f1(bas - D + 8) + '" width="6.4" height="' + (D - 8) + '" rx="1" fill="#46595A"/><path d="M' + f1(m) + " " + (Y0 - D / 2 - 42) + "v-11m-13 0h26" + '" stroke="' + TR + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
        } else {
          plus = '<g transform="rotate(' + (cond * 22.5) + " " + f1(m) + " " + Y0 + ')"><rect x="' + f1(m - D * .46) + '" y="' + (Y0 - 2.8) + '" width="' + f1(D * .92) + '" height="5.6" rx="2.8" fill="#46595A"/></g><circle cx="' + f1(m) + '" cy="' + Y0 + '" r="4.6" fill="#fff" stroke="' + TR + '" stroke-width="2.2"/>';
        }
      }
      return { c: c, sup: sup, plus: plus + face };
    };
    /* Une vue = une seule perturbation, placée avant (s = -1) ou après (s = 1) la sonde ; l'autre côté est une conduite droite qui se prolonge */
    var dessinerVue = function (v, larg) {
      var k = LD[ldCas].c[ldCond], s = +v.getAttribute("data-s"), n = s < 0 ? k.am : k.av, svg = $(".ld-svg", v), g = $(".ld-g", v);
      var ext = ldCas === "y" ? 132 : ldCas === "double" ? 116 : 96, x = s * Math.max(n * D, 34), bout = s < 0 ? 128 : -168;
      var P = raccord(ldCas, ldCond, x, s), t = ["M" + f1(x) + " " + Y0 + "H" + f1(bout)].concat(P.c);
      var c = (x + s * ext + bout) / 2, vx = c - larg / 2, haut = 256, u = larg / (svg.clientWidth || larg), fs = Math.min(13.5 * u, 24);
      svg.setAttribute("viewBox", f1(vx) + " 38 " + f1(larg) + " " + haut);
      var y = Y0 + D / 2 + 34, id = "ld-f" + (s < 0 ? 1 : 2), h = "", g1 = Math.min(x, bout), g2 = Math.max(x, bout);
      h += t.map(function (p) { return '<path d="' + p + '" fill="none" stroke="' + TR + '" stroke-width="' + (D + 6) + '"/>'; }).join("");
      h += P.sup;
      h += t.map(function (p) { return '<path d="' + p + '" fill="none" stroke="' + EAU + '" stroke-width="' + D + '"/>'; }).join("");
      [-13, 0, 13].forEach(function (o) { h += '<path class="flux" d="M' + f1(g1 + 4) + " " + (Y0 + o) + "H" + f1(g2 - 4) + '" stroke="#8EC3BF" stroke-width="1.6" fill="none"/>'; });
      /* la conduite droite se prolonge : fondu vers le fond */
      h += '<defs><linearGradient id="' + id + '" x1="' + (s < 0 ? 1 : 0) + '" x2="' + (s < 0 ? 0 : 1) + '"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x="' + f1(s < 0 ? bout - 62 : bout - 1) + '" y="' + (Y0 - D / 2 - 6) + '" width="63" height="' + (D + 12) + '" fill="url(#' + id + ')"/>';
      h += P.plus;
      var dessus = ldCond === 1 && (ldCas === "coude" || ldCas === "double" || ldCas === "te");
      if (dessus) {
        /* sonde vue dans son axe : platine, deux tiges, canne au centre de la conduite */
        h += '<path d="M0 ' + (Y0 - 15) + "V" + (Y0 - D / 2 - 34) + '" stroke="#46595A" stroke-width="1.2"/><circle cx="0" cy="' + Y0 + '" r="15" fill="#DDE4E7" stroke="#46595A" stroke-width="1.8"/><circle cx="-9.6" cy="' + Y0 + '" r="2.5" fill="#46595A"/><circle cx="9.6" cy="' + Y0 + '" r="2.5" fill="#46595A"/><circle cx="0" cy="' + Y0 + '" r="4.6" fill="#23292B"/><text x="0" y="' + f1(Y0 - D / 2 - 34 - fs * .5) + '" text-anchor="middle" font-size="' + f1(fs) + '" fill="#0F1F20">Sonde vue de dessus</text>';
      } else {
        h += '<image href="../assets/img/appareils/torpee-mag-tete.webp" x="-15.7" y="' + (Y0 - D / 2 - 78.7) + '" width="28.6" height="80"/><rect x="-3.8" y="' + (Y0 - D / 2 - 3) + '" width="7.6" height="' + (D + 3) + '" rx="1.5" fill="#23292B"/>';
        /* paires d'électrodes selon le DN, mêmes positions que l'outil « Votre conduite » */
        var dnE = +ldDn.value, ne = dnE <= 150 ? 2 : dnE <= 250 ? 3 : dnE <= 1500 ? 5 : 7;
        for (var ie = 0; ie < ne; ie++) { var ee = 2 * ie - (ne - 1); h += '<circle cx="0" cy="' + f1(Y0 + (ee < 0 ? -1 : 1) * D / 2 * (ne === 2 ? .42 : .94 * Math.sqrt(Math.abs(ee) / ne))) + '" r="' + (ne === 7 ? 1.7 : 2.3) + '" fill="#E3000B"/>'; }
      }
      if (n) {
        var x1 = Math.min(x, 0), x2 = Math.max(x, 0);
        h += '<path d="M' + f1(x1) + " " + (Y0 + D / 2 + 8) + "V" + (y + 6) + "M" + f1(x2) + " " + (Y0 + D / 2 + 8) + "V" + (y + 6) + '" stroke="#9FB2B2" stroke-width="1"/><path d="M' + f1(x1) + " " + y + "H" + f1(x2) + '" stroke="#E3000B" stroke-width="2"/><path d="M' + f1(x1 + 7) + " " + (y - 4.5) + "L" + f1(x1 + .5) + " " + y + "l6.5 4.5M" + f1(x2 - 7) + " " + (y - 4.5) + "L" + f1(x2 - .5) + " " + y + 'l-6.5 4.5" stroke="#E3000B" stroke-width="2" fill="none" stroke-linejoin="round"/><text x="' + f1((x1 + x2) / 2) + '" y="' + f1(y + fs * 1.35) + '" text-anchor="middle" font-size="' + f1(fs * 1.15) + '" font-weight="600" fill="#0F1F20">' + n + nbsp + "D</text>";
      }
      var fx = vx + 4 * u, fy = 38 + fs * 1.3;
      h += '<text x="' + f1(fx) + '" y="' + f1(fy) + '" font-size="' + f1(fs) + '" fill="#46595A">Écoulement</text><path d="M' + f1(fx) + " " + f1(fy + fs * .85) + "h" + f1(fs * 5) + "m" + f1(-fs * .45) + " " + f1(-fs * .35) + "l" + f1(fs * .45) + " " + f1(fs * .35) + "l" + f1(-fs * .45) + " " + f1(fs * .35) + '" stroke="#E3000B" stroke-width="' + f1(fs * .13) + '" fill="none"/>';
      g.innerHTML = h; g.style.animation = "none"; g.getBoundingClientRect(); g.style.animation = "";
    };
    var dessiner = function () {
      /* même échelle dans les deux vues d'un même cas */
      var k = LD[ldCas].c[ldCond], ext = ldCas === "y" ? 132 : ldCas === "double" ? 116 : 96;
      var larg = Math.max(410, Math.max(k.am * D + 128, k.av * D + 168) + ext + 16);
      ldVues.forEach(function (v) { dessinerVue(v, larg); });
    };
    var metres = function (n) { return n.toFixed(2).replace(".", ",") + nbsp + "m"; };
    var ecrire = function () {
      var k = LD[ldCas].c[ldCond], dn = +ldDn.value / 1000, nom = LD[ldCas].n.replace(" (< 45°)", "");
      ldDn.style.setProperty("--p", ((ldDn.value - 100) / 24) + "%");
      $("#ld-dnv").textContent = ldDn.value;
      ldVues.forEach(function (v) {
        var av = +v.getAttribute("data-s") > 0, n = av ? k.av : k.am;
        $(".ld-q", v).textContent = nom + (av ? " après la sonde (en aval)" : " avant la sonde (en amont)");
        $(".ld-n", v).textContent = n + nbsp + "D"; $(".ld-m", v).textContent = n ? "au minimum, soit environ " + metres(n * dn) : "aucune longueur droite";
        $("title", v).textContent = nom + (k.l ? ", " + k.l.toLowerCase() : "") + (av ? ", en aval" : ", en amont") + " de la sonde : " + n + " diamètres au minimum";
      });
      $(".ld-t", ld).textContent = k.t;
    };
    var conditions = function () {
      var c = LD[ldCas].c; ldCondG.innerHTML = c.length < 2 ? "" : c.map(function (x, i) { return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === ldCond) + '">' + x.l + "</button>"; }).join("");
    };
    var toutLd = function () { conditions(); dessiner(); ecrire(); };
    $$(".ld-choix button", ld).forEach(function (b) {
      b.addEventListener("click", function () { ldCas = b.getAttribute("data-cas"); ldCond = 0; $$(".ld-choix button", ld).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); toutLd(); });
    });
    ldCondG.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      ldCond = +b.getAttribute("data-i"); $$("button", ldCondG).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); dessiner(); ecrire();
    });
    var ldNe = function () { var v = +ldDn.value; return v <= 150 ? 2 : v <= 250 ? 3 : v <= 1500 ? 5 : 7; }, ldNv = ldNe();
    var majLd = function () { ecrire(); if (ldNe() !== ldNv) { ldNv = ldNe(); dessiner(); } };
    ldDn.addEventListener("input", majLd);
    if (curseur) curseur.addEventListener("input", function () { ldDn.value = curseur.value; majLd(); }); /* même conduite que l'outil « Votre conduite » */
    var ldL = 0; win.addEventListener("resize", function () { var w = ldVues[0].clientWidth; if (w !== ldL) { ldL = w; dessiner(); } }, { passive: true });
    toutLd();
  }
  /* ---------- torpee-longueurs:fin ---------- */
  var choixDn = $("#f-dn");
  if (choixDn) { for (var d = 100; d <= 2500; d += 50) choixDn.insertAdjacentHTML("beforeend", "<option>DN " + d + "</option>"); choixDn.insertAdjacentHTML("beforeend", "<option>Au-delà du DN 2500</option>"); }


  /* ---------- Pages Applications : coupe animée du terrain, points de mesure cliquables ---------- */
  var coupe = $("#rz-coupe");
  if (coupe) {
    var defile = coupe.parentNode, meteo = $$("[data-meteo]");
    var temps = function (pluie) {
      coupe.classList.toggle("pluie", pluie);
      meteo.forEach(function (b) { b.setAttribute("aria-pressed", (b.getAttribute("data-meteo") === "pluie") === pluie ? "true" : "false"); });
    };
    var centrer = function (id, doux) {
      var r = $(".rz-repere[data-point='" + id + "']"); if (!r || defile.scrollWidth <= defile.clientWidth) return;
      defile.scrollTo({ left: r.offsetLeft - defile.clientWidth / 2, behavior: doux && !calme ? "smooth" : "auto" });
    };
    meteo.forEach(function (b) { b.addEventListener("click", function () { temps(b.getAttribute("data-meteo") === "pluie"); }); });
    $$("[data-point]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-point");
        $$("[data-point]").forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-point") === id ? "true" : "false"); });
        $$(".rz-panneau").forEach(function (p) { p.hidden = p.id !== "pt-" + id; p.classList.toggle("vient", !p.hidden); });
        var etat = b.getAttribute("data-pluie"); if (etat === "1") temps(true); else if (etat === "-1") temps(false);
        centrer(id, true);
        /* Les appareils du point choisi doivent se voir sans chercher : on descend juste ce qu'il faut */
        var r = doc.getElementById("pt-" + id).getBoundingClientRect(), manque = Math.min(r.bottom, r.top + win.innerHeight * .62) + 22 - win.innerHeight;
        if (manque > 0) win.scrollBy({ top: manque, behavior: calme ? "auto" : "smooth" });
      });
    });
    /* Toujours l’état normal (temps sec) à l’arrivée, y compris avec le bouton « Précédent » du navigateur */
    win.addEventListener("pageshow", function () { temps(false); });
    var depart = $(".rz-repere[aria-pressed=true]"); if (depart) centrer(depart.getAttribute("data-point"), false);
  }

  /* ---------- Page Application (terrain) : filtre poste fixe / portable / sans alimentation ---------- */
  var filtresTerrain = $(".terrain-filtres");
  if (filtresTerrain) {
    $$("button", filtresTerrain).forEach(function (b) {
      b.addEventListener("click", function () {
        var pose = b.getAttribute("data-pose");
        $$("button", filtresTerrain).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        $$(".terrain-famille").forEach(function (fam) {
          var vus = 0;
          $$(".app-carte", fam).forEach(function (c) {
            var ok = !pose || (" " + c.getAttribute("data-pose") + " ").indexOf(" " + pose + " ") >= 0;
            c.hidden = !ok; if (ok) vus++;
          });
          $$(".cat-groupe", fam).forEach(function (g) { g.hidden = !$$(".app-carte", g).some(function (c) { return !c.hidden; }); });
          fam.hidden = !vus;
        });
      });
    });
  }

  /* ---------- Page Appareils (catalogue) ---------- */
  var catalogue = $("#catalogue");
  if (catalogue) {
    var picto = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="8" y="12" width="32" height="26" rx="3"/><circle cx="24" cy="25" r="7"/><path d="M17 12l3-5h8l3 5"/></svg>';
    var parTerrain = {};
    Object.keys(win.APPAREILS_PAR_TERRAIN || {}).forEach(function (t) { win.APPAREILS_PAR_TERRAIN[t].forEach(function (n) { (parTerrain[n] = parTerrain[n] || []).push(t); }); });
    catalogue.innerHTML = win.FAMILLES.map(function (f) {
      var n = 0; f.groupes.forEach(function (g) { n += g.items.length; });
      return '<section class="cat-famille" id="' + f.id + '" data-famille="' + f.id + '"><div class="conteneur">' +
        '<div class="cat-famille-tete"><h2>' + echap(f.nom) + "<small>" + n + "\u00a0appareil" + (n > 1 ? "s" : "") + "</small></h2><p>" + echap(f.desc) + "</p></div>" +
        f.groupes.map(function (g) {
          return '<div class="cat-groupe">' + (f.groupes.length > 1 ? (g.page ? '<h3 class="avec-lien"><span>' + echap(g.nom) + '</span><a href="' + url(g.page) + '">' + echap(g.comparer) + "</a></h3>" : "<h3>" + echap(g.nom) + "</h3>") : "") + '<div class="grille-app">' +
            g.items.map(function (it) {
              var v = win.VISUELS && win.VISUELS[it[0]], slug = slugDe(it[0]);
              var visuel = v
                ? '<div class="app-visuel"><img class="produit' + (v[3] === "plein" ? " plein" : "") + '" src="' + img(v[0]) + '"' + jeu(v[0]) + ' alt="' + echap(it[0]) + '" loading="lazy"></div>'
                : '<div class="app-visuel attente"><div>' + picto + "Photo à venir</div></div>";
              return '<a class="app-carte" id="a-' + slug + '" href="' + (it[2] ? url(it[2]) : "#a-" + slug) + '" data-app="' + echap(it[0]) + '" data-nom="' + echap(norm(it[0] + " " + it[1] + " " + g.nom + " " + f.nom + " " + ((win.MOTS_RECHERCHE || {})[it[0]] || ""))) + '" data-terrains="' + (parTerrain[it[0]] || []).join(" ") + '">' +
                visuel + '<div class="app-texte"><b>' + echap(it[0]) + "</b><span>" + echap(it[1]) + "</span>" + (it[2] ? "<em>Voir la fiche</em>" : "") + '<i aria-hidden="true">→</i></div></a>';
            }).join("") + "</div></div>";
        }).join("") + "</div></section>";
    }).join("") + '<div class="conteneur"><p class="cat-vide" hidden>Aucun appareil ne correspond. Votre interlocuteur peut vous orienter\u00a0: ' + echap(win.CONTACT.tel) + ".</p></div>";

    var filtreFam = "tous", filtreTer = "", texte = "", principe = null;
    /* Arrivée depuis l'accueil par un principe de mesure : appareils/index.html?principe=radar */
    try {
      var pid = new URLSearchParams(win.location.search).get("principe");
      if (pid && win.PRINCIPES && win.PRINCIPES[pid]) { principe = win.PRINCIPES[pid]; filtreFam = principe.famille; }
    } catch (e) {}
    var bandeauP = null;
    function majBandeauPrincipe() {
      if (bandeauP) { bandeauP.remove(); bandeauP = null; }
      if (!principe) return;
      catalogue.insertAdjacentHTML("beforebegin", '<div class="conteneur principe-actif-cont"><div class="principe-actif" role="status"><span>' + (principe.famille === "preleveurs" ? "Type de préleveur" : "Principe de mesure") + '</span><b>' + echap(principe.nom) + '</b><button type="button">Voir toute la famille</button></div></div>');
      bandeauP = catalogue.previousElementSibling;
      $("button", bandeauP).addEventListener("click", function () {
        principe = null; majBandeauPrincipe(); appliquer();
        try { win.history.replaceState(null, "", win.location.pathname + win.location.hash); } catch (e) {}
      });
    }
    var champCat = $("#q-cat"), compte = $(".filtre-compte");
    function appliquer() {
      var mots = norm(texte).split(" ").filter(Boolean), total = 0;
      $$(".cat-famille", catalogue).forEach(function (sec) {
        var visFam = filtreFam === "tous" || sec.getAttribute("data-famille") === filtreFam, nSec = 0;
        $$(".cat-groupe", sec).forEach(function (gr) {
          var nGr = 0;
          $$(".app-carte", gr).forEach(function (c) {
            var ok = visFam && (!principe || principe.appareils.indexOf(c.getAttribute("data-app")) > -1) && (!filtreTer || (" " + c.getAttribute("data-terrains") + " ").indexOf(" " + filtreTer + " ") > -1) &&
              mots.every(function (m) { return c.getAttribute("data-nom").indexOf(m) > -1; });
            c.hidden = !ok; if (ok) nGr++;
          });
          gr.hidden = nGr === 0; nSec += nGr;
        });
        sec.hidden = nSec === 0; total += nSec;
        var nb = $(".cat-famille-tete small", sec); if (nb) nb.textContent = nSec + "\u00a0appareil" + (nSec > 1 ? "s" : "");
      });
      if (compte) compte.textContent = total + "\u00a0appareil" + (total > 1 ? "s" : "");
      $(".cat-vide", catalogue).hidden = total > 0;
    }
    $$(".filtre[data-famille]").forEach(function (b) {
      b.addEventListener("click", function () {
        filtreFam = b.getAttribute("data-famille");
        $$(".filtre[data-famille]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        if (principe) { principe = null; majBandeauPrincipe(); }
        appliquer(); caler();
      });
    });
    var selTer = $("#f-terrain");
    /* Après un filtre : le premier résultat se place juste sous la barre, où qu'on soit dans la page */
    var caler = function () {
      var premiere = $$(".cat-famille", catalogue).filter(function (x) { return !x.hidden; })[0];
      if (premiere) allerA(premiere.id); else catalogue.scrollIntoView({ behavior: "instant", block: "start" });
      try { win.history.replaceState(null, "", win.location.pathname + win.location.search + (filtreFam === "tous" ? "" : "#" + filtreFam)); } catch (e) {}
    };
    var majTerrain = function () { filtreTer = selTer.value; selTer.classList.toggle("actif", !!filtreTer); appliquer(); };
    if (selTer) { selTer.addEventListener("change", function () { majTerrain(); caler(); }); win.addEventListener("pageshow", majTerrain, O); } /* pageshow : au retour, le filtre affiché reste appliqué */
    if (champCat) champCat.addEventListener("input", function () { texte = champCat.value; appliquer(); });
    /* Menu du haut vers une famille ou un appareil masqué par un filtre : on enlève les filtres et on s'y rend */
    doc.addEventListener("click", function (e) {
      var l = e.target.closest && e.target.closest("a[href*='#']");
      if (!l || l.pathname !== win.location.pathname || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var cible = doc.getElementById(decodeURIComponent(l.hash.slice(1)));
      if (!cible || !catalogue.contains(cible) || cible.getClientRects().length) return;
      e.preventDefault();
      filtreFam = "tous"; filtreTer = ""; texte = ""; principe = null; majBandeauPrincipe();
      if (selTer) { selTer.value = ""; selTer.classList.remove("actif"); }
      if (champCat) champCat.value = "";
      $$(".filtre[data-famille]").forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-famille") === "tous"); });
      appliquer(); allerA(cible.id);
      try { win.history.replaceState(null, "", l.hash); } catch (x) {}
    }, O);
    var formCat = champCat && champCat.closest("form");
    if (formCat) formCat.addEventListener("submit", function (e) { e.preventDefault(); });
    if (principe) {
      $$(".filtre[data-famille]").forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-famille") === filtreFam); });
      majBandeauPrincipe();
    }
    appliquer();
    /* Arrivée par une ancre (site en fichiers séparés) : famille ou appareil */
    if (!win.ROUTEUR) {
      var ancre = decodeURIComponent((win.location.hash || "").slice(1));
      if (ancre) allerA(ancre); /* tout de suite, avant même le premier affichage */
      if (ancre) setTimeout(function () {
        if (win.scrollY < 3) allerA(ancre);
        /* Polices ou photos arrivées après coup : on se recale, sauf si le visiteur a déjà bougé */
        var y = win.scrollY, recaler = function () { if (Math.abs(win.scrollY - y) < 3) { allerA(ancre); y = win.scrollY; } };
        if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(recaler);
        if (doc.readyState !== "complete") win.addEventListener("load", function () { setTimeout(recaler, 80); });
      }, 60);
    }
  }

  /* ---------- Page Leasing : schéma achat / leasing selon la durée ---------- */
  var schemaFin = $(".fin-schema");
  if (schemaFin) {
    var zoneD = $("[data-fin-durees]", schemaFin), barresL = $(".fin-leasing", schemaFin);
    zoneD.innerHTML = LEASING.durees.map(function (a, i) {
      return '<label><input type="radio" name="fin-schema" value="' + a + '"' + (i === 0 ? " checked" : "") + "><span>" + a + "\u00a0ans</span></label>";
    }).join("");
    var dessinerFin = function (ans) {
      var n = ans * 12, h = Math.round(36 / n * 30 * 10) / 10, barres = "";
      for (var i = 0; i < n; i++) barres += '<i style="--i:' + i + '"></i>';
      barresL.style.setProperty("--h", h + "%");
      barresL.innerHTML = barres;
      $(".fin-n", schemaFin).textContent = n + "\u00a0mensualités";
      $(".fin-terme", schemaFin).textContent = "Fin du contrat · " + ans + "\u00a0ans";
      schemaFin.classList.remove("trace"); void schemaFin.offsetWidth; schemaFin.classList.add("trace");
    };
    zoneD.addEventListener("change", function (e) { dessinerFin(+e.target.value); }, O);
    dessinerFin(LEASING.durees[0]);
  }

  /* ---------- Fiche : galerie ---------- */
  $$(".galerie").forEach(function (gal) {
    var images = $$(".galerie-scene img", gal), legende = $(".galerie-scene figcaption", gal);
    $$(".galerie-vignettes button", gal).forEach(function (b, i) {
      b.addEventListener("click", function () {
        /* La photo n'est montrée qu'une fois prête : elle remplace l'ancienne d'un coup, sans flou ni décalage */
        var montrer = function () { if (gal.vue === i) images.forEach(function (im, k) { im.classList.toggle("vu", k === i); }); };
        gal.vue = i;
        if (images[i] && images[i].decode) images[i].decode().then(montrer, montrer); else montrer();
        $$(".galerie-vignettes button", gal).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        if (legende) legende.textContent = b.getAttribute("data-legende") || "";
        /* Photo commune à deux pompes (P6R) : aucune n'est cochée tant que le client n'a pas choisi */
        $$(".versions [data-vue]").forEach(function (x) { x.setAttribute("aria-pressed", +x.getAttribute("data-vue") === i && $$('.versions [data-vue="' + i + '"]').length === 1); });
      });
    });
  });
  /* Encadré des modèles : chaque pompe affiche sa photo */
  $$(".versions [data-vue]").forEach(function (b) {
    b.addEventListener("click", function () {
      var vign = $$(".fiche-tete .galerie-vignettes button"), v = vign[+b.getAttribute("data-vue")];
      if (!v) return;
      v.click();
      b.setAttribute("aria-pressed", "true");
      var gal = $(".fiche-tete .galerie");
      if (gal && gal.getBoundingClientRect().top < 0) gal.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  });

  /* LDI ROW : sensibilité de la détection (exemple de signal, seuil déplacé) */
  $$(".row-sens").forEach(function (bloc) {
    $$("[data-niv]", bloc).forEach(function (b) {
      b.addEventListener("click", function () {
        bloc.setAttribute("data-niveau", b.getAttribute("data-niv"));
        $$("[data-niv]", bloc).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        $(".rs-retour", bloc).textContent = b.getAttribute("data-texte");
      });
    });
  });

  /* ---------- Fiche RAVEN-EYE : section mouillée et débit ---------- */
  var outil = $("#outil-section");
  if (outil) {
    var selD = $("#o-diam", outil), rH = $("#o-h", outil), rV = $("#o-v", outil);
    var eau = $(".eau", outil), surf = $(".surface", outil), cotH = $(".cote-h", outil), txtH = $(".txt-h", outil), coupe = $(".coupe-radar", outil);
    var R = 120, CX = 200, CY = 210;
    var fmt = function (x, d) { return x.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }); };
    function majOutil() {
      var D = +selD.value / 1000, ratio = +rH.value / 100, v = +rV.value / 100;
      var r = D / 2, h = Math.min(D, Math.max(0, ratio * D));
      var A = r * r * Math.acos((r - h) / r) - (r - h) * Math.sqrt(Math.max(0, 2 * r * h - h * h));
      var Q = A * v;
      $("#o-h-val", outil).textContent = fmt(h * 1000, 0) + "\u00a0mm";
      $("#o-v-val", outil).textContent = fmt(v, 2) + "\u00a0m/s";
      rH.style.setProperty("--p", (+rH.value) + "%"); rV.style.setProperty("--p", ((+rV.value - +rV.min) / (+rV.max - +rV.min) * 100) + "%");
      $("#o-a", outil).textContent = fmt(A, 3) + "\u00a0m²";
      $("#o-q", outil).textContent = fmt(Q * 1000, 1) + "\u00a0l/s";
      $("#o-qh", outil).textContent = fmt(Q * 3600, 0) + "\u00a0m³/h";
      /* dessin : vue de côté du collecteur, le RAVEN-EYE incliné à 35° dans la cheminée du regard */
      var CR = 132, INV = 312, y = INV - ratio * (INV - CR);
      eau.setAttribute("d", ratio <= 0 ? "" : "M0 " + y + "H400V" + INV + "H0Z");
      surf.setAttribute("x1", 0); surf.setAttribute("x2", 400); surf.setAttribute("y1", y); surf.setAttribute("y2", y);
      cotH.setAttribute("y1", y); txtH.setAttribute("y", (y + INV) / 2 + 4);
      var sens = $(".sens", outil); if (sens) sens.setAttribute("transform", "translate(0," + Math.min(INV - 10, (y + INV) / 2) + ")");
      var faisceau = $(".faisceau", outil), AX = 104, AY = 126, rad = Math.PI / 180;
      var pts = [30, 40].map(function (d) { var x = AX + (y - AY) / Math.tan(d * rad); return Math.min(398, x); });
      faisceau.setAttribute("points", (AX - 1) + "," + (AY - 1) + " " + (AX + 1) + "," + (AY + 1) + " " + pts[0] + "," + y + " " + pts[1] + "," + y);
      var plein = ratio >= .9;
      outil.classList.toggle("en-charge", plein); coupe.classList.toggle("en-charge", plein);
    }
    [selD, rH, rV].forEach(function (el) { el.addEventListener("input", majOutil); });
    majOutil();
  }

  /* ---------- Fiche RAVEN-EYE : montages ---------- */
  var onglets = $$(".montages-onglets [role=tab]");
  onglets.forEach(function (b) {
    b.addEventListener("click", function () {
      onglets.forEach(function (x) {
        var sel = x === b; x.setAttribute("aria-selected", sel); x.tabIndex = sel ? 0 : -1;
        doc.getElementById(x.getAttribute("aria-controls")).hidden = !sel;
      });
    });
    b.addEventListener("keydown", function (e) {
      var i = onglets.indexOf(b);
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { onglets[(i + 1) % onglets.length].click(); onglets[(i + 1) % onglets.length].focus(); e.preventDefault(); }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { onglets[(i - 1 + onglets.length) % onglets.length].click(); onglets[(i - 1 + onglets.length) % onglets.length].focus(); e.preventDefault(); }
    });
  });


  /* ---------- Page Application : accès au téléchargement ---------- */
  var voileA = $(".voile-acces");
  if (voileA) {
    var formA = $("#acces-form", voileA), liensA = $("#acces-liens", voileA), etiquette = $(".acces-plateforme", voileA), dernierA = null;
    var dejaInscrit = false;
    try { dejaInscrit = !!win.localStorage.getItem("cometec-appli-acces"); } catch (e) {}
    function ouvrirA(plateforme) {
      dernierA = doc.activeElement;
      etiquette.textContent = plateforme ? "Version choisie : " + plateforme : "";
      etiquette.hidden = !plateforme;
      formA.hidden = dejaInscrit; liensA.hidden = !dejaInscrit;
      voileA.classList.add("ouvert");
      setTimeout(function () { var c = dejaInscrit ? $("a", liensA) : $("input", formA); if (c) c.focus(); }, 60);
    }
    function fermerA() { if (voileA.classList.contains("ouvert")) { voileA.classList.remove("ouvert"); if (dernierA) dernierA.focus(); } }
    $$("[data-acces]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); ouvrirA(b.getAttribute("data-acces")); });
    });
    voileA.addEventListener("click", function (e) { if (e.target === voileA || e.target.closest(".fermer")) fermerA(); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") fermerA(); }, O);
    formA.addEventListener("submit", function (e) {
      e.preventDefault();
      var retour = $(".retour", formA);
      var manque = $$("input[required]", formA).filter(function (c) { return c.type === "checkbox" ? !c.checked : (!c.value.trim() || !c.checkValidity()); })[0];
      if (manque) {
        retour.textContent = manque.type === "checkbox" ? "Cochez l’accord pour accéder au téléchargement." : "Renseignez le champ « " + $("label[for=" + manque.id + "]", formA).textContent + " ».";
        manque.focus(); return;
      }
      try { win.localStorage.setItem("cometec-appli-acces", "1"); } catch (e2) {}
      dejaInscrit = true;
      formA.hidden = true; liensA.hidden = false;
      var l = $("a", liensA); if (l) l.focus();
    });
  }
  } /* fin initPage */

  if (win.ROUTEUR) win.ROUTEUR.demarrer(function (signal) { fermerMegas(); fermerTiroir(); initPage(signal); }, allerA);
  else initPage(null);
})();

/* Visionneuse des photos d'installation (pages principe de mesure, fiches) */
(function () {
  var dlg = document.querySelector(".visionneuse");
  if (!dlg || !dlg.showModal) return;
  var img = dlg.querySelector("img"), leg = dlg.querySelector("figcaption"), groupe = [], i = 0;
  function montre(k) {
    i = (k + groupe.length) % groupe.length;
    var b = groupe[i];
    img.src = b.getAttribute("data-grand");
    img.alt = b.querySelector("img").alt;
    if (leg) leg.textContent = b.getAttribute("data-legende") || img.alt;
    var plusieurs = groupe.length > 1;
    dlg.querySelector(".v-prec").hidden = !plusieurs;
    dlg.querySelector(".v-suiv").hidden = !plusieurs;
  }
  function membres(nom) {
    /* l'aperçu de l'en-tête renvoie vers le catalogue complet ; les photos filtrées sont exclues */
    var tous = Array.prototype.slice.call(document.querySelectorAll('[data-visionneuse="' + nom + '"]'));
    var cat = tous.filter(function (x) { return !x.closest(".terrain-apercu"); });
    return (cat.length ? cat : tous).filter(function (x) { return !x.closest("[hidden]"); });
  }
  document.querySelectorAll("[data-visionneuse]").forEach(function (b) {
    b.addEventListener("click", function () {
      groupe = membres(b.getAttribute("data-visionneuse"));
      var k = groupe.indexOf(b);
      if (k < 0) {
        k = groupe.findIndex(function (x) { return x.getAttribute("data-grand") === b.getAttribute("data-grand"); });
        if (k < 0) { groupe = [b]; k = 0; }
      }
      montre(k);
      dlg.showModal();
    });
  });
  dlg.querySelector(".v-prec").addEventListener("click", function () { montre(i - 1); });
  dlg.querySelector(".v-suiv").addEventListener("click", function () { montre(i + 1); });
  dlg.querySelector(".v-fermer").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", function (ev) {
    if (ev.key === "ArrowLeft") montre(i - 1);
    if (ev.key === "ArrowRight") montre(i + 1);
  });
})();

/* Catalogue d'installations : filtres par application */
(function () {
  document.querySelectorAll(".inst-filtres").forEach(function (barre) {
    var sec = barre.closest("section"), cartes = sec.querySelectorAll(".inst-grille > li");
    barre.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-filtre");
        barre.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        cartes.forEach(function (li) { li.hidden = !(f === "tout" || li.getAttribute("data-cat") === f); });
      });
    });
  });
})();
