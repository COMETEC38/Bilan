/* =========================================================
   COMETEC — données du site (maquette)
   Un seul endroit pour le catalogue, les terrains et les secteurs.
   En production, ces données seront des fichiers par appareil.
   ========================================================= */

/* Photos d'illustration provisoires : Unsplash, licence libre (usage commercial, sans attribution).
   À remplacer par les photos COMETEC et à héberger sur le serveur du site avant la mise en ligne. */
window.PHOTO = function (id, w) {
  return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=" + (w || 1600) + "&q=72";
};

window.FAMILLES = [
  {
    id: "debitmetres", nom: "Débitmètres", desc: "Débit et vitesse : surface libre, canal de comptage, conduite en charge et mesures ponctuelles.",
    photo: "photo-1585793451936-e321aa5efb24",
    groupes: [
      { nom: "Surface libre", page: "appareils/debitmetres-surface-libre.html", comparer: "Comparer les 4 débitmètres hauteur-vitesse", items: [
        ["RAVEN-EYE", "Débitmètre hauteur-vitesse radar sans contact", "appareils/raven-eye.html"],
        ["BELUGA A/V", "Débitmètre Doppler hauteur-vitesse", "appareils/beluga-av.html"],
        ["LOG’R", "Débitmètre hauteur-vitesse portable autonome", "appareils/logr.html"],
        ["PHOENIX", "Débitmètre radar pour rivière", "appareils/phoenix.html"] ] },
      { nom: "Canal de comptage", items: [
        ["BUL’R2", "Débitmètre bulle à bulle portable", "appareils/bulr2.html"],
        ["Canal Palmer-Bowlus", "Canal de mesure", "appareils/canal-palmer-bowlus.html"],
        ["Canal Venturi AMV", "Canal de mesure ISO 4359", "appareils/canal-venturi-amv.html"],
        ["OC90", "Afficheur-transmetteur de débit pour canal", "appareils/oc90.html"],
        ["DEBULLE", "Débitmètre bulle à bulle, poste fixe", "appareils/debulle.html"] ] },
      { nom: "Conduite en charge", page: "appareils/debitmetres-conduite-en-charge.html", comparer: "Comparer les débitmètres pour conduite en charge", items: [
        ["TORPEE-MAG", "Débitmètre électromagnétique multipoint à insertion, DN 100 à 2500", "appareils/torpee-mag.html"],
        ["TORPEE-Z", "Débitmètre électromagnétique multipoint à insertion, DN 100 à 300"],
        ["KATFLOW 100", "Débitmètre à ultrasons, temps de transit, poste fixe", "appareils/kf100.html"],
        ["KATFLOW 200", "Débitmètre portable à ultrasons, temps de transit", "appareils/kf200.html"],
        ["KATFLOW 210", "Débitmètre portable à ultrasons, temps de transit, en mallette", "appareils/kf210.html"] ] },
      { nom: "Mesure ponctuelle / hydrométrie", items: [
        ["FLUVIA", "Courantomètre électromagnétique", "appareils/fluvia.html"],
        ["FloStick", "Courantomètre compact", "appareils/flostick.html"],
        ["RADAR-MATE 2", "Radar de vitesse portable", "appareils/radar-mate-2.html"],
        ["EASYFLOW", "Débitmètre par traçage au sel", "appareils/easyflow.html"] ] }
    ]
  },
  {
    id: "preleveurs", nom: "Préleveurs", desc: "Fixes ou portables, sur conduite en charge ou ATEX, asservis au temps ou au débit.",
    photo: "photo-1674578745937-c73f81bdda07",
    groupes: [
      { nom: "Fixes", items: [
        ["ECCOMAXX SP5 C", "Préleveur fixe réfrigéré compact", "appareils/sp5c.html"],
        ["SP5 ATEX", "Préleveur fixe réfrigéré ATEX zone 2", "appareils/sp5-atex.html"],
        ["SP5 DK", "Préleveur pour conduites en charge", "appareils/sp5-dk.html"],
        ["SP5 B", "Préleveur fixe réfrigéré péristaltique", "appareils/sp5b.html"],
        ["TP5 W", "Préleveur mural monoflacon", "appareils/tp5-w.html"] ] },
      { nom: "Portables", items: [
        ["P6", "Préleveur portable compact", "appareils/maxx-p6.html"],
        ["TP5 P", "Préleveur portable réfrigéré", "appareils/tp5-p.html"],
        ["TP5 C", "Préleveur portable réfrigéré péristaltique", "appareils/tp5-c.html"],
        ["MicroMAXX", "Préleveur portable manuel", "appareils/micromaxx.html"] ] }
    ]
  },
  {
    id: "qualite", nom: "Qualité de l’eau", desc: "Sondes physico-chimiques, voile de boue et matières en suspension.",
    photo: "photo-1671250973481-252cca9c9c51",
    groupes: [
      { nom: "Physico-chimie", items: [
        ["Sondes et transmetteurs", "pH, rédox, conductivité, oxygène dissous, turbidité, MES, chlore", "appareils/sondes-transmetteurs.html"] ] },
      { nom: "Boues et MES", items: [
        ["DTR01", "Détecteur de niveau de boue", "appareils/dtr01.html"],
        ["R812", "MESmètre portable", "appareils/r812.html"] ] }
    ]
  },
  {
    id: "niveau", nom: "Niveau", desc: "Ultrasons, radar, détection de surverse et piézométrie.",
    photo: "photo-1774031052552-86e96d08c202",
    groupes: [
      { nom: "Niveau et surverse", items: [
        ["ULS02 / ULS06", "Capteur de niveau à ultrasons", "appareils/uls02-uls06.html"],
        ["R60", "Capteur de niveau radar", "appareils/r60.html"],
        ["DTS01", "Détecteur de surverse", "appareils/dts01.html"],
        ["Sondes piézométriques BF", "Sondes lumineuses de niveau d’eau", "appareils/sondes-lumineuses-bf.html"] ] }
    ]
  },
  {
    id: "hydrocarbures", nom: "Hydrocarbures", desc: "Détection sans contact et mesure des HAP dissous.",
    photo: "photo-1767274714714-dda4c25c6376",
    groupes: [
      { nom: "Hydrocarbures", items: [
        ["LDI ROW", "Détecteur d’hydrocarbures sans contact", "appareils/ldi-row.html"],
        ["EnviroFlu", "Sonde HAP dissous", "appareils/enviroflu.html"] ] }
    ]
  },
  {
    id: "pluviometrie", nom: "Pluviométrie", desc: "Pluviomètres pour l’autosurveillance et le suivi des bassins versants.",
    photo: "photo-1776837048959-b7439cd9fdf7",
    groupes: [
      { nom: "Pluviomètres", items: [
        ["Pluviomètre PRO", "Pluviomètre à auget basculant, sans alimentation", "appareils/pluviometre-professionnel.html"],
        ["Pluviomètre METEO", "Pluviomètre à auget basculant, standards WMO", "appareils/pluviometre-meteo.html"] ] }
    ]
  }
];

