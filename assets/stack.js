/* stack.js: "Your technology at a glance" (Technology Check 3.3, Paul 1 Dec 2026).
   Two views built from the answers and the tool library, from the mockup at
   https://claude.ai/artifact/NLgCjMSa45LY1Mc8X7nNGx (brain: decisions/2026-11-30-technology-check-3.0.md):
   1. What sits on what: devices, the main account, everyday tools, AI tools.
   2. Who holds our information: where it is kept, then the company that holds it.
   Tiles are coloured by the suggested action (Paul: "By action"), with the five checks marked on each.
   The main account is a guess (the email-and-files tool relied on most), and says so. Nothing here
   changes a light or an action. Every name goes through esc(). */
"use strict";
var DEPEND_RANK={Critical:0,Important:1,Minor:2};
function actClass(t){var a=scored(t)?action(t):"";return a===FIX?"now":a===DECIDE?"dec":a===YEAR?"year":a?"ok":"none";}
function actWord(t){return scored(t)?ACT(action(t)):"Not fully answered yet";}
function stackSort(a,b){var o=["now","dec","year","ok","none"];return (DEPEND_RANK[a.depend]==null?3:DEPEND_RANK[a.depend])-(DEPEND_RANK[b.depend]==null?3:DEPEND_RANK[b.depend])||o.indexOf(actClass(a))-o.indexOf(actClass(b));}
function libOf(t){return t.lib&&BYID[t.lib]||null;}
// The main account people sign in with: a guess, labelled as one (no question asks it yet).
function mainAccount(ts){var c=ts.filter(function(t){var l=libOf(t);return l&&l.group==="Email, documents and files"&&!dev(t)&&!app(t);}).sort(stackSort);return c[0]||null;}
function layerOf(t,main){if(dev(t))return "devices";if(t.kind==="AI tool")return "ai";if(main&&t===main)return "accounts";return "everyday";}
function peopleMark(t){return t.data==="Sensitive"?'<span class="pmark s">Sensitive details</span>':t.data==="Personal"?'<span class="pmark">People\'s details</span>':"";}
// W48-19 review (phase 6): with unc (preChecks in app.js), a check that rests on an answer we filled in and the person
// has not confirmed has a dotted ring, and says so in words. The glance's tiles pass nothing, as before.
function checkMarks(t,unc){return '<span class="marks">'+CHECKS.map(function(c){var v=checkVal(t,c[0]),u=unc&&unc[c[0]]&&v&&v!=="Not checked";return '<span class="mk '+(v==="Green"?"ok":v==="Amber"?"warn":v==="Red"?"bad":"none")+(u?" unc":"")+'" title="'+esc(checkName(c[0]))+(u?" ("+UNCONF+")":"")+'"><i aria-hidden="true"></i><span class="vh">'+esc(checkName(c[0]))+': '+(v==="Green"?"OK":v==="Amber"?"Check":v==="Red"?"Problem":"Not checked")+(u?" ("+UNCONF+")":"")+'</span></span>';}).join("")+'</span>';}
function signInWords(t,main){if(dev(t))return "Everything else is opened on these.";if(app(t))return "Installed on your computers.";if(t===main)return "The main account people sign in with (our guess: the email and files tool you rely on most).";
  if(t.account==="Personal")return "In one person's own account.";return main?"Signs in with "+main.name+"? Not asked yet.":"How people sign in is not asked yet.";}
