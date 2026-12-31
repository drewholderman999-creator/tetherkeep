/* Tetherkeep: setup, logging, map, battles. Everything the player enters stays in this browser,
   in one localStorage entry. Nothing is sent anywhere. */
(function(root){
"use strict";
var E=root.TKEngine,A=root.TKArt,F=null,KEY="tetherkeep-1",DRAFT="tetherkeep-draft";
var st=null,box=document.getElementById("app");
/* what the screen is doing; none of this is saved */
var Q={tab:"log",day:null,adding:false,busy:false,result:null,step:0,draft:null,edit:null,err:null,openDay:null,restore:false,erase:false,backup:false,saveBad:false,copied:"",reveal:null,undo:null,hour:20,story:false};
var calm=root.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
var P={};E.PILLARS.forEach(function(p){P[p.id]=p});
var DAYS=[["mon","Mon"],["tue","Tue"],["wed","Wed"],["thu","Thu"],["fri","Fri"],["sat","Sat"],["sun","Sun"]];
var LABEL={plate:"Plate",leather:"Leather",robe:"Robe",ranger:"Cloak",dress:"Battle dress",buzz:"Buzz cut",short:"Short",bob:"Bob",long:"Long",curls:"Curls",braids:"Braids",ponytail:"Ponytail",bun:"Bun",
  none:"None",helm:"Helmet",hood:"Hood",circlet:"Circlet",scarf:"Headscarf",freckles:"Freckles",glasses:"Glasses",beard:"Beard",scar:"Scar",paint:"War paint",sword:"Sword",axe:"Axe",spear:"Spear",staff:"Staff",hammer:"Hammer",slim:"Slim",broad:"Broad",woman:"Woman",man:"Man",nonbinary:"Nonbinary"};
var COLOR_NAMES={skin:["Lightest","Light","Light tan","Tan","Brown","Deep brown","Dark brown","Darkest"],hairColor:["Black","Dark brown","Brown","Auburn","Ginger","Blonde","Platinum","Silver","Pink","Purple","Blue","Green"],eyes:["Brown","Green","Blue","Hazel","Violet"],
  color:["Crimson","Orange","Gold","Green","Teal","Blue","Violet","Rose","Ivory","Slate"],trim:["Gold trim","Silver trim","Copper trim","Black trim","Pink trim","Aqua trim"]};
var FOCUS={
  strong:{name:"Get stronger",text:"More strength days",lifts:3,sessions:2},
  endure:{name:"Build endurance",text:"More cardio days",lifts:2,sessions:3},
  fat:{name:"Lose fat steadily",text:"Strength, cardio and steady meals",lifts:3,sessions:2},
  energy:{name:"Feel better day to day",text:"A lighter week with sleep up front",lifts:2,sessions:2},
  routine:{name:"Build a routine",text:"Small, repeatable weeks",lifts:2,sessions:1}
};

/* ---- helpers ---- */
/* h("p.note",{on:click,c:"lift"},child|text...) */
function h(sel,attrs){
  var m=sel.split("."),e=document.createElement(m[0]||"div");if(m.length>1)e.className=m.slice(1).join(" ");
  Object.keys(attrs||{}).forEach(function(k){var v=attrs[k];if(v==null||v===false)return;
    if(k==="on")e.onclick=v;else if(k==="input")e.oninput=v;else if(k==="c")e.style.setProperty("--c","var(--"+v+")");else if(k==="sw")e.style.setProperty("--sw",v);else if(k==="w")e.style.width=v+"%";else if(k==="val")e.value=v;else e.setAttribute(k,v===true?"":v)});
  for(var i=2;i<arguments.length;i++)(function add(c){if(c==null||c===false)return;if(Array.isArray(c))c.forEach(add);else e.appendChild(typeof c==="object"?c:document.createTextNode(String(c)))})(arguments[i]);
  return e;
}
function num(n){return Math.round(n).toLocaleString("en-US")}
function plural(n,w){return n+" "+w+(n===1?"":"s")}
function fmt(k,o){return new Date(k+"T12:00:00Z").toLocaleDateString("en-US",Object.assign({timeZone:"UTC"},o))}
function short(k){return fmt(k,{month:"short",day:"numeric"})}
function longDay(k){return fmt(k,{weekday:"long",month:"short",day:"numeric"})}
function today(){var d=new Date(),z=function(n){return ("0"+n).slice(-2)};return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())}
function clone(x){return JSON.parse(JSON.stringify(x))}
function pick(a){return a[Math.floor(Math.random()*a.length)]}

/* ---- sound: short square blips, made on the spot ---- */
var ac=null;
function tone(f,d,o){
  if(st&&st.muted)return;o=o||{};
  try{ac=ac||new (root.AudioContext||root.webkitAudioContext)();if(ac.state==="suspended")ac.resume();
    var t=ac.currentTime+(o.at||0),os=ac.createOscillator(),g=ac.createGain();
    os.type=o.type||"square";os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);
    g.gain.setValueAtTime(o.v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    os.connect(g);g.connect(ac.destination);os.start(t);os.stop(t+d+.02)}catch(e){}
}
var SFX={tap:function(){tone(520,.05,{v:.025})},yes:function(){tone(520,.07);tone(780,.1,{at:.07})},
  strike:function(){tone(300,.1,{to:120})},heavy:function(){tone(190,.24,{to:50,type:"sawtooth",v:.08})},hurt:function(){tone(150,.16,{to:70,type:"sawtooth",v:.06})},
  guard:function(){tone(900,.05,{v:.04});tone(620,.09,{at:.04,v:.04})},breathe:function(){tone(340,.3,{to:680,type:"triangle",v:.08})},
  win:function(){[392,494,587,784].forEach(function(f,i){tone(f,.16,{at:i*.11})})},loss:function(){[330,262,196].forEach(function(f,i){tone(f,.26,{at:i*.2,type:"triangle",v:.08})})}};

/* ---- saving ---- */
function read(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
function write(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function save(){Q.saveBad=!write(KEY,st)}
function newProg(key,tokens){return {key:key,tokens:tokens,credited:[],cleared:{},bosses:[],shadeBeaten:null,weeks:{},wins:0,losses:0}}
var DATE=/^\d{4}-\d\d-\d\d$/;
/* Checks a save from storage or a backup code. Returns a safe copy, or null if it isn't one. */
function clean(x){
  if(!x||typeof x!=="object"||x.v!==1||!x.hero||!x.goals||!x.season||!DATE.test(x.season.start)||!DATE.test(x.created))return null;
  var str=function(v,n){return typeof v==="string"?v.slice(0,n):""},count=function(v,max){v=Math.floor(+v);return v>0?Math.min(v,max):0};
  var g=x.goals,o={v:1,created:x.created,name:str(x.name,20)||"Hero",hero:A.look(x.hero),muted:x.muted===true,season:{n:count(x.season.n,999)||1,start:x.season.start},next:DATE.test(x.next)?x.next:null,backupAt:DATE.test(x.backupAt)?x.backupAt:null,log:{},history:[],prog:null,fight:null,found:F.clean(x.found)};
  o.goals={focus:FOCUS[g.focus]?g.focus:"routine",list:(Array.isArray(g.list)?g.list:[]).slice(0,3).map(function(q){return {t:str(q&&q.t,90),done:!!(q&&q.done)}}).filter(function(q){return q.t}),plan:{},sleepH:[6,6.5,7,7.5,8,8.5,9].indexOf(g.sleepH)>=0?g.sleepH:7,food:g.food==="numbers"&&+g.protein>0&&+g.kcal>=KCAL_MIN?"numbers":"habits",protein:count(g.protein,400)||null,kcal:count(g.kcal,9000)||null};
  DAYS.forEach(function(d){o.goals.plan[d[0]]=(g.plan&&Array.isArray(g.plan[d[0]])?g.plan[d[0]]:[]).filter(function(n){return E.kind(n)!=="none"}).slice(0,2)});
  Object.keys(x.log||{}).forEach(function(k){var d=x.log[k],c={};if(!DATE.test(k)||!d)return;
    ["easy","sleep","rest","f1","f2"].forEach(function(f){if(typeof d[f]==="boolean")c[f]=d[f]});
    if(d.w)Object.keys(d.w).forEach(function(n){if(E.kind(n)!=="none"&&["done","pain","skipped"].indexOf(d.w[n])>=0)(c.w=c.w||{})[n]=d.w[n]});o.log[k]=c});
  (Array.isArray(x.history)?x.history:[]).slice(-50).forEach(function(s){if(s)o.history.push({n:count(s.n,999),level:count(s.level,99),bosses:count(s.bosses,4)})});
  var p=x.prog;if(p&&typeof p.key==="string"){var q=o.prog=newProg(str(p.key,12),count(p.tokens,E.BANK));
    q.credited=(Array.isArray(p.credited)?p.credited:[]).filter(function(k){return DATE.test(k)}).slice(-21);
    E.ZONES.forEach(function(z){var n=count(p.cleared&&p.cleared[z.id],z.nodes.length);if(n)q.cleared[z.id]=n;if(z.boss&&Array.isArray(p.bosses)&&p.bosses.indexOf(z.id)>=0)q.bosses.push(z.id)});
    q.shadeBeaten=DATE.test(p.shadeBeaten)?p.shadeBeaten:null;q.wins=count(p.wins,1e6);q.losses=count(p.losses,1e6);
    Object.keys(p.weeks||{}).forEach(function(k){if(DATE.test(k)&&p.weeks[k])q.weeks[k]={lift:count(p.weeks[k].lift,100),cardio:count(p.weeks[k].cardio,100),rest:count(p.weeks[k].rest,100),food:count(p.weeks[k].food,100)}})}
  return o;
}
var KCAL_MIN=1200;
function hash(s){for(var i=0,n=7;i<s.length;i++)n=(n*31+s.charCodeAt(i))>>>0;return n.toString(36)}
function toCode(){
  var x=clone(st);x.fight=null;
  var bytes=new TextEncoder().encode(JSON.stringify(x)),s="";bytes.forEach(function(b){s+=String.fromCharCode(b)});s=btoa(s);
  return "TK1."+s+"."+hash(s);
}
function fromCode(t){
  try{var p=String(t).replace(/\s+/g,"").split(".");if(p.length!==3||p[0]!=="TK1"||hash(p[1])!==p[2])return null;
    return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p[1]),function(c){return c.charCodeAt(0)}))))}catch(e){return null}
}

