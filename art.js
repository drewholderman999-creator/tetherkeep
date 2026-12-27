/* Pixel art for Tetherkeep. Each sprite is the left half, one string per row; it is mirrored when drawn.
   '.' is empty, 'k' is the outline, other letters come from the sprite's palette. */
(function(root){
"use strict";
var INK="#140c10";
var SPRITES={
dummy:{pal:{y:"#d9b36a",b:"#8a5a34"},rows:[
"......kk",".....kyy","....kyyy","....kyky","....kyyy",".....kyy","......kk",".kkkkkyy","kyyybyyb",".kkkkyyy","....kyby","....kyyy",".....kkb","......kb","......kb","....kkkk"]},
rat:{pal:{b:"#8d7468",p:"#e39a94",r:"#ff5a3c"},rows:[
"........","..kk....",".kppk...",".kppkkkk","..kkbbbb","...kbbbb","...kbrbb","...kbbbb","....kbbp","....kkbp","...kbkkk","..kbbbbb","..kbbbbb",".kbbkbbb",".kppkkkk",".kk....."]},
sentry:{pal:{g:"#9c5b3c",G:"#cf8455",y:"#ffd66b"},rows:[
".....kkk","....kggg","....kgGg","....kkkk","....kkyk","....kggg","..kkkggk",".kGgkkkk",".kGggGgg",".kgggGgG",".kkggggg","..kkgkgg","...kgggk","...kggk.","..kgggk.","..kkkkk."]},
wraith:{pal:{t:"#2f7f86",T:"#63c2be",w:"#eafff8"},rows:[
".....kkk","....kttt","...ktTTT","...ktkkk","..ktkkwk","..ktkkkk","..ktTkkk",".kttTTkk",".ktTtTTT","kttTttTT","ktkttTtT","kk.kttTt","...kttTt","....ktkt","....ktkk",".....k.."]},
spore:{pal:{v:"#a83a56",V:"#f0a6a0",c:"#ead7b0"},rows:[
"....kkkk","..kkvvvv",".kvvVVvv","kvvVVVvv","kvvvVvvv","kvvvvvvV","kkkkkkkk","..kccccc","..kckccc","..kccccc","..kccckk","...kcccc","...kcccc","..kkcccc",".kcckkcc",".kkk.kkk"]},
hound:{pal:{o:"#c8412b",y:"#ffcf5a",w:"#ffffff"},rows:[
".kk.....",".kok....",".kook...",".kkookkk","..kkoooo","..koyooo","..kokyoo","..kooooo","...kookk","...kkwkw","...kkkkk","..kooyoo",".kooyyoo",".kokkooy",".kok.kkk",".kk....."]},
shade:{pal:{d:"#4b3f52",D:"#7a6a82",w:"#f4f0ff"},rows:[
"........",".....kkk","...kkddd","..kddddd","..kdddDd",".kddwwdd",".kddwkdd",".kdddddd",".kdddkkk","kddddddd","kdDddddd","kdkddDdd","kk.kdddd","...kdkdd","....k.kd",".......k"]},
warden:{pal:{r:"#8a4a32",R:"#c77b4c",g:"#59636b",G:"#8b979e",o:"#ffb13d",y:"#f2c14e"},rows:[
"........kkkk","......kkRRRR",".....kRRrrrr",".....kRrrrrr","....kRrkkkkk","....kRrkokko","....kRrkkkkk","....kRrkrkkr","....kRrkrkkr",".kkkkkrrrrrr","kRRRrkkkkkkk","kRrrrrkggggg","kRrrrrkgGGgg","kkrrrkkgGggg",".kkkkkggggyy",".kggkkggggyy",".kggk.kggggg",".kggk.kkkkkk",".kRRk.krrrrr",".kkkk.krrrkk","......krrk..",".....kRrrk..",".....kRrrrk.",".....kkkkkk."]},
abbot:{pal:{t:"#1f5a68",T:"#3f97a0",c:"#f08a7a",w:"#f6fff0"},rows:[
"..........kk","...k...k.kcc","..kck.kckkcc","..kcckkccccc","...kttttttTT","..kttTTTTTTT","..ktTkkkkkkk","..ktTkkkkkkk","..ktTkkwwkkk","..ktTkkwwkkk","..ktTTkkkkkk",".kttTTkkkccc",".ktTTTTkkkkk","kttTtTTTTTTT","ktTTtTTTcTTT","ktTtTTTTccTT","ktTtTTTTcTTT","ktkktTTTTTTT","kk.ktTTtTTTT","...ktTTtTTtT","..kttTtTTTtT","..ktTTtTTtTT",".kttktTkttTk",".kkk.kk.kkk."]},
gardener:{pal:{v:"#b83a5c",V:"#f49aa8",y:"#f4d35e",g:"#3f6b3a",G:"#7fae52"},rows:[
".....kkk.kkk","...kkvvvkvvv","..kvvVVvkvVV","..kvVVVVvvVV","...kvvVvkkkk",".kkkvvvkyyyy","kvvvvvkyykyy","kvVVVvkyykyy","kvVVVvkyyyyy",".kvvvvkyyyyk","..kkvvvkyyyk","...kvVvvkkkk","...kvvvkkgGg","....kkkkgGGg","..kk...kgGgg",".kggk.kggGgg",".kgGgkgGggGg","..kgGggGgkgG","...kkggkkggG",".....kk.kgGg",".......kkgGg",".....kkgggGg","...kkgGGkgGk","...kkkkkkkk."]},
king:{pal:{o:"#5b3a2e",K:"#8a5a40",y:"#ffc94a",r:"#a8322a",R:"#df5a3e",f:"#d8b79a",w:"#e8e2da"},rows:[
"kkk.....k..k","kok....kyk.y","kook...kyykk","kook...kyyyy","kook...kyryy","kookk..kkkkk","koooko.kffff","kooookkkfkkf","kooooookffff","koookkkkffff","kookrrrkwwkk","kookrRrkwwww","kokrrRrrkwww","kokrRrrrrkww","kkrrRrrrrrkw","krrRrkrrrrrk","kffkkkrrRrrr","kffkokrrRrrr","kkkookrrRrrr","kooookrRrrrr","kooookrRrrRr","kooookkrrkkk","kookkkffk...","kkk..kkkk..."]}
};
var cache={};
function px(rows,pal,mirror,flash){
  var h=rows.length,hw=Math.max.apply(null,rows.map(function(r){return r.length})),w=mirror?hw*2:hw,c=document.createElement("canvas");c.width=w;c.height=h;
  var g=c.getContext("2d");
  rows.forEach(function(r,y){for(var x=0;x<r.length;x++){var ch=r[x];if(ch===".")continue;
    g.fillStyle=flash?"#fff":ch==="k"?INK:pal[ch]||"#f0f";g.fillRect(x,y,1,1);if(mirror)g.fillRect(w-1-x,y,1,1)}});
  return c;
}
function sprite(id,flash){
  var k=id+(flash?"!":"");
  if(!cache[k])cache[k]=px(SPRITES[id].rows,SPRITES[id].pal,true,flash);
  return cache[k];
}
/* ---- the hero, drawn in layers from the player's choices ----
   Each layer is the left half of a 20 x 19 figure, starting at row y. '.' leaves what is underneath.
   f F m skin, skin shade, mouth; q e lash and eye; h H hair; t T d armor, light, dark; b B trim, light; u shirt; p trousers; o boots. */
var HW=20,HH=19;
var HEAD={y:2,rows:["......kkkk",".....kffff","....kfffff","....kfffff","....kffqff","....kffeff","....kfffFm",".....kFFFF"]};
var ARMOR={
plate:["..kkTTtttt",".kTTtkTTtt",".kttdkTttt","..kffkbbbb","...kkkdttt","....kTtttk","....kddddk","...kTttttk","...kkkkkkk"],
leather:["...kkutttt","..kuukbttt","..kuuktbTt","..kffkdddd","...kkktttt","....kppppk","....kooook","...koooook","...kkkkkkk"],
robe:["...kkttttt","..kttttbTt","..ktdktbTt","..kffkbbbb","...kkttTtt","...kttdTtt","..ktttdTtt","..kbbbbbbb","..kkkkkkkk"],
ranger:["..kkdddddb",".kddukttTt",".kduukttTt",".kdffkbbbb",".kdkkktttt",".kdkkppppk",".kdkkooook",".kkkoooook","...kkkkkkk"],
dress:["...kkTTtTT","..kffkTttt","..kffkdttt","..kffkbbbb","..kkkttTtt","..kttTttTt","..kbbbbbbb","...kkkoook","....kkkkkk"]};
var HAIR={
buzz:{y:2,rows:["......kkkk",".....khhhh","....khhHhh","....kh...."]},
short:{y:1,rows:["......kkkk","....kkhhhh","...khhhHHh","...khhhhhh","...khhhffh","....kh...."]},
bob:{y:1,rows:["......kkkk","....kkhhhh","...khhhHHh","..khhhhhhh","..khhhhffh","..khh.....","..khh.....","..khHh....","...kkk...."]},
long:{y:1,rows:["......kkkk","....kkhhhh","...khhhHHh","..khhhhhhh","..khhhhffh","..khh.....","..khh.....","..khH.....","..khhh....","..khhh....","...khh....","...khh....","....kk...."]},
curls:{y:0,rows:[".....kk.kk","....khhkhh","...khhhhHh","..khHhhhhh",".khhhhhhhh",".khhkhhkhh","..khh.....",".khHh.....",".khhh.....","..kkk....."]},
braids:{y:1,rows:["......kkkk","....kkhhhh","...khhhHhh","...khhhhhh","...khhhhff","...khh....","...khk....","...kHh....","...khk....","...khH....","...kbb....","....kh....","....k....."]},
ponytail:{y:1,rows:["......kkkk","....kkhhhh","...khhhHHh","...khhhhhh","...khhfffh","....kh...."],side:{y:2,x:0,rows:["..kk",".khh","khhb","khhk","kHhk","khhk","khk.","khk.",".k.."]}},
bun:{y:1,rows:["......kkkk","....kkhhhh","...khhhHHh","...khhhhhh","...khhhffh","....kh...."],top:{y:0,rows:[".......khh",".......kbb"]}}};
var GEAR={
none:null,
helm:{y:0,rows:[".........b","......kkkb","....kkTTtt","...kTTtttt","...kTttttt","...kbbbbbb","...ktk....","...ktk....","...kdk....","....kk...."]},
hood:{y:1,rows:["......kkkk","....kktttt","...kttTttt","..kttTtttt","..kttddddd","..ktd.....","..ktd.....","..kttd....","...ktdd..."]},
circlet:{y:4,rows:["....kbbbbB","........bB"]},
scarf:{y:1,hides:true,rows:["......kkkk","....kktttt","...kttTttt","...ktTtttt","...ktttttt","...ktt....","...ktt....","...kttt...","...ktttttt","....kttTtt",".....kbbbb"]}};
var FACE={
none:null,
freckles:{y:8,rows:["....kFfF.."]},
glasses:{y:5,rows:["......kkk.","......LqLk","......LeL."]},
beard:{y:7,rows:["....kh....","....khhhhm",".....khhhh"]},
scar:{y:5,left:true,rows:["......s...","......s...","......s...",".......s.."]},
paint:{y:7,rows:["....kbb.b.","....kb...."]}};
var WEAPON={
sword:[".k.","kwk","kwk","kwk","kwk","kwk","kwk","kwk","kwk","bbb",".n.",".n."],
axe:[".kkk.","knwwk","knwwk","knwwk","knbk.","knk..","knk..","knk..","knk..","knk..","knk..","knk.."],
spear:[".k.","kwk","kwk","kwk","kbk","knk","knk","knk","knk","knk","knk","knk","knk","knk"],
staff:[".kkk.","kbBbk","kBbbk","kbbbk",".knk.",".knk.",".knk.",".knk.",".knk.",".knk.",".knk.",".knk.",".knk."],
hammer:["kkkkk","kwwwk","kwWwk","kbbbk","kkkkk",".knk.",".knk.",".knk.",".knk.",".knk.",".knk."]};
var GRIP={sword:1,axe:1,spear:1,staff:1,hammer:1}; // which column of the weapon sits in the hand
var SKIN=[["#fbdcc4","#e6b597"],["#f0c3a0","#d49a76"],["#dfa77c","#bd8157"],["#c68855","#a0673a"],["#a56a3f","#7f4c2a"],["#83502f","#613820"],["#643b26","#472817"],["#4a2b1e","#331b12"]];
var HAIRC=["#241c22","#4a2f22","#7a4a2b","#a34a28","#d9692c","#e2b254","#f0e2bd","#a9adb5","#e0709a","#8a5bc4","#3f7fc4","#4c9a64"];
var EYES=["#4a2c1a","#3f7a3a","#2f6fb0","#7a6a3a","#5b4a8a"];
var COLORS=["#c23b3b","#e0742f","#d9a531","#4f8f46","#2f9488","#3f7fc4","#7d5bbf","#d1638f","#dcd3c1","#59616e"];
var TRIM=["#f2c14e","#dfe7ea","#c77b4c","#2b2a33","#ef8fa8","#7fd3c8"];
function shade(hex,k){ // k>0 toward white, k<0 toward black
  var n=parseInt(hex.slice(1),16),t=k>0?255:0,a=Math.abs(k);
  return "#"+[n>>16,n>>8&255,n&255].map(function(c){return ("0"+Math.round(c+(t-c)*a).toString(16)).slice(-2)}).join("");
}
var DEFAULT={gender:"woman",build:"slim",skin:2,hair:"ponytail",hairColor:1,eyes:0,face:"none",armor:"leather",color:4,trim:0,head:"none",weapon:"sword"};
var OPTIONS={build:["slim","broad"],skin:SKIN,hair:Object.keys(HAIR),hairColor:HAIRC,eyes:EYES,face:Object.keys(FACE),armor:Object.keys(ARMOR),color:COLORS,trim:TRIM,head:Object.keys(GEAR),weapon:Object.keys(WEAPON)};
function palOf(l){
  var c=COLORS[l.color],b=TRIM[l.trim],s=SKIN[l.skin],hc=HAIRC[l.hairColor];
  return {f:s[0],F:s[1],m:shade(s[1],-.35),s:shade(s[0],l.skin>3?.35:-.3),q:"#1a1014",e:EYES[l.eyes],h:hc,H:shade(hc,.28),t:c,T:shade(c,.34),d:shade(c,-.34),b:b,B:shade(b,.5),u:"#e6d8bf",p:"#4b3b3a",o:"#2f2322",L:"#d5edf2",w:"#e6eef0",W:"#ffffff",n:"#8a5a34"};
}
/* Any missing or unknown choice falls back to the default, so an old save always draws. */
function look(l){
  var o={};Object.keys(DEFAULT).forEach(function(k){var v=l&&l[k],a=OPTIONS[k];
    o[k]=!a?(typeof v==="string"?v:DEFAULT[k]):typeof DEFAULT[k]==="number"?(a[v]!==undefined?v:DEFAULT[k]):a.indexOf(v)>=0?v:DEFAULT[k]});
  return o;
}
function hero(l,flash){
  l=look(l);var key="hero"+JSON.stringify(l)+(flash?"!":"");if(cache[key])return cache[key];
  var c=document.createElement("canvas"),g=c.getContext("2d"),pal=palOf(l);c.width=HW;c.height=HH;
  function dot(ch,x,y){if(ch===".")return;g.fillStyle=flash?"#fff":ch==="k"?INK:pal[ch]||"#f0f";g.fillRect(x,y,1,1)}
  function half(p,oneSide){if(!p)return;p.rows.forEach(function(r,i){for(var x=0;x<r.length;x++){dot(r[x],x,p.y+i);if(!oneSide)dot(r[x],HW-1-x,p.y+i)}})}
  function free(p){p.rows.forEach(function(r,i){for(var x=0;x<r.length;x++)if(p.x+x<HW)dot(r[x],p.x+x,p.y+i)})}
  var hair=HAIR[l.hair],gear=GEAR[l.head],hide=gear&&gear.hides;
  if(!hide&&hair.side)free(hair.side);
  half({y:10,rows:ARMOR[l.armor].map(function(r){return l.build==="slim"?"."+r.slice(0,6)+r.slice(7):r})});
  half(HEAD);
  if(l.gender==="woman"){dot("q",6,7);dot("q",13,7)}
  if(FACE[l.face]&&l.face!=="glasses")half(FACE[l.face],FACE[l.face].left);
  if(!hide){if(hair.top&&!(gear&&l.head!=="circlet"))half(hair.top);half(hair)}
  half(gear);
  if(l.face==="glasses")half(FACE.glasses);
  return cache[key]=c;
}
function weapon(l,flash){
  l=look(l);var key="weapon"+l.weapon+l.trim+(flash?"!":"");
  return cache[key]||(cache[key]=px(WEAPON[l.weapon],palOf(l),false,flash));
}
/* Paints the hero with one hand on the weapon. x,y is the figure's top left; k is the pixel size. */
function drawHero(g,l,x,y,k,o){
  o=o||{};l=look(l);var c=hero(l,o.flash),w=weapon(l),hand=l.build==="slim"?15:16;
  g.drawImage(c,x,y,HW*k,HH*k);
  if(o.guard){var p=palOf(l),r=function(col,a,b,m,n){g.fillStyle=col;g.fillRect(x+a*k,y+b*k,m*k,n*k)};
    r(INK,12,8,7,9);r(INK,13,17,5,1);r(p.t,13,9,5,7);r(p.d,14,16,3,1);r(p.b,15,10,1,5);r(p.b,14,12,3,1)}
  else g.drawImage(w,x+Math.round((hand-GRIP[l.weapon])*k),y+(15-w.height+(o.swing?3:0)+(l.weapon==="spear"||l.weapon==="staff"?2:0))*k,w.width*k,w.height*k);
}
/* ---- backdrops, 176 x 120 ---- */
var W=176,H=120,FLOOR=96;
var SCENES={
  gatehouse:{sky:"#4a3430",wall:"#6b4a3e",dark:"#563a31",floor:"#8a6a50",line:"#6f523e",glow:"#ffb45c"},
  rust:{sky:"#3a2522",wall:"#7a3f2c",dark:"#5e2f23",floor:"#9a6242",line:"#7a4a33",glow:"#ff9b4a"},
  cloister:{sky:"#12363d",wall:"#24606a",dark:"#1a4a53",floor:"#4d8d8c",line:"#357375",glow:"#b9f3e4"},
  garden:{sky:"#3a1f33",wall:"#6e3350",dark:"#55263f",floor:"#6d8a4a",line:"#52703a",glow:"#f7a8b4"},
  throne:{sky:"#2c1210",wall:"#6d2219",dark:"#4f1712",floor:"#a5432a",line:"#7d2f1f",glow:"#ffcf5a"}
};
function seeded(n){return function(){n=(n*16807)%2147483647;return n/2147483647}}
var bg={};
function scene(id){
  if(bg[id])return bg[id];
  var s=SCENES[id]||SCENES.rust,c=document.createElement("canvas"),g=c.getContext("2d"),r=seeded(id.length*977+id.charCodeAt(0)),i,x,y;
  c.width=W;c.height=H;
  function f(col,x,y,w,h){g.fillStyle=col;g.fillRect(x|0,y|0,w|0,h|0)}
  f(s.wall,0,0,W,FLOOR);
  for(y=0;y<FLOOR;y+=8)for(x=(y/8%2)*-8;x<W;x+=16){f(s.dark,x,y+7,16,1);f(s.dark,x+15,y,1,8);if(r()<.14)f(s.dark,x,y,15,7)}
  // three arches open on the dark
  [30,88,146].forEach(function(cx,n){
    for(y=18;y<FLOOR;y++){var half=y<34?Math.sqrt(256-Math.pow(34-y,2)):16;f(s.sky,cx-half,y,half*2,1)}
    if(id==="cloister"){f("#2f7f86",cx-16,70,32,26);for(i=0;i<6;i++)f("#63c2be",cx-14+r()*24,72+r()*22,5,1)}
    if(id==="garden"){for(i=0;i<9;i++){x=cx-14+r()*26;y=54+r()*30;f("#52703a",x,y,1,FLOOR-y);f(i%2?"#f49aa8":"#f4d35e",x-1,y-1,3,3)}}
    if(id==="throne"){for(i=0;i<16;i++)f(i%3?"#ef6a3a":"#ffcf5a",cx-15+r()*29,60+r()*36,2,2);f("#c8412b",cx-16,90,32,6)}
    if(id==="rust"){for(x=-12;x<=12;x+=6)f("#9c5b3c",cx+x,20,2,FLOOR-20);for(y=36;y<FLOOR;y+=14)f("#cf8455",cx-15,y,30,2)}
    if(id==="gatehouse"){f("#d98a4e",cx-16,60,32,36);f("#f2b866",cx-16,74,32,22);if(n===1)f("#ffe0a0",cx-5,54,10,10)}
  });
  // torches
  [59,117].forEach(function(cx){f("#241318",cx-1,46,3,14);f(s.glow,cx-2,38,5,8);f("#fff3cf",cx-1,41,3,4);g.globalAlpha=.13;g.fillStyle=s.glow;[22,15,9].forEach(function(q){g.fillRect(cx-q,42-q,q*2,q*2)});g.globalAlpha=1});
  f(s.floor,0,FLOOR,W,H-FLOOR);f(s.line,0,FLOOR,W,2);
  for(y=FLOOR+8;y<H;y+=8)f(s.line,0,y,W,1);
  for(i=0;i<16;i++)f(s.line,r()*W,FLOOR+3+r()*20,4+r()*6,1);
  return bg[id]=c;
}
root.TKArt={OPTIONS:OPTIONS,DEFAULT:DEFAULT,look:look,hero:hero,drawHero:drawHero,HW:HW,HH:HH,SPRITES:SPRITES,sprite:sprite,scene:scene,W:W,H:H,FLOOR:FLOOR};
})(window);