function tile(t,main){
  return '<div class="stile '+actClass(t)+' '+({Critical:"d-Critical",Important:"d-Important",Minor:"d-Minor"}[t.depend]||"d-none")+'"><div class="stop"><b>'+esc(t.name)+'</b><span class="when '+actClass(t)+'">'+esc(actWord(t))+'</span></div>'+
    '<div class="small">'+(own(t)?"Responsible: "+esc(ownerName(t)):'<span class="nobody">Nobody responsible yet</span>')+(DEPEND_RANK.hasOwnProperty(t.depend)?" · "+{Critical:"Can't work without it",Important:"Would hurt to lose",Minor:"Could manage without"}[t.depend]:"")+'</div>'+
    (peopleMark(t)?'<div class="small">'+peopleMark(t)+'</div>':"")+(scored(t)?checkMarks(t):"")+'<div class="small muted">'+esc(signInWords(t,main))+'</div></div>';
}
var LAYERS=[["devices","Devices","Laptops and phones everything is opened on"],["accounts","Accounts and sign-in","The main account people sign in with"],["everyday","Everyday tools","Email, files, newsletters, money, bookings"],["ai","AI tools","Chat assistants and AI features"]];
// W48-19 review (bug 3): tools not fully answered are not checked (3.5 r3, F2), so they get no tile; a layer says how many
// are waiting for answers, with a button to the first of them, instead of "None listed". Their names stay out of the glance
// (F2): the banner above What to do names them.
function waitHtml(wl,more){if(!wl.length)return "";return '<p class="small muted waiting">'+(more?"":"None checked yet: ")+'<button type="button" class="linkbtn" data-wait="'+esc(wl[0].key)+'">'+(more?wl.length+" more waiting":wl.length+" waiting")+' for answers</button></p>';}
function layersView(ts,waiting){
  var main=mainAccount(ts),pers=ts.filter(function(t){return t.account==="Personal"&&!dev(t)&&!app(t);});
  // 3.5 r3 (text review no. 11): the key as three short rows; the marks' order is in each mark's own label.
  var h='<ul class="small muted key3"><li><b>Colour:</b> red fix now, amber decide or plan, green fine.</li><li><b>Size:</b> bigger boxes are the tools you rely on most.</li><li><b>Marks:</b> the five checks. Circle OK, triangle Check, square Problem.</li><li><b>In order:</b> '+CHECKS.map(function(c){return esc(checkName(c[0]));}).join(", ")+'.</li></ul>'+(main?'<p class="small muted">We have guessed that '+esc(main.name)+' is the main account people sign in with.</p>':"");
  h+='<div class="layers">'+LAYERS.map(function(L,i){var tl=ts.filter(function(t){return layerOf(t,main)===L[0];}).sort(stackSort);
    var extra=L[0]==="accounts"&&pers.length?'<div class="stile personal"><div class="stop"><b>Personal accounts</b></div><div class="small">'+(SOLE()?"In your personal account: ":"Not in the organisation\'s name: ")+esc(pers.map(function(t){return t.name;}).join(", "))+(SOLE()?". If you lose that account, the work goes with it.":". If that person leaves, the work can leave with them.")+'</div></div>':"";
    var wl=(waiting||[]).filter(function(t){return layerOf(t,main)===L[0];}),any=tl.length||extra;
    return '<div class="layer" role="group" aria-labelledby="ly-'+L[0]+'"><div class="lhead"><h3 id="ly-'+L[0]+'"><span class="lnum" aria-hidden="true">'+(i+1)+'</span>'+L[1]+'</h3><p class="small muted">'+L[2]+'</p></div><div class="stiles">'+
      (any?tl.map(function(t){return tile(t,main);}).join("")+extra:wl.length?"":'<p class="small muted">None listed.</p>')+waitHtml(wl,!!any)+'</div></div>';}).join("")+'</div>';
  h+='<details class="facts"><summary>What sits on what, as a table</summary><div class="tablewrap" role="region" aria-label="What sits on what, as a table" tabindex="0"><table class="reg"><thead><tr><th scope="col">Tool</th><th scope="col">Layer</th><th scope="col">How much you rely on it</th><th scope="col">Who is responsible</th><th scope="col">What to do</th><th scope="col">How people sign in</th></tr></thead><tbody>'+
    LAYERS.map(function(L){return ts.filter(function(t){return layerOf(t,main)===L[0];}).sort(stackSort).map(function(t){return '<tr><th scope="row">'+esc(t.name)+'</th><td data-label="Layer">'+L[1]+'</td><td data-label="How much you rely on it">'+esc(t.depend||"Not answered")+'</td><td data-label="Who is responsible">'+(own(t)?esc(ownerName(t)):"Nobody yet")+'</td><td data-label="What to do">'+esc(actWord(t))+'</td><td data-label="How people sign in">'+esc(signInWords(t,main))+'</td></tr>';}).join("");}).join("")+'</tbody></table></div></details>';
  return h;
}
function countryName(c){return c==="OTHER"?"outside the UK, EU and US":c==="EU"?"the EU":PLACE[c]||c;}
function companyOf3(t){var l=libOf(t);
  if(dev(t))return {key:"_dev",name:"Your own devices",home:""};
  if(app(t))return {key:"_app",name:"Installed on your computers",home:""};
  if(!l||!l.co)return {key:"_none",name:"Supplier not recorded",home:t.based?"Supplier based: "+t.based:""};
  var name=l.par||l.co.replace(/ \(.*\)$/,"");return {key:name,name:name,home:"Home: "+countryName(l.parc||l.hq)};}