/* ---- model ---- */
function logged(k){return k>=st.created&&k<=today()&&E.dayFacts(k,data()).logged}
/* what the finds screens need */
function finds(){
  return {E:E,f:st.found,key:today(),start:st.created,logged:logged,reveal:Q.reveal,hour:Q.hour,files:"reminders/",storyOpen:Q.story,setStory:function(v){Q.story=v},
    act:function(fn){fn();SFX.yes();save();refresh(true)},show:function(x){Q.reveal=x;if(x)SFX.win();else SFX.tap();refresh(true)},
    battle:function(){st.prog.tokens=Math.min(E.BANK,st.prog.tokens+1)},setHour:function(v){Q.hour=v;refresh(true)}};
}
function data(){return {log:st.log,plan:st.goals.plan}}
function model(){
  var key=today();
  if(st.next&&key>=st.next){ // the next season begins
    var old=E.progress(Object.keys(st.prog.weeks).map(function(w){return st.prog.weeks[w]}));
    st.history.push({n:st.season.n,level:old.level,bosses:st.prog.bosses.length});st.season={n:st.season.n+1,start:st.next};st.next=null;st.fight=null;save();
  }
  var ph=E.phaseOn(key,st.season,st.created),pk=ph.id==="practice"?"practice":"s"+st.season.n;
  if(!st.prog||st.prog.key!==pk){st.prog=newProg(pk,ph.id==="practice"?3:1);st.fight=null;save()}
  var pg=st.prog,d=data(),open=E.openWeeks(key,ph),weeks=[],m,dirty=false,got=0;
  for(m=ph.start;m<open[0];m=E.addDays(m,7)){ // closed weeks are added up once, then kept
    if(!pg.weeks[m]){var s=E.scoreWeek(m,d);pg.weeks[m]={lift:s.lift,cardio:s.cardio,rest:s.rest,food:s.food};dirty=true}
    weeks.push({week:m,p:pg.weeks[m]});
  }
  open.forEach(function(w){
    weeks.push({week:w,p:E.scoreWeek(w,d),open:true});
    for(var i=0;i<7;i++){var k=E.addDays(w,i);if(k>key||k<ph.start||pg.credited.indexOf(k)>=0||!E.dayFacts(k,d).logged)continue;pg.credited.push(k);got++}
  });
  if(got){pg.credited=pg.credited.sort().slice(-21);pg.tokens=Math.min(E.BANK,pg.tokens+got)}
  if(F.check(st.found,{E:E,key:key,hour:new Date().getHours(),logged:logged}))got++;
  if(got||dirty)save();
  var pr=E.progress(weeks.map(function(w){return w.p})),zones=E.ZONES.filter(function(z){return z.phase===ph.id}),zi=Math.min(pg.bosses.length,zones.length-1),z=zones[zi],at=pg.cleared[z.id]||0;
  var done=ph.id==="practice"?at>=z.nodes.length:pg.bosses.length>=zones.length;
  return {key:key,ph:ph,d:d,open:open,weeks:weeks,pr:pr,hero:E.heroFrom(pr.stats,pr.level),zones:zones,zi:zi,zone:z,at:at,done:done,boss:!done&&at>=z.nodes.length,keys:pr.keys-pg.bosses.length,
    shade:ph.id==="season"?E.shade(key,d,st.season.start,pg.shadeBeaten):null,now:weeks[weeks.length-1],over:ph.id==="season"&&key>ph.end,g:E.goalsFrom(st.goals.plan)};
}

/* ---- pictures ---- */
function paint(c,zone,look,enemy,o){
  var g=c.getContext("2d");g.imageSmoothingEnabled=false;g.drawImage(A.scene(zone),0,0);
  function dark(x,w){g.fillStyle="rgba(10,4,6,.4)";g.fillRect(x,A.FLOOR+9,w,5)}
  if(enemy){var s=A.sprite(enemy,o.eflash),w=s.width*3,H=s.height*3,x=Math.round((o.ex||0)+(H>60?130:134)-w/2);dark(x+4,w-8);g.drawImage(s,x,A.FLOOR+12-H-(o.eup||0),w,H)}
  if(look){var hx=10+(o.hx||0);dark(hx+8,44);A.drawHero(g,look,hx,A.FLOOR+12-A.HH*3-(o.hup||0),3,{flash:o.hflash,guard:o.guard,swing:o.swing})}
  if(look&&st)F.drawPet(g,st.found,72,A.FLOOR+12,o.eup?1:0)
}
function sceneEl(zone,look,enemy){var c=document.createElement("canvas");c.width=A.W;c.height=A.H;c.setAttribute("aria-hidden","true");paint(c,zone,look,enemy,{});return c}
function enemyEl(id){var s=A.sprite(id),c=document.createElement("canvas");c.width=s.width;c.height=s.height;c.getContext("2d").drawImage(s,0,0);c.setAttribute("aria-hidden","true");return c}
function heroEl(look){var c=document.createElement("canvas"),g=c.getContext("2d");c.width=c.height=22;c.setAttribute("aria-hidden","true");A.drawHero(g,look,0,3,1);return c}
function stageEl(look){
  var c=document.createElement("canvas"),g=c.getContext("2d");c.width=150;c.height=64;c.setAttribute("aria-hidden","true");g.imageSmoothingEnabled=false;
  g.drawImage(A.scene("gatehouse"),-13,-48);g.fillStyle="rgba(10,4,6,.4)";g.fillRect(50,57,46,5);A.drawHero(g,look,43,3,3);return h("div.stage",{},c);
}

/* ---- setup and the same forms for later changes ---- */
function newDraft(){return {name:"",hero:clone(A.DEFAULT),goals:{focus:null,list:[{t:""},{t:""},{t:""}],plan:null,lifts:2,sessions:2,sleepH:7,food:"habits",protein:"",kcal:""},start:null}}
function keepDraft(){if(!Q.edit)write(DRAFT,{step:Q.step,draft:Q.draft})}
function setLook(k,v){Q.draft.hero[k]=v;SFX.tap();keepDraft();refresh(true)}
function segRow(label,k,opts){var l=Q.draft.hero;return h("div.field",{},h("b",{},label),h("div.seg",{role:"group","aria-label":label},opts.map(function(o){
  return h("button",{type:"button","data-k":k+o,"aria-pressed":String(l[k]===o),on:function(){if(k==="gender")l.build=o==="man"?"broad":"slim";setLook(k,o)}},LABEL[o])})))}
