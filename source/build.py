import base64, json, sys
VERSION='2.15.0'
B24JS='\n'.join(open(f).read() for f in ['b24core.js','b24model.js','b24out.js','b24.js']).replace('%%B24TPL%%',base64.b64encode(open('b24/annexe4.xlsx','rb').read()).decode())  # bilan 24 h réglementaire
s=open('src.html').read().replace('%%B24HTML%%',open('b24.html').read()).replace('%%VERSION%%',VERSION).replace('%%APP%%',open('app.js').read()+'\n'+B24JS).replace('%%DEMO%%',open('demo.json').read()).replace('%%FRDEP%%',open('geo/fr_dep.json').read()).replace('%%HYDEMO%%',__import__('json').dumps(open('hydro/demo_fluvia.csv').read()))
logo='data:image/png;base64,'+base64.b64encode(open('logo_new.png','rb').read()).decode()
for _k in ['base','wave','o']: s=s.replace('%%HUB_'+_k.upper()+'%%','data:image/png;base64,'+base64.b64encode(open('hub/l_'+_k+'.png','rb').read()).decode())  # logo d'accueil en 3 calques animés
import os
ex=open('example.json').read() if os.path.exists('example.json') else 'null'  # exemple facultatif (données client, non publié)
s0=s.replace('%%LOGO%%',logo).replace('%%EXAMPLE%%','null')
s=s.replace('%%LOGO%%',logo).replace('%%EXAMPLE%%','null')  # plus de données client : la démo SITE TEST les remplace
cdn=('<script src="https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js"></script>\n'
     '<script src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js"></script>\n'
     '<script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"></script>\n'
     '<script src="https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js"></script>')
open('dist/artifact.html','w').write(s.replace('%%LIBS%%',cdn))
def inline(path):
    js=open(path).read().replace('</script','<\\/script')
    return '<script>'+js+'</script>'
libs=inline('node_modules/echarts/dist/echarts.min.js')+'\n'+inline('node_modules/jszip/dist/jszip.min.js')+'\n'+inline('node_modules/jspdf/dist/jspdf.umd.min.js')+'\n'+inline('node_modules/exceljs/dist/exceljs.min.js')
body=s.replace('%%LIBS%%',libs)
fav='data:image/png;base64,'+base64.b64encode(open('favicon-64.png','rb').read()).decode()
head='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" type="image/png" href="'+fav+'"><style>:root{color-scheme:light dark}body{margin:0}[hidden]{display:none!important}img{max-width:100%}</style></head><body>'
open('dist/COMETEC_Bilan_exemple.html','w').write(head+body+'</body></html>')
open('dist/COMETEC_Bilan.html','w').write(head+s0.replace('%%LIBS%%',libs)+'</body></html>')
print('ok')

# ---------- Version web installable (à déposer sur un site en HTTPS) ----------
import os, shutil, json, hashlib
web='dist/web'; shutil.rmtree(web,ignore_errors=True); os.makedirs(web+'/icons')
for f in ['icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon-64.png']: shutil.copy(f,web+'/icons/'+f)
whead=('<!doctype html><html lang="fr"><head><meta charset="utf-8">'
 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
 '<meta name="theme-color" content="#1A4D4D"><meta name="description" content="COMETEC : les outils COMETEC pour l\'instrumentation des eaux (bilans BUL\'R2, documentations, simulateur de débit, rapports de contrôle RAVEN-EYE)">'
 '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" href="icons/favicon-64.png">'
 '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'
 '<style>:root{color-scheme:light dark}body{margin:0}[hidden]{display:none!important}img{max-width:100%}</style></head><body>')