/* Précision grisée affichée derrière le nom dans le méga-menu Appareils (choix de Hugo, 14/12/2026) */
window.MENU_PRECISION = {
  "RAVEN-EYE": "radar sans contact", "BELUGA A/V": "Doppler", "LOG’R": "Doppler portable", "PHOENIX": "radar, rivière",
  "DEBULLE": "bulle à bulle", "BUL’R2": "bulle à bulle portable", "OC90": "ultrasons ou radar",
  "TORPEE-MAG": "électromagnétique multipoint à insertion", "TORPEE-Z": "électromagnétique multipoint à insertion",
  "KATFLOW 100": "ultrasons fixe", "KATFLOW 200": "ultrasons portable", "KATFLOW 210": "ultrasons autonome",
  "FLUVIA": "courantomètre", "FloStick": "courantomètre", "RADAR-MATE 2": "radar de vitesse", "EASYFLOW": "dilution au sel",
  "SP5 DK": "conduite en charge", "SP5 ATEX": "réfrigéré, ATEX", "ECCOMAXX SP5 C": "réfrigéré", "SP5 B": "réfrigéré, péristaltique", "TP5 W": "mural, monoflacon",
  "MicroMAXX": "manuel", "P6": "compact", "TP5 P": "réfrigéré, à vide", "TP5 C": "réfrigéré, péristaltique",
  "Sondes et transmetteurs": "pH, rédox, conductivité, O₂, turbidité, MES, chlore",
  "DTR01": "voile de boue", "R812": "MES portable",
  "ULS02 / ULS06": "ultrasons", "R60": "radar", "DTS01": "surverse",
  "LDI ROW": "sans contact", "EnviroFlu": "HAP dissous"
};