function swatchRow(label,k){return h("div.field",{},h("b",{},label),h("div.swatches",{role:"group","aria-label":label},A.OPTIONS[k].map(function(c,i){
  return h("button",{type:"button","data-k":k+i,sw:Array.isArray(c)?c[0]:c,"aria-label":COLOR_NAMES[k][i],"aria-pressed":String(Q.draft.hero[k]===i),on:function(){setLook(k,i)}})})))}
function tileRow(label,k){return h("div.field",{},h("b",{},label),h("div.tiles",{role:"group","aria-label":label},A.OPTIONS[k].map(function(o){
  var l=Object.assign({},Q.draft.hero);l[k]=o;if(k==="hair"&&l.head!=="circlet")l.head="none";
  return h("button",{type:"button","data-k":k+o,"aria-pressed":String(Q.draft.hero[k]===o),on:function(){setLook(k,o)}},heroEl(l),LABEL[o])})))}
function shuffle(part){
  var l=Q.draft.hero;(part==="body"?["skin","hair","hairColor","eyes","face"]:["armor","color","trim","head","weapon"]).forEach(function(k){var a=A.OPTIONS[k];l[k]=typeof A.DEFAULT[k]==="number"?Math.floor(Math.random()*a.length):pick(a)});
  SFX.yes();keepDraft();refresh(true);
}
function bodyForm(){
  var hid=Q.draft.hero.head==="scarf";
  return [stageEl(Q.draft.hero),h("div.line",{},h("h1",{},"Your character"),h("button.plain",{type:"button","data-k":"mix",on:function(){shuffle("body")}},"Surprise me")),
    h("label.field",{},h("b",{},"Name"),h("input",{id:"name",maxlength:20,autocomplete:"off",val:Q.draft.name,input:function(){Q.draft.name=this.value;keepDraft()}})),
    segRow("Gender","gender",["woman","man","nonbinary"]),segRow("Build","build",A.OPTIONS.build),swatchRow("Skin","skin"),tileRow("Hair","hair"),hid&&h("p.note",{},"The headscarf covers your hair."),swatchRow("Hair color","hairColor"),swatchRow("Eyes","eyes"),tileRow("Face","face")];
}
function gearForm(){
  return [stageEl(Q.draft.hero),h("div.line",{},h("h1",{},"Armor and gear"),h("button.plain",{type:"button","data-k":"mix",on:function(){shuffle("gear")}},"Surprise me")),
    h("p.dim",{},"Looks only. Your strength comes from your logs, so pick what you like."),
    tileRow("Armor","armor"),swatchRow("Armor color","color"),swatchRow("Trim","trim"),tileRow("Headgear","head"),tileRow("Weapon","weapon")];
}
function goalForm(){
  var g=Q.draft.goals,ex=["First pull-up","Walk 5 km without stopping","In bed by 10:30 on weeknights"];
  return [h("h1",{},"Your goals"),h("div.field",{},h("b",{},"What matters most right now?"),h("div.choice",{role:"group"},Object.keys(FOCUS).map(function(k){var f=FOCUS[k];
      return h("button",{type:"button","data-k":"f"+k,"aria-pressed":String(g.focus===k),on:function(){g.focus=k;if(!Q.edit){g.lifts=f.lifts;g.sessions=f.sessions;g.plan=E.suggestPlan(f.lifts,f.sessions)}SFX.tap();keepDraft();refresh(true)}},f.name,h("small",{},f.text))}))),
    g.focus==="fat"&&h("p.note",{},"Your weight never affects the game, and eating under your target doesn't earn anything."),
    h("div.field",{},h("b",{},"Goals for this season"),h("p.note",{},"Up to three, in your own words. You tick them off yourself."),[0,1,2].map(function(i){
      return h("input",{id:"goal"+i,maxlength:90,autocomplete:"off","aria-label":"Goal "+(i+1),placeholder:"Example: "+ex[i],val:(g.list[i]&&g.list[i].t)||"",input:function(){g.list[i]={t:this.value,done:false};keepDraft()}})}))];
}
function stepper(label,k,min,max){
  var g=Q.draft.goals,go=function(d){return function(){g[k]=Math.max(min,Math.min(max,g[k]+d));g.plan=E.suggestPlan(g.lifts,g.sessions);Q.openDay=null;SFX.tap();keepDraft();refresh(true)}};
  return h("div.step",{},h("span",{},label),h("button",{type:"button","data-k":k+"-","aria-label":"Fewer "+label.toLowerCase(),disabled:g[k]<=min,on:go(-1)},"−"),h("output",{},g[k]),h("button",{type:"button","data-k":k+"+","aria-label":"More "+label.toLowerCase(),disabled:g[k]>=max,on:go(1)},"+"));
}
function weekForm(){
  var g=Q.draft.goals;if(!g.plan)g.plan=E.suggestPlan(g.lifts,g.sessions);
  var c=E.goalsFrom(g.plan);g.lifts=c.lifts;g.sessions=c.sessions;
  return [h("h1",{},"Your week"),h("p.dim",{},"Doing this schedule earns full marks, so set a week you can repeat."),
    stepper("Strength days","lifts",1,5),stepper("Cardio days","sessions",1,4),
    h("p.note",{},"The buttons above suggest a schedule. Tap a day to change it. Keep at least one day free for rest."),
    h("div",{},DAYS.map(function(d){var a=g.plan[d[0]],on=Q.openDay===d[0];
      return h("div.day",{},h("button",{type:"button","data-k":"d"+d[0],"aria-expanded":String(on),on:function(){Q.openDay=on?null:d[0];SFX.tap();refresh(true)}},h("span",{},d[1]),h("span",{},a.length?a.join(" + "):"Rest"),h("span",{},on?"Close":"Change")),
        on&&E.WORKOUTS.map(function(grp){return h("div.chips",{c:grp[0],role:"group","aria-label":grp[0]==="lift"?"Strength":"Cardio"},grp[1].map(function(n){var has=a.indexOf(n)>=0;
          return h("button",{type:"button","data-k":d[0]+n,"aria-pressed":String(has),on:function(){if(has)a.splice(a.indexOf(n),1);else{if(a.length>1)a.shift();a.push(n)}SFX.tap();keepDraft();refresh(true)}},n)}))}))}))];
}
function foodForm(){
  var g=Q.draft.goals,k=+g.kcal;
  function opt(v,name,text){return h("button",{type:"button","data-k":"food"+v,"aria-pressed":String(g.food===v),on:function(){g.food=v;Q.err=null;SFX.tap();keepDraft();refresh(true)}},name,h("small",{},text))}
  function field(id,label,key){return h("label.field",{},h("b",{},label),h("input",{id:id,type:"number",inputmode:"numeric",min:0,val:g[key]||"",input:function(){g[key]=this.value;keepDraft()}}))}
  return [h("h1",{},"Sleep and food"),
    h("label.field",{},h("b",{},"Time in bed each night"),(function(){var s=h("select",{id:"sleepH"},[6,6.5,7,7.5,8,8.5,9].map(function(x){return h("option",{value:x},x+" hours or more")}));s.value=g.sleepH;s.onchange=function(){g.sleepH=+s.value;keepDraft()};return s})()),
    h("p.note",{},"Most adults need 7 hours or more. Five nights a week is full marks."),
    h("div.field",{},h("b",{},"How do you want to track food?"),h("div.choice",{role:"group"},opt("habits","Two simple habits","Protein with every meal, and regular meals with none skipped. No counting."),opt("numbers","My own numbers","Daily protein and calorie targets you already use."))),
    g.food==="numbers"&&[field("protein","Protein per day (grams)","protein"),field("kcal","Calories per day","kcal"),
      h("p.note",{},"A day counts when calories land within 150 either side. Going well under counts as a miss, the same as going over."),
      k>=KCAL_MIN&&k<1500&&h("p.note",{},"That's low for most active adults. It's worth checking with a doctor or dietitian.")],
    h("p.note",{},"If counting food has ever been hard on you, the two habits score exactly the same.")];
}
function startForm(){
  var t=today(),mon=E.dow(t)===0?t:E.addDays(E.mondayOf(t),7),opts=[mon,E.addDays(mon,7)],d=Q.draft,g=d.goals,c=E.goalsFrom(g.plan);if(opts.indexOf(d.start)<0)d.start=mon;
  return [stageEl(d.hero),h("h1",{},(d.name.trim()||"Your hero")+" is ready"),
    h("div",{},[["Focus",FOCUS[g.focus]?FOCUS[g.focus].name:"Not set"],["Each week",plural(c.lifts,"strength session")+", "+c.sessions+" cardio, "+plural(c.restDays,"free day")],["Sleep",g.sleepH+" hours or more in bed"],["Food",g.food==="numbers"?num(g.protein)+" g protein, "+num(g.kcal)+" calories":"Two simple habits"]].map(function(r){return h("div.q",{},h("b",{},r[0]),h("span",{},r[1]))})),
    h("div.field",{},h("b",{},"When does Season 1 start?"),h("div.choice",{role:"group"},opts.map(function(k){return h("button",{type:"button","data-k":"s"+k,"aria-pressed":String(d.start===k),on:function(){d.start=k;SFX.tap();keepDraft();refresh(true)}},k===t?"Today":longDay(k),h("small",{},k===t?"Four weeks, starting now":"Practice until then"))}))),
    h("p.note",{},"Tetherkeep isn't medical advice. If you're pregnant, injured, managing a condition or new to exercise, check your plan with a doctor or physical therapist.")];
}
var STEPS=[null,bodyForm,gearForm,goalForm,weekForm,foodForm,startForm],EDITS={body:1,gear:2,goals:3,week:4,food:5};
/* Returns what's wrong with the current step, or null. */
function problem(i){
  var g=Q.draft.goals;
  if(i===1&&!Q.draft.name.trim())return "Give your character a name.";
  if(i===3&&!g.focus)return "Pick what matters most right now.";
  if(i===4){var n={lift:0,cardio:0},free=0;DAYS.forEach(function(d){var a=g.plan[d[0]];if(!a.length)free++;a.forEach(function(x){n[E.kind(x)]++})});
    if(!n.lift)return "Add at least one strength day.";if(!n.cardio)return "Add at least one cardio day.";if(n.lift>5||n.cardio>4)return "That's more than the game counts: up to 5 strength and 4 cardio sessions.";if(!free)return "Leave at least one day free for rest."}
  if(i===5&&g.food==="numbers"){var p=+g.protein,k=+g.kcal;if(!(p>=30&&p<=400))return "Enter a protein target between 30 and 400 grams.";if(!(k>=KCAL_MIN))return "Tetherkeep won't set a calorie target under 1,200. A doctor or dietitian can guide a plan like that.";if(k>9000)return "Enter a calorie target under 9,000."}
  return null;
}
function goalsOut(g){return {focus:g.focus,list:g.list.map(function(q){return {t:((q&&q.t)||"").trim(),done:!!(q&&q.done)}}).filter(function(q){return q.t}),plan:g.plan,sleepH:g.sleepH,food:g.food,protein:g.food==="numbers"?Math.round(+g.protein):null,kcal:g.food==="numbers"?Math.round(+g.kcal):null}}
function forward(){
  Q.err=problem(Q.step);if(Q.err){refresh();var e=box.querySelector(".err");if(e)e.scrollIntoView({block:"center"});return}
  SFX.yes();
  if(Q.edit){st.name=Q.draft.name.trim();st.hero=A.look(Q.draft.hero);st.goals=goalsOut(Q.draft.goals);Q.edit=null;Q.draft=null;Q.step=0;save();refresh();scrollTo(0,0);return}
  if(Q.step<STEPS.length-1){Q.step++;Q.openDay=null;keepDraft();refresh();scrollTo(0,0);return}
  var d=Q.draft,t=today();
  st=clean({v:1,created:t,name:d.name.trim(),hero:d.hero,goals:goalsOut(d.goals),season:{n:1,start:d.start},log:{}});
  save();write(DRAFT,null);Q.draft=null;Q.step=0;Q.tab="log";
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
  refresh();scrollTo(0,0);
}
function back(){Q.err=null;SFX.tap();if(Q.edit){Q.edit=null;Q.draft=null;Q.step=0}else{Q.step--;keepDraft()}refresh();scrollTo(0,0)}
function edit(what){Q.edit=what;Q.step=EDITS[what];Q.err=null;Q.openDay=null;var g=clone(st.goals),c=E.goalsFrom(g.plan);while(g.list.length<3)g.list.push({t:""});g.lifts=c.lifts;g.sessions=c.sessions;Q.draft={name:st.name,hero:clone(st.hero),goals:g};SFX.tap();refresh();scrollTo(0,0)}
function setupScreen(){
  var last=Q.step===STEPS.length-1;
  return [h("div.qWrap.setup",{},h("div.top",{},h("span.dim.sm",{},Q.edit?"Editing":"Step "+Q.step+" of "+(STEPS.length-1))),STEPS[Q.step](),Q.err&&h("p.err",{role:"alert"},Q.err)),
    h("div.foot",{},h("div",{},h("button",{type:"button","data-k":"back",on:back},Q.edit?"Cancel":"Back"),h("button.go",{type:"button","data-k":"next",on:forward},Q.edit?"Save":last?"Enter the keep":"Next")))];
}
function welcomeScreen(){
  var ios=/iPhone|iPad|iPod/.test(navigator.userAgent),app=navigator.standalone===true||(root.matchMedia&&matchMedia("(display-mode:standalone)").matches),dr=read(DRAFT);
  return h("div.qWrap",{},h("div.bleed",{},sceneEl("gatehouse",Object.assign({},A.DEFAULT,{armor:"ranger",color:5,hair:"long",hairColor:3}),"hound")),h("h1",{},"Tetherkeep"),
    h("p",{},"Your workouts, sleep and meals build a hero. Log your day, then take them into the keep and fight, one turn at a time."),
    !app&&h("div.lock",{},h("b",{},"Put it on your home screen first"),h("p.note",{},ios?"In Safari, tap Share, then Add to Home Screen, and open Tetherkeep from there. A game started in Safari won't carry over to the home screen version.":"Open your browser's menu and choose Install or Add to Home screen. It then opens like any other app.")),
    h("button.go",{type:"button","data-k":"new",on:function(){Q.draft=dr&&dr.draft&&dr.draft.hero&&dr.draft.goals?dr.draft:newDraft();Q.draft.hero=A.look(Q.draft.hero);Q.step=dr&&dr.step>0&&dr.step<STEPS.length?dr.step:1;SFX.yes();refresh();scrollTo(0,0)}},dr?"Continue setting up":"Create your character"),
    Q.restore?restoreForm():h("div",{},h("button.plain",{type:"button","data-k":"restore",on:function(){Q.restore=true;refresh()}},"I have a backup code")),
    h("p.note",{},"What you enter stays on this device. There's no account, and none of it is sent anywhere."));
}
function restoreForm(){
  var ta=h("textarea",{id:"code","aria-label":"Backup code",autocapitalize:"off",spellcheck:"false"});
  return h("div.stack",{},h("b",{},"Paste your backup code"),ta,h("div.row2",{},h("button.go",{type:"button","data-k":"doRestore",on:function(){
    var x=fromCode(ta.value);if(!x){Q.err="That code isn't complete. Copy all of it and try again.";var v=ta.value;refresh(true);document.getElementById("code").value=v;return}
    st=x;save();write(DRAFT,null);Q.restore=false;Q.err=null;SFX.win();refresh();scrollTo(0,0)}},"Restore"),h("button",{type:"button",on:function(){Q.restore=false;Q.err=null;refresh()}},"Cancel")),Q.err&&h("p.err",{role:"alert"},Q.err));
}

