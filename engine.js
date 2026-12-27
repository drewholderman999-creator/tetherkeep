/* Tetherkeep rules: scoring, levels and turn-based combat. Pure functions, no DOM and no storage,
   so dev/tests.html can check them and simulate whole seasons. */
(function(root){
"use strict";

/* ---- dates (YYYY-MM-DD keys) ---- */
function addDays(k,n){var d=new Date(k+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function dow(k){return (new Date(k+"T12:00:00Z").getUTCDay()+6)%7}
function mondayOf(k){return addDays(k,-dow(k))}
var DAY_KEYS=["mon","tue","wed","thu","fri","sat","sun"];

/* ---- habits ---- */
var PILLARS=[
  {id:"lift",habit:"Strength",stat:"Might",does:"Damage"},
  {id:"cardio",habit:"Cardio",stat:"Stamina",does:"Energy for moves"},
  {id:"rest",habit:"Rest",stat:"Recovery",does:"Healing, shaking off poison"},
  {id:"food",habit:"Nutrition",stat:"Vitality",does:"Max health"}
];
var IDS=PILLARS.map(function(p){return p.id});
var GATE=50,TETHER=3,PER_POINT=25,BANK=5;

/* ---- workouts a player can plan or log ---- */
var WORKOUTS=[
  ["lift",["Full body","Upper body","Lower body","Push","Pull","Legs","Glutes","Arms","Core","Pilates","Strength class"]],
  ["cardio",["Walk","Run","Bike","Swim","Row","Elliptical","Hike","Dance","Cardio class","Sport"]]
];
var KIND={};WORKOUTS.forEach(function(g){g[1].forEach(function(n){KIND[n]=g[0]})});
function kind(name){return KIND[name]||"none"}

/* Weekly goals come from the player's own schedule, so full marks always means "I did my week". */
function goalsFrom(plan){
  var c={lift:0,cardio:0,rest:0};
  DAY_KEYS.forEach(function(d){var a=(plan&&plan[d])||[];if(!a.length)c.rest++;a.forEach(function(n){if(c[kind(n)]!=null)c[kind(n)]++})});
  return {lifts:Math.max(1,Math.min(5,c.lift)),sessions:Math.max(1,Math.min(4,c.cardio)),restDays:c.rest};
}
/* A starting schedule for the given counts: strength days spread out first, cardio in the gaps, one day always free. */
function suggestPlan(lifts,sessions){
  var L={1:[["Full body",1]],2:[["Full body",0],["Full body",3]],3:[["Full body",0],["Full body",2],["Full body",4]],
    4:[["Upper body",0],["Lower body",1],["Upper body",3],["Lower body",4]],5:[["Push",0],["Pull",1],["Legs",2],["Upper body",4],["Lower body",5]]}[lifts]||[];
  var p={};DAY_KEYS.forEach(function(d){p[d]=[]});
  L.forEach(function(x){p[DAY_KEYS[x[1]]].push(x[0])});
  [5,1,3,2,4,0].forEach(function(i){if(sessions>0&&!p[DAY_KEYS[i]].length){p[DAY_KEYS[i]].push("Walk");sessions--}});
  [4,2,0,1,5].forEach(function(i){if(sessions>0&&p[DAY_KEYS[i]].length===1&&p[DAY_KEYS[i]][0]!=="Walk"){p[DAY_KEYS[i]].push("Walk");sessions--}});
  return p;
}

/* data: {log:{date:day}, plan:{mon..sun:[names]}}
   day: {w:{name:"done"|"pain"|"skipped"}, easy, sleep, rest, f1, f2} with true, false or missing for the last five.
   "pain" means a session was stopped for pain, and it counts in full. */
function dayFacts(key,data){
  var d=data.log[key]||{},w=d.w||{};
  var f={lifts:0,sessions:0,easy:d.easy===true,night:d.sleep===true,rest:false,f1:d.f1===true,f2:d.f2===true,
    logged:["easy","sleep","rest","f1","f2"].some(function(k){return typeof d[k]==="boolean"})};
  Object.keys(w).forEach(function(n){f.logged=true;if(w[n]==="skipped")return;
    if(kind(n)==="lift")f.lifts++;else if(kind(n)==="cardio")f.sessions++});
  f.rest=d.rest===true&&f.lifts+f.sessions===0;
  return f;
}
function scoreWeek(monday,data){
  var g=goalsFrom(data.plan),c={lifts:0,sessions:0,easy:0,nights:0,rest:0,food:0};
  for(var i=0;i<7;i++){
    var f=dayFacts(addDays(monday,i),data);
    c.lifts+=f.lifts;c.sessions+=f.sessions;c.easy+=f.easy?1:0;c.nights+=f.night?1:0;c.rest+=f.rest?1:0;c.food+=(f.f1?1:0)+(f.f2?1:0);
  }
  return {lift:Math.round(100*Math.min(1,c.lifts/g.lifts)),
    cardio:Math.round(60*Math.min(1,c.sessions/g.sessions))+Math.min(4,c.easy)*10,
    rest:Math.min(5,c.nights)*14+Math.min(1,c.rest)*30,
    food:Math.min(100,c.food*10),counts:c};
}
function lowest(p){return Math.min.apply(null,IDS.map(function(i){return p[i]||0}))}
function weekXp(p){return IDS.reduce(function(a,i){return a+(p[i]||0)},0)+2*lowest(p)}
function levelCost(n){return 150+25*n}

/* weeks: list of {lift,cardio,rest,food} */
function progress(weeks){
  var xp=0,sum={},raw={},eff={},bank={},keys=0;
  IDS.forEach(function(i){sum[i]=0});
  weeks.forEach(function(w){xp+=weekXp(w);if(lowest(w)>=GATE)keys++;IDS.forEach(function(i){sum[i]+=w[i]||0})});
  IDS.forEach(function(i){raw[i]=Math.floor(sum[i]/PER_POINT)});
  var low=lowest(raw);
  IDS.forEach(function(i){eff[i]=Math.min(raw[i],low+TETHER);bank[i]=raw[i]-eff[i]});
  var level=1,left=xp;
  while(left>=levelCost(level)){left-=levelCost(level);level++}
  return {xp:xp,level:level,into:left,need:levelCost(level),raw:raw,stats:eff,bank:bank,keys:keys};
}

/* ---- calendar ----
   season: {n, start}. Before it starts there is practice, from the week the hero was made.
   A season is planned as four weeks but stays open until the player starts the next one. */
function phaseOn(key,season,created){
  if(key<season.start)return {id:"practice",name:"Practice",start:mondayOf(created),end:addDays(season.start,-1)};
  return {id:"season",name:"Season "+season.n,start:season.start,end:addDays(season.start,27)};
}
/* A week stays open through the Monday after it ends. */
function openWeeks(today,phase){
  var m=mondayOf(today),out=[m];
  if(dow(today)===0&&addDays(m,-7)>=phase.start)out.unshift(addDays(m,-7));
  return out;
}

/* ---- the Shade: two planned training days in a row with nothing done ---- */
function planned(key,data){return ((data.plan||{})[DAY_KEYS[dow(key)]]||[]).slice()}
function trained(key,data){var f=dayFacts(key,data);return f.lifts+f.sessions>0}
/* Looks back two weeks, never before the season started. Returns null or {since, weakened}. */
function shade(today,data,start,beaten){
  var from=addDays(today,-14);if(from<start)from=start;
  var run=0,hit=null,after=false;
  for(var k=from;k<today;k=addDays(k,1)){
    if(trained(k,data)){run=0;if(hit)after=true;continue}
    if(!planned(k,data).length)continue;
    run++;if(run===2){hit=k;after=false}
  }
  if(!hit||(beaten&&beaten>=hit))return null;
  if(trained(today,data))after=true;
  return {since:hit,weakened:after};
}

/* ---- combat ---- */
/* Enemy moves. n = share of the enemy's attack. */
var INTENTS={
  hit:{name:"Attack",n:1},
  smash:{name:"Crushing blow",n:2.3},
  brace:{name:"Brace",n:0},
  venom:{name:"Venom",n:0.5,poison:3},
  drain:{name:"Drain",n:0.5,drain:3},
  mend:{name:"Mend",n:0}
};
var ENEMIES={
  dummy:{name:"Straw Dummy",hp:0.8,atk:0.5,armor:0,seq:["hit","brace","hit","smash"],tests:null,tip:"Learn the moves. Guard when it winds up."},
  rat:{name:"Gate Rat",hp:0.9,atk:0.78,armor:0,seq:["hit","hit","smash"],tests:null,tip:"Quick, plain attacks."},
  sentry:{name:"Rust Sentry",hp:1.05,atk:1.1,armor:0.28,seq:["hit","brace","smash","hit"],tests:"lift",tip:"Armor eats weak hits. Heavy gets through."},
  wraith:{name:"Tide Wraith",hp:1.25,atk:0.9,armor:0,seq:["drain","hit","hit","drain","smash"],tests:"cardio",tip:"A long fight that drains energy. Guard stops the drain."},
  spore:{name:"Sporecap",hp:1.2,atk:1.3,armor:0,seq:["venom","hit","venom","brace","mend"],tests:"rest",tip:"Venom builds up. Breathe clears it, Heavy stops it mending."},
  hound:{name:"Ember Hound",hp:0.75,atk:0.88,armor:0,seq:["hit","smash","hit","hit","smash"],tests:"food",tip:"Hits very hard and breaks fast."},
  shade:{name:"Shade",hp:0.95,atk:0.78,armor:0,seq:["drain","hit","smash","venom","hit"],tests:null,tip:"It feeds on two missed training days in a row."},
  warden:{name:"Gatewarden",boss:true,hp:1.65,atk:1.15,armor:0.22,seq:["hit","brace","smash","hit","venom"],tests:"lift",tip:"Rusted plate and poisoned iron. Save Heavy for when it braces."},
  abbot:{name:"Tide Abbot",boss:true,hp:1.9,atk:1.15,armor:0.1,seq:["drain","hit","smash","venom","mend"],tests:"cardio",tip:"It outlasts you. Heavy stops the mending."},
  gardener:{name:"Gardener",boss:true,hp:1.75,atk:1.15,armor:0.08,seq:["venom","hit","mend","smash","drain"],tests:"rest",tip:"Everything it touches keeps growing, the poison too."},
  king:{name:"Idle King",boss:true,hp:1.7,atk:1.05,armor:0.15,seq:["smash","brace","venom","hit","drain","smash","mend"],tests:"food",tip:"He has done nothing for a hundred years and is very strong."}
};
var ZONES=[
  {id:"gatehouse",name:"The Gatehouse",phase:"practice",hp:42,atk:6,nodes:["dummy","rat","sentry","hound"],boss:null},
  {id:"rust",name:"Rust Gate",phase:"season",hp:54,atk:8.2,bhp:65,batk:10,nodes:["rat","sentry","hound","spore","wraith"],boss:"warden"},
  {id:"cloister",name:"Drowned Cloister",phase:"season",hp:102,atk:14.6,bhp:108,batk:14.7,nodes:["wraith","rat","spore","wraith","sentry"],boss:"abbot"},
  {id:"garden",name:"Fever Garden",phase:"season",hp:146,atk:19.5,bhp:150,batk:19,nodes:["spore","hound","sentry","spore","wraith"],boss:"gardener"},
  {id:"throne",name:"Ember Throne",phase:"season",hp:190,atk:24.5,bhp:195,batk:24.5,nodes:["hound","sentry","wraith","spore","hound"],boss:"king"}
];
var PERKS=[
  {level:3,id:"riposte",name:"Riposte",text:"Guarding a Crushing blow hits back."},
  {level:5,id:"steady",name:"Steady breath",text:"Breathe clears all poison."},
  {level:7,id:"opening",name:"Opening",text:"Strike right after Guard hits 50% harder."},
  {level:9,id:"stand",name:"Last stand",text:"Once per battle, survive a killing blow at 1 health."}
];
var COST={strike:1,heavy:3,guard:0,breathe:0};

function heroFrom(stats,level){
  var L=level-1;
  return {level:level,maxHp:Math.round(44+5*stats.food+3*L),power:7+0.9*stats.lift+0.6*L,
    maxEn:6+Math.floor(stats.cardio/2),breath:3+Math.floor(stats.cardio/4),
    heal:Math.round(6+1.2*stats.rest+0.4*L),cleanse:1+Math.floor(stats.rest/3),
    perks:PERKS.filter(function(p){return level>=p.level}).map(function(p){return p.id})};
}
function rnd(b){ // mulberry32, state kept in the battle so a saved battle resumes exactly
  b.rng=(b.rng+0x6D2B79F5)|0;var t=Math.imul(b.rng^(b.rng>>>15),1|b.rng);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;
}
function startBattle(hero,zone,enemyId,seed,opts){
  opts=opts||{};var e=ENEMIES[enemyId],zhp=e.boss?zone.bhp:zone.hp,zatk=e.boss?zone.batk:zone.atk,hp=Math.round(zhp*e.hp*(opts.hpMult||1));
  var b={hero:hero,zone:zone.id,enemy:enemyId,rng:seed|0,turn:1,over:null,
    hp:hero.maxHp,en:hero.maxEn,poison:0,guarded:false,stood:false,
    ehp:hp,emax:hp,atk:zatk*e.atk,armor:Math.round(zhp*0.1*e.armor*10)/10};
  b.step=Math.floor(rnd(b)*e.seq.length);
  if(e.seq[b.step]==="smash"||e.seq[b.step]==="mend")b.step=(b.step+1)%e.seq.length;
  return b;
}
function intent(b){
  var id=ENEMIES[b.enemy].seq[b.step],i=INTENTS[id];
  return {id:id,name:i.name,dmg:Math.round(b.atk*i.n),poison:i.poison||0,drain:i.drain||0};
}
function canUse(b,m){return !b.over&&b.en>=COST[m]}
/* What a move will do, for the buttons. Middle of the range. */
function preview(b,m){
  if(m==="strike"||m==="heavy")return Math.round(heroHit(b,m,1));
  if(m==="breathe")return b.hero.heal;
  return 75;
}
function heroHit(b,m,roll){
  var p=b.hero.power*(m==="heavy"?2.4:1),i=ENEMIES[b.enemy].seq[b.step];
  if(m==="strike"&&b.guarded&&b.hero.perks.indexOf("opening")>=0)p*=1.5;
  if(i==="brace")p*=m==="heavy"?1:0.4;
  return Math.max(1,p*roll-b.armor);
}
/* Plays one turn. Changes b and returns what happened, in order, for the screen to show. */
function act(b,m){
  if(!canUse(b,m))return [];
  var ev=[],h=b.hero,it=intent(b),e=ENEMIES[b.enemy],has=function(p){return h.perks.indexOf(p)>=0},stopped=false;
  b.en-=COST[m];
  if(m==="strike"||m==="heavy"){
    var d=Math.round(heroHit(b,m,0.8+rnd(b)*0.4));
    b.ehp=Math.max(0,b.ehp-d);ev.push({t:"hero",m:m,dmg:d,braced:it.id==="brace"&&m==="strike"});
    if(it.id==="mend"&&m==="heavy")stopped=true;
  }else if(m==="breathe"){
    var up=Math.min(h.maxHp-b.hp,h.heal);b.hp+=up;
    var en=Math.min(h.maxEn-b.en,h.breath);b.en+=en;
    var cl=has("steady")?b.poison:Math.min(b.poison,h.cleanse);b.poison-=cl;
    ev.push({t:"breathe",heal:up,en:en,cleared:cl});
  }else{b.en=Math.min(h.maxEn,b.en+1);ev.push({t:"guard"})}
  b.guarded=m==="guard";
  if(b.ehp<=0){b.over="win";ev.push({t:"win"});return ev}
  if(it.id==="brace")ev.push({t:"brace"});
  else if(it.id==="mend"){
    if(stopped)ev.push({t:"mendstop"});
    else{var mh=Math.min(b.emax-b.ehp,Math.round(b.emax*0.1));b.ehp+=mh;ev.push({t:"mend",heal:mh})}
  }else{
    var dmg=Math.max(1,Math.round(b.atk*INTENTS[it.id].n*(0.8+rnd(b)*0.4)*(m==="guard"?0.25:1)));
    b.hp-=dmg;var po=m==="guard"?0:it.poison,dr=m==="guard"?0:Math.min(b.en,it.drain);
    b.poison=Math.min(9,b.poison+po);b.en-=dr;
    ev.push({t:"enemy",id:it.id,dmg:dmg,guarded:m==="guard",poison:po,drain:dr});
    if(it.id==="smash"&&m==="guard"&&has("riposte")){
      var r=Math.round(h.power);b.ehp=Math.max(0,b.ehp-r);ev.push({t:"riposte",dmg:r});
    }
  }
  if(b.poison>0&&b.hp>0){var pd=Math.max(1,Math.round(b.poison*b.atk*0.07));b.hp-=pd;b.poison--;ev.push({t:"poison",dmg:pd})}
  if(b.hp<=0){
    if(has("stand")&&!b.stood){b.stood=true;b.hp=1;ev.push({t:"stand"})}
    else{b.hp=0}
  }
  if(b.ehp<=0){b.hp=Math.max(1,b.hp);b.over="win";ev.push({t:"win"});return ev}
  if(b.hp<=0){b.over="loss";ev.push({t:"loss"});return ev}
  // mostly in order, so a pattern can be learned, with some surprise
  b.step=rnd(b)<0.25?Math.floor(rnd(b)*e.seq.length):(b.step+1)%e.seq.length;b.turn++;
  if(b.turn>60){b.over="loss";ev.push({t:"loss",timeout:true})}
  return ev;
}
/* A sensible player, for tuning: reads the intent, does not plan ahead. */
function autoMove(b){
  var it=intent(b),S=heroHit(b,"strike",0.9),H=heroHit(b,"heavy",0.9),c=function(m){return canUse(b,m)};
  if(c("strike")&&S>=b.ehp)return "strike";
  if(c("heavy")&&H>=b.ehp)return "heavy";
  if(it.id==="smash")return "guard";
  if(it.id==="mend")return c("heavy")?"heavy":c("strike")?"strike":"breathe";
  if(it.id==="brace")return b.hp<b.hero.maxHp*0.6||b.poison>2||!c("heavy")?"breathe":"heavy";
  if(b.hp<b.hero.maxHp*0.4&&b.hero.heal>it.dmg*0.5)return "breathe";
  if(b.hp<=it.dmg*1.15)return "guard";
  if(!c("strike"))return it.dmg<b.hp*0.3?"breathe":"guard";
  return c("heavy")&&H/3>S*0.95?"heavy":"strike";
}

root.TKEngine={addDays:addDays,dow:dow,mondayOf:mondayOf,DAY_KEYS:DAY_KEYS,PILLARS:PILLARS,IDS:IDS,GATE:GATE,BANK:BANK,TETHER:TETHER,PER_POINT:PER_POINT,
  WORKOUTS:WORKOUTS,kind:kind,goalsFrom:goalsFrom,suggestPlan:suggestPlan,dayFacts:dayFacts,scoreWeek:scoreWeek,lowest:lowest,weekXp:weekXp,levelCost:levelCost,progress:progress,
  phaseOn:phaseOn,openWeeks:openWeeks,planned:planned,shade:shade,
  INTENTS:INTENTS,ENEMIES:ENEMIES,ZONES:ZONES,PERKS:PERKS,COST:COST,heroFrom:heroFrom,startBattle:startBattle,intent:intent,canUse:canUse,preview:preview,act:act,autoMove:autoMove};
})(typeof window!=="undefined"?window:globalThis);