/* Mots reconnus par la recherche du site en plus du nom et du type (anciens appareils, termes des clients) */
window.MOTS_RECHERCHE = {
  "Sondes et transmetteurs": "capteur électrode pH redox rédox ORP oxygène O2 conductivité turbidité MES chlore S401 DIG/N DIFF/N VG S406 S411 S423 S423/C/OPT S461 S461/LT S461/TN S461/S S461/ST S494N S315 S305 PSS3 PSS8 SPP Série 30 Série 46 Série 50 Série 80 Série 4001 analyseur DPD support porte-sonde immersion",
  "LDI ROW": "O-2311A O-2311S O-4501S O-4500S O-2301E O-4501E O-4500E ROW hydrocarbure huile pétrole gazole fioul kérosène BTEX pollution déversement film surface fluorescence UV ATEX inox",
  "Sondes piézométriques BF": "BFK BFK-FF BFM WMS-02 WMS piézo sonde lumineuse piézométrique sonore ruban nappe puits forage piézomètre température fond",
  "DTS01": "surverse déversoir trop-plein débordement mise en charge inondation présence d’eau détecteur contact autonome",
  "R60": "radar niveau 60 GHz sans contact sonde transmetteur 4-20 mA analogique RS485 Modbus RTU hauteur eau réseau assainissement poste de relevage déversoir bassin réservoir",
  "ULS02 / ULS06": "ULS 02 ULS-02 ULS 06 ULS-06 ultrason ultrasonique 4-20 mA analogique 2 fils hauteur",
  "Pluviomètre METEO": "météo météorologique WMO OMM réchauffeur chauffant neige pluie précipitations",
  "Pluviomètre PRO": "pluviomètre professionnel pluviographe auget pluie précipitations impulsion contact sec enregistreur autonome USB",
  "R812": "ROYCE 711 matières en suspension voile de boue oxygène dissous pH redox",
  "DTR01": "voile de boue fosse septique toutes eaux interface"
};

/* Le cycle de l'eau : les pages Applications. Ordre de la frise = trajet de l'eau, à partir du réseau (choix de Hugo, 24/11/2026).
   Le menu Applications suit, lui, l'ordre de priorité : window.TERRAINS_MENU. */
