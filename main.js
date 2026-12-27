import {startSound,impactSound,silence,volume,tick,stop} from './audio.js';
import {initial,step,clamp,goal} from './flight.mjs';
import {freeFlight,flyFree} from './solo.mjs';
import {createWorld} from './world.js';
const $=id=>document.getElementById(id), q=s=>document.querySelector(s);
const set=(id,value)=>$(id).textContent=value;
const label=(id,value)=>{$(id).title=value;$(id).setAttribute('aria-label',value)};
const bind=(id,fn)=>$(id).onclick=fn;
function read(key,defaultValue){try{return JSON.parse(localStorage.getItem('as2-'+key))??defaultValue}catch{return defaultValue}}
function store(key,value){try{localStorage.setItem('as2-'+key,JSON.stringify(value))}catch{}}
let cockpitPref=read('cockpit',false),lastWind=9,lastRain=1,changedWeather=false;
let metric=read('metric',false);
let en=read('en',false),windy=read('wind5',true),dusk=read('time5',2),hints=read('hints',false),stats=read('stats',{count:0,wins:0,top:[]});
const t=(az,english)=>en?english:az;
const upper=str=>str.toLocaleUpperCase(en?'en':'az');
const keys=new Set(), stick={x:0,y:0};
let f,draw,mode='home',dialog='',first=false,last=0,raf=0,record=[],braking=false,attempt=0;
let jet=read('fleet3',2),sound=false,heightUntil=0,alertUntil=0,resultTime=0;
const approach=()=>jet===3?146:jet===2?121:jet?138:66;
const modelName=()=>jet===3?'F-16 Fighting Falcon':jet===2?'Gulfstream G550':jet?'Airbus A320':'Cessna 172';
function selectAircraft(value){
 jet=value;if(jet!==3&&setup.map===8)setup.map=4;store('fleet3',jet);translate()
}
const hangar=()=>t('Anqar','Hangar');
const rank=()=>t('Sıralama','Rankings');
const controls=()=>t('İdarəetmə','Controls');
const startText=()=>t('Uçuşa başla','Start flight');
import {modes} from './modes.js';
let setup={map:4,precip:0,wind:windy?9:0};
const picker=modes(t,v=>{setup=v;lastRain=v.precip||1;lastWind=v.wind||9;dusk=v.clock;windy=v.wind>0;start()},()=>jet===3);
const windText=()=>setup.wind?setup.wind+' kt':windy?t('Dəyişkən · 7–10 kt','Variable · 7–10 kt'):t('Sakit · 0 kt','Calm · 0 kt');
const weather=()=>dusk===.52?t("Sübh","Dawn"):dusk===2?t('Gecə','Night'):dusk?t('Axşam','Dusk'):t('Gündüz','Daylight');
function changeLanguage(){en=!en;store('en',en);translate()}
const live=location.protocol==='https:'||location.port==='8482';
const player=read('pilotKey',crypto.randomUUID().replaceAll('-',''));
store('pilotKey',player);
const pilot=$('pilot'),fallback='Pilot-'+player.slice(0,6).toUpperCase();
let flightName=read('alias',fallback),renamePending=false;
pilot.value=flightName;
pilot.addEventListener('input',()=>pilot.setCustomValidity(''));
pilot.addEventListener('focus',()=>{if(pilot.value===fallback)pilot.select()});
$('league').hidden=!live;
$('invite').onclick=async()=>{
 const url=location.origin+'/';
 try{await navigator.clipboard.writeText(url);set('invite',t('Kopyalandı ✓','Copied ✓'))}
 catch{prompt(t('Linki kopyala','Copy link'),url)}
};
let log=[],requestId=0,boardState=null,notice='',pending=null;
const baku=()=>new Date(Date.now()+14400000);
function labelLeague(){
 set('pilotLabel',t('Sıralamada görünən ad','Public pilot name'));
 set('invite',t('Linki kopyala','Copy link'));
}
async function updateBoard(payload={}){
 const id=++requestId,model=jet;
 if(renamePending&&!payload.log)payload={...payload,name:flightName};
 try{
  const res=await fetch('/api/board',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({player,jet,...payload}),signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error();
  const data=await res.json();
  if(id!==requestId||model!==jet)return;
  if(payload.name===flightName)renamePending=false;
  boardState=data;
  if(payload.log){
   const own=data.rows.find(r=>r.mine);
   notice=own?t('Günün ən yaxşı nəticən','Your daily best')+' · #'+own.pos+' · '+own.score+'/100':'';
   pending=null
  }
 }catch{
  if(id!==requestId||model!==jet)return;
  boardState={error:true};
  if(payload.log)notice=t('Nəticə göndərilmədi. Sıralamanı açıb yenidən yoxla.','Upload failed. Open rankings to retry.')
 }
 set('onlineResult',notice);
 if(dialog==='rank')renderPanel()
}
function rankings(){
 if(!boardState)return [t('Sıralama yüklənir…','Loading rankings…'),[]];
 if(boardState.error)return [t('Bağlantı alınmadı. Yenidən yoxla.','Connection failed. Try again.'),[]];
 const rows=boardState.rows.map(r=>['#'+r.pos+'  '+r.name+(r.mine?t(' (sən)',' (you)'):'')+' · '+r.sink+' fpm · '+r.dist+' m',r.score+'/100']);
 const msg=modelName()+' · '+boardState.day+' · '+t('Bakı vaxtı ilə 00:00','00:00 Baku time')+'\n'+(rows.length?t('Xal bərabərdirsə, daha yumşaq eniş, sonra daha qısa məsafə qalib gəlir.','Ties favor softer landings, then shorter stops.'):t('Günün ilk uğurlu enişini et!','Make the first landing of the day!'));
 return [msg,rows]
}
setInterval(()=>{if(live&&dialog==='rank'&&!pending)updateBoard()},20000);


function translate(){
 labelLeague();
 set('distanceLabel',t('Zolağın başlanğıcından','From runway start'));
 document.documentElement.lang=en?'en':'az';document.title='AeroSim · '+t('Sınaq uçuşu','Test flight');
 $('language').innerHTML=en?'AZ <span>/</span> <strong>EN</strong>':'<strong>AZ</strong> <span>/</span> EN';
 label('language',t('Switch to English','Azərbaycan dilinə keç'));
 q('.brand').textContent=t('Uçuş simulyatoru','Flight simulator');
 q('.helptext').textContent=controls();label('help',controls());
 label('full',document.fullscreenElement?t('Tam ekrandan çıx','Exit fullscreen'):t('Tam ekran','Fullscreen'));
 q('article .over').textContent=t('SINAQ UÇUŞU','TEST FLIGHT');
 $('locale').value=en?'EN':'AZ';
 q('article p').textContent=jet===3?t('Tək mühərrikli qırıcı. Zolağa 146 düyünlə yaxınlaş, enişdə burnu yüngülcə qaldır.','Single-engine fighter. Approach at 146 kt and gently raise the nose before touchdown.'):jet===2?t('Zolağa sağdan və ya soldan yaxınlaş. Enişdən əvvəl mərkəz xəttinə düzəl.','Approach from the left or right. Line up with the centerline before touchdown.'):jet?t('İki mühərrikli sərnişin təyyarəsi. Enişdən sonra əks dartıdan istifadə et.','A twin-engine airliner. Use reverse thrust after touchdown.'):t('Təyyarəni zolağın mərkəzinə yumşaq endir və mümkün qədər qısa məsafədə saxla.','Land gently on the centerline and stop as close to the runway threshold as you can.');
 const group=(sel,values)=>document.querySelectorAll(sel).forEach((el,i)=>el.textContent=values[i]);
 group('.specs small',t(['Çətinlik','Yaxınlaşma','Qanad açımı','Zolaq'],['Difficulty','Approach','Wingspan','Runway']));
 $('home').classList.toggle('falcon',jet===3);$('home').classList.toggle('airbus',jet===true);$('home').classList.toggle('g550',jet===2);q('article h1').textContent=modelName();
 $('fighter').setAttribute('aria-pressed',jet===3);$('trainer').setAttribute('aria-pressed',!jet);$('airliner').setAttribute('aria-pressed',jet===true);$('gulf').setAttribute('aria-pressed',jet===2);
 $('fleet').setAttribute('aria-label',t('Təyyarə seçimi','Aircraft selection'));

 q('.specs>div:nth-child(2) strong').textContent=approach()+' kt';
 set('runLength',jet===true?'2 400 m':'1 200 m');
 q('.specs>div:nth-child(3) strong').textContent=jet===3?'10 m':jet===2?t('28,5 m','28.5 m'):jet?t('35,8 m','35.8 m'):'11 m';
 set('easy',jet===3?t('Ekspert','Expert'):jet===2?t('Çətin','Hard'):jet?t('Orta','Medium'):t('Asan','Easy'));set('startLabel',startText());
 group('footer small',t(['Məkan','Eniş zolağı','Günün vaxtı','Külək'],['Location','Runway','Time of day','Wind']));
 group('footer b',[picker.places()[setup.map],setup.map===2?(jet===true?'09 · 1 800 m':'09 · 900 m'):jet===true?'09  ·  2 400 m':'09  ·  1 200 m',weather(),windText()]);
 group('#tele small',t(['SÜRƏT','HÜND.','V/S','KÜLƏK'],['SPEED','ALT','V/S','WIND']));
 set('gas',t('QAZ','THROTTLE'));set('idle',t('BOŞ GEDİŞ','IDLE'));set('brake',t('ƏYLƏC','BRAKE'));
 label('homeSound',soundText());$('homeSound').setAttribute('aria-pressed',sound);
 $('waves').style.display=sound?'':'none';$('muted').style.display=sound?'none':'';
 label('range',t('Qaz','Throttle'));label('stick',t('İdarəetmə qolu','Joystick'));label('pause',t('Ayarlar və fasilə','Settings and pause')+' (Esc)');
 label('close',t('Bağla','Close'));label('how',controls());label('cup',rank());label('prefs',t('Ayarlar','Settings'));label('stats',t('Statistika','Statistics'));
 set('hangar','← '+upper(hangar()));set('retry',t('YENİDƏN CƏHD ET','TRY AGAIN'));set('replay',t('TƏKRAR İZLƏ','REPLAY'));set('ranking',upper(rank()));
 q('#playing b').textContent=t('TƏKRAR','REPLAY');set('quit',t('Bağla','Close'));set('restartPlay',t('Əvvəldən','Restart'));set('viewPlay',t('Kamera','Camera'));

 group('#tele em',metric?['km/h','m','m/s','km/h']:['kt','ft','fpm','kt']);
 set('switchLang',t('Dil · AZ → EN','Language · EN → AZ'));set('day',t('Vaxt · ','Time · ')+weather());


 set('secondary','← '+hangar());cameraText();
 if(mode==='result')outcomeText();if(mode==='brief')briefing();
 if(dialog)renderPanel();
}
function cameraText(){
 const text=first?t('Xarici görünüş','External'):t('Kokpit','Cockpit');
 q('#camera span').textContent=text;label('camera',text+' (C)');$('cockpit').hidden=!first
}
function helpRows(){return [
 [t('Burnu qaldır / aşağı sal','Pitch up / down'),'W   S'],[t('Sola / sağa yönəl','Steer left / right'),'A   D'],
 [t('Qazı artır / azalt','Throttle up / down'),'↑   ↓'],[t('Əyləci basılı saxla','Hold brake'),'↓ / Space'],
 [t('Kameranı dəyiş','Switch camera'),'C'],[t('Fasilə / davam et','Pause / resume'),'Esc']
]}
function soundText(){return t('Səs · ','Sound · ')+(sound?t('Açıq','On'):t('Bağlı','Off'))}
function settingsView(){
 function toggle(id,title,desc,on){
  const el=$(id);el.setAttribute('aria-checked',String(on));
  el.querySelector('strong').textContent=title;el.querySelector('small').textContent=desc
 }
 toggle('sound',t('Səs','Sound'),t('Mühərrik, təkər və hündürlük səsləri','Engine, wheels and altitude callouts'),sound);
 toggle('flightGuide',t('Eniş göstəricisi','Landing guidance'),t('Zolağın mərkəzi və eniş bucağı · I','ILS alignment and glide path · I'),ils);
 toggle('windMode',t('Külək','Wind'),setup.wind?windText():t('Sakit hava','Calm air'),!!setup.wind);
 toggle('rainMode',t('Yağıntı','Precipitation'),t(['Yağıntısız','Yağış','Qar'],['Dry','Rain','Snow'])[setup.precip],!!setup.precip);
 toggle('hints',t('İpucları','Hints'),t('Uçuş zamanı idarəetmə tövsiyələri','Show control tips in flight'),hints);
 set('unitLabel',t('Ölçü vahidləri','Units'));set('cameraLabel',t('Kamera','Camera'));
 const inside=mode==='paused'?first:cockpitPref;
 for(const [id,title,active] of [
  ['units',t('Aviasiya · kt, ft','Aviation · kt, ft'),!metric],['metricOpt',t('Metrik · km/saat, m','Metric · km/h, m'),metric],
  ['externalOpt',t('Kənardan','External'),!inside],['cockpitOpt',t('Kokpit','Cockpit'),inside]
 ]){set(id,title);$(id).setAttribute('aria-pressed',active)}
}
function renderPanel(){
 let rows=[],heading='',msg='',btn=t('Geri','Back'),action=closePanel;
 const settings=dialog==='prefs'||dialog==='pause';$('panel').classList.toggle('settingsPanel',settings);if(settings)settingsView();
 $('soundCredit').hidden=!settings;$('options').hidden=!settings;$('secondary').hidden=dialog!=='pause';
 switch(dialog){
 case 'help':case 'pause':case 'prefs':
  heading=settings?t('Ayarlar','Settings'):controls();
  if(dialog==='help'){
   msg=t('Sola və ya sağa yönəlmək üçün qolu çək. İki ağ və iki qırmızı işıq düzgün eniş bucağını göstərir. Son 13 futda W düyməsini basılı saxla. Təkərlər yerə dəyəndə əyləci bas.','Drag the stick to steer. Two white and two red lights indicate the target glide path. Hold W below 13 ft, then brake on touchdown.');
   if(jet)msg=t('İki ağ və iki qırmızı işığı izlə. 20 futda W ilə burnu azca qaldır. RETARD elanında qazı sıfıra endir, yerə toxunanda əyləci bas.','Aim for two white and two red lights. Raise the nose gently at 20 ft. At RETARD, bring thrust to idle. Brake on touchdown.');
   if(jet===3)msg=t('20 futda burnu azca qaldır və qazı kəs. Zolağa toxunanda əyləci saxla.','At 20 ft, flare gently and idle the throttle. Hold the brake on touchdown.');
   else if(jet)msg+=t(' Spoylerlər avtomatik açılır. Əyləci saxlayanda 60 kt-dan yuxarı əks dartı qoşulur.','Spoilers deploy automatically. Hold the brake above 60 kt for reverse thrust.');
   msg=msg.replaceAll('↑','W')+t(' ↓ basılı qalanda qaz azalır, yerdə əyləc işə düşür. S yalnız burnu aşağı salır. STALL siqnalı səssiz rejimdə də işləyir.','Hold ↓ to reduce power and brake on the ground. The STALL alarm stays on even when muted.');
   msg=t('Sol düyməni basılı saxlayıb qolu çək. Dairədən kənarda da idarə edə bilərsən. ','Hold the left mouse button and drag the stick, even outside the circle. ')+msg.replace('Sola və ya sağa yönəlmək üçün qolu çək. ','').replace('Drag the stick to steer. ','');
   rows=[...helpRows(),[t('Eniş göstəricisi','Landing guidance'),'I · ILS'],[t('Kameranı döndər','Orbit camera'),'Q / E'],[t('Yenidən başla','Restart'),'R']];
  }
  if(mode==='paused'){btn=t('Davam et','Resume');action=resume}
  if(mode==='home'){btn=startText();action=()=>{hidePanel();picker.show()}}
  break;
 case 'stats':
  heading=t('Statistika','Statistics');msg=t('Bu brauzerdə tamamlanmış uçuşlar','Completed flights in this browser');
  rows=[[t('Cəhdlər','Attempts'),stats.count],[t('Uğurlu enişlər','Successful landings'),stats.wins],[t('Uğur faizi','Success rate'),Math.round(stats.wins/Math.max(1,stats.count)*100)+'%'],[t('Ən yaxşı nəticə','Best score'),stats.top.length?stats.top[0].score+' / 100':'—']];break;
 case 'rank':{
  if(live){
   heading=t('Gündəlik sıralama','Daily rankings');
   [msg,rows]=rankings();
   if(boardState?.error){btn=t('Yenidən yoxla','Try again');action=()=>updateBoard(pending||{})}
   break
  }
  const today=daily().data.top;
  heading=rank();msg=today.length?modelName()+t(' · Bu gün bu brauzerdə ən yaxşı 5 eniş',' · Today’s top 5 on this browser'):t('İlk uğurlu enişindən sonra nəticən burada görünəcək.','Complete your first landing to appear here.');
  rows=today.map((r,i)=>['#'+(i+1)+'   ·   '+(r.jet===3?'F-16':r.jet===2?'G550':r.jet?'A320':'C172')+'   ·   '+r.id+'   ·   '+r.dist+' m',r.score+' / 100']);break;
 }
 case 'error':
  heading=t('3D görüntü açılmadı','3D view unavailable');msg=t('WebGL 2 dəstəyi olan brauzerdə yenidən yoxla.','Try a browser with WebGL 2 support.');action=home;
 }
 set('title',heading);set('message',msg);$('message').hidden=!msg;
 $('list').replaceChildren(...rows.map(([key,val])=>{
 const el=document.createElement('div'),value=document.createElement(settings?'kbd':'b');value.textContent=val;el.append(key,value);return el
 }));
 set('primary',btn);bind('primary',action);
}
function openPanel(name){
 if(live&&name==='rank'){boardState=null;updateBoard(pending||{})}
 clear();dialog=name;$('home').inert=$('flight').inert=true;$('layer').hidden=false;
 renderPanel();$('panel').scrollTop=0;$('primary').focus({preventScroll:true})
}
function hidePanel(){dialog='';$('home').inert=$('flight').inert=false;$('layer').hidden=true}
function closePanel(){if(mode==='paused')resume();else if(dialog==='error')home();else hidePanel()}
function changeMode(next){
 activeOrbit?.dispose();activeOrbit=null;$('freeLook').hidden=true;
 $('flight').classList.remove('impact');cancelAnimationFrame(raf);clear();hidePanel();mode=next;
 $('inspection').hidden=mode!=='inspect';$('brief').hidden=mode!=='brief';$('home').hidden=mode!=='home';$('flight').hidden=mode==='home';$('outcome').hidden=mode!=='result';$('controls').hidden=mode!=='fly'&&mode!=='paused';$('playing').hidden=mode!=='replay';
 $('controls').classList.toggle('screening',mode==='replay');
 if(mode==='replay')$('controls').hidden=false;
}
function home(){stop();changeMode('home');translate()}
let ils=read('ils',false),dayRun=null;
function daily(){
 const now=baku(),date=now.toISOString().slice(0,10),id=Math.floor(+now/86400000);
 const key='daily-'+(jet===3?'falcon':jet===2?'gulf':jet?'jet':'prop');
 let data=read(key,null);
 if(!data||data.date!==date)data={date,number:id%365+1,tries:0,top:[]};
 return {data,key}
}
function clockText(){
 const d=baku(),mid=new Date(d);mid.setUTCHours(24,0,0,0);
 const mins=Math.ceil((mid-d)/60000);
 return Math.floor(mins/60)+t(' SA ',' H ')+String(mins%60).padStart(2,'0')+t(' DƏQ',' MIN')
}
function briefing(){
 const {data}=daily(),now=baku();
 $('showJet').hidden=!jet;set('showJet',t('3D baxış','3D view'));
 set('backHome','← '+upper(hangar()));
 set('bSound',soundText());$('bSound').setAttribute('aria-pressed',sound);
 set('typeName',modelName().toUpperCase()+'   /   RWY 09   ·   '+approach()+' KT');
 $('mission').innerHTML=t('Zolağın mərkəzinə yumşaq en. Tam xal üçün ilk <strong>'+goal(jet)+' m</strong> daxilində dayan.','Land gently on the centerline. For full points, stop within the first <strong>'+goal(jet)+' m</strong>.');
 const fields=[upper(hangar()),t('TARİX','DATE'),t('YENİ UÇUŞA','NEXT FLIGHT')];
 const values=['#'+data.number,now.getUTCDate()+' '+t('YAN FEV MAR APR MAY İYN İYL AVQ SEN OKT NOY DEK','JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC').split(' ')[now.getUTCMonth()],clockText()];
 document.querySelectorAll('#dayRow div').forEach((el,i)=>{el.children[0].textContent=fields[i];el.children[1].textContent=values[i]});
 set('aptName',picker.places()[setup.map]+' · '+(jet===true?2400:1200)*(setup.map===2?.75:1)+' m');
 set('mapChange',t('Uçuş şəraitini dəyiş','Change conditions'));
 set('day',t('Vaxt · ','Time · ')+weather());
 set('tries',weather()+t(['',' · Yağış',' · Qar'],['',' · Rain',' · Snow'])[setup.precip]+'   ·   '+t('Bu gün '+data.tries+' cəhd',data.tries+(data.tries===1?' attempt today':' attempts today')));
 set('bWind',setup.wind+' KT');q('#windRose svg').style.opacity=windy?1:.2;q('#windRose svg').style.transform='rotate('+(-approachSide*77)+'deg)';
 const practice=jet===3&&setup.map===8;
 $('freeFlight').hidden=!practice;
 set('freeFlight',t('Sərbəst uçuş  ·  Akrobatika','Free Flight  ·  Aerobatics'));
 set('takeControl',practice?t('ENİŞ','LANDING'):t('UÇ','FLY'));set('bRank',upper(rank()));set('bStats',t('STATİSTİKA','STATISTICS'));
 set('bHow',t('NECƏ OYNAMALI','HOW TO PLAY'));set('bSettings',t('AYARLAR','SETTINGS'));
 $('mission').prepend(approachSide>0?t('Sağdan başlayırsan. Sola dön. ','Starting on the right. Turn left. '):t('Soldan başlayırsan. Sağa dön. ','Starting on the left. Turn right. '));
 const captions=t(['BURUN','YATIŞ','QAZ','KAMERA','ILS','DÖNDƏR','TƏKRAR'],['PITCH','BANK','POWER','CAMERA','ILS','ORBIT','RETRY']);
 $('quick').innerHTML=['WS','AD','↑↓','C','I','QE','R'].map((v,i)=>'<div>'+[...v].map(k=>'<kbd>'+k+'</kbd>').join('')+'<small>'+captions[i]+'</small></div>').join('');
}
function retryFlight(){if(f?.free){practiceFlight();return}setup=picker.resolve();windy=setup.wind>0;dusk=setup.clock;start()}
function conditions(){return {map:setup.map,precip:setup.precip,windKt:setup.wind,windy,wind:setup.wind}}
let approachSide=1,entry=0;
function start(){
 if(mode!=="inspect"){
  approachSide=Math.random()<.5?-1:1;
  entry=entry?1+(entry+Math.floor(Math.random()*2))%3:1+Math.floor(Math.random()*3)
 }
 pending=null;notice='';set('onlineResult','');requestId++;
 stop();first=false;changeMode('brief');$('sheet').scrollTop=0;
 f={...initial(jet,approachSide,entry),...conditions(),preview:true};briefing();
 try{draw??=createWorld($('view'));draw(f,false,dusk)}
 catch(e){console.error(e);home();openPanel('error');return}
 let prev=-1;
 function preview(now){
  if(mode!=='brief')return;
  if(now-prev>65){f.t=now/1000;draw(f,false,dusk);prev=now}
  raf=requestAnimationFrame(preview)
 }
 raf=requestAnimationFrame(preview)
}
bind('leaveJet',start);
bind('showJet',()=>{
 changeMode('inspect');
 const orbit={az:-2.22,el:.197,zoom:1.02};
 f={...initial(jet,approachSide),...conditions(),x:0,h:0,s:520,pitch:0,v:0,power:0,ground:true,inspect:orbit};
 $('modelHeading').innerHTML=jet===3?'F-16 <span>FIGHTING FALCON</span>':jet===2?'GULFSTREAM <span>G550</span>':'AIRBUS <span>A320</span>';
 const pane=$('inspection');
 set('leaveJet',t('← Geri','← Back'));
 let auto=false,pointer=null,prev=performance.now();
 const views=[['360°',0,0],[t('Ön','Front'),Math.PI,.115],[t('Yan','Side'),-Math.PI/2,.088],[t('Üst','Top'),0,1.568],['−'],['+']];
 $('angles').replaceChildren(...views.map(([label,a,b],i)=>{
  const btn=document.createElement('button');btn.textContent=label;
  btn.onclick=()=>{
   if(i===0)auto=!auto;
   else if(i>3)orbit.zoom=clamp(orbit.zoom*(i===4?1.2:1/1.2),.55,1.85);
   else{orbit.az=a;orbit.el=b;auto=false;orbit.zoom=1}
  };return btn
 }));
 pane.onpointerdown=e=>{
  if(e.target.closest('button')||pointer)return;
  pane.setPointerCapture(e.pointerId);pointer=e;auto=false
 };
 pane.onpointermove=e=>{
  if(pointer?.pointerId!==e.pointerId)return;
  orbit.az-=(e.clientX-pointer.clientX)*.009;orbit.el=clamp(orbit.el+(e.clientY-pointer.clientY)*.007,-.04,1.568);pointer=e
 };
 pane.onlostpointercapture=()=>{pointer=null};
 pane.onwheel=e=>{e.preventDefault();orbit.zoom=clamp(orbit.zoom*Math.exp(e.deltaY*.001),.55,1.85)};
 function render(now){
  if(mode!=='inspect')return;
  if(auto)orbit.az+=Math.min(now-prev,70)*.00032;
  prev=now;f.t=now/1000;$('angles').firstChild.setAttribute('aria-pressed',auto);
  draw(f,false,0);raf=requestAnimationFrame(render)
 }
 render(prev)
});
function practiceFlight(){
 if(jet!==3||setup.map!==8)return;
 f=freeFlight(conditions());first=cockpitPref;record=[];log=[];pending=null;changedWeather=false;
 $('heightCue').hidden=$('warning').hidden=true;startSound(3,sound);cameraText();resume()
}
bind('freeFlight',practiceFlight);
function launch(){
 log=[];
 const typed=pilot.value.trim();
 const cleaned=typed.normalize('NFC').replace(/[^-\p{L}\p{N}_ ]/gu,'').trim().slice(0,16);
 if(typed&&!cleaned){
  pilot.setCustomValidity(t('Ad üçün hərf və ya rəqəm yaz.','Enter a pilot name with letters or numbers.'));
  pilot.reportValidity();return
 }
 pilot.value=cleaned||fallback;
 flightName=pilot.value;
 store('alias',flightName);pilot.blur();
 if(live){renamePending=true;updateBoard({name:flightName})}
 dayRun=daily();dayRun.data.tries++;store(dayRun.key,dayRun.data);
 changedWeather=false;first=cockpitPref;f={...initial(jet,approachSide,entry),...conditions(),sweep:0};heightUntil=alertUntil=0;$('heightCue').hidden=$('warning').hidden=true;startSound(jet,sound);record=[{...f}];cameraText();resume()
}
$('briefLogo').append(q('.logo').cloneNode(true));
bind('takeControl',launch);bind('backHome',home);bind('bSound',()=>$('sound').click());
for(const [key,name] of Object.entries({bRank:'rank',bStats:'stats',bHow:'help',bSettings:'prefs'}))bind(key,()=>openPanel(name));
setInterval(()=>{if(mode==='brief')briefing();if(mode==='result')resetText()},15000);
function resetText(){set('resetDay','#'+daily().data.number+' · '+t('Gündəlik sıralamanın yenilənməsinə ','Daily rankings reset in ')+clockText())}

function attachFreeLook(){
 if(!f.free||mode!=='fly')return;
 const surface=$('freeLook');
 surface.hidden=first;
 activeOrbit?.dispose();
 activeOrbit=first?null:replayOrbit(surface,()=>0,0,f.look);
}
function resume(){volume(sound);changeMode('fly');attachFreeLook();hud();last=performance.now();raf=requestAnimationFrame(frame)}
function pause(){
 if(mode==='replay'){showResult();return}
 if(mode!=='fly')return;
 silence();changeMode('paused');openPanel('pause')
}
function conclude(){
 attempt=++stats.count;
 if(f.end==='ok'){
  if(live){pending={name:flightName,windy:record[0].windy,map:f.map,windKt:record[0].windKt,precip:record[0].precip,side:f.side,entry:f.entry,log};set('onlineResult',t('Eniş yoxlanılır…','Checking landing…'));updateBoard(pending)}
  stats.wins++;stats.top.push({id:attempt,jet,score:f.score,dist:Math.round(f.s)});
  dayRun.data.top.push(stats.top.at(-1));dayRun.data.top.sort((a,b)=>b.score-a.score||a.dist-b.dist);
  dayRun.data.top=dayRun.data.top.slice(0,5);if(dayRun.data.date===daily().data.date)store(dayRun.key,dayRun.data);
  stats.top.sort((a,b)=>b.score-a.score||a.dist-b.dist);stats.top.length=Math.min(stats.top.length,5);
 }
 store('stats',stats);showResult()
}
function outcomeText(){
 const ok=f.end==='ok';
 resetText();const reasons={
  wing:f.strike?(f.strike.tree?t('Qanad ağaca dəydi.','The wing struck a tree.'):t('Qanad maneəyə dəydi.','The wing struck an obstacle.')):t('Qanad yerə toxundu. Enişdən əvvəl qanadları düzləndir.','Wing strike. Level the wings before touchdown.'),
  overrun:t('Zolaq bitdi. Daha tez en və yerə dəyəndə əyləci bas.','You ran out of runway. Touch down earlier and brake immediately.'),
  course:t('Zolaqdan uzaqlaşdın. Mərkəz işıqlarını izlə.','You flew off course. Follow the approach lights.'),
  short:t('Zolağa çatmamış yerə dəydin.','You hit the ground before the runway.'),
  outside:t('Zolaqdan kənara endin.','You touched down outside the runway.'),
  tail:f.tailAngle?t('Əsas təkərlər yerə dəyəndən sonra burun çox qalxdı və quyruq zolağa sürtündü.','The tail scraped the runway after main gear contact.'):t('Quyruq zolağa dəydi. Enişdə burun çox yuxarı idi.','The tail struck the runway. The nose was too high at touchdown.'),
  gear:f.brokenSide?t('Bir tərəfdə əsas şassi sındı.','One main gear collapsed.'):f.gearSpeed?t('Yüksək sürətdə əsas şassi zərbəyə tab gətirmədi.','Main gear collapsed during a high-speed touchdown.'):t('Zərbədən şassi sındı. Yerə toxunmazdan əvvəl enmə sürətini azalt.','The landing gear collapsed on impact. Reduce your descent rate before touchdown.'),
  fast:t('Sürət çox yüksək idi. 66 kt ilə yaxınlaş.','You landed too fast. Approach at 66 kt.'),
  excursion:t('Zolaqdan çıxdın. Əyləci basarkən mərkəz xəttini izlə.','You veered off the runway. Follow the centerline while braking.')
 };
 set('attempt',t('UÇUŞ  ·  CƏHD ','FLIGHT  ·  ATTEMPT ')+dayRun.data.tries+'     /     '+modelName().toUpperCase());
 set('verdict',ok?t('UĞURLU ENİŞ','LANDED'):t('ENİŞ ALINMADI','LANDING FAILED'));
 set('reason',ok?f.score+t(' / 100 xal  ·  Dayanma məsafəsi ',' / 100 points  ·  Stopped at ')+Math.round(f.s)+' m':reasons[f.end].replace('66 kt',approach()+' kt').replace('13 ',jet?'20 ':'13 '));
 const data=$('landingData');data.replaceChildren();data.hidden=!f.touch;
 $('summary').hidden=ok;
 $('card').classList.toggle('smooth',ok&&!!f.butter);
 if(ok&&f.hard)set('verdict',t('SƏRT ENİŞ','HARD LANDING'));
 if(f.end==='wing')set('verdict',t('QANAD QIRILDI','WING BROKEN'));
 if(f.end==='tail')set('verdict',t('QUYRUQ ZƏRBƏSİ','TAIL STRIKE'));
 if(f.end==='gear')set('verdict',t('ŞASSİ SINDI','GEAR COLLAPSE'));
 if(ok&&f.butter)set('verdict','BUTTER LANDING');
 if(f.touch){
  const d=f.touch;
  const metrics=[
   [t('Şaquli sürət','Vertical speed'),'−'+Math.round(d.sink*196.85)+' fpm'],
   [t('Təxmini yük','Est. load'),d.g.toFixed(2)+' G'],
   [t('Mərkəzdən','Offset'),d.offset.toFixed(1)+' m'],
   [t('Eniş sürəti','Airspeed'),Math.round(d.v*1.94384)+' kt'],
   [t('Toxunma nöqtəsi','Touchdown'),Math.round(d.s)+' m'],
   f.end==='tail'?[t('Burun bucağı','Pitch at tail strike'),Math.round(f.tailAngle??d.angle)+'°']:
   f.skid?[t('Sürünmə məsafəsi','Slide distance'),Math.round(f.s-d.s)+' m']:
   [t('Əyləc məsafəsi','Braking dist.'),f.brakeStart==null?'—':Math.round(f.s-f.brakeStart)+' m']
  ];
  for(const [name,value] of metrics){
   const cell=document.createElement('div'),num=document.createElement('b');
   cell.textContent=name;num.textContent=value;cell.append(num);data.append(cell)
  }
 }
 set('summary',ok?t('Mərkəzdən yayınma ','Centerline offset ')+f.touch.offset.toFixed(1)+' m  ·  '+Math.round(f.touch.sink*196.85)+' fpm':t('Cəhdlər ','Attempts ')+stats.count+t('   ·   Uğurlu enişlər ','   ·   Landings ')+stats.wins);
 set('best',stats.top.length?t('ŞƏXSİ REKORD   ','PERSONAL BEST   ')+stats.top[0].score+' / 100':t('İLK ENİŞİNİ TAMAMLA','COMPLETE YOUR FIRST LANDING'));
}
function showResult(){
 $('butter').hidden=$('rollStatus').hidden=true;
 const crash=['short','gear','tail','outside','fast','wing'].includes(f.end);
 stop();changeMode('result');outcomeText();
 if(crash){
  impactSound(jet);$('outcome').hidden=true;$('controls').hidden=false;$('flight').classList.add('impact');
 }
 const begun=performance.now();let prev=-1;
 function finish(now){
  const age=(now-begun)/1000;
  if(crash&&age>=1.85&&$('outcome').hidden){$('outcome').hidden=false;$('controls').hidden=true;$('flight').classList.remove('impact')}
  if(age-prev>1/50){resultTime=age;draw({...f,t:f.t+age},false,dusk,age);prev=age}
  raf=requestAnimationFrame(finish)
 }
 finish(begun)
}
// Keep pointer ownership local to the current replay or flight.
function replayOrbit(surface,initialAngle,initialElevation=.23,pose=null){
 const contacts=new Map(),controller=new AbortController(),signal=controller.signal;
 let camera=pose;
 const activate=()=>camera??={az:initialAngle(),el:initialElevation,zoom:1};
 function zoom(factor){
  const o=activate();o.zoom=clamp(o.zoom*factor,.42,2.7)
 }
 function span(){
  const [a,b]=contacts.values();
  return Math.max(10,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
 }
 function release(e){contacts.delete(e.pointerId)}
 surface.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('#replayBar')||contacts.size>=2)return;
  e.preventDefault();contacts.set(e.pointerId,e);
  surface.setPointerCapture(e.pointerId)
 },{signal});
 surface.addEventListener('pointermove',e=>{
  const p=contacts.get(e.pointerId);if(!p)return;
  if(e.pointerType==='mouse'&&!(e.buttons&1))return release(e);
  const gap=contacts.size===2?span():0;
  contacts.set(e.pointerId,e);
  if(gap)return zoom(gap/span());
  const o=activate();
  o.az-=(e.clientX-p.clientX)*2*Math.PI/Math.min(820,surface.clientWidth);
  o.el=clamp(o.el+(e.clientY-p.clientY)*.006,-1.36,1.54)
 },{signal});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,release,{signal});
 surface.addEventListener('wheel',e=>{
  e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode? .04:.0012),-.4,.4)))
 },{signal,passive:false});
 window.addEventListener('blur',()=>contacts.clear(),{signal});
 return {get pose(){return camera},reset(){camera=null;contacts.clear()},dispose(){controller.abort();contacts.clear()}}
}
let activeOrbit;
function replay(){
 changeMode('replay');startSound(jet,sound);let previous=performance.now(),time=0,i=0,speed=1,view=0;
 activeOrbit=replayOrbit($('playing'),()=>[0,-1.28,2.58,0][view]);
 set('ratePlay','1×');q('#playing b').textContent=modelName();
 $('restartPlay').onclick=()=>{i=0;time=0;previous=performance.now();stop();startSound(jet,sound)};
 $('ratePlay').onclick=()=>{speed=speed===1?2:speed===2?.5:1;set('ratePlay',speed+'×')};
 $('viewPlay').onclick=()=>{activeOrbit.reset();view=(view+1)%4};
 $('progress').max=f.t;
 function play(now){
  time+=Math.max(0,now-previous)*speed/1000;previous=now;
  if(time>=f.t){showResult();return}
  while(i+1<record.length&&record[i+1].t<=time)i++;
  const a=record[i],b=record[i+1]||a,k=(time-a.t)/(b.t-a.t||1),frame={...a};
  for(const key of ['t','v','s','x','h','vx','pitch','roll','power','ail','elev','rudder','spoiler','reverse','gear'])frame[key]=a[key]+k*(b[key]-a[key]);
  if(view===1)frame.sweep=-1.28;
  if(view===2)frame.sweep=2.58;
  instruments(frame);
  $('warning').hidden=!frame.stall;if(frame.stall)set('warning','STALL');
  frame.orbit=activeOrbit.pose;
  tick(frame);draw(frame,!frame.orbit&&view===3,dusk);$('progress').value=time;raf=requestAnimationFrame(play)
 }
 play(previous)
}
function instruments(state){
 const v=state.v,h=state.h,vy=state.vy;
 set('windValue',(state.wind?(state.side<0?'←':'→'):'')+Math.round(state.wind*(metric?1.852:1)));
 $('speed').classList.toggle('danger',state.stall);
 $('sink').classList.toggle('danger',vy*196.85<(state.jet?-900:-650));
 set('speed',Math.round(v*(metric?3.6:1.94384)));set('alt',Math.round(h*(metric?1:3.28084)));
 set('sink',metric?vy.toFixed(1):Math.round(vy*196.85))
}
function hud(){
 $('controls').classList.toggle('free',!!f.free);
 const bearing=f.free?Math.abs(f.homeAngle)<8?'↑':f.homeAngle>0?'↱':'↰':'';
 const note=f.free?(f.reset?({hit:t('Toqquşma','Impact'),limit:t('Sərhəd','Boundary'),landed:t('Uğurlu eniş','Landed')})[f.reset]:
 f.t<5?t('Sərbəst uçuş  ·  A/D fırlanma  ·  W/S dövrə','Free Flight  ·  A/D roll  ·  W/S loop'):
 (Math.hypot(f.x,f.s)>6900||f.h>3100?t('Geri dön  ·  ','Turn back  ·  '):'')+t('Baza ','Base ')+bearing+'  '+(f.range/1000).toFixed(1)+' km   ·   '+Math.round(f.heading)+'°'):f.skid?'':f.bouncing?t('Sıçrayış','Bounce'):f.flat?t('Təkər partladı','Tyre burst'):f.wet>.35?t('Su üzərində sürüşmə','Aquaplaning'):'';
 $('advisory').hidden=!note;set('advisory',note);
 const badge=$('runwayDistance');
 badge.hidden=!f.ground;
 $('butter').hidden=!(f.butter&&f.ground&&f.t-f.touch.t<2.65);
 $('rollStatus').hidden=!(jet&&f.ground&&f.spoiler>.1);
 if(jet&&f.ground)set('rollStatus',(jet===3?t('HAVA ƏYLƏCİ','AIR BRAKE'):t('SPOYLER','SPLRS'))+(f.reverse>.09?'   ·   REV '+Math.round(100*f.reverse)+'%':''));
 if(f.ground){
  const meters=Math.round(f.s),early=meters<636;
  badge.classList.toggle('early',early);
  badge.firstElementChild.textContent=early?'✓':'▼';
  set('distanceMeters',meters+' m');
 }
 const {x,v,h,vy,ground,throttle}=f,kt=Math.round(v*1.94384);
 $('ils').hidden=!!f.free||!ils||ground;
 if(ils){
  $('loc').style.left=clamp(50-x*2.3,0,98)+'%';
  $('glide').style.top=clamp(50+(h-Math.max(0,(jet?185:115)-f.s)*.052)*3.2,0,96)+'%';
 }
 instruments(f);
 $('lever').classList.toggle('braking',braking||keys.has('Space')||(keys.has('ArrowDown')&&throttle<=1));

 $('lever').style.setProperty('--gas',throttle+'%');$('range').setAttribute('aria-valuenow',Math.round(throttle));
 $('brake').classList.toggle('active',braking||keys.has('Space')||(keys.has('ArrowDown')&&throttle<=1));
 if(first){
  $('bank').style.setProperty('--bank',(-f.roll*57)+'deg');$('bank').style.setProperty('--pitch',(50-f.pitch*190)+'%');
  set('bank','━‧━');set('course','HDG\n'+String(Math.round(f.heading??(90+f.vx*1.2))).padStart(3,'0')+'°');set('engine',t('QAZ','PWR')+'\n'+Math.round(throttle)+'%')
 }
 $('hint').hidden=f.free||!hints;if(!hints||f.free)return;
 let text=t('Mərkəz xəttini izlə  ·  66 kt','Follow the centerline  ·  66 kt');
 if(ground&&f.pitch>.145&&!f.skid)text=t('Burnu endir  ·  S','Lower the nose  ·  S');else if(ground)text=t('Əyləci basılı saxla  ·  ↓ / Space','Hold the brake  ·  ↓ / Space');
 else if(kt<(jet===3?123:jet===2?102:jet?115:53))text=t('↑ ilə qazı artır','Increase throttle  ·  ↑');
 else if(kt>(jet===3?163:jet===2?138:jet?155:78))text=t('↓ ilə qazı azalt','Reduce throttle  ·  ↓');
 else if(h<(jet?6.1:4.6))text=t('W  Yumşaq eniş üçün basılı saxla','W  Hold to flare');
 else if(h<(-f.s*.052+1))text=t('W  Burnu qaldır','W  Raise the nose');
 else if(h>Math.max(8,-f.s*.052+10))text=t('S  Alçal','S  Descend');
 else if(Math.abs(x)>1)text=x>0?t('A  Sola yönəl','A  Steer left'):t('Sağa yönəl  D','Steer right  D');
 set('hint',jet?text.replace('66 kt',approach()+' kt'):text)
}
let updated=0;
function frame(now){
 if(mode!=='fly')return;
 let elapsed=clamp((now-last)/1000,0,.15);last=now;
 const input=braking?new Set([...keys,'Space']):keys;
 while(elapsed>0&&!f.end){let dt=Math.min(elapsed,1/90);if(!f.free&&live)log.push([dt,['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','Space'].reduce((b,k,i)=>b|(Number(input.has(k))<<i),0),stick.x,stick.y,f.throttle]);
 if(!f.free&&live&&changedWeather){log.at(-1).push(f.windKt,f.precip);changedWeather=false}
 if(f.free){
   if(f.reset){
    f.wait=(f.wait||0)+dt;
    if(f.wait>1.35){practiceFlight();return}
    break
   }
   flyFree(f,input,dt,stick,draw.surface)
  }else step(f,input,dt,stick);
 const orbit=Number(keys.has('KeyE'))-Number(keys.has('KeyQ'));
 f.sweep=first?0:orbit?f.sweep+orbit*dt*1.22:Math.atan2(Math.sin(f.sweep),Math.cos(f.sweep))*Math.exp(-dt*4);elapsed-=dt}
 if(f.free){
  f.look=activeOrbit?.pose;tick(f);hud();draw(f,first,dusk);raf=requestAnimationFrame(frame);return
 }
 for(const code of tick(f)){
  if(typeof code==='number'){set('heightCue',code);heightUntil=f.t+(code===0?1:jet?1.05:1.85)}
  else {set('warning',code.toUpperCase());alertUntil=f.t+1.4}
 }
 $('heightCue').hidden=f.t>=heightUntil||f.vy>0;
 if(f.stall)set('warning','STALL');
 $('warning').hidden=!f.stall&&(f.t>=alertUntil||$('warning').textContent==='STALL'||f.ground);
 $('warning').classList.toggle('stall',f.stall);
 if(f.t-record.at(-1).t>=1/30||f.end)record.push({...f});
 if(now-updated>45||f.end){hud();updated=now}
 if(f.end){conclude();return}
 if(f.skid&&first){first=false;cameraText()}
 draw(f,first,dusk);raf=requestAnimationFrame(frame)
}
const activeDrags=new Set();
const stickTravel=.36;
function clear(){
 for(const finish of activeDrags)finish();
 keys.clear();stick.x=stick.y=0;braking=false;moveStick()
}
function moveStick(){
 const x=stick.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 const y=stick.y+Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
 const r=Math.max(1,Math.hypot(x,y));
 $('knob').style.left=(50+x/r*stickTravel*100)+'%';$('knob').style.top=(50-y/r*stickTravel*100)+'%'
}
function drag(id,move,release){
 const el=$(id);
 let owner=null,kind='';
 function finish(){
  if(owner===null)return;
  const pointer=owner,wasPointer=kind==='pointer';
  owner=null;kind='';activeDrags.delete(finish);
  el.classList.remove('dragging');
  if(wasPointer&&el.hasPointerCapture?.(pointer))el.releasePointerCapture(pointer);
  release()
 }
 function startDrag(type,key,point){
  if(mode!=='fly'||owner!==null)return;
  owner=key;kind=type;activeDrags.add(finish);
  el.classList.add('dragging');
  if(type==='pointer'){
   try{el.setPointerCapture(key)}catch{} // Window listeners also cover missing capture.
  }
  move(point,true)
 }
 const prevent=e=>{if(e.cancelable)e.preventDefault()};
 const nativeTouch='ontouchstart' in window;
 if(nativeTouch){
  // Touch targets stay tied to the original finger, even outside the pad.
  el.addEventListener('touchstart',e=>{
   if(mode!=='fly')return;
   prevent(e);
   if(kind==='touch'&&!Array.from(e.touches).some(p=>p.identifier===owner))finish();
   if(e.changedTouches.length)startDrag('touch',e.changedTouches[0].identifier,e.changedTouches[0])
  },{passive:false});
  el.addEventListener('touchmove',e=>{
   if(kind!=='touch')return;
   prevent(e);
   const point=Array.from(e.touches).find(p=>p.identifier===owner);
   if(!point)finish();else move(point,false)
  },{passive:false});
  function ended(e){
   if(kind==='touch'&&!Array.from(e.touches).some(p=>p.identifier===owner))finish()
  }
  for(const name of ['touchend','touchcancel'])window.addEventListener(name,ended,true)
 }
 el.onpointerdown=e=>{
  if((nativeTouch&&e.pointerType==='touch')||e.button!==0||mode!=='fly')return;
  prevent(e);startDrag('pointer',e.pointerId,e)
 };
 const owns=e=>kind==='pointer'&&owner===e.pointerId;
 window.addEventListener('pointermove',e=>{
  if(!owns(e))return;
  if(e.pointerType==='mouse'&&!(e.buttons&1)){finish();return}
  move(e,false)
 },true);
 for(const name of ['pointerup','pointercancel'])window.addEventListener(name,e=>{if(owns(e))finish()},true);
 el.onlostpointercapture=e=>{if(e.target===el&&owns(e))finish()};
 el.oncontextmenu=el.onselectstart=el.ondragstart=prevent;
}
window.addEventListener('pagehide',clear);
window.addEventListener('orientationchange',clear);
function aimStick(e){
 const b=$('stick').getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width*stickTravel),y=(b.top+b.height/2-e.clientY)/(b.height*stickTravel);
 const len=Math.max(1,Math.hypot(x,y));
 stick.x=Math.abs(x)<.09?0:x/len;stick.y=Math.abs(y)<.09?0:y/len;moveStick();
}
function centerStick(){stick.x=stick.y=0;moveStick()}
drag('stick',aimStick,centerStick);
let grabOffset=0;
drag('lever',(e,start)=>{
 const b=$('range').getBoundingClientRect();
 const raw=e.clientY;
 const handle=b.bottom-b.height*f.throttle/100;
 if(start)grabOffset=!braking&&Math.abs(raw-handle)<12&&raw<b.bottom+6?raw-handle:0;
 const y=raw-grabOffset;
 const brakeAt=b.bottom+Math.min(10,b.height*.08);
 braking=y>(braking?b.bottom+2:brakeAt);
 if(!f.ground)f.throttle=100*clamp((b.bottom-y)/b.height,0,1);
 hud()
},()=>{braking=false;grabOffset=0;if(mode==='fly')hud()});
bind('trainer',()=>selectAircraft(false));
$('locale').onchange=changeLanguage;
bind('fighter',()=>selectAircraft(3));bind('gulf',()=>selectAircraft(2));bind('airliner',()=>selectAircraft(true));
bind('homeSound',()=>$('sound').click());
bind('sound',()=>{sound=!sound;translate()});
bind('help',()=>openPanel('help'));bind('fly',picker.show);bind('mapChange',picker.show);bind('pause',pause);bind('secondary',home);
bind('language',changeLanguage);bind('switchLang',changeLanguage);bind('close',closePanel);
function toggleWeather(key){
 if(key==='wind'){
  lastWind=setup.wind||lastWind;setup.wind=setup.wind?0:lastWind;windy=!!setup.wind;store('wind5',windy)
 }else{
  lastRain=setup.precip||lastRain;setup.precip=setup.precip?0:lastRain
 }
 picker.setWeather(key,setup[key]);
 if(mode==='paused'||mode==='brief'){
  Object.assign(f,conditions());changedWeather=mode==='paused';
  if(mode==='paused')hud();redraw()
 }
 translate()
}
bind('windMode',()=>toggleWeather('wind'));bind('rainMode',()=>toggleWeather('precip'));
function guide(){ils=!ils;store('ils',ils);if(dialog)settingsView();if(mode==='paused'||mode==='fly')hud()}
bind('flightGuide',guide);
function chooseCamera(value){
 cockpitPref=value;store('cockpit',value);
 if(mode==='paused'||mode==='fly'){first=value;if(f.free){f.look=null;attachFreeLook()}cameraText();hud();redraw()}
 if(dialog)settingsView()
}
bind('externalOpt',()=>chooseCamera(false));bind('cockpitOpt',()=>chooseCamera(true));
bind('day',()=>{dusk=dusk===.52?0:(Number(dusk)+1)%3;store('time5',dusk);translate();redraw()});
function chooseUnits(value){metric=value;store('metric',metric);translate();if(mode==='paused')hud()}
bind('units',()=>chooseUnits(false));bind('metricOpt',()=>chooseUnits(true));
bind('hints',()=>{hints=!hints;store('hints',hints);translate()});
bind('camera',()=>chooseCamera(!first));
bind('retry',retryFlight);bind('hangar',home);bind('replay',replay);bind('quit',showResult);
for(const [id,dlg] of Object.entries({ranking:'rank',cup:'rank',how:'help',stats:'stats',prefs:'prefs'}))bind(id,()=>openPanel(dlg));
if(!document.fullscreenEnabled)$('full').hidden=true;
bind('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}});
document.addEventListener('fullscreenchange',translate);
window.addEventListener('keydown',e=>{
 if(picker.opened())return; if(e.code==='Escape'&&!e.repeat){
 if(mode==='inspect')start();else if(dialog)closePanel();else if(mode==='fly'||mode==='replay')pause();else home();return
 }
 if(!dialog&&e.code==='KeyR'&&!e.repeat&&['fly','result','replay'].includes(mode)&&!e.ctrlKey&&!e.metaKey){retryFlight();return}
 if(mode!=='fly'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='KeyI'&&!e.repeat)guide()
 if(e.code==='KeyC'&&!e.repeat)$('camera').click();
 if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','Space','KeyQ','KeyE'].includes(e.code)){e.preventDefault();keys.add(e.code);if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code))centerStick();else moveStick()}
});
window.addEventListener('keyup',e=>{keys.delete(e.code);moveStick()});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function redraw(){if(mode==='inspect')return;if(draw&&mode!=='home'&&mode!=='replay')draw(f,mode==='result'?false:first,dusk,mode==='result'?resultTime:-1)}
window.addEventListener('resize',redraw);
translate()
