import {atmosphere} from './atmosphere.js';
export function modes(t,accept,hasFalcon=()=>false){
 const p=document.createElement('dialog');p.id='modes';document.body.append(p);
 let prefs=[0,2,1,1,9];try{prefs=JSON.parse(localStorage.getItem('routes1'))||prefs}catch{}
 let falconMap=8;
 try{falconMap=Number(localStorage.getItem('falconField')??8)}catch{}
 if(!Number.isInteger(falconMap)||falconMap<0||falconMap>8)falconMap=8;
 const current=i=>i===0&&hasFalcon()?falconMap:prefs[i];
 const pick=(i,n)=>{const v=current(i);return Number.isInteger(v)&&v>0&&v<=n?v:1+Math.floor(Math.random()*n)};
 const places=()=>t(['Təsadüfi','Ot zolağı','Meşə','Ada','Dağ','Regional','Səhra','Qütb',...(hasFalcon()?['Şahin bazası']:[])],['Random','Grass strip','Forest','Island','Mountain','Regional','Desert','Polar',...(hasFalcon()?['Falcon Base']:[])]);
 let back,stop;
 p.oncancel=e=>{if(back){e.preventDefault();back()}};
 p.onclose=()=>stop?.();
 function render(){
 stop?.();back=null;
 p.replaceChildren();
 function make(parent,tag,text,fn){
 const e=document.createElement(tag);e.textContent=text;if(fn)e.onclick=fn;parent.append(e);return e
 }
 const row=make(p,'div','');const title=make(row,'strong',t('Eniş yerini seç','Choose a runway'));
 const previous=make(row,'button',t('Geri','Back'),()=>back?back():p.close());
 const cards=make(p,'section',''),opts=make(p,'section','');
 const hero=document.createElement('figure');p.insertBefore(hero,opts);hero.id='mapPreview';
 const art=make(hero,'i',''),sky=make(hero,'div',''),canvas=make(hero,'canvas','');
 canvas.width=1536;canvas.height=682;
 const fx=atmosphere(canvas);stop=()=>fx(null);
 const label=make(hero,'figcaption',''),location=make(label,'strong',''),details=make(label,'span','');
 details.setAttribute('aria-live','polite');
 let selected=null;
 function update(){
  const {map,clock,precip,wind}=selected,index=map===7?3:map-1;
  art.style.backgroundPosition=(index%2*100)+'% '+(Math.floor(index/2)*50)+'%';
  hero.dataset.time=['day','dusk','night','dawn'][clock===.52?3:clock];
  hero.dataset.base=map===8;hero.dataset.rain=precip;hero.dataset.polar=map===7;
  location.textContent=places()[map];
  details.textContent=[groups[1][[null,.52,0,1,2].indexOf(clock)],precip?groups[2][precip+1]:t('Yağıntısız','Dry'),wind?wind+' kt':groups[3][1]].join('   ·   ');
  fx(selected)
 }
 function stage(detail){
  cards.hidden=detail;hero.hidden=opts.hidden=next.hidden=!detail;
  title.textContent=detail?t('Uçuş şəraiti','Flight conditions'):t('Eniş yerini seç','Choose a runway');
  back=detail?()=>{stage(false);(cards.children[current(0)]||cards.children[0]).focus({preventScroll:true})}:null;
  if(detail){selected=resolve();update();previous.focus({preventScroll:true})}
  else{stop();selected=null}
  p.scrollTop=0
 }
 const subtitles=t(['Oyun seçsin','Tarlalar arasında','Qısa zolaq','Dəniz üzərindən','Vadidə eniş','Şəhər hava limanı','Açıq düzənlik','Qar və buz','F-16  ·  Sahil bazası'],['Surprise me','Across the fields','Short runway','Over the sea','Valley approach','City airport','Open plains','Snow and ice','F-16  ·  Coastal airbase']);
 const titles=t(['Vaxt','Yağıntı','Külək'],['Time','Precipitation','Wind']);
 const groups=[places(),t(['Təsadüfi','Sübh','Gündüz','Axşam','Gecə'],['Random','Dawn','Day','Dusk','Night']),t(['Təsadüfi','Yox','Yağış','Qar'],['Random','None','Rain','Snow']),t(['Təsadüfi','Sakit','Tənzimlə'],['Random','Calm','Custom'])];
 groups.forEach((items,i)=>{
 const block=i?make(opts,'div',''):cards;
 if(i)make(block,'h3',titles[i-1]);
 const bar=i?make(block,'nav',''):cards;
 items.forEach((name,k)=>{
 const b=make(bar,'button',i?name:'',()=>{if(!i&&hasFalcon())falconMap=k;else prefs[i]=k;Array.from(bar.children).forEach((v,j)=>v.setAttribute('aria-pressed',k===j));if(!i){stage(true);return}
 if(i===3)slider.hidden=k!==2;
 const field=['map','clock','precip','wind'][i];selected[field]=resolve()[field];update()});
 b.setAttribute('aria-pressed',current(i)===k);
 if(!i){
 const art=make(b,'i','');const tile=(v,j)=>{v.style.backgroundPosition=(j%2*100)+'% '+(Math.floor(j/2)*50)+'%'};
 if(k)tile(art,k===7?3:k-1);else for(let j=0;j<6;j++)tile(make(art,'span',''),j);
 make(b,'strong',name);make(b,'small',subtitles[k])
 }
 })
 });
 const slider=make(opts.lastChild,'label',''),range=make(slider,'input',''),out=make(slider,'b','');
 slider.hidden=prefs[3]!==2;range.type='range';range.min=1;range.max=25;range.value=prefs[4];range.oninput=()=>{prefs[4]=+range.value;out.textContent=range.value+' kt';if(selected){selected.wind=prefs[4];update()}};range.oninput();
 range.setAttribute('aria-label',titles[2]+' (kt)');const next=make(p,'button',t('Davam et','Continue'),()=>{
 try{localStorage.setItem('routes1',JSON.stringify(prefs))}catch{}try{if(hasFalcon())localStorage.setItem('falconField',falconMap)}catch{}stop();p.close();accept({...selected})
 });stage(false)
 }
 function resolve(){return {map:pick(0,hasFalcon()?8:7),clock:[0,.52,0,1,2][pick(1,4)],precip:pick(2,3)-1,wind:prefs[3]===0?Math.floor(Math.random()*18):prefs[3]===1?0:prefs[4]}}
 return {setWeather(key,value){
  if(key==='wind'){prefs[3]=value?2:1;if(value)prefs[4]=value}
  else prefs[2]=value+1;
  try{localStorage.setItem('routes1',JSON.stringify(prefs))}catch{}
 },show(){render();p.showModal();p.scrollTop=0},places,resolve,opened:()=>p.open}
}