/* vignette : photo du menu Applications, la même que dans « Où mesurez-vous ? » sur l'accueil. Changer les deux ensemble. */
window.TERRAINS = [
  { id: "reseaux", nom: "Réseaux d’assainissement", court: "Réseaux", badge: "Cœur de métier", page: "applications/reseaux-assainissement.html", lien: "Mesurer en réseau d’assainissement",
    vignette: "https://images.unsplash.com/photo-1551516116-27394c95a55f?auto=format&fit=crop&w=300&h=200&q=72", photo: "photo-1551516116-27394c95a55f",
    texte: "Points d’autosurveillance, déversoirs d’orage, diagnostic permanent : mesurer le débit là où il n’y a ni place ni alimentation.",
    appareils: ["RAVEN-EYE", "BELUGA A/V", "LOG’R", "DTS01", "TP5 P"] },
  { id: "step", nom: "Station d’épuration", court: "Station", page: "applications/station-epuration.html", lien: "Mesurer en station d’épuration",
    vignette: "lieux/station-epuration-menu.webp", photo: "photo-1622322977767-2c71d1787205",
    texte: "Comptage en entrée et en sortie, bilans 24 h asservis au débit, voile de boue et paramètres de traitement.",
    appareils: ["DEBULLE", "OC90", "Canal Venturi AMV", "SP5 B", "DTR01", "Sondes et transmetteurs"] },
  { id: "rivieres", nom: "Rivières et milieu naturel", court: "Rivières", page: "applications/rivieres-milieu-naturel.html", lien: "Mesurer en rivière",
    vignette: "lieux/fleuve-menu.webp", photo: "photo-1543503484-ba590cb1f903",
    texte: "Jaugeage, hauteur d’eau et débit en cours d’eau, pluie sur le bassin versant. Des appareils portables pour les campagnes, fixes pour les stations.",
    appareils: ["FLUVIA", "PHOENIX", "RADAR-MATE 2", "EASYFLOW", "FloStick", "Pluviomètre PRO"] },
  { id: "souterraines", nom: "Eaux souterraines", court: "Nappes", page: "applications/eaux-souterraines.html", lien: "Mesurer une nappe ou un forage",
    vignette: "https://images.unsplash.com/photo-1786327319386-762e16cf32f1?auto=format&fit=crop&w=300&h=200&q=72&crop=focalpoint&fp-x=.56&fp-y=.75&fp-z=2", photo: "photo-1786327319386-762e16cf32f1",
    texte: "Suivi du niveau des nappes et de leur qualité, en poste fixe ou en campagne de relevés.",
    appareils: ["Sondes piézométriques BF", "Sondes et transmetteurs", "MicroMAXX"] },
  { id: "eau-potable", nom: "Eau potable", court: "Eau potable", page: "applications/eau-potable.html", lien: "Mesurer en eau potable",
    vignette: "lieux/eau-potable-menu.webp", photo: "photo-1495647688236-ed6ef40cb28b",
    texte: "Comptage sur les conduites en charge, du DN 100 au DN 2500, posé sans coupure d’eau.",
    appareils: ["TORPEE-MAG", "TORPEE-Z", "KATFLOW 100", "KATFLOW 200", "KATFLOW 210", "Sondes et transmetteurs"] },
  { id: "industrie", nom: "Industrie et process", court: "Industrie", page: "applications/industrie-process.html", lien: "Mesurer en industrie",
    vignette: "https://images.unsplash.com/photo-1513828742140-ccaa28f3eda0?auto=format&fit=crop&w=300&h=200&q=72", photo: "photo-1765218933298-dc55fdfb517a",
    texte: "Détection d’hydrocarbures avant rejet, débit en conduite de process, contrôle des effluents.",
    appareils: ["LDI ROW", "EnviroFlu", "KATFLOW 200", "TORPEE-MAG", "SP5 ATEX"] }
];
window.TERRAINS_MENU = ["reseaux", "step", "eau-potable", "rivieres", "souterraines", "industrie"];

/* Filtre « Application » de la page Appareils : ce qui s'affiche pour chaque terrain (revu avec Hugo, 31/12/2026).
   En réseau, Hugo veut tous les appareils sauf PHOENIX, TORPEE-MAG, TORPEE-Z, EASYFLOW, DTR01 et les sondes BF. */