/* ---- shared pieces ---- */
function bars(p){return h("div.bars",{},E.PILLARS.map(function(x){var v=p[x.id];return h("div.bar",{c:x.id},h("span",{},x.habit),h("div.track.gate",{role:"img","aria-label":x.habit+" "+v+" of 100"},h("i",{w:v})),h("b",{},v))}))}
function lowestOf(p){return E.PILLARS.slice().sort(function(a,b){return p[a.id]-p[b.id]})[0]}
function unit(id,g){return id==="lift"?"A strength session adds "+Math.round(100/g.lifts)+".":id==="cardio"?"A cardio session adds "+Math.round(60/g.sessions)+", an easy 20 minutes adds 10.":id==="rest"?"A night with "+st.goals.sleepH+" hours in bed adds 14.":"Each food target you hit adds 10."}
function torches(){var a=[];for(var i=0;i<E.BANK;i++)a.push(h(i<st.prog.tokens?"i.lit":"i"));return h("div.torches",{role:"img","aria-label":plural(st.prog.tokens,"battle")+" ready of "+E.BANK},a)}
function foodNames(){var g=st.goals;return g.food==="numbers"?["Protein, "+num(g.protein)+" g or more","Calories, "+num(g.kcal-150)+" to "+num(g.kcal+150)]:["Protein with every meal","Regular meals, none skipped"]}