open(web+'/index.html','w').write(whead+s0.replace('%%LIBS%%',libs)+'</body></html>')
manifest={"name":"COMETEC","short_name":"COMETEC","description":"Les outils COMETEC pour l'instrumentation des eaux : bilans BUL'R2, documentations, simulateur de débit, rapports de contrôle RAVEN-EYE","lang":"fr","start_url":"./","scope":"./","display":"standalone","background_color":"#F2F5F5","theme_color":"#1A4D4D",
 "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icons/icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}],
 "file_handlers":[{"action":"./","accept":{"text/csv":[".csv"],"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[".xlsx"]}}]}
open(web+'/manifest.webmanifest','w').write(json.dumps(manifest,ensure_ascii=False,indent=2))
h=hashlib.sha1(open(web+'/index.html','rb').read()).hexdigest()[:8]
sw=f"""// Application COMETEC {VERSION} – fonctionnement hors ligne
const CACHE='cometec-bilan-{VERSION}-{h}';
const FILES=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon-64.png'];
self.addEventListener('install',e=>{{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())) }});
self.addEventListener('activate',e=>{{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())) }});
// réseau d'abord (pour avoir toujours la dernière version), cache si pas d'Internet
self.addEventListener('fetch',e=>{{ if(e.request.method!=='GET') return;
  const same=new URL(e.request.url).origin===location.origin;
  // même origine : toujours revalider auprès du serveur (pas de copie en cache HTTP), pour recevoir les mises à jour tout de suite
  const req=same?new Request(e.request.url,{{cache:'no-cache',credentials:'same-origin'}}):e.request;
  e.respondWith(fetch(req).then(r=>{{ const copy=r.clone(); if(r.ok&&new URL(e.request.url).origin===location.origin) caches.open(CACHE).then(c=>c.put(e.request,copy)); return r }}).catch(()=>caches.match(e.request,{{ignoreSearch:true}}).then(r=>r||caches.match('index.html')))) }});
"""
open(web+'/sw.js','w').write(sw)
shutil.copy('LISEZMOI_web.txt',web+'/LISEZMOI.txt')
shutil.copytree('docs',web+'/docs')
os.makedirs(web+'/lib/pdfjs',exist_ok=True)  # lecteur PDF (chargé seulement à l'ouverture d'une documentation sur téléphone)
for _f in ['pdf.min.js','pdf.worker.min.js']: shutil.copy('node_modules/pdfjs-dist/legacy/build/'+_f,web+'/lib/pdfjs/'+_f)  # documentations PDF (rubrique « Nos produits »), servies à côté de l'application
print('web ok',VERSION,h)

# ---------- Version client hors ligne (exécutable Windows) : sans constat RAV-TRACK, sans installation web ----------
cli='dist/client'; shutil.rmtree(cli,ignore_errors=True); os.makedirs(cli)
chead=('<!doctype html><html lang="fr"><head><meta charset="utf-8">'
 '<meta name="viewport" content="width=device-width,initial-scale=1"><title>COMETEC</title>'
 '<link rel="icon" type="image/png" href="'+fav+'">'
 '<style>:root{color-scheme:light dark}body{margin:0}[hidden]{display:none!important}img{max-width:100%}'
 '#hubCtrl,#ctrl,#hubInstall,#btnInstall,.hub-sub.cmt-esp,.hub-tools.cmt-esp{display:none!important}</style>'
 '<script>window.CMT_LOCAL=1;window.CMT_CLIENT=1</script></head><body>')
cs=s0.replace('%%LIBS%%',libs)
_e='<h3 class="hub-sub">Espace COMETEC</h3>\n    <div class="hub-tools">'
assert _e in cs, 'bloc Espace COMETEC introuvable'
cs=cs.replace(_e,'<h3 class="hub-sub cmt-esp">Espace COMETEC</h3>\n    <div class="hub-tools cmt-esp">')
open(cli+'/index.html','w').write(chead+cs+'</body></html>')
shutil.copytree('docs',cli+'/docs')
os.makedirs(cli+'/lib/pdfjs',exist_ok=True)
for _f in ['pdf.min.js','pdf.worker.min.js']: shutil.copy('node_modules/pdfjs-dist/legacy/build/'+_f,cli+'/lib/pdfjs/'+_f)
print('client ok',VERSION)