window.APPAREILS_PAR_TERRAIN = {
  "reseaux": ["RAVEN-EYE", "BELUGA A/V", "LOG’R", "BUL’R2", "Canal Palmer-Bowlus", "Canal Venturi AMV", "OC90", "DEBULLE",
    "KATFLOW 100", "KATFLOW 200", "KATFLOW 210", "FLUVIA", "FloStick", "RADAR-MATE 2",
    "ECCOMAXX SP5 C", "SP5 ATEX", "SP5 DK", "SP5 B", "TP5 W", "P6", "TP5 P", "TP5 C", "MicroMAXX",
    "Sondes et transmetteurs", "R812", "ULS02 / ULS06", "R60", "DTS01", "LDI ROW", "EnviroFlu", "Pluviomètre PRO", "Pluviomètre METEO"],
  "step": ["RAVEN-EYE", "BELUGA A/V", "BUL’R2", "Canal Venturi AMV", "OC90", "DEBULLE", "KATFLOW 100", "KATFLOW 200", "KATFLOW 210",
    "ECCOMAXX SP5 C", "SP5 ATEX", "SP5 DK", "SP5 B", "TP5 W", "P6", "TP5 P", "TP5 C", "MicroMAXX",
    "Sondes et transmetteurs", "DTR01", "R812", "ULS02 / ULS06", "R60", "DTS01", "LDI ROW", "Pluviomètre PRO"],
  "eau-potable": ["TORPEE-MAG", "TORPEE-Z", "KATFLOW 100", "KATFLOW 200", "KATFLOW 210",
    "Sondes et transmetteurs", "ULS02 / ULS06", "R60", "Sondes piézométriques BF", "LDI ROW", "EnviroFlu"],
  "rivieres": ["RAVEN-EYE", "BELUGA A/V", "PHOENIX", "FLUVIA", "FloStick", "RADAR-MATE 2", "EASYFLOW",
    "ECCOMAXX SP5 C", "SP5 B", "TP5 W", "P6", "TP5 P", "TP5 C", "MicroMAXX",
    "Sondes et transmetteurs", "ULS02 / ULS06", "R60", "LDI ROW", "EnviroFlu", "Pluviomètre PRO", "Pluviomètre METEO"],
  "souterraines": ["RAVEN-EYE", "BELUGA A/V", "TORPEE-MAG", "KATFLOW 100", "KATFLOW 200", "KATFLOW 210", "FloStick",
    "MicroMAXX", "Sondes et transmetteurs", "R60", "Sondes piézométriques BF", "EnviroFlu", "Pluviomètre PRO", "Pluviomètre METEO"],
  "industrie": ["RAVEN-EYE", "BELUGA A/V", "BUL’R2", "Canal Palmer-Bowlus", "Canal Venturi AMV", "OC90", "DEBULLE", "TORPEE-MAG", "KATFLOW 100", "KATFLOW 200", "KATFLOW 210",
    "ECCOMAXX SP5 C", "SP5 ATEX", "SP5 DK", "SP5 B", "TP5 W", "P6", "TP5 P", "TP5 C",
    "Sondes et transmetteurs", "R812", "ULS02 / ULS06", "R60", "DTS01", "LDI ROW", "EnviroFlu"]
};

/* Secteurs commerciaux (carte des secteurs COMETEC, octobre 2026) */
window.SECTEURS = [
  { id: "nord-ouest", nom: "Benoît Paris", photo: "benoit-paris", tel: "06 43 30 29 60", mail: "benoit.paris@cometec.fr", zone: "Nord-Ouest et Île-de-France", couleur: "#3C8DBC",
    deps: "02 14 18 22 27 28 29 35 36 37 41 44 45 49 50 53 56 59 60 61 62 72 75 76 77 78 80 91 92 93 94 95" },
  { id: "est", nom: "Hugo Saccani", photo: "hugo-saccani", tel: "06 02 53 93 16", mail: "hugo.saccani@cometec.fr", zone: "Rhône-Alpes et Grand Est", couleur: "#1A4D4D",
    deps: "01 03 08 10 21 25 38 39 42 51 52 54 55 57 58 63 67 68 69 70 71 73 74 88 89 90" },
  { id: "sud-ouest", nom: "Alexis Crozatier", photo: "alexis-crozatier", tel: "07 56 01 20 67", mail: "alexis.crozatier@cometec.fr", zone: "Sud-Ouest et Outre-mer", couleur: "#E9A93A",
    deps: "*" /* tous les autres départements de métropole, et l'outre-mer */ },
  { id: "sud-est", nom: "Olivier Paillard", photo: "olivier-paillard", tel: "06 49 90 51 38", mail: "olivier.paillard@cometec.fr", zone: "Sud-Est et Export", couleur: "#8CCFC2",
    deps: "04 05 06 07 11 12 13 15 26 30 34 43 48 66 83 84 2A 2B" }
];

window.CONTACT = {
  tel: "01 48 90 40 79", telLien: "tel:+33148904079",
  mail: "contact@cometec.fr",
  rdv: "https://bookings.cloud.microsoft/book/COMETEC1@cometec.fr/"
};

/* Leasing de matériel (partenaire financier : All In Finance).
   Durées proposées dans « Composer votre devis », en années : provisoires, durée maximale à confirmer par COMETEC. */