/* ---- log ---- */
/* "Went to plan" fills in whatever hasn't been answered yet, and can be taken back. */
function planLeft(key){
  var d=st.log[key]||{},w=d.w||{},names=E.planned(key,data()),any=Object.keys(w).length,fn=foodNames(),out=[];
  names.forEach(function(n){if(!w[n])out.push({w:n,text:n+" done"})});
  if(!names.length&&!any&&typeof d.rest!=="boolean")out.push({f:"rest",text:"a full rest day"});
  if(typeof d.sleep!=="boolean")out.push({f:"sleep",text:st.goals.sleepH+" hours in bed"});
  var food=["f1","f2"].filter(function(f){return typeof d[f]!=="boolean"});
  if(food.length===2)out.push({f:"f1",text:st.goals.food==="numbers"?"both food targets":"both food habits"},{f:"f2"});
  else if(food.length)out.push({f:food[0],text:fn[food[0]==="f1"?0:1].replace(/,.*/,"").toLowerCase()});
  return out;
}
function planBox(key){
  var left=planLeft(key),u=Q.undo&&Q.undo.key===key?Q.undo:null,t=left.map(function(x){return x.text}).filter(Boolean);
  if(u)return h("div.plan",{},h("p",{role:"status"},"Filled in. Change anything that was different.",h("button.plain",{type:"button","data-k":"plan",on:function(){SFX.tap();Q.undo=null;putDay(key,function(d){u.left.forEach(function(x){if(x.f)delete d[x.f];else if(d.w)delete d.w[x.w]})})}},"Undo")));
  if(!left.length)return h("div.plan",{},h("p.dim",{},"This day is all filled in."));
  return h("div.plan",{},h("button",{type:"button","data-k":"plan",on:function(){SFX.yes();Q.undo={key:key,left:left};putDay(key,function(d){left.forEach(function(x){if(x.f)d[x.f]=true;else(d.w=d.w||{})[x.w]="done"})},true)}},(key===today()?"Today":"This day")+" went to plan",h("small",{},"Fills in "+(t.length>1?t.slice(0,-1).join(", ")+" and "+t[t.length-1]:t[0]))));
}
function putDay(key,fn,keepUndo){if(!keepUndo)Q.undo=null;var d=st.log[key]||(st.log[key]={});fn(d);if(d.w&&!Object.keys(d.w).length)delete d.w;if(!Object.keys(d).length)delete st.log[key];save();refresh(true)}
function flagRow(key,c,name,field,note){
  var d=st.log[key]||{},v=d[field];
  return h("div.q",{c:c},h("div",{},h("div.nm",{},name),note&&h("div.note",{},note)),h("div.seg",{c:c},[[true,"Yes"],[false,"No"]].map(function(o){
    return h(o[0]?"button":"button.no",{type:"button","data-k":field+o[0],"aria-label":name+": "+o[1],"aria-pressed":String(v===o[0]),on:function(){SFX[o[0]?"yes":"tap"]();putDay(key,function(d){if(v===o[0])delete d[field];else d[field]=o[0]})}},o[1])})));
}
function logScreen(M){
  var key=Q.day;if(!key||key>M.key||key<M.open[0]||key<M.ph.start)key=M.key;
  var d=st.log[key]||{},w=d.w||{},week=E.mondayOf(key),W=M.weeks.filter(function(x){return x.week===week})[0]||M.now,low=lowestOf(W.p),fn=foodNames();
  var names=E.planned(key,M.d);Object.keys(w).forEach(function(n){if(names.indexOf(n)<0)names.push(n)});
  var strip=h("div.days",{role:"group","aria-label":"Day to log"},[0,1,2,3,4,5,6].map(function(i){var k=E.addDays(week,i),f=E.dayFacts(k,M.d);
    return h("button"+(k===key?".on":"")+(f.logged?".logged":""),{type:"button","data-k":"day"+i,disabled:k>M.key||k<M.ph.start,"aria-pressed":String(k===key),"aria-label":longDay(k)+(f.logged?", logged":""),on:function(){Q.day=k;Q.adding=false;SFX.tap();refresh(true)}},DAYS[i][1],h("span",{},+k.slice(8)))}));
  var rows=names.map(function(n){var c=E.kind(n);
    function b(lab,val,cls){var on=w[n]===val;return h("button"+(cls||""),{type:"button","data-k":n+val,"aria-label":n+": "+lab,"aria-pressed":String(on),on:function(){SFX[val==="skipped"?"tap":"yes"]();putDay(key,function(d){d.w=d.w||{};if(on)delete d.w[n];else d.w[n]=val})}},lab)}
    return h("div.q",{c:c},h("div.nm.wide",{},n),h("div.seg.wide",{c:c},b("Done","done"),b("Stopped for pain","pain"),b("Skipped","skipped",".no")),w[n]==="pain"&&h("div.note.wide",{},"Full credit. Stopping was the right call. Sharp or worsening pain needs a doctor or physical therapist."))});
  var trained=names.some(function(n){return w[n]==="done"||w[n]==="pain"}),allSkipped=names.length&&names.every(function(n){return w[n]==="skipped"});
  if(!trained&&(!names.length||allSkipped))rows.push(flagRow(key,"rest","Full rest day","rest",names.length?null:"Nothing is planned."));
  rows.push(flagRow(key,"cardio","20 easy minutes","easy","A walk, a stretch or a cooldown"),flagRow(key,"rest",st.goals.sleepH+" hours or more in bed","sleep","The night before"),flagRow(key,"food",fn[0],"f1"),flagRow(key,"food",fn[1],"f2"));
  return [h("h1",{},key===M.key?"Today":longDay(key)),
    M.ph.id==="practice"&&h("p.dim",{},"Practice until "+longDay(M.ph.end)+". Season 1 starts the next day with a clean slate."),
    M.open.length>1&&h("div.seg",{},M.open.map(function(x,i){return h("button",{type:"button","data-k":"wk"+i,"aria-pressed":String(x===week),on:function(){Q.day=i===0?E.addDays(x,6):M.key;SFX.tap();refresh(true)}},i===0?"Last week (closes tonight)":"This week")})),
    strip,planBox(key),h("div.rows",{},rows),
    E.addDays(st.backupAt||st.created,14)<=M.key&&h("p.note",{},"It's been two weeks without a backup. Make a code at the bottom of the Hero screen, so a lost phone doesn't take "+st.name+" with it."),
    Q.adding?h("div",{},h("p.note",{},"What did you do? It's logged as done."),E.WORKOUTS.map(function(grp){return h("div.chips",{c:grp[0]},grp[1].filter(function(n){return names.indexOf(n)<0}).map(function(n){return h("button",{type:"button","data-k":"add"+n,on:function(){Q.adding=false;SFX.yes();putDay(key,function(d){(d.w=d.w||{})[n]="done"})}},n)}))}),h("button.plain",{type:"button",on:function(){Q.adding=false;refresh(true)}},"Cancel"))
      :h("div",{},h("button.plain",{type:"button","data-k":"add",on:function(){Q.adding=true;refresh(true)}},"Add another workout")),
    F.foundBox(h,finds()),F.fireBox(h,finds()),
    h("section.stack",{},h("div.line",{},h("h2",{},"Week of "+short(week)),h("span",{},num(E.weekXp(W.p))+" of 600 XP")),bars(W.p),
      h("p.note",{},E.lowest(W.p)>=100?"All four are full. Nothing more to earn this week, so recover.":low.habit+" is lowest and counts extra. "+unit(low.id,M.g)+(E.lowest(W.p)<E.GATE?" Get all four past the 50 mark to earn a boss key.":" You have this week's boss key.")))];
}