function zoneOf3(t){if(dev(t)||app(t))return "own";return t.where===EU?"ukeu":t.where===ELSE?"else":"unknown";}
var ZONES3=[["ukeu","Kept in the UK or EU","Covered by UK or EU data protection law where it is kept."],["else","Kept elsewhere","Outside the UK, EU and EEA: write down where, and who agreed to it."],["unknown","Not known","Nobody has checked where this information is kept."],["own","On your own devices and computers","Kept on laptops, phones or programs you run."]];
function holdersView(ts,waiting){
  var h=(waiting&&waiting.length?'<p class="small muted waiting">Not shown yet: <button type="button" class="linkbtn" data-wait="'+esc(waiting[0].key)+'">'+plural(waiting.length,"tool")+' waiting for answers</button></p>':"")+'<p class="small">'+ZONES3.map(function(z){return '<b>'+ts.filter(function(t){return zoneOf3(t)===z[0];}).length+'</b> '+{ukeu:"kept in the UK or EU",else:"kept elsewhere",unknown:"not known",own:"on your own devices and computers"}[z[0]];}).join(" · ")+'.</p><div class="zones3">';
  ZONES3.forEach(function(z){var tz=ts.filter(function(t){return zoneOf3(t)===z[0];}).sort(stackSort),groups={},order=[];
    tz.forEach(function(t){var c=companyOf3(t);if(!groups[c.key]){groups[c.key]={c:c,tools:[]};order.push(c.key);}groups[c.key].tools.push(t);});
    h+='<div class="zone3 z-'+z[0]+'" role="group" aria-labelledby="zn-'+z[0]+'"><h3 id="zn-'+z[0]+'">'+z[1]+' <span class="small muted">('+tz.length+')</span></h3><p class="small muted">'+z[2]+'</p>'+
      (tz.length?order.map(function(k){var g=groups[k];return '<div class="coy"><b class="small">'+esc(g.c.name)+'</b>'+(g.c.home?'<span class="small muted"> · '+esc(g.c.home)+'</span>':"")+
        g.tools.map(function(t){var l=libOf(t);return '<div class="schip '+actClass(t)+(t.data==="Sensitive"?" sens":t.data==="Personal"?" pers":"")+'"><b>'+esc(t.name)+'</b> <span class="when '+actClass(t)+'">'+esc(actWord(t))+'</span>'+(peopleMark(t)?" "+peopleMark(t):"")+
          (l&&l.locs&&!dev(t)?'<span class="small muted kept">Kept in: '+esc(l.locs.map(countryName).join(", "))+'</span>':"")+'</div>';}).join("")+'</div>';}).join(""):'<p class="small muted">None.</p>')+'</div>';});
  h+='</div><details class="facts"><summary>Who holds our information, as a table</summary><div class="tablewrap" role="region" aria-label="Who holds our information, as a table" tabindex="0"><table class="reg"><thead><tr><th scope="col">Tool</th><th scope="col">Where it is kept</th><th scope="col">Company</th><th scope="col">Information about people</th><th scope="col">What to do</th></tr></thead><tbody>'+
    ZONES3.map(function(z){return ts.filter(function(t){return zoneOf3(t)===z[0];}).sort(stackSort).map(function(t){var c=companyOf3(t);return '<tr><th scope="row">'+esc(t.name)+'</th><td data-label="Where it is kept">'+z[1]+'</td><td data-label="Company">'+esc(c.name)+(c.home?" ("+esc(c.home.replace(/^Home: /,""))+")":"")+'</td><td data-label="Information about people">'+(t.data==="Sensitive"?"Sensitive details":t.data==="Personal"?"Yes":"No")+'</td><td data-label="What to do">'+esc(actWord(t))+'</td></tr>';}).join("");}).join("")+'</tbody></table></div></details>';
  return h;
}
// The section, with two tabs (a real tab list: arrow keys move between them).
function stackSection(ts,waiting){
  if(!ts.length)return "";
  var tab=state.stackTab==="holders"?"holders":"layers";
  return '<section class="stack glance" aria-labelledby="glanceH"><h2 id="glanceH">Your technology at a glance</h2>'+
    '<div role="tablist" aria-label="Two views" class="tabs3"><button type="button" role="tab" id="tab-layers" aria-controls="panel-layers" aria-selected="'+(tab==="layers")+'"'+(tab==="layers"?"":' tabindex="-1"')+'>What sits on what</button><button type="button" role="tab" id="tab-holders" aria-controls="panel-holders" aria-selected="'+(tab==="holders")+'"'+(tab==="holders"?"":' tabindex="-1"')+'>Who holds our information</button></div>'+
    '<div role="tabpanel" id="panel-layers" aria-labelledby="tab-layers"'+(tab==="layers"?"":" hidden")+'>'+layersView(ts,waiting)+'</div>'+
    '<div role="tabpanel" id="panel-holders" aria-labelledby="tab-holders"'+(tab==="holders"?"":" hidden")+'>'+holdersView(ts,waiting)+'</div></section>';
}
function bindStack(){
  var tabs=[].slice.call(document.querySelectorAll('.glance [role="tab"]'));
  function sel(b,focus){tabs.forEach(function(x){var on=x===b;x.setAttribute("aria-selected",on?"true":"false");x.tabIndex=on?0:-1;document.getElementById(x.getAttribute("aria-controls")).hidden=!on;});state.stackTab=b.id==="tab-holders"?"holders":"layers";save();if(focus)b.focus();}
  tabs.forEach(function(b,i){b.addEventListener("click",function(){sel(b,false);});b.addEventListener("keydown",function(e){if(e.key==="Home"||e.key==="End"){e.preventDefault();sel(tabs[e.key==="Home"?0:tabs.length-1],true);return;}var n=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(!n)return;e.preventDefault();sel(tabs[(i+n+tabs.length)%tabs.length],true);});});
}