window.LEASING = {
  partenaire: "All In Finance",
  durees: [3, 4, 5],
  page: "services/leasing.html"
};

/* Visuels du catalogue : photo détourée (assets/img/appareils/<nom>.webp)
   et, quand elle existe, une photo de terrain affichée au survol (<nom>-situ.webp).
   Source : documentations des appareils. À remplacer par les photos HD quand elles arrivent. */
window.VISUELS = {
  "RAVEN-EYE": ["raven-eye", 1], "BELUGA A/V": ["beluga-av", 1], "LOG’R": ["logr", 1],
  "DEBULLE": ["debulle", 0], "BUL’R2": ["bulr2", 1], "OC90": ["oc90", 1], "Canal Venturi AMV": ["venturi-amv", 1], "Canal Palmer-Bowlus": ["palmer-bowlus", 1],
  "TORPEE-MAG": ["torpee-mag", 1, "", "plein"], "KATFLOW 100": ["kf100", 1, "Le kit complet"], "KATFLOW 200": ["kf200", 1, "En mesure"], "KATFLOW 210": ["kf210", 1],
  "FLUVIA": ["fluvia", 1], "FloStick": ["flostick", 1], "RADAR-MATE 2": ["radar-mate-2", 1], "PHOENIX": ["phoenix", 1], "EASYFLOW": ["easyflow", 1],
  "ECCOMAXX SP5 C": ["sp5c", 0], "TP5 W": ["tp5-w", 0], "P6": ["maxx-p6", 0], "TP5 P": ["tp5-p", 0], "TP5 C": ["tp5-c", 0], "MicroMAXX": ["micromaxx", 0],
  "SP5 DK": ["sp5-dk", 0], "SP5 ATEX": ["sp5-atex", 0], "SP5 B": ["sp5b", 0],
  "Sondes et transmetteurs": ["sondes-transmetteurs", 1], "R812": ["r812", 0], "DTR01": ["dtr01", 0],
  "ULS02 / ULS06": ["uls", 0], "R60": ["r60", 0], "DTS01": ["dts01-boitier", 0], "Sondes piézométriques BF": ["sondes-bf", 0],
  "LDI ROW": ["ldi-row", 0], "EnviroFlu": ["enviroflu", 0],
  "Pluviomètre PRO": ["pluvio-pro", 1], "Pluviomètre METEO": ["pluvio-meteo", 1]
};