/* ---- map ---- */
function seasonBox(M){
  if(!M.over)return null;
  var t=M.key,next=E.dow(t)===0?t:E.addDays(E.mondayOf(t),7),open=st.goals.list.filter(function(g){return !g.done}).length;
  return h("div.lock",{},h("h2",{},"Four weeks done"),h("p",{},"You reached level "+M.pr.level+" and beat "+plural(st.prog.bosses.length,"boss").replace("bosss","bosses")+". You can keep playing this season, or start the next one fresh."),
    st.goals.list.length>0&&h("p.note",{},open?"Look over your goals on the Hero screen first.":"You ticked off every goal you set."),
    st.next?h("p.note",{},"Season "+(st.season.n+1)+" starts "+longDay(st.next)+"."):h("button.go",{type:"button","data-k":"nextSeason",on:function(){st.next=next;st.fight=null;SFX.win();save();refresh();scrollTo(0,0)}},"Start Season "+(st.season.n+1)+(next===t?" now":" on "+short(next))));
}
function mapScreen(M){
  var z=M.zone,pg=st.prog,practice=M.ph.id==="practice",nextId=M.done?null:M.boss?z.boss:z.nodes[M.at],saved=st.fight&&!st.fight.b.over?st.fight:null,out=[];
  out.push(h("div.bleed",{},sceneEl(z.id,st.hero,M.shade?"shade":nextId||z.boss||z.nodes[z.nodes.length-1])),h("div.line",{},h("h1",{},z.name),torches()),
    h("p.dim",{},M.done?(practice?"Practice cleared. Spar as often as you like until Season 1 starts on "+short(st.season.start)+".":"Every boss is beaten. The Keep is quiet, and your levels are yours."):pg.tokens?plural(pg.tokens,"battle")+" ready. Each day you log earns one, up to five.":"No battles left. Log a day to earn one."),seasonBox(M));
  if(saved)out.push(h("div.lock",{},h("b",{},"You left a fight with the "+E.ENEMIES[saved.b.enemy].name+"."),h("button.go",{type:"button","data-k":"resume",on:function(){Q.fighting=true;Q.result=null;SFX.tap();refresh();scrollTo(0,0)}},"Resume")));
  if(M.shade&&!saved)out.push(h("div.lock",{},h("h2",{},"The Shade is on the path"),h("p",{},"Two planned training days went by in a row. "+(M.shade.weakened?"You've trained since, so it's at half strength. Finish it.":"Do your next session and it drops to half strength. Fighting it costs no battle.")),
    h("button"+(M.shade.weakened?".go":""),{type:"button","data-k":"shade",on:function(){begin(M,"shade","shade",M.shade.weakened?.5:1)}},M.shade.weakened?"Fight the Shade":"Fight it at full strength")));
  var blocked=!!(saved||M.shade),nodes=z.nodes.map(function(id,i){var s=i<M.at?"done":i===M.at&&!M.done?"next":"todo",e=E.ENEMIES[id];
    return h("div.node."+s,{},enemyEl(id),h("div",{},h("div.nm",{},s==="todo"?"Unknown":e.name),h("div.note",{},s==="done"?"Beaten":s==="todo"?"Beat the one before it":e.tests?"Tests "+P[e.tests].stat+" ("+P[e.tests].habit.toLowerCase()+")":e.tip)),
      M.done&&practice?h("button",{type:"button","data-k":"spar"+i,disabled:blocked,on:function(){begin(M,id,"spar")}},"Spar"):s==="next"&&h("button.go",{type:"button","data-k":"fight",disabled:blocked||!pg.tokens,on:function(){begin(M,id,"node")}},"Fight"))});
  if(z.boss)nodes.push(h("div.node."+(M.done?"done":M.boss?"next":"todo"),{},enemyEl(z.boss),h("div",{},h("div.nm",{},M.boss||M.done?E.ENEMIES[z.boss].name:"Boss"),h("div.note",{},M.done?"Beaten":M.keys>0?"You hold a boss key":"Needs a boss key")),
    M.boss&&M.keys>0&&h("button.go",{type:"button","data-k":"boss",disabled:blocked||!pg.tokens,on:function(){begin(M,z.boss,"boss")}},"Fight")));
  out.push(h("div.path",{},nodes));
  if(z.boss&&!M.done&&M.keys<=0)out.push(h("div.lock",{},h("h2",{},"Boss key"),h("p.note",{},"Bring all four habits to 50 in one week. "+E.PILLARS.filter(function(p){return M.now.p[p.id]<E.GATE}).map(function(p){return p.habit+" is at "+M.now.p[p.id]}).join(", ")+"."),bars(M.now.p)));
  if(!practice&&M.zi<M.zones.length-1)out.push(h("p.note",{},"Ahead: "+M.zones.slice(M.zi+1).map(function(x){return x.name}).join(", ")+"."));
  return out;
}

/* ---- hero ---- */
function heroScreen(M){
  var p=M.pr,H=M.hero,low=lowestOf(p.raw),g=M.g,fn=foodNames();
  var gives={lift:"Strike hits for "+Math.round(H.power)+", Heavy for "+Math.round(H.power*2.4),cardio:H.maxEn+" energy, Breathe restores "+H.breath,rest:"Breathe heals "+H.heal+" and clears "+(H.perks.indexOf("steady")>=0?"all":H.cleanse)+" poison",food:H.maxHp+" health"};
  function link(t,k){return h("button",{type:"button","data-k":"e"+k,on:function(){edit(k)}},t)}
  return [h("div.bleed",{},sceneEl(M.zone.id,st.hero,null)),h("div.line",{},h("h1",{},st.name),h("span.dim",{},"Level "+p.level)),
    h("div.track",{role:"img","aria-label":num(p.into)+" of "+num(p.need)+" XP to the next level"},h("i",{w:100*p.into/p.need,c:"lift"})),h("p.note",{},num(p.into)+" of "+num(p.need)+" XP to level "+(p.level+1)),
    h("div.row2",{},link("Change look","body"),link("Change gear","gear")),
    h("section.stack",{},h("h2",{},"Goals"),h("p.dim",{},FOCUS[st.goals.focus].name),st.goals.list.map(function(q,i){return h("div.goal",{},h("button",{type:"button","data-k":"g"+i,"aria-pressed":String(q.done),"aria-label":"Reached: "+q.t,on:function(){q.done=!q.done;SFX[q.done?"win":"tap"]();save();refresh(true)}},q.done?"✓":""),h("span",{},q.t))}),
      h("div.row2",{},link("Edit goals","goals"),link("Edit schedule","week"),link("Edit sleep and food","food"))),
    F.petBox(h,finds()),F.storyBox(h,finds()),
    h("section",{},E.PILLARS.map(function(x){return h("div.stat",{c:x.id},h("b",{},x.stat),h("div.note",{},gives[x.id]+(p.bank[x.id]?". "+p.bank[x.id]+" more banked until "+low.habit.toLowerCase()+" catches up":"")),h("div.v",{},p.stats[x.id]))})),
    h("section.stack",{},h("h2",{},"Skills"),h("table",{},E.PERKS.map(function(k){return h("tr",{},h("td",{},h("b",{},k.name),h("div.note",{},k.text)),h("td",{},p.level>=k.level?"Learned":"Level "+k.level))}))),
    h("section.stack",{},h("h2",{},"How points work"),h("p.note",{},"Every 25 points raises a stat by 1. No stat can sit more than 3 above your lowest."),
      h("table",{},h("tr",{},h("th",{},"Each week, up to 100"),h("th",{},"Points")),[["Strength sessions, up to "+g.lifts,Math.round(100/g.lifts)+" each"],["Cardio sessions, up to "+g.sessions,Math.round(60/g.sessions)+" each"],["Days with 20 easy minutes, up to 4","10 each"],["Nights with "+st.goals.sleepH+" h in bed, up to 5","14 each"],["One full rest day","30"],[fn[0],"10 a day"],[fn[1],"10 a day"]].map(function(r){return h("tr",{},h("td",{},r[0]),h("td",{},r[1]))})),
      h("p.note",{},"Weekly XP is your total plus twice your lowest habit. Your weight never affects the game.")),
    h("section.stack",{},h("h2",{},"Weeks"),h("table",{},h("tr",{},h("th",{},"Week of"),h("th",{},"XP")),M.weeks.slice().reverse().map(function(w){return h("tr",{},h("td",{},short(w.week)+(w.open?" (open)":""),h("div.note",{},E.PILLARS.map(function(x){return x.habit+" "+w.p[x.id]}).join(", "))),h("td",{},num(E.weekXp(w.p))))})),
      st.history.map(function(s){return h("p.note",{},"Season "+s.n+": level "+s.level+", "+s.bosses+" of 4 bosses")})),
    F.reminderBox(h,finds()),backupBox(),
    h("div.row2",{},h("button",{type:"button","data-k":"mute",on:function(){st.muted=!st.muted;save();SFX.yes();refresh(true)}},st.muted?"Turn sound on":"Turn sound off"),!Q.erase&&h("button",{type:"button","data-k":"erase",on:function(){Q.erase=true;refresh(true)}},"Erase everything")),
    Q.erase&&h("div.lock",{},h("p",{},"This deletes "+st.name+" and every log on this device. It can't be undone without a backup code."),h("div.row2",{},h("button.go",{type:"button","data-k":"reallyErase",on:function(){write(KEY,null);write(DRAFT,null);st=null;Q.erase=false;Q.tab="log";refresh();scrollTo(0,0)}},"Erase"),h("button",{type:"button",on:function(){Q.erase=false;refresh(true)}},"Keep playing")))];
}
function backupBox(){
  function made(msg){st.backupAt=today();Q.copied=msg;save();refresh(true)}
  var code=Q.backup?toCode():"";
  return h("section.stack",{},h("h2",{},"Backup"),h("p.note",{},"Your game lives only on this device. Save a code now and then so you can restore it after a phone change or a cleared browser."+(st.backupAt?" Last backup: "+short(st.backupAt)+".":" No backup yet.")),
    !Q.backup?h("div",{},h("button",{type:"button","data-k":"backup",on:function(){Q.backup=true;Q.copied="";SFX.tap();refresh(true)}},"Make a backup code")):
    [h("textarea",{id:"out",readonly:true,"aria-label":"Your backup code",val:code}),h("div.row2",{},h("button.go",{type:"button","data-k":"copy",on:function(){
      (navigator.clipboard?navigator.clipboard.writeText(code):Promise.reject()).then(function(){made("Copied. Paste it somewhere safe, such as a note or an email to yourself.")},function(){var t=document.getElementById("out");t.focus();t.select();Q.copied="";})}},"Copy code"),
      navigator.share&&h("button",{type:"button","data-k":"share",on:function(){navigator.share({title:"Tetherkeep backup",text:code}).then(function(){made("Shared.")},function(){})}},"Send it somewhere")),Q.copied&&h("p.note",{role:"status"},Q.copied)]);
}

