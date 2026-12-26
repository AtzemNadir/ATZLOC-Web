'use strict';
const hu = {
 skip:'Ugrás a tartalomra',navWorkflow:'Hogyan működik?',navPrinciples:'Technológia',navDevelopment:'Fejlesztés',navAlpha:'Alfa előnézet',navSupport:'Támogatás',navSupportContact:'Támogatás és kapcsolat',navPartnership:'Együttműködés',
 heroStatus:'AKTÍV FEJLESZTÉS ALATT',heroSubtitle:'AI-támogatott PC-játékfordítás és játékmagyarítás',heroTitle:'Játssz a saját<br><em>nyelveden.</em>',heroLead:'AI-támogatott asztali alkalmazás PC-játékok honosításához. Válassz egy támogatott játékot, csatlakoztasd az AI-fiókodat, és bízd az ATZLOC-ra a technikai folyamatot.',ctaWorkflow:'A folyamat bemutatása',ctaStatus:'Fejlesztési állapot',heroNote:'Saját AI-fiók. Saját játékfájlok. Egyszerűbb fordítás.',concept:'Felületi koncepció • illusztratív előnézet',conceptShort:'Tervezett felület',altWorkspace:'Az ATZLOC fordítási munkaterének felületi koncepciója',altServices:'Az AI-csatlakoztatási képernyő koncepciója',
 strip1:'Saját AI-fiók',strip2:'Helyi feldolgozásra épül',strip3:'Biztonságos folytatásra tervezve',
 workflowKicker:'A JÁTÉKTÓL A FORDÍTÁSIG',workflowTitle:'Kevesebb bonyodalom.<br>Több játék.',workflowIntro:'A cél egy végigvezetett folyamat, amelyhez nem kell programozói tudás, kézi promptolás vagy több AI-előfizetés.',
 step1Title:'Csatlakoztasd az AI-t',step1Desc:'Használd a már meglévő, megfelelő AI-fiókodat.',step2Title:'Válaszd ki a játékot',step2Desc:'A fájlok, a formátum és a célnyelv azonosítása.',step3Title:'Fordíts és ellenőrizz',step3Desc:'Vezérelt folyamat haladásjelzéssel és ellenőrzéssel.',
 step1Caption:'A kezdéshez egy támogatott AI csatlakoztatása szükséges.',step2Caption:'A telepített, támogatott játék kiválasztása és felmérése.',step3Caption:'A fordítás és az ellenőrzés egy munkafolyamatban.',
 techKicker:'A MŰKÖDÉS ALAPJAI',techTitle:'AI a nyelvhez.<br>Kód minden máshoz.',techIntro:'Az ATZLOC célja a honosítás teljes folyamatának vezérlése, nem minden művelet átadása a nyelvi modellnek.',
 tech1Title:'Célzott kontextus',tech1Desc:'A releváns fogalmak és a környező szöveg segítik a helyes fordítást a teljes projekt ismételt beolvasása nélkül.',tech2Title:'Fordítási memória',tech2Desc:'A megfelelő, ellenőrzött fordítások újrahasznosítása, ahol a kontextus ezt megengedi.',tech3Title:'A játék szerkezetének védelme',tech3Desc:'A formátumfüggő feldolgozás és az ellenőrzések célja a vezérlőkódok, változók és fájlszerkezet megőrzése.',tech4Title:'Megszakítások kezelése',tech4Desc:'A folyamat a haladás megőrzésére és a megszakítások vagy szolgáltatói limitek utáni biztonságos folytatásra épül.',
 demoKicker:'EGY RÖVID PÉLDA',demoTitle:'A jelentés számít.<br>Ahogyan minden jelölés is.',demoIntro:'A játékfordításban nemcsak a szavakat kell megőrizni. A nevek, helyőrzők és formázás a játék működésének fontos részei lehetnek.',demoNote:'Kitalált szemléltető példa, nem élő AI-fordítás és nem teljesítménymérés.',exampleLabel:'Szemléltető szövegsor',exampleState:'A szerkezet megmaradt',sourceLabel:'FORRÁS',targetLabel:'CÉL',exampleFoot:'A példában mindkét változónév változatlan.',
 devStatus:'ALFA ELŐTT',devTitle:'Gondosan építjük.<br>Kiadás előtt teszteljük.',devIntro:'Az ATZLOC aktív fejlesztés alatt áll. A következő mérföldkő a stabil, teljes fordítási folyamat, majd a valódi felhasználókkal végzett zárt alfa.',devNote:'Ezen az előnézeten még nincs nyilvános letöltés, fizetős licenc vagy alfa-jelentkezés. A kiadási dátumot és kompatibilitást a tesztelés után közöljük.',
 navRoadmap:'Ütemterv',navDevlog:'Fejlesztési napló',
 currentKicker:'JELENLEGI FEJLESZTÉSI CÉL',lastUpdated:'Utolsó frissítés:',seeRoadmap:'A teljes ütemterv',dataError:'Néhány fejlesztési adat jelenleg nem érhető el. Kérjük, nézz vissza később.',
 roadmapKicker:'ÜTEMTERV',roadmapTitle:'Mérföldkövek,<br>nem százalékok.',roadmapIntro:'Nyisd le a mappákat, és nézd meg, mi működik már, és mit kell még tesztelnünk. Az aktuális mérföldkövet nyitva találod.',
 st_planned:'Tervezett',st_planned_d:'Későbbre ütemezve, a munka még nem kezdődött el.',st_in_progress:'Folyamatban',st_in_progress_d:'Most készül vagy tesztelés alatt áll.',st_implemented:'Megvalósítva',st_implemented_d:'Elkészült, de még nincs teljesen igazolva.',st_verified:'Igazolva',st_verified_d:'Tesztek vagy valós ellenőrzések megerősítették.',st_available:'Elérhető',st_available_d:'A felhasználók számára kiadva.',
 philoKicker:'PROJEKTFILOZÓFIA',philoQuote:'„A felhasználó az ATZLOC-ot irányítja.<br>Az ATZLOC irányítja az AI-t.”',philo1Title:'Egy AI elég',philo1Desc:'A cél a teljes folyamat egyetlen támogatott AI-fiókkal.',philo2Title:'Egyszerű használat',philo2Desc:'Végigvezetett lépések promptok, szkriptek és fájlbűvészkedés helyett.',philo3Title:'Független natív alkalmazás',philo3Desc:'Asztali program, amely a saját fájljaidon, a saját gépeden dolgozik.',philo4Title:'Ellenőrzött honosítás',philo4Desc:'A fordítások szerkezetét és minőségét ellenőrizzük, mielőtt a játékba kerülnek.',philoNote:'Ezek fejlesztési célok. Egy funkciót csak igazolás után írunk le elérhetőként.',
 devlogKicker:'FEJLESZTÉSI NAPLÓ',devlogTitle:'Hírek<br>a műhelyből.',devlogIntro:'A legfrissebb bejegyzés, a korábbiak pedig a fejlesztési napló oldalán.',devlogReadEntry:'A teljes bejegyzés',devlogAllLink:'Összes fejlesztési bejegyzés',devlogArchive:'Korábbi bejegyzések',
 ariaRoadmap:'Ütemterv mérföldkövei',ariaDevlog:'Legfrissebb fejlesztési bejegyzés',ariaArchive:'Korábbi fejlesztési bejegyzések',ariaLegend:'Állapotok jelentése',
 supportKicker:'A PROJEKT TÁMOGATÁSA',supportTitle:'Segíts közelebb hozni<br><em>a játékokat mindenkihez.</em>',supportIntro:'Az ATZLOC egy független, aktív fejlesztés alatt álló projekt. Ha számodra is fontos, hogy a játékok honosítása elérhetőbbé váljon, önkéntes támogatásoddal segítheted a fejlesztést és a tesztelést.',supportPaypal:'Támogatás PayPalon',supportNote:'A támogatás teljesen önkéntes. Nem vásárlás, nem licenc, nem alfa-meghívó, és nem jelent ígéretet kiadási időpontra.',supportUseTitle:'Mire fordítható a támogatásod?',support1Title:'Fejlesztés és kompatibilitás',support1Desc:'Fájlformátum-adapterek, automatizálás és egyszerűbb kezelhetőség.',support2Title:'Tesztelés és minőség',support2Desc:'AI-fordítási mérések, valódi játékokkal végzett ellenőrzések és stabilitás.',support3Title:'A projekt infrastruktúrája',support3Desc:'Tárhely, fejlesztési erőforrások és az ATZLOC működéséhez szükséges eszközök.',
 partnershipTitle:'Dolgozzunk együtt.',partnershipIntro:'Szívesen egyeztetünk játékfejlesztőkkel, honosítási szakemberekkel, technológiai partnerekkel és támogatókkal, akiknek hozzánk hasonlóan fontos a játékok hozzáférhetőbbé tétele. Az ATZLOC jelenleg is fejlesztés alatt áll.',partnershipContact:'Együttműködési megkeresések',contactSend:'E-mail küldése',contactCopy:'E-mail-cím másolása',contactCopied:'E-mail-cím a vágólapra másolva.',contactCopyFailed:'A másolás nem sikerült. Jelöld ki és másold ki a fenti e-mail-címet.',
 faqKicker:'JÓ TUDNI',faqTitle:'Gyakran ismételt<br>kérdések.',q1:'Minden játékkal működik az ATZLOC?',a1:'Nem. A kompatibilitás a játékmotortól, fájlformátumtól és az elérhető adapterektől függ. A játék és verzió támogatását honosítás előtt ellenőrizni kell.',q2:'Több AI-fiókra van szükségem?',a2:'A tervezett alapfolyamat egyetlen megfelelő, csatlakoztatott AI-fiókkal működik. Több szolgáltató használata opcionális. A limitek és költségek a szolgáltatótól függenek.',q3:'Ez egy online fordítószolgáltatás?',a3:'Az ATZLOC asztali honosítási projekt. A helyi folyamat készíti elő és kezeli a játékfájlokat; a fordításhoz szükséges szöveg és kontextus a kiválasztott AI-szolgáltatóhoz kerülhet.',q4:'Már letölthetem a programot?',a4:'Nyilvánosan még nem. A projekt stabilizálása zajlik. A szélesebb elérhetőség előtt zárt tesztelést tervezünk.',footerText:'Független játék-honosítási projekt.', navFaq:'GYIK',navHome:'Főoldal',howPageLink:'A folyamat részletes bemutatása',faqPageLink:'Ugrás a GYIK oldalra',
 howKicker:'HOGYAN MŰKÖDIK AZ ATZLOC?',howTitle:'AI-támogatott PC-játékfordítás,<br><em>végigvezetett folyamattal.</em>',howLead:'Az ATZLOC egy AI-támogatott asztali alkalmazás PC-játékok honosításához. Válassz egy támogatott játékot, csatlakoztasd a saját AI-fiókodat, és bízd az ATZLOC-ra a technikai folyamatot — programozói tudás, kézi promptolás és több AI-előfizetés nélkül.',
 howStepsTitle:'Három lépés a játéktól a fordításig',howStep1Text:'Használd a már meglévő, megfelelő AI-fiókodat. A tervezett alapfolyamat egyetlen csatlakoztatott AI-fiókkal működik; több szolgáltató használata opcionális, a limitek és költségek a szolgáltatótól függenek.',
 howStep2Text:'A telepített, támogatott játék kiválasztása és felmérése: a fájlok, a formátum és a célnyelv azonosítása. A kompatibilitás a játékmotortól, fájlformátumtól és az elérhető adapterektől függ, ezért a játék és verzió támogatását honosítás előtt ellenőrizni kell.',
 howStep3Text:'Vezérelt folyamat haladásjelzéssel és ellenőrzéssel. A fordítások szerkezetét és minőségét ellenőrizzük, mielőtt a játékba kerülnek, a folyamat pedig a haladás megőrzésére és a megszakítások vagy szolgáltatói limitek utáni biztonságos folytatásra épül.',
 howHandlesTitle:'Mit kezel az ATZLOC helyetted?',howHandlesIntro:'Az ATZLOC célja a honosítás teljes folyamatának vezérlése, nem minden művelet átadása a nyelvi modellnek: AI a nyelvhez, kód minden máshoz.',
 enginesTitle:'Támogatott motorok, támogatási szintek és nyílt eszközök',enginesIntro:'Minden motorbejegyzés kifejezett licenckaput és formátum-ellenőrzést kap a fordítási visszaépítés előtt.',
 engBuiltInTitle:'Beépített adapterek (kinyerés és visszaépítés)',engBuiltInDesc:'Unreal (.locres), Unity (TextAsset/MonoBehaviour), Godot (.pck), Ren\'Py (.rpa/.rpy), CRIWARE (.cpk), Void (.index/.resources), RGG (.par), 4A Engine (.lng/.vfx), Source Engine (.vpk/KeyValues), Clausewitz (localisation/*.yml), RPG Maker MV/MZ (data/*.json és RGSS csak olvasva), Creation Engine (.strings/.dlstrings/.ilstrings és BSA/BA2 fejléc-olvasó) és szövegtáblák (.json/.csv/.tsv/.po).',
 engExtTitle:'Engedélyezett külső és helyi eszközök',engExtDesc:'Unreal PAK/IoStore (repak/retoc, MIT/Apache-2.0) és opcionális helyi CPU/QA modulok: CTranslate2 INT8 (MIT) + OPUS-MT/HPLT/MADLAD-400 (Apache-2.0; nem kereskedelmi NLLB kizárva), Hunspell/Nuspell (LGPL-3.0) és helyi LanguageTool.',
 engStoreTitle:'Csak olvasó könyvtárfelismerés',engStoreDesc:'Helyi, csak olvasó játékfelismerés a Steam, Epic Games, GOG, Heroic, Xbox / Microsoft Store (védett WindowsApps figyelmeztetéssel), EA App, Ubisoft Connect, itch.io, Battle.net, Lutris és Bottles áruházakhoz.',
 howLimitsTitle:'Kompatibilitás és korlátok',howLimitsText:'Az ATZLOC nem minden játékkal működik. Egy formátum vagy platform csak valós fájlokon végzett ellenőrzés után számít támogatottnak, és a funkciókat csak igazolás után írjuk le elérhetőként. Ez asztali honosítási projekt, nem online fordítószolgáltatás: a helyi folyamat készíti elő és kezeli a játékfájlokat, a fordításhoz szükséges szöveg és kontextus pedig a kiválasztott AI-szolgáltatóhoz kerülhet.',
 howStatusTitle:'Jelenlegi állapot',howStatusText:'Az ATZLOC aktív fejlesztés alatt áll, alfa előtti állapotban. Nyilvános letöltés, fizetős licenc vagy alfa-jelentkezés még nincs; a következő mérföldkő a stabil, teljes fordítási folyamat, majd a valódi felhasználókkal végzett zárt alfa. A kiadási dátumot és kompatibilitást a tesztelés után közöljük.',
 howNextTitle:'További kérdések',howNextText:'A leggyakoribb kérdésekre — kompatibilitás, AI-fiókok, letöltés — a GYIK oldal válaszol. A fejlesztés állását az ütemterv és a fejlesztési napló mutatja a főoldalon.',
 faqPageKicker:'GYAKRAN ISMÉTELT KÉRDÉSEK',faqPageTitle:'Kérdések az<br><em>ATZLOC-ról.</em>',faqPageLead:'Kompatibilitás, AI-fiókok, letöltés és támogatás — a leggyakoribb kérdések az AI-támogatott PC-játékfordításról és az ATZLOC jelenlegi állapotáról.',
 q5:'A támogatás vásárlás vagy licenc?',a5:'Nem. A támogatás teljesen önkéntes, és nem vásárlás, nem licenc, nem alfa-meghívó, és nem jelent ígéretet kiadási időpontra.',
 q6:'Hogyan léphetek kapcsolatba a projekttel?',a6:'Együttműködési és partneri megkereséseket a contact@atzloc.com címen fogadunk. Szívesen egyeztetünk játékfejlesztőkkel, honosítási szakemberekkel, technológiai partnerekkel és támogatókkal.',
 faqNextTitle:'Hogyan működik mindez?',faqNextText:'A folyamat lépéseit — AI-csatlakoztatás, játékválasztás, fordítás és ellenőrzés — a Hogyan működik oldal mutatja be részletesen.',
 breadcrumbHome:'Főoldal',breadcrumbHow:'Hogyan működik?',breadcrumbFaq:'GYIK'
};
const en = {}; const enSource=document.getElementById('i18n-en');
if(enSource)Object.assign(en,JSON.parse(enSource.textContent));else document.querySelectorAll('[data-t]').forEach(el=>{en[el.dataset.t]=el.innerHTML;});
Object.assign(en,{contactCopied:'Email address copied to clipboard.',contactCopyFailed:'Copy failed. Select and copy the email address above.',step2Caption:'Select and inspect an installed, supported game.',step3Caption:'Translation and review within one managed workflow.',altWorkspace:'ATZLOC localization workspace design concept',altServices:'AI connection screen design concept',ariaRoadmap:'Roadmap milestones',ariaDevlog:'Latest development update',ariaArchive:'Archived development updates',ariaLegend:'Status meanings'});
const steps=[
 {src:'/assets/services.webp',caption:'step1Caption',en:'AI connection screen design concept',hu:'Az AI-csatlakoztatási képernyő koncepciója'},
 {src:'/assets/choose-game.webp',caption:'step2Caption',en:'Game selection screen design concept',hu:'A játékválasztó képernyő koncepciója'},
 {src:'/assets/workspace.webp',caption:'step3Caption',en:'Localization workspace design concept',hu:'A fordítási munkaterület koncepciója'}
];
let lang='en', active=0, devData=null, devFailed=false;
const STATUSES=['planned','in_progress','implemented','verified','available'];
// Devlog entry pages (registry: tools/pages.mjs); homepage entries link to them.
const DEVLOG_PATHS={'2026-12-22-package-safety':['/devlog/restoring-original-game-files/','/hu/devlog/eredeti-jatekfajlok-visszaallitasa/'],'2026-12-16-offline-pretranslation':['/devlog/offline-pre-translation-desktop-app/','/hu/devlog/offline-eloforditas-asztali-alkalmazas/'],'2026-12-14-efficient-localization':['/devlog/efficient-text-extraction-ai-translation/','/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/'],'2026-12-13-automated-validation':['/devlog/automated-desktop-app-validation/','/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/'],'2026-12-13-website-live':['/devlog/atzloc-com-website-live/','/hu/devlog/atzloc-com-weboldal-elerheto/']};
const excerptOf=text=>String(text).split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÖŐÚÜŰ])/)[0].trim();
const isDate=v=>{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const date=new Date(v+'T00:00:00Z');
 return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===v;
};
const pick=(o,l)=>o&&typeof o==='object'&&typeof o[l]==='string'&&o[l].trim()?o[l]:null;
function fmtDate(v){try{return new Intl.DateTimeFormat(lang==='hu'?'hu-HU':'en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));}catch{return v;}}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
const bilingual=o=>Boolean(pick(o,'en')&&pick(o,'hu'));
const validId=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{1,63}$/.test(v);
const evidenceRequired=status=>status==='verified'||status==='available';
function validRoadmapItem(i){
 return Boolean(i&&validId(i.id)&&STATUSES.includes(i.status)&&bilingual(i.title)&&bilingual(i.description)&&(!evidenceRequired(i.status)||bilingual(i.evidence)));
}
function validDevlogEntry(e){return Boolean(e&&validId(e.id)&&isDate(e.date)&&bilingual(e.title)&&bilingual(e.body));}
function uniqueValid(items,valid,ids=new Set()){
 return (Array.isArray(items)?items:[]).filter(i=>{
  if(!valid(i)||ids.has(i.id))return false;
  ids.add(i.id);return true;
 });
}
function safeUrl(value){
 if(typeof value!=='string'||!value.startsWith('https://'))return null;
 try{const url=new URL(value);return url.protocol==='https:'&&url.hostname&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
function safeLink(link,l){const url=safeUrl(link&&link.url),label=pick(link&&link.label,l);if(!url||!label)return null;const a=el('a','text-link',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function showFallback(section,on){const f=document.querySelector(section+' [data-fallback]');if(f)f.hidden=!on;}
function renderDevelopment(){
 const dict=lang==='hu'?hu:en, roadmapEl=document.querySelector('#roadmap-list'), devlogEl=document.querySelector('#devlog-list');
 const archive=document.querySelector('#devlog-archive'), archiveList=document.querySelector('#devlog-archive-list'), archiveCount=document.querySelector('#devlog-archive-count');
 if(!roadmapEl||!devlogEl||!archive||!archiveList||!archiveCount)return;
 const opened=new Set([...archiveList.querySelectorAll('details[open]')].map(e=>e.parentElement.id));
 const folders=new Map([...roadmapEl.querySelectorAll('details')].map(e=>[e.parentElement.id,e.open]));
 roadmapEl.replaceChildren();devlogEl.replaceChildren();archiveList.replaceChildren();
 const d=devData&&typeof devData==='object'&&devData.schema===1?devData:{};
 const ids=new Set(),items=uniqueValid(d.roadmap,validRoadmapItem,ids);
 const entries=uniqueValid(d.devlog,validDevlogEntry,ids).sort((a,b)=>b.date.localeCompare(a.date));
 items.forEach(i=>{
  const li=el('li','roadmap-item'+(i.id===d.current?' current':'')),body=el('details');li.id='m-'+i.id;
  body.open=folders.get(li.id)??(i.id===d.current);
  const head=el('summary','roadmap-head');head.append(el('strong',null,pick(i.title,lang)),el('span','status status-'+i.status,dict['st_'+i.status]));
  body.append(head);const desc=pick(i.description,lang);if(desc)body.append(el('p',null,desc));
  const ev=(i.status==='verified'||i.status==='available')?pick(i.evidence,lang):null;if(ev)body.append(el('p','evidence',ev));
  const a=safeLink(i.link,lang);if(a)body.append(a);
  li.append(body);roadmapEl.append(li);
 });
 entries.forEach((e,index)=>{
  const li=el('li',index===0?'devlog-entry':'archive-entry'),t=el('time',null,fmtDate(e.date)),body=el('div',index===0?null:'archive-body');t.dateTime=e.date;li.id='log-'+String(e.id||e.date);
  const title=pick(e.title,lang),txt=pick(e.body,lang),a=safeLink(e.link,lang);
  const entryPaths=DEVLOG_PATHS[e.id];
  const readP=entryPaths?el('p'):null;
  if(readP){const read=el('a','text-link',dict.devlogReadEntry||'Read the full update');read.href=entryPaths[lang==='hu'?1:0];read.dataset.pathEn=entryPaths[0];read.dataset.pathHu=entryPaths[1];readP.append(read);}
  if(index===0){
   body.append(el('h3',null,title));if(txt)body.append(el('p',null,txt));if(a)body.append(a);if(readP)body.append(readP);
   li.append(t,body);devlogEl.append(li);
  }else{
   const detail=el('details'),summary=el('summary');summary.append(t,el('span','archive-title',title));detail.append(summary);
   if(txt)body.append(el('p',null,excerptOf(txt)));if(a)body.append(a);if(readP)body.append(readP);detail.append(body);
   detail.open=opened.has(li.id);li.append(detail);archiveList.append(li);
  }
 });
 archive.hidden=entries.length<=1;
 archiveCount.textContent=String(Math.max(0,entries.length-1));
 if(archive.hidden)archive.open=false;
 const cur=items.find(i=>i.id===d.current&&i.status==='in_progress');
 document.querySelector('#current-title').textContent=cur?pick(cur.title,lang):'';
 document.querySelector('#current-desc').textContent=cur?(pick(cur.description,lang)||''):'';
 const up=document.querySelector('#current-updated');if(cur&&isDate(d.updated)){up.dateTime=d.updated;up.textContent=fmtDate(d.updated);up.parentElement.hidden=false;}else{up.parentElement.hidden=true;}
 const invalidRoadmap=!Array.isArray(d.roadmap)||items.length!==d.roadmap.length;
 const invalidDevlog=!Array.isArray(d.devlog)||entries.length!==d.devlog.length;
 showFallback('#development',devFailed||!cur||!isDate(d.updated));
 showFallback('#roadmap',devFailed||invalidRoadmap||!items.length);
 showFallback('#devlog',devFailed||invalidDevlog||!entries.length);
}
function loadDevelopment(){
 fetch('/development.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();})
 .then(d=>{devData=d;devFailed=false;}).catch(()=>{devData=null;devFailed=true;}).finally(renderDevelopment);
}
const isHome=['/','/hu/','/index.html','/hu/index.html'].includes(location.pathname);
const pageLang=document.documentElement.lang==='hu'?'hu':'en';
const queryLang=new URLSearchParams(location.search).get('lang');
lang=pageLang;
if(queryLang==='en'||queryLang==='hu')lang=queryLang;
else if(pageLang==='en'){try{const saved=localStorage.getItem('atzloc-language');const cookieLang=(document.cookie.match(/(?:^|;\s*)atzloc_lang=(en|hu)(?:;|$)/)||[])[1];const picked=saved||cookieLang;if(picked==='hu'||picked==='en')lang=picked;else{const langs=navigator.languages||[navigator.language||'en'];if(langs.some(v=>/^hu\b/i.test(String(v))))lang='hu';}}catch{}}
function selectStep(index,focus=false){
 active=index;const tabs=[...document.querySelectorAll('[data-step]')];tabs.forEach((t,i)=>{t.classList.toggle('active',i===index);t.setAttribute('aria-selected',String(i===index));t.tabIndex=i===index?0:-1;});
 const info=steps[index], img=document.querySelector('#workflow-image'), cap=document.querySelector('#workflow-caption');
 if(!img||!cap||!document.querySelector('#workflow-panel'))return;
 img.src=info.src;img.alt=info[lang];cap.dataset.t=info.caption;cap.textContent=(lang==='hu'?hu:en)[info.caption];document.querySelector('#workflow-panel').setAttribute('aria-labelledby','tab-'+index);if(focus)tabs[index].focus();
}
const contactCopyButton=document.querySelector('#copy-contact-email');
const contactEmail=document.querySelector('#contact-email');
const contactCopyStatus=document.querySelector('#contact-copy-status');
let contactCopyState=null;
function renderContactCopyStatus(){
 if(!contactCopyStatus)return;
 const dict=lang==='hu'?hu:en;
 contactCopyStatus.textContent=contactCopyState?dict[contactCopyState]:'';
}
async function copyContactEmail(){
 try{
  if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
  await navigator.clipboard.writeText(contactEmail.textContent.trim());
  contactCopyState='contactCopied';
 }catch{
  contactCopyState='contactCopyFailed';
 }
 renderContactCopyStatus();
}
if(contactCopyButton&&contactEmail&&contactCopyStatus){contactCopyButton.addEventListener('click',copyContactEmail);contactCopyButton.hidden=false;}
function syncStructuredData(l,dict){
 const node=document.querySelector('script[type="application/ld+json"]');if(!node)return;
 try{
  const data=JSON.parse(node.textContent),graph=Array.isArray(data['@graph'])?data['@graph']:[];
  const base='https://atzloc.com'+(l==='hu'?'/hu/':'/');
  for(const item of graph){
   if(item['@type']==='WebSite')item.inLanguage=l==='hu'?['hu','en']:['en','hu'];
   if(item['@type']==='SoftwareApplication'){
    item['@id']=base+'#software';item.url=base;item.inLanguage=l;
    item.description=l==='hu'
     ?'AI-támogatott asztali alkalmazás PC-játékok honosításához: csatlakoztasd a saját AI-fiókodat, válassz egy támogatott játékot, és futtasd a vezérelt fordítási folyamatot szerkezeti és minőségi ellenőrzésekkel.'
     :'AI-assisted desktop tool for localizing PC games: connect your own AI account, select a supported game, and run a managed translation workflow with structure and quality checks.';
   }
   if(item['@type']==='FAQPage'){
    item['@id']=base+'#faq';item.url=base+'#faq';item.inLanguage=l;
    item.mainEntity=[1,2,3,4].map(n=>({'@type':'Question',name:dict['q'+n],acceptedAnswer:{'@type':'Answer',text:dict['a'+n]}}));
   }
  }
  node.textContent=JSON.stringify(data,null,2);
 }catch{}
}
function setLanguage(l){
 lang=l;const dict=l==='hu'?hu:en;document.documentElement.lang=l;document.title=l==='hu'?'ATZLOC — AI-támogatott játékfordítás és játékmagyarítás':'ATZLOC — AI-assisted PC game translation';
 document.querySelectorAll('[data-t]').forEach(el=>{if(dict[el.dataset.t]!=null)el.innerHTML=dict[el.dataset.t];});
 document.querySelectorAll('[data-alt]').forEach(el=>{if(dict[el.dataset.alt])el.alt=dict[el.dataset.alt];});
 document.querySelectorAll('[data-aria]').forEach(el=>{if(dict[el.dataset.aria])el.setAttribute('aria-label',dict[el.dataset.aria]);});
 document.querySelectorAll('[data-lang]').forEach(b=>{if(b.dataset.lang===l)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
 const path=l==='hu'?'/hu/':'/';const params=new URLSearchParams(location.search);params.delete('lang');const search=params.toString()?'?'+params.toString():'';
 if(location.pathname!==path||location.search!==search){try{history.replaceState(null,'',path+search+location.hash);}catch{}}
 const canon=document.querySelector('link[rel=canonical]');if(canon)canon.href='https://atzloc.com'+path;
 document.querySelectorAll('a[data-path-en][data-path-hu]').forEach(a=>a.setAttribute('href',l==='hu'?a.dataset.pathHu:a.dataset.pathEn));
 syncStructuredData(l,dict);
 try{localStorage.setItem('atzloc-language',l);}catch{}try{document.cookie='atzloc_lang='+encodeURIComponent(l)+'; Path=/; Max-Age=31536000; SameSite=Lax';}catch{}renderContactCopyStatus();selectStep(active);if(devData||devFailed)renderDevelopment();
}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;if(!isHome){try{localStorage.setItem('atzloc-language',b.dataset.lang);}catch{}try{document.cookie='atzloc_lang='+encodeURIComponent(b.dataset.lang)+'; Path=/; Max-Age=31536000; SameSite=Lax';}catch{}return;}e.preventDefault();setLanguage(b.dataset.lang);}));
document.querySelectorAll('[data-step]').forEach(b=>{b.addEventListener('click',()=>selectStep(Number(b.dataset.step)));b.addEventListener('keydown',e=>{let i=active;if(e.key==='ArrowDown'||e.key==='ArrowRight')i=(i+1)%3;else if(e.key==='ArrowUp'||e.key==='ArrowLeft')i=(i+2)%3;else if(e.key==='Home')i=0;else if(e.key==='End')i=2;else return;e.preventDefault();selectStep(i,true);});});
const menu=document.querySelector('.menu-toggle'), nav=document.querySelector('nav');
if(menu&&nav)menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
if(nav)nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav&&nav.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus();}});
if(isHome){setLanguage(lang);loadDevelopment();}