/* principes:debut (généré par principes.py) */
window.PRINCIPES = {
 "radar": {
  "nom": "Radar sans contact",
  "famille": "debitmetres",
  "appareils": [
   "RAVEN-EYE",
   "PHOENIX"
  ]
 },
 "doppler": {
  "nom": "Doppler immergé",
  "famille": "debitmetres",
  "appareils": [
   "BELUGA A/V",
   "LOG’R"
  ]
 },
 "bulle": {
  "nom": "Bulle à bulle",
  "famille": "debitmetres",
  "appareils": [
   "DEBULLE",
   "BUL’R2"
  ]
 },
 "canal": {
  "nom": "Canal jaugeur",
  "famille": "debitmetres",
  "appareils": [
   "Canal Venturi AMV",
   "Canal Palmer-Bowlus",
   "OC90"
  ]
 },
 "em-insertion": {
  "nom": "Électromagnétique multipoint à insertion",
  "famille": "debitmetres",
  "appareils": [
   "TORPEE-MAG",
   "TORPEE-Z"
  ]
 },
 "transit": {
  "nom": "Ultrasons à temps de transit",
  "famille": "debitmetres",
  "appareils": [
   "KATFLOW 100",
   "KATFLOW 200",
   "KATFLOW 210"
  ]
 },
 "courantometre": {
  "nom": "Courantomètre électromagnétique",
  "famille": "debitmetres",
  "appareils": [
   "FLUVIA",
   "FloStick"
  ]
 },
 "radar-vitesse": {
  "nom": "Radar de vitesse portable",
  "famille": "debitmetres",
  "appareils": [
   "RADAR-MATE 2"
  ]
 },
 "tracage": {
  "nom": "Traçage au sel",
  "famille": "debitmetres",
  "appareils": [
   "EASYFLOW"
  ]
 },
 "fixe": {
  "nom": "Préleveur fixe",
  "famille": "preleveurs",
  "appareils": [
   "ECCOMAXX SP5 C",
   "SP5 B",
   "TP5 W"
  ]
 },
 "portable": {
  "nom": "Préleveur portable",
  "famille": "preleveurs",
  "appareils": [
   "TP5 P",
   "TP5 C",
   "P6",
   "MicroMAXX"
  ]
 },
 "charge": {
  "nom": "Sur conduite en charge",
  "famille": "preleveurs",
  "appareils": [
   "SP5 DK"
  ]
 },
 "atex": {
  "nom": "Préleveur ATEX",
  "famille": "preleveurs",
  "appareils": [
   "SP5 ATEX"
  ]
 },
 "electrochimie": {
  "nom": "pH, redox, conductivité",
  "famille": "qualite",
  "appareils": [
   "Sondes et transmetteurs",
   "R812"
  ]
 },
 "oxygene": {
  "nom": "Oxygène dissous",
  "famille": "qualite",
  "appareils": [
   "Sondes et transmetteurs",
   "R812"
  ]
 },
 "optique": {
  "nom": "Turbidité, MES, voile de boue",
  "famille": "qualite",
  "appareils": [
   "Sondes et transmetteurs",
   "R812",
   "DTR01"
  ]
 },
 "chlore": {
  "nom": "Chlore",
  "famille": "qualite",
  "appareils": [
   "Sondes et transmetteurs"
  ]
 },
 "ultrasons": {
  "nom": "Ultrasons",
  "famille": "niveau",
  "appareils": [
   "ULS02 / ULS06"
  ]
 },
 "radar-niveau": {
  "nom": "Radar",
  "famille": "niveau",
  "appareils": [
   "R60"
  ]
 },
 "surverse": {
  "nom": "Détection de surverse",
  "famille": "niveau",
  "appareils": [
   "DTS01"
  ]
 },
 "piezo": {
  "nom": "Piézométrie",
  "famille": "niveau",
  "appareils": [
   "Sondes piézométriques BF"
  ]
 },
 "film": {
  "nom": "Film en surface",
  "famille": "hydrocarbures",
  "appareils": [
   "LDI ROW"
  ]
 },
 "hap": {
  "nom": "HAP dissous",
  "famille": "hydrocarbures",
  "appareils": [
   "EnviroFlu"
  ]
 },
 "auget": {
  "nom": "Auget basculant",
  "famille": "pluviometrie",
  "appareils": [
   "Pluviomètre PRO",
   "Pluviomètre METEO"
  ]
 }
};
/* principes:fin */

/* Méga-menu « Appareils » : familles par colonne (débitmètres sur deux sous-colonnes, petites familles empilées) */
window.MEGA_COLONNES = [["debitmetres"], ["preleveurs"], ["qualite", "pluviometrie"], ["niveau", "hydrocarbures"]];

/* Page LinkedIn COMETEC : adresse à fournir par Hugo (un seul endroit pour tout le site) */
window.LINKEDIN = "https://www.linkedin.com/company/cometec-sa/";