/* ---- battle ---- */
function begin(M,id,kind,mult){st.fight={kind:kind,b:E.startBattle(M.hero,M.zone,id,(Date.now()^(Math.random()*1e9))|0,{hpMult:mult||1})};Q.fighting=true;Q.result=null;Q.busy=false;Q.low=lowestOf(M.pr.stats).id;Q.goals=M.g;Q.zones=M.zones;save();SFX.tap();refresh();scrollTo(0,0)}
function settle(f){
  var win=f.b.over==="win",z=f.b.zone,pg=st.prog;
  if(f.kind==="node"||f.kind==="boss")pg.tokens=Math.max(0,pg.tokens-1);
  if(f.kind!=="spar")win?pg.wins++:pg.losses++;
  if(win&&f.kind==="node")pg.cleared[z]=(pg.cleared[z]||0)+1;
  if(win&&f.kind==="boss")pg.bosses.push(z);
  if(win&&f.kind==="shade")pg.shadeBeaten=E.addDays(today(),-1);
  Q.result=win?"win":"loss";SFX[Q.result]();st.fight=null;save();
}
var MOVES=[{id:"strike",n:"Strike"},{id:"heavy",n:"Heavy"},{id:"guard",n:"Guard"},{id:"breathe",n:"Breathe"}];
function moveNote(b,m){return m==="strike"?"About "+E.preview(b,m)+" damage, 1 energy":m==="heavy"?"About "+E.preview(b,m)+" damage, 3 energy":m==="guard"?"Blocks 75%, stops venom and drain":"Heals "+b.hero.heal+", restores "+b.hero.breath+" energy"}
function intentText(b){
  var i=E.intent(b),m={hit:"A plain attack.",smash:"Guard this.",brace:"Strike is weak now. Heavy breaks through.",venom:"Adds "+i.poison+" poison unless you guard.",drain:"Takes "+i.drain+" energy unless you guard.",mend:"Heals unless you hit it with Heavy."};
  return {name:i.name,dmg:i.dmg,text:m[i.id],danger:i.id==="smash"};
}
var ui=null,cur=null,fx={},raf=0;
function fightScreen(){
  if(st.fight)cur=st.fight;
  var b=cur.b,e=E.ENEMIES[b.enemy];ui={};
  function meter(name,key,c){ui[key+"T"]=h("span");ui[key]=h("i",{c:c});return h("div.meter",{},h("div.line",{},h("b",{},name),ui[key+"T"]),h("div.track",{},ui[key]))}
  ui.cv=document.createElement("canvas");ui.cv.width=A.W;ui.cv.height=A.H;ui.cv.setAttribute("aria-hidden","true");
  ui.stage=h("div.bleed",{},ui.cv);ui.pips=h("div.pips",{role:"img"});ui.en=h("span.sm");ui.it=h("div.intent");ui.say=h("div.say",{"aria-live":"polite"},h("div",{},e.tip));
  var you=meter(st.name,"hp","food");you.appendChild(ui.pips);you.appendChild(ui.en);
  var foe=meter(e.name,"ehp","lift");ui.arm=h("span.sm.dim");foe.appendChild(ui.arm);ui.moves=h("div.moves");
  var el=h("div.fight",{},ui.stage,h("div.meters",{},you,foe),ui.it,ui.say,ui.moves);drawFight();loop();return el;
}
function hpBars(b){ui.hp.style.width=100*b.hp/b.hero.maxHp+"%";ui.hpT.textContent=b.hp+"/"+b.hero.maxHp}
function ehpBars(b){ui.ehp.style.width=100*b.ehp/b.emax+"%";ui.ehpT.textContent=b.ehp+"/"+b.emax}
function drawFight(){
  var b=cur.b;hpBars(b);ehpBars(b);
  ui.pips.textContent="";for(var i=0;i<b.hero.maxEn;i++)ui.pips.appendChild(h(i<b.en?"i.on":"i"));
  ui.pips.setAttribute("aria-label","Energy "+b.en+" of "+b.hero.maxEn);ui.en.textContent="Energy "+b.en+"/"+b.hero.maxEn+(b.poison?", poison "+b.poison:"");
  ui.arm.textContent=b.armor?"Armor takes "+Math.round(b.armor)+" off each hit":"No armor";ui.it.textContent="";ui.moves.textContent="";
  if(Q.result){resultPanel(b);return}
  var t=intentText(b);ui.it.className="intent"+(t.danger?" danger":"");
  ui.it.appendChild(h("div",{},h("div.px",{},"Next: "+t.name),h("div.sm",{},t.text)));if(t.dmg)ui.it.appendChild(h("div.px.n",{role:"img","aria-label":"about "+t.dmg+" damage"},t.dmg));
  MOVES.forEach(function(m){ui.moves.appendChild(h("button",{type:"button","data-k":"m"+m.id,disabled:Q.busy||!E.canUse(b,m.id),on:function(){play(m.id)}},h("span.px",{},m.n),h("small",{},moveNote(b,m.id))))});
  ui.moves.appendChild(h("button.plain",{type:"button","data-k":"leave",on:function(){if(Q.busy)return;Q.fighting=false;refresh();scrollTo(0,0)}},"Save and leave"));
}
function resultPanel(b){
  var win=Q.result==="win",e=E.ENEMIES[b.enemy],tests=e.tests||Q.low||"lift",p=P[tests],k=cur.kind,zones=Q.zones||E.ZONES.slice(1),n=st.prog.bosses.length,g=Q.goals||E.goalsFrom(st.goals.plan);
  ui.it.className="intent";ui.it.appendChild(h("div",{},h("div.px",{},win?"The "+e.name+" is beaten":"You were beaten")));ui.say.textContent="";
  ui.say.appendChild(h("div",{},win?(k==="boss"?(n>=zones.length?"That was the last of them. The season is yours.":"The way to "+zones[n].name+" is open."):k==="shade"?"The path is clear again.":k==="spar"?"Good practice.":"The path goes on."):
    p.stat+" is what this fight asks for, and it comes from "+p.habit.toLowerCase()+". "+unit(p.id,g)+(k==="spar"||k==="shade"?"":" You lose only the battle you spent.")));
  ui.moves.appendChild(h("button.go",{type:"button","data-k":"done",on:function(){Q.fighting=false;Q.result=null;cur=null;SFX.tap();refresh();scrollTo(0,0)}},h("span.px",{},"Back to the map")));
}
function loop(){
  cancelAnimationFrame(raf);
  (function step(t){
    if(!Q.fighting||!ui||!ui.cv.isConnected&&t)return;
    var b=cur.b;
    paint(ui.cv,b.zone,b.hp>0||Q.busy?st.hero:null,b.ehp>0||Q.busy?b.enemy:null,{hup:calm?0:Math.floor((t||0)/450)%2,eup:calm?0:Math.floor((t||0)/600)%2,hx:fx.hx||0,ex:fx.ex||0,hflash:fx.hf,eflash:fx.ef,guard:fx.g,swing:fx.sw});
    raf=requestAnimationFrame(step);
  })(0);
}
function pop(side,text,col){
  var x=h("div.px",{},text);x.style.cssText="position:absolute;top:18%;"+(side==="e"?"right:14%":"left:14%")+";font-size:44px;color:"+col+";text-shadow:0 2px 0 #140c10,2px 0 0 #140c10,-2px 0 0 #140c10,0 -2px 0 #140c10;pointer-events:none";
  ui.stage.appendChild(x);if(!calm&&x.animate)x.animate([{transform:"translateY(8px)",opacity:1},{transform:"translateY(-20px)",opacity:1,offset:.7},{transform:"translateY(-26px)",opacity:0}],{duration:800});setTimeout(function(){x.remove()},780);
}
function play(m){
  var f=cur;if(Q.busy||!f||!E.canUse(f.b,m))return;
  var ev=E.act(f.b,m),b=f.b,e=E.ENEMIES[b.enemy],lines=[],i=0;Q.busy=true;if(b.over)settle(f);else save();
  [].forEach.call(ui.moves.children,function(x){x.disabled=true});
  var gap=calm?120:430;
  (function next(){
    fx={g:m==="guard"};if(cur!==f)return;
    if(i>=ev.length){fx={};Q.busy=false;drawFight();var k=b.over&&ui.moves.querySelector("button");if(k)k.focus({preventScroll:true});return}
    var v=ev[i++],wait=gap;
    if(v.t==="hero"){fx.hx=calm?0:14;fx.sw=true;fx.ef=true;SFX[v.m]();pop("e",v.dmg,"#ffcf5a");lines.push(["You hit for ",h("b",{},v.dmg),v.braced?". It was braced.":"."])}
    else if(v.t==="guard"){SFX.guard();lines.push("You raise your guard.");wait=gap/2}
    else if(v.t==="breathe"){SFX.breathe();if(v.heal)pop("h","+"+v.heal,"#9db0f5");lines.push("You breathe: +"+v.heal+" health, +"+v.en+" energy"+(v.cleared?", "+v.cleared+" poison cleared":"")+".")}
    else if(v.t==="enemy"){fx.ex=calm?0:-14;fx.hf=!v.guarded;SFX[v.guarded?"guard":"hurt"]();pop("h",v.dmg,"#ff9b83");lines.push(["The "+e.name+" hits for ",h("b",{},v.dmg),v.guarded?", mostly blocked.":v.poison?" and poisons you.":v.drain?" and drains "+v.drain+" energy.":"."])}
    else if(v.t==="brace")lines.push("The "+e.name+" holds its guard.");
    else if(v.t==="mend"){pop("e","+"+v.heal,"#9fe0b0");lines.push("The "+e.name+" heals "+v.heal+".")}
    else if(v.t==="mendstop")lines.push("Your Heavy stops it healing.");
    else if(v.t==="riposte"){fx.ef=true;SFX.strike();pop("e",v.dmg,"#ffcf5a");lines.push("Riposte for "+v.dmg+".")}
    else if(v.t==="poison"){pop("h",v.dmg,"#c9e07a");lines.push("Poison takes "+v.dmg+".")}
    else if(v.t==="stand")lines.push("Last stand. You're still up with 1 health.");
    else if(v.t==="loss"&&v.timeout)lines.push("Neither of you can finish it, and you withdraw.");
    else wait=60;
    ui.say.textContent="";lines.slice(-3).forEach(function(p){ui.say.appendChild(h("div",{},p))});
    ehpBars(b);if(i>=ev.length-1)hpBars(b);setTimeout(next,wait);
  })();
}

