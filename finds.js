/* Daily finds, the weekly campfire, companions and the calendar reminder.
   The same file runs in every version of Tetherkeep. Rewards are for logging honestly, never for good numbers,
   and nothing here changes a battle. */
(function(root){
"use strict";
var NEED=5,FED=3;
var PETS=[
  {id:"crumb",name:"Crumb",text:"A gatehouse rat who retired from fighting. Mostly here for snacks."},
  {id:"soot",name:"Soot",text:"Sleeps in cold fireplaces. Leaves small footprints on everything."},
  {id:"cap",name:"Cap",text:"A sporeling who wandered off from the garden and prefers it here."},
  {id:"rivet",name:"Rivet",text:"A tin beetle that fell off a sentry. Clicks when it's happy."},
  {id:"drip",name:"Drip",text:"A piece of the cloister flood that decided to be friendly."},
  {id:"wick",name:"Wick",text:"A flame that left its candle. Warm, not hot."},
  {id:"hoot",name:"Hoot",text:"Goes to bed on time, which is unusual for an owl."},
  {id:"dusty",name:"Dusty",text:"A moth who has read every book in the keep and eaten two of them."}
];
var ART={
  crumb:{pal:{b:"#a58a7c",p:"#e39a94"},rows:[".kk...","kppk..","kpbkkk",".kbbbb",".kbkbb",".kbbbb","..kbbp","..kbbb",".kbbbb",".kbbbb",".kkkkk"]},
  soot:{pal:{d:"#4d4654",y:"#ffd66b",p:"#e39a94"},rows:[".k....",".kk...",".kdkkk",".kdddd",".kdydd",".kdkdp",".kdddd","..kddd",".kdddd",".kdddd",".kkkkk"]},
  cap:{pal:{v:"#a83a56",V:"#f0a6a0",c:"#ead7b0"},rows:["...kkk",".kkvvv","kvVVvv","kvVVvV","kvvvvv","kkkkkk","..kccc","..kckc","..kccc","..kccc","...kkk"]},
  rivet:{pal:{g:"#8b979e",G:"#59636b",y:"#ffb13d"},rows:[".k....","..k...","..kkkk",".kgggg",".kgygg",".kgkgg","kkkkkk","kGggGk","kGggGk","kGgggk",".kkkkk"]},
  drip:{pal:{t:"#3f97a0",T:"#a5ece6"},rows:[".....k","....kT","....kt","...kTt","..kTtt","..kTtt",".kttkt",".kttkt",".ktttt",".ktttt","..kkkk"]},
  wick:{pal:{o:"#ef6a3a",y:"#ffcf5a",w:"#fff3cf"},rows:[".....k","....ko","....ko","...koo","..kooy",".kooyy",".koyky",".koyky",".koyyw","..koyw","...kkk"]},
  hoot:{pal:{b:"#8a5a40",B:"#c79a6b",w:"#f7efe2",y:"#ffb13d"},rows:[".k....",".kkkkk",".kbbbb",".kwwwb",".kwkwb",".kwwwy",".kbbbb","kbkBBB","kbkBbB",".kkBBB","..kykk"]},
  dusty:{pal:{m:"#c9b7d6",M:"#8f79a6",w:"#f4f0ff"},rows:["...k..","....k.","kkk.kk","kmmkkw","kmMmkk","kmMMkw","kmmmkw",".kkmkw",".kmMkw",".kmmkw","..kk.k"]}
};
/* The keep's story, one page at a time. */
var PAGES=[
  "The Keep was never held up by its walls. Four ropes did that work, one at each corner, and the people who lived here called them tethers.",
  "The first tether was Iron. Whoever wanted to mend it lifted something heavy, put it down, and went home before their hands gave out.",
  "The second was Wind. You mended it by going somewhere on foot and coming back a little out of breath.",
  "The third was Night. It could only be mended by someone who was asleep. New arrivals always thought this was a joke.",
  "The fourth was Bread. It frayed when people forgot to eat, and it frayed when they ate standing up, thinking of something else.",
  "A note by the gate, in small neat writing: \"Pull one rope too hard and the other three go slack. Please stop showing off on Iron.\"",
  "The dummy in the gatehouse was built by a baker. It has lost every fight for two hundred years and is still very well liked.",
  "The sentries at the Rust Gate were told to stand guard until relieved. The relief list was last updated a century ago.",
  "One sentry kept a diary. Every entry reads \"Stood.\" except one: \"Sat down for a minute. Nothing terrible happened.\"",
  "The Gatewarden wore his armor to bed, to dinner and in the bath. That is how the rust got in.",
  "A list scratched inside a helmet: \"Lift. Rest. Lift. Rest. Rest again. It still counts.\"",
  "The gate itself is not locked. It is only heavy, and it opens for people who come back more than once.",
  "Behind the gate someone chalked a line for each day they turned up. There are gaps in it. The line goes on after every gap.",
  "The Iron tether hums when it is sound. Tonight, if you put your ear to the stone, you can just about hear it.",
  "The cloister flooded on a Tuesday. The monks agreed it was a poor time to stop walking, so they walked in the water.",
  "The Tide Abbot could hold his breath for an hour. He was proud of this, and he never noticed how little he was breathing.",
  "A monk's advice, found in a bottle: \"Go slowly enough to talk. If nobody is there, talk anyway.\"",
  "The bell under the water still rings when somebody takes the long way round. No one has worked out how it knows.",
  "The Gardener planted everything on the same day and never let the ground lie empty. It grew. It has not stopped growing.",
  "A label on an empty flower bed: \"Resting. Do not dig. I mean it this time.\"",
  "The best thing in the garden is a bench. The Gardener never sat on it, and you can tell.",
  "In the garden the lamps go out at the same hour each night. The Night tether is tied to the last lamp.",
  "The kitchens had one rule, painted over the door: \"Sit down first.\"",
  "The cook wrote to the king every week: \"Supper is at seven.\" He kept every letter, unopened, in a very tidy pile.",
  "The Idle King was not lazy, whatever they tell you. He was waiting for the right day to begin, and he waited for a hundred years.",
  "He had a plan for each tether, drawn up beautifully. The ink on all four is dry. The rope on all four is frayed.",
  "On the throne, under the cushion, is a scrap in his writing: \"Perhaps just a small one, today.\" It isn't dated.",
  "The last page is blank except for a line at the top: \"Kept by\". There is a space after it, and it is your handwriting that fits."
];
function fresh(){return {days:[],weeks:[],box:[],opened:0,pages:0,treats:0,pets:{},pet:null}}
function count(v,max){v=Math.floor(+v);return v>0?Math.min(v,max):0}
var DATE=/^\d{4}-\d\d-\d\d$/;
/* A safe copy of saved finds, whatever was in storage. */
function clean(x){
  var o=fresh();if(!x||typeof x!=="object")return o;
  function dates(a,n){return (Array.isArray(a)?a:[]).filter(function(k){return DATE.test(k)}).slice(-n)}
  o.days=dates(x.days,21);o.weeks=dates(x.weeks,6);
  o.box=(Array.isArray(x.box)?x.box:[]).filter(function(b){return b==="find"||b==="chest"}).slice(0,40);
  o.opened=count(x.opened,1e5);o.pages=count(x.pages,PAGES.length);o.treats=count(x.treats,1e5);
  PETS.forEach(function(p){if(x.pets&&typeof x.pets[p.id]==="number")o.pets[p.id]=count(x.pets[p.id],FED)});
  o.pet=typeof x.pet==="string"&&x.pet in o.pets?x.pet:null;
  return o;
}
function daysLogged(E,monday,logged){var n=0;for(var i=0;i<7;i++)if(logged(E.addDays(monday,i)))n++;return n}
/* Adds whatever has been earned. A day's find is for logging it that day or before noon the next.
   A week's chest opens on Sunday with five days logged, and waits until the next Sunday. Returns true if anything was added. */
function check(f,o){
  var E=o.E,got=false,mon=E.mondayOf(o.key),days=[o.key];if(o.hour<12)days.unshift(E.addDays(o.key,-1));
  days.forEach(function(k){if(f.days.indexOf(k)<0&&o.logged(k)){f.days.push(k);f.box.push("find");got=true}});
  [E.addDays(mon,-7),mon].forEach(function(w){if(E.addDays(w,6)<=o.key&&f.weeks.indexOf(w)<0&&daysLogged(E,w,o.logged)>=NEED){f.weeks.push(w);f.box.push("chest");got=true}});
  if(got){f.days=f.days.sort().slice(-21);f.weeks=f.weeks.sort().slice(-6)}
  return got;
}
/* Opens the oldest thing waiting. Every third find is a treat, the rest are story pages. */
function open(f,rand){
  var b=f.box.shift();if(!b)return null;
  if(b==="find"){f.opened++;if(f.opened%3===0||f.pages>=PAGES.length){f.treats++;return {t:"treat"}}f.pages++;return {t:"page",n:f.pages}}
  var left=PETS.filter(function(p){return !(p.id in f.pets)});
  if(!left.length)return {t:"battle"};
  var p=left[Math.floor((rand||Math.random)()*left.length)];f.pets[p.id]=0;f.pet=p.id;return {t:"pet",id:p.id};
}
function feed(f){if(!f.pet||!f.treats||f.pets[f.pet]>=FED)return false;f.treats--;f.pets[f.pet]++;return true}
function petOf(id){return PETS.filter(function(p){return p.id===id})[0]}

/* ---- pictures ---- */
var A=null;
function install(art){A=art;Object.keys(ART).forEach(function(k){A.SPRITES["pet-"+k]=ART[k]})}
/* x is the left edge and y the ground line */
function drawPet(g,f,x,y,up,k){
  if(!f||!f.pet)return;k=k||2;var s=A.sprite("pet-"+f.pet),w=s.width*k,H=s.height*k;
  g.fillStyle="rgba(10,4,6,.4)";g.fillRect(x+2,y-2,w-4,4);g.drawImage(s,x,y-H-(up||0),w,H);
  if(f.pets[f.pet]>=FED){var cx=x+w/2,t=y-H-(up||0)+(f.pet==="cap"?0:2);g.fillStyle="#140c10";g.fillRect(cx-5,t-6,10,6);g.fillStyle="#ffcf5a";g.fillRect(cx-4,t-3,8,2);[-4,-1,2].forEach(function(d){g.fillRect(cx+d,t-5,2,2)})}
}
function petEl(id,fed){var c=document.createElement("canvas"),f={pet:id,pets:{}};f.pets[id]=fed;c.width=c.height=30;var g=c.getContext("2d");g.imageSmoothingEnabled=false;drawPet(g,f,3,29,0,2);c.setAttribute("aria-hidden","true");return c}
function fireEl(n,f){
  var c=document.createElement("canvas"),g=c.getContext("2d"),i;c.width=176;c.height=52;c.setAttribute("aria-hidden","true");g.imageSmoothingEnabled=false;
  function r(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h)}
  r("#1b0f14",0,0,176,52);r("#3a2530",0,42,176,10);r("#2c1a23",0,42,176,2);
  if(n){g.globalAlpha=.1;[62,44,28].forEach(function(q){var w=q*(.45+n*.08);r("#ffb45c",88-w,42-w*.6,w*2,w*.6+8)});g.globalAlpha=1}
  for(i=0;i<7;i++){var on=i<n,x=88+(i-3)*7-3;r("#140c10",x-1,42+(i%2)*3-1,8,5);r(on?"#a5673c":"#4a3440",x,42+(i%2)*3,6,3);if(on)r("#ffcf5a",x,42+(i%2)*3,1,3)}
  if(n){var tall=6+n*4;[["#c8412b",1],["#ef6a3a",.74],["#ffcf5a",.45],["#fff3cf",.2]].forEach(function(l){var H=Math.round(tall*l[1]/2)*2,W=Math.round((5+n*1.5)*l[1]);
    for(var y=0;y<H;y+=2){var w=Math.max(1,Math.round(W*Math.sqrt(1-y/H)*(y<H*.25?.8:1)));r(l[0],88-w+(y>H*.6?(y/2%2?1:-1):0),40-y,w*2,2)}})}
  if(f&&f.pet)drawPet(g,f,n>4?122:116,47,0,2);
  return c;
}

/* ---- calendar reminder ---- */
function hourName(H){return (H%12||12)+(H<12?" AM":" PM")}
function googleUrl(H,key){
  var d=key.replace(/-/g,""),z=("0"+H).slice(-2);
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Log your day in Tetherkeep")+"&dates="+d+"T"+z+"0000/"+d+"T"+z+"1000&recur="+encodeURIComponent("RRULE:FREQ=DAILY")+"&crm=AVAILABLE";
}

/* ---- screens. h is the page's own element helper. o: {f, E, key, logged, reveal, hour, act(fn), show(item), battle(), setHour(H), files} ---- */
function foundBox(h,o){
  var f=o.f,x=o.reveal,b=f.box[0];
  if(x){
    var p=x.t==="pet"&&petOf(x.id),name=f.pet&&petOf(f.pet).name;
    return h("div.lock.found",{role:"status"},p&&h("div.foundPet",{},petEl(p.id,0)),
      h("h2",{},p?p.name+" joins you":x.t==="page"?"Page "+x.n+" of "+PAGES.length:x.t==="treat"?"A treat":"A spare torch"),
      h("p"+(x.t==="page"?".story":""),{},p?p.text:x.t==="page"?PAGES[x.n-1]:x.t==="treat"?(name?"Give it to "+name+" on the Hero screen.":"Keep it safe. The campfire chest holds someone who'd like it."):"Every companion is already with you, so the chest held one extra battle."),
      h("button",{type:"button","data-k":"foundOk",on:function(){o.show(null)}},p?"Welcome, "+p.name:f.box.length?"Next":"Put it away"));
  }
  if(!b)return null;
  return h("div.lock.found",{},h("b",{},b==="chest"?"The campfire chest is ready":"Something was tucked behind a loose stone"),
    h("button.go",{type:"button","data-k":"foundOpen",on:function(){var it;o.act(function(){it=open(f);if(it&&it.t==="battle")o.battle()});o.show(it)}},b==="chest"?"Open the chest":"See what it is"));
}
function fireBox(h,o){
  var w=o.E.mondayOf(o.key),n=daysLogged(o.E,w,o.logged),left=NEED-n,spare=0,got=o.f.weeks.indexOf(w)>=0;
  for(var i=0;i<7;i++){var k=o.E.addDays(w,i);if(!o.logged(k)&&(!o.start||k>=o.start))spare++}
  return h("section.stack",{},h("div.line",{},h("h2",{},"Campfire"),h("span",{},n+" of 7 days logged")),h("div.fire",{},fireEl(n,o.f)),
    h("p.note",{},got?"This week's chest is yours. The fire starts fresh on Monday.":left<=0?"That's enough for the chest. It opens on Sunday.":left<=spare?"Log "+left+" more "+(left===1?"day":"days")+" and the chest opens on Sunday. A rest day or a skipped workout counts too.":"You joined partway through the week, so the first chest starts on Monday. Each day you log still earns a battle and a find."));
}
function petBox(h,o){
  var f=o.f,own=PETS.filter(function(p){return p.id in f.pets}),cur=f.pet&&petOf(f.pet),fed=cur?f.pets[f.pet]:0;
  return h("section.stack",{},h("div.line",{},h("h2",{},"Companions"),h("span.dim",{},own.length+" of "+PETS.length)),
    own.length?h("div.pets",{role:"group","aria-label":"Who walks with you"},own.map(function(p){return h("button",{type:"button","data-k":"pet"+p.id,"aria-pressed":String(f.pet===p.id),on:function(){o.act(function(){f.pet=f.pet===p.id?null:p.id})}},petEl(p.id,f.pets[p.id]),p.name)})):
      h("p.note",{},"Log five days in a week and someone turns up in the campfire chest on Sunday."),
    cur&&h("p.note",{},cur.text),
    cur&&(fed>=FED?h("p.note",{},cur.name+" has had three treats and wears a small crown."):h("div",{},h("button",{type:"button","data-k":"feed",disabled:!f.treats,on:function(){o.act(function(){feed(f)})}},f.treats?"Give "+cur.name+" a treat ("+f.treats+" left)":"No treats yet"))),
    f.treats>0&&(!cur||fed>=FED)&&h("p.note",{},"You're carrying "+f.treats+" treat"+(f.treats===1?"":"s")+"."));
}
function storyBox(h,o){
  var f=o.f;if(!f.pages)return h("section.stack",{},h("h2",{},"The keep's story"),h("p.note",{},"Pages turn up when you log your day."));
  var d=h("details.pages",{},h("summary",{},f.pages+" of "+PAGES.length+" pages found"),PAGES.slice(0,f.pages).map(function(t,i){return h("p.story",{},h("span.dim",{},i+1+". "),t)}));
  d.open=!!o.storyOpen;d.ontoggle=function(){o.setStory(d.open)};
  return h("section.stack",{},h("h2",{},"The keep's story"),d);
}
function reminderBox(h,o){
  var s=h("select",{id:"remindHour","data-k":"remindHour","aria-label":"Reminder time"},Array.apply(null,Array(18)).map(function(_,i){return h("option",{value:i+6},hourName(i+6))}));
  s.value=o.hour;s.onchange=function(){o.setHour(+s.value)};
  function link(t,u,k){return h("a.btn",{href:u,target:"_blank",rel:"noopener","data-k":k},t)}
  return h("section.stack",{},h("h2",{},"Daily reminder"),h("p.note",{},"Adds a repeating event to your calendar. Your calendar app sends the reminder, so check that its alerts are on."),h("label.remind",{},"Remind me at",s),
    h("div.links",{},o.files&&link("Apple or Outlook calendar",o.files+("0"+o.hour).slice(-2)+".ics","ics"),link("Google Calendar",googleUrl(o.hour,o.key),"gcal")),
    o.files&&h("p.note",{},"If neither opens on your phone, a daily alarm works just as well."));
}
root.TetherFinds={NEED:NEED,FED:FED,PETS:PETS,PAGES:PAGES,fresh:fresh,clean:clean,check:check,open:open,feed:feed,daysLogged:daysLogged,install:install,drawPet:drawPet,petEl:petEl,fireEl:fireEl,googleUrl:googleUrl,
  foundBox:foundBox,fireBox:fireBox,petBox:petBox,storyBox:storyBox,reminderBox:reminderBox};
})(typeof window!=="undefined"?window:globalThis);