/* Ajouté à la publication par optimise.py : photos disponibles en demi-taille */
window.VARIANTES = {"appareils/ldi-row-alu":[640,1280],"appareils/ldi-row-inox":[640,1280],"appareils/ldi-row-atex":[640,1280],"appareils/sondes-wms":[550,1100],"appareils/sondes-bfm":[450,900],"appareils/sondes-bfk-ff":[450,900],"appareils/dts01-boitier":[500,1000],"appareils/r60":[576,1152],"appareils/uls-duo":[600,1200],"appareils/uls":[720,1440],"appareils/micromaxx":[709,1418],"appareils/beluga-av-situ":[450,900],"appareils/beluga-av":[450,900],"appareils/bulr2-situ":[450,900],"appareils/bulr2":[450,900],"appareils/debulle-situ":[450,900],"appareils/debulle":[450,900],"appareils/dtr01":[750,1500],"appareils/dts01":[800,1600],"appareils/easyflow-situ":[450,900],"appareils/easyflow":[450,900],"appareils/enviroflu-suspendue":[650,1300],"appareils/enviroflu":[450,900],"appareils/flostick-situ":[450,900],"appareils/flostick":[650,1300],"appareils/flostick-poignee":[550,1100],"appareils/fluvia-situ":[450,900],"appareils/fluvia":[450,900],"appareils/kf100-situ":[500,1000],"appareils/kf100":[550,1100],"appareils/kf200-situ":[500,1000],"appareils/kf200-situ2":[500,1000],"appareils/kf210-situ":[500,1000],"appareils/kf210":[457,914],"appareils/ldi-row":[650,1300],"appareils/logr-situ":[450,900],"appareils/logr":[450,900],"appareils/maxx-p6-3":[595,1190],"appareils/maxx-p6-4":[536,1073],"appareils/maxx-p6":[657,1315],"appareils/oc90-situ":[450,1400],"appareils/oc90":[450,1400],"appareils/palmer-bowlus-situ":[450,1200],"appareils/palmer-bowlus":[450,900],"appareils/phoenix-schema":[820,1640],"appareils/phoenix-situ":[450,900],"appareils/phoenix":[450,900],"appareils/pluvio-meteo-situ":[597,1194],"appareils/pluvio-meteo":[359,718],"appareils/pluvio-pro-situ":[597,1194],"appareils/pluvio-pro":[492,984],"appareils/r812":[676,1352],"appareils/radar-mate-2-situ":[450,900],"appareils/radar-mate-2":[450,900],"appareils/raven-eye/avec-niveau":[450,900],"appareils/raven-eye-schema":[451,903],"appareils/raven-eye-situ":[450,900],"appareils/raven-eye":[450,900],"appareils/sondes-bf":[450,900],"appareils/sondes-transmetteurs-situ":[450,900],"appareils/sondes-transmetteurs":[450,900],"appareils/sp5-atex":[452,904],"appareils/sp5-dk":[800,1600],"appareils/sp5c-2":[599,1198],"appareils/sp5c-3":[757,1515],"appareils/sp5c":[684,1369],"appareils/sp5b":[483,966],"appareils/torpee-mag-situ":[522,1044],"appareils/torpee-mag":[1000,2000],"appareils/tp5-c-3":[800,1600],"appareils/tp5-p-2":[535,1070],"appareils/tp5-p-3":[752,1504],"appareils/tp5-p":[792,1584],"appareils/tp5-w-2":[725,1450],"appareils/tp5-w-3":[601,1202],"appareils/tp5-w":[528,1057],"appareils/venturi-amv-situ":[450,900],"appareils/venturi-amv":[450,900],"application/pc-accueil":[640,1280],"application/pc-bilan":[640,1280],"application/pc-hydro":[640,1280],"terrain/beluga-av-collecteur":[750,1500],"terrain/beluga-av-eau-brute":[750,1500],"terrain/beluga-av-rejet":[766,1532],"terrain/beluga-av-source":[450,900],"terrain/phoenix-canal":[750,1500],"terrain/phoenix-fleuve":[600,1200],"terrain/phoenix-ouvrage":[750,1500],"terrain/phoenix-pont":[750,1500],"terrain/phoenix-riviere":[666,1333],"terrain/raven-eye-collecteur":[720,1440],"terrain/raven-eye-diagnostic":[663,1326],"terrain/raven-eye-do":[586,1172],"terrain/raven-eye-process":[800,1600],"terrain/raven-eye-reseau-1":[750,1500],"terrain/raven-eye-reseau-2":[550,1101],"terrain/raven-eye-reseau-3":[550,1100],"terrain/raven-eye-sofrel":[562,1125],"terrain/raven-eye-step-2":[597,1194],"terrain/torpee-mag-chambre":[750,1500],"terrain/torpee-mag-eau-brute":[800,1600],"terrain/torpee-mag-pompage":[562,1125],"terrain/torpee-mag-reservoir-1":[600,1200],"terrain/torpee-mag-sectorisation":[562,1125]};