/* ---- page ---- */
function tabs(){return h("nav.tabs",{"aria-label":"Game"},h("div",{},[["log","Log"],["map","Fight"],["hero","Hero"]].map(function(t){
  return h("button",{type:"button","data-k":"tab"+t[0],"aria-current":Q.tab===t[0]?"page":null,on:function(){Q.tab=t[0];Q.adding=Q.erase=Q.backup=false;Q.reveal=Q.undo=null;SFX.tap();refresh();scrollTo(0,0)}},t[1])})))}
/* keep: stay where the player is on the page, and keep focus on the same control */
function refresh(keep){
  if(Q.busy)return;
  if(Q.fighting&&ui&&ui.cv&&ui.cv.isConnected)return; // the battle screen draws itself
  var y=scrollY,a=document.activeElement,fk=a&&box.contains(a)?(a.dataset.k||a.id):null,els;
  if(Q.draft)els=setupScreen();
  else if(!st)els=[welcomeScreen()];
  else{
    var M=model();
    if(Q.fighting&&(st.fight||cur))els=[fightScreen()];
    else{Q.fighting=false;els=[h("div.qWrap",{},h("div.top",{},h("span.dim.sm",{},M.ph.name),h("span.dim.sm",{},"Level "+M.pr.level+", "+plural(st.prog.tokens,"battle")+" ready")),
      Q.saveBad&&h("p.err",{role:"alert"},"This browser isn't letting Tetherkeep save. Private browsing or full storage can cause that."),Q.tab==="log"?logScreen(M):Q.tab==="map"?mapScreen(M):heroScreen(M)),tabs()]}
  }
  box.textContent="";els.forEach(function(e){box.appendChild(e)});
  if(keep)scrollTo(0,y);
  if(fk){var n=[].filter.call(box.querySelectorAll("[data-k],[id]"),function(x){return (x.dataset.k||x.id)===fk})[0];if(n)n.focus({preventScroll:true})}
}
function boot(){
F=root.TetherFinds;F.install(A);
st=clean(read(KEY));
(function(){var raw=read(KEY);if(st&&raw&&raw.fight&&raw.fight.b&&E.ENEMIES[raw.fight.b.enemy]&&!raw.fight.b.over)st.fight=raw.fight})();
var shownDay=today();
function wake(){if(today()!==shownDay){shownDay=today();Q.day=null;if(!Q.draft)refresh(true)}}
setInterval(wake,30000);document.addEventListener("visibilitychange",function(){if(!document.hidden)wake()});
addEventListener("storage",function(e){if(e.key===KEY&&!Q.busy&&!Q.fighting){st=clean(read(KEY));refresh(true)}}); // another tab saved
if("serviceWorker" in navigator&&location.protocol!=="file:"&&!/\/dev\//.test(location.pathname))navigator.serviceWorker.register("sw.js").catch(function(){});
refresh();
}
/* A page kept from before finds.js existed can still load this file, so fetch it if it's missing. */
if(root.TetherFinds)boot();else{var late=document.createElement("script");late.src="finds.js";late.onload=boot;document.body.appendChild(late)}
root.Tetherkeep={state:function(){return st},ui:Q,toCode:toCode,fromCode:fromCode};
})(window);
