/* matters.js: "What matters to us" (Technology Check 3.0, Paul 30 Nov 2026).
   Brain: products/technology-check-v3-plan.md, the mockup reports/precursor/what-matters-to-us.html (v7),
   theme names in skills/stack-check-audience/language.md. Priorities change the order of actions of the same
   kind and which actions say they are linked to a priority. They never change a light, a suggested action, a
   count, or hide anything (tests/v3.spec.js checks this). */
"use strict";
// "safe" (keeping people's information safe) is always checked and always weighs most: it is not in this list.
var THEMES=[["money","Keeping costs manageable"],["skills","Our team's skills and confidence"],["newthings","Exploring new technology"],
  ["purpose","Supporting our purpose and values"],["independence","Staying in control of our technology"],["people","The people affected by our technology"]];
var SAFE_NAME="Keeping people's information safe";
var PRIO_LABEL={High:"High priority",Important:"Important",Lower:"Lower priority for now"};
var PRIO_W={High:3,Important:2,Lower:1};
var PACE=[["wait","We would rather wait until others have tried it"],["careful","We test new tools carefully before bringing them in"],["quick","We are happy to try new tools early"]];
// How we work: asked once, about the organisation (methodology review, recommendation 3).
var HOW=[["written","Are the steps for your key tools written down where others can find them?","Are the steps for your key tools written down where someone you trust could find them?",["Yes","Some of them","No"]],
  // W48-19 review (wording): one thing at a time: how many of the three have rules. The stored answers are the same (Yes, Some of
  // them, No), so saved files open as before; the fifth item is the answers' own words.
  ["rule","Which of these have agreed rules: accounts, AI and bringing in new tools?","Which of these have you set yourself rules for: accounts, AI and bringing in new tools?",["Yes","Some of them","No"],["All three","Some of them","None of them"]],
  ["call","If someone took over one of your accounts, would you know who to call?","If someone took over one of your accounts, would you know who to call?",["Yes","Not sure"]],
  ["skills","Do skills or time hold you back from using your tools well?","Do skills or time hold you back from using your tools well?",["Often","Sometimes","Rarely"]]];
function themeName(id){if(id==="safe")return SAFE_NAME;if(id==="skills"&&SOLE())return "My skills and confidence";for(var i=0;i<THEMES.length;i++)if(THEMES[i][0]===id)return SOLE()?THEMES[i][1].replace(/\bour\b/,"my"):THEMES[i][1];return "";}
function prioOf(id){var p=state&&state.prio||{};return p[id]==="High"||p[id]==="Lower"?p[id]:"Important";}
function nPrio(level){return THEMES.filter(function(x){return prioOf(x[0])===level;}).length;}
function highThemes(){return THEMES.filter(function(x){return prioOf(x[0])==="High";}).map(function(x){return x[0];});}
function weightOf(themes){return themes.reduce(function(a,id){return a+(id==="safe"?3:PRIO_W[prioOf(id)]);},0);}
function howAns(id){return state&&state.how&&state.how[id]||"";}
function paceList(){return SOLE()?[["wait","I would rather wait until others have tried it"],["careful","I test new tools carefully before bringing them in"],["quick","I am happy to try new tools early"]]:PACE;}
function paceText(){var p=state&&state.pace,l=paceList();for(var i=0;i<l.length;i++)if(l[i][0]===p)return l[i][1];return "";}
// Who the organisation's tools serve, in its own words (stack-check-audience: audiences and artists for cultural organisations).
function servedWords(){return SOLE()?"your clients":state.org==="cci"?"audiences, artists or volunteers":"supporters, volunteers or the people you serve";}
function runsIt(){return state.org==="nonprofit"?"whoever runs the charity day to day":"whoever runs the organisation day to day";}
// The approach to new technology, used only in the AI decision (mockup v7).
var PACEAI={wait:"You said you would rather wait until others have tried new tools. Option 1 or 2 fits that.",
  careful:"You said you test new tools carefully. Option 2, tried on one small task first, fits that.",
  quick:"You said you are happy to try new tools early. Any option works, as long as the rule comes first and a person checks the results."};
function aiOptions(){return [["No AI for "+(SOLE()?"work":"our work")+" for now","No cost. "+(SOLE()?"Write the rule down for yourself.":"Staff need to know the rule.")],
  ["Free AI tools with a written rule: never people's information, and a person checks everything","No cost; about two hours to write the rule."],
  ["A paid work account that does not use your chats to train its AI",SOLE()?"A monthly cost; ask the supplier about discounts.":"A monthly cost per person; ask the supplier for its non-profit price."]];}

// Which priorities a tool's action touches, from the reasons the scoring already gives (no new rule).
function toolThemes(t){
  var th={},a=action(t);
  function add(){for(var i=0;i<arguments.length;i++)th[arguments[i]]=1;}
  if(safety(t)==="Red"){add("safe");if(personal(t))add("people");}
  if(!own(t))add("independence");
  if(oneAdmin(t))add("independence","safe");
  if(t.account==="Personal"&&personal(t))add("safe","independence");
  if(mission(t)==="Red"){add("purpose","people");if(t.kind==="AI tool")add("newthings");}
  if(a===YEAR){if(exitL(t)==="Red")add("independence","money");if(control(t)==="Red")add("safe");
    if(!((personal(t)&&(control(t)==="Red"||exitL(t)==="Red"))||(t.depend==="Critical"&&exitL(t)==="Red")))add("money","independence");}
  return Object.keys(th);
}
// Who, when and when to look again, by kind of action, in the organisation's words.
function cardMeta(kind,t,renewal){
  var sole=SOLE(),day=sole?"You":"Whoever looks after your tools day to day";
  var owner=t&&own(t)?ownerName(t):"";
  if(kind==="now")return {who:sole?"You":owner?owner+(owner===day?"":", with whoever looks after your tools day to day"):day,when:"Start this week",look:"In four weeks: is it done?"};
  if(kind==="dec"){var b=BOARD();return {who:sole?"You":b==="trustees"?"The trustees, with "+runsIt():b==="team"?"The team":"The board, with "+runsIt(),
    when:sole?"This month":b==="trustees"?"At the next trustees' meeting":b==="team"?"At the next team meeting":"At the next board meeting",look:sole?"In a month: what did you decide?":"After the meeting: what was decided?"};}
  return {who:sole?"You":owner||day,when:renewal?"Before it next renews":"Within the next few months",look:"In six months"};
}
// One line saying how this action links to the priorities. Safety is not mentioned: it is always checked.
function prioLine(themes){
  var hi=themes.filter(function(id){return id!=="safe"&&prioOf(id)==="High";}).map(themeName);
  if(hi.length)return '<p class="small whyprio">Linked to your '+(hi.length>1?"priorities":"priority")+': '+esc(hi.join(", "))+'.</p>';
  var other=themes.filter(function(id){return id!=="safe";});
  var lo=other.filter(function(id){return prioOf(id)==="Lower";});
  if(lo.length&&lo.length===other.length&&themes.indexOf("safe")<0)return '<p class="small whyprio low">You said '+esc((themeName(lo[0]).charAt(0).toLowerCase()+themeName(lo[0]).slice(1)).replace(/^my /,"your ").replace(/ my /," your ").replace(/ our /," your "))+' is a lower priority for now. We still show this because it needs attention.</p>';
  return "";
}
function metaHtml(m,help){
  return '<dl class="meta small"><div><dt>Who:</dt> <dd>'+esc(m.who)+'</dd></div><div><dt>When:</dt> <dd>'+esc(m.when)+'</dd></div><div><dt>Look again:</dt> <dd>'+esc(m.look)+'</dd></div></dl>'+
    (help?'<p class="small muted">Free help: '+help+'.</p>':"");
}
// The NCSC Small Charity Guide is gone (404, figures check 30 Nov 2026); its replacement for organisations of 0 to 49 people.
var NCSC='<a href="https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security" target="_blank" rel="noopener noreferrer">the NCSC small organisations guide<span class="vh"> (opens in a new tab)</span></a>';
function helpFor(themes,topic){if(state.loc!=="UK")return "";return topic?NCSC+", on "+topic:"";}

// Organisation cards: not about one tool, so they never change a tool's suggested action, the tiles or the register.
function orgCards(done){
  var out=[],sole=SOLE(),crit=done.filter(function(t){return t.depend==="Critical";});
  var call=howAns("call"),rule=howAns("rule"),written=howAns("written");
  if((call&&call!=="Yes")||(rule&&rule!=="Yes")||(written&&written!=="Yes")){
    var st=[],law=state.loc==="UK"?"the ICO, usually within 72 hours of finding out":state.loc==="EU"?"your data protection authority, usually within 72 hours of finding out":"the body that enforces your data protection law, and how soon";
    if(call&&call!=="Yes")st.push("This week: write down who to call if an account is taken over (each important supplier's support, your bank, someone who can help with technology). Keep it where you can reach it without the account, such as on paper. If people's information may have been seen, check whether you must tell "+law+".");
    if(rule&&rule!=="Yes")st.push(sole?"This week: write three short rules for yourself, for accounts, for AI and for bringing in new tools.":"At your next team or "+(BOARD()==="trustees"?"trustees'":"board")+" meeting: agree three short rules, for accounts, for AI and for bringing in new tools.");
    if(written&&written!=="Yes")st.push("For each critical tool"+(crit.length?" ("+crit.map(function(t){return oneLine(t.name);}).join(", ")+")":"")+", write one page: who owns it, how to get in, where the download is and when it renews. Start with one tool."+(sole?"":" Check the pages when someone joins or leaves."));
    // W48-19 review (bug 2): the card says "Start this week", so no step on it says a later time.
    // 3.5 r3 (F7, text review no. 6): the plan line and the summary keep the card's first step after a colon.
    var first=call&&call!=="Yes"?"write down who to call if an account is taken over":rule&&rule!=="Yes"?(sole?"write three short rules for yourself, for accounts, AI and new tools":"agree three short rules, for accounts, AI and new tools"):"write one page for each critical tool: who owns it, how to get in, where the download is";
    out.push({id:"how",code:(call&&call!=="Yes"?"c":"")+(rule&&rule!=="Yes"?"r":"")+(written&&written!=="Yes"?"w":""),first:first,kind:"now",themes:["safe","skills","independence","people"],title:sole?"Agree how I work":"Agree how we work",scope:sole?"Covers all your work, not one tool.":"Covers the whole organisation, not one tool.",
      problem:"Some of how "+(sole?"you work":"the organisation works")+" with its tools is not agreed or written down.",steps:st,
      meta:{who:sole?"You":"The person who runs "+(state.org==="nonprofit"?"the charity":"the organisation")+" day to day, with whoever looks after your tools",when:"Start this week",look:"In four weeks: is it done?"},help:helpFor(null,"responding to an incident")});
  }
  var val=done.filter(function(t){return t.value==="Amber"||t.value==="Red";});
  if(val.length)out.push({id:"costs",kind:"year",themes:["money"],title:"Review the tools that are not worth what they cost",list:val,
    problem:"You said these overlap with other tools, cost too much or are not used enough.",
    steps:["Add each tool's cost and renewal date to one list.","Before each renewal, decide: keep, change plan, or cancel.","Ask the supplier whether it has a non-profit discount."].concat(sole?[]:["Name one person to keep the list up to date."]),
    meta:{who:sole?"You":BOARD()==="trustees"?"The treasurer, or whoever pays the bills":"Whoever pays the bills",when:"Before each renewal",look:"In six months"}});
  var acc=done.filter(function(t){return t.access==="Some people cannot"||t.access==="Not sure";});
  if(acc.length)out.push({id:"access",kind:"year",themes:["people"],title:sole?"Check the people who need your tools can use them":"Check everyone can use the tools they need",oldTitle:"Check everyone can use the tools they need",list:acc,
    problem:servedWords().charAt(0).toUpperCase()+servedWords().slice(1)+" may be left out if a form or booking page does not work for them, for example with a screen reader, on an old phone or in another language.",
    steps:["Ask two or three people who use it whether it works for them.","Read the supplier's accessibility statement.","Offer another way in, such as a phone number or a paper form."],
    meta:{who:sole?"You":"Whoever runs that activity",when:"Within the next few months",look:"In six months"}});
  var sup=crit.filter(function(t){return t.supc==="No"||t.notice==="No"||t.notice==="Not sure"||t.others==="No"||t.others==="Not sure";});
  if(sup.length)out.push({id:"suppliers",kind:"year",themes:["independence","safe"],title:"Know where you stand with your critical suppliers",list:sup,
    problem:"For these critical tools you do not know who to contact, whether they warn you before changes, or who else handles your information for them.",
    steps:["Find the supplier's support contact and account manager, and write them next to the tool.","Check the terms for how much notice they give of changes and price rises.","Ask for their list of sub-processors (the other companies that handle your information for them). The supplier email on each tool's questions asks this."],
    meta:{who:sole?"You":"Whoever is responsible for each tool",when:"Within the next few months",look:"In six months"}});
  return out;
}
function orgCardHtml(c){
  var cls=c.kind==="now"?"now":"year",lbl=c.kind==="now"?ACT(FIX):YEAR;
  return '<li data-card="'+c.id+'"><span class="when '+cls+'">'+esc(lbl)+'</span><div class="s15 stack"><h3>'+esc(c.title)+'</h3><p class="small muted">'+esc(c.scope||(c.list.map(function(t){return t.name;}).join(", ")+"."))+'</p>'+
    prioLine(c.themes)+'<p class="small">'+esc(c.problem)+'</p><ol class="small steps">'+c.steps.map(function(s){return "<li>"+esc(s)+"</li>";}).join("")+'</ol>'+metaHtml(c.meta,c.help)+'</div></li>';
}

// Step 1: who this is for, what matters, how we approach new technology, how we work.
function mattersHtml(){
  var sole=SOLE(),hi=nPrio("High"),lo=nPrio("Lower");
  var h='<section class="panel stack" aria-labelledby="mattersH"><div class="s4 stack"><h2 id="mattersH">'+(sole?"What matters to me?":"What matters to us?")+'</h2>'+
    '<p>Choose up to three things that matter most. Those actions come first. You can also choose one that is a lower priority for now. There are no wrong answers.</p></div>'+
    '<div class="psafe"><b>'+esc(SAFE_NAME)+'</b><span class="small">This is always important, so we always check it. It cannot be set to a lower priority.</span></div>'+
    '<ul class="plist" id="plist">'+THEMES.map(function(x){var id=x[0],v=prioOf(id),nm=themeName(id),canHi=hi<3,canLo=lo<1;
      return '<li class="p" data-t="'+v+'"><span class="pname" id="pn-'+id+'">'+esc(nm)+'</span><span class="pval">'+PRIO_LABEL[v]+'</span><span class="ctl" role="group" aria-labelledby="pn-'+id+'">'+
        (v==="Important"?'<button type="button" class="btn small" data-prio="'+id+'" data-v="High"'+(canHi?"":" disabled")+' aria-label="High priority: '+esc(nm)+'" aria-describedby="pcount">High priority</button><button type="button" class="btn small ghost" data-prio="'+id+'" data-v="Lower"'+(canLo?"":" disabled")+' aria-label="Lower priority for now: '+esc(nm)+'" aria-describedby="pcount">Lower priority for now</button>':
         '<button type="button" class="btn small" data-prio="'+id+'" data-v="Important" aria-label="Set back to important: '+esc(nm)+'">Set back to important</button>')+'</span></li>';}).join("")+'</ul>'+
    '<p class="small" id="pcount">'+hi+' of 3 chosen. Lower priority: '+(lo?"chosen":"none chosen")+'.'+(hi>=3?" To choose another, set one back to important.":"")+'</p><p id="pstatus" class="vh" role="status" aria-live="polite"></p>'+
    (sole?"":'<p class="small muted">Someone else in your organisation may see this differently, and that is useful: talk it through with a colleague or '+(BOARD()==="trustees"?"trustee":"board member")+'.</p>')+
    '<fieldset class="q"><legend>How '+(sole?"do I":"do we")+' approach new technology? Choose one.</legend>'+radios("pace",paceList().map(function(p){return p[0];}),state.pace||"",paceList().map(function(p){return p[1];}))+'</fieldset></section>';
  return h;
}
// Decision 2 (Paul, 1 Dec 2026): How we work is the end of the questions (step 2), asked once after the last tool and
// before What to do, and can be skipped. The answers are the same fields (state.how).
function howHtml(){
  var sole=SOLE();
  return '<section class="panel stack" aria-labelledby="howH"><div class="s4 stack"><h2 id="howH">'+(sole?"How I work":"How we work")+'</h2><p class="muted">Last, four questions about how '+(sole?"you work":"your organisation works")+', not about one tool. They are optional: skip them if you like.</p></div><div class="qgrid">'+
    HOW.map(function(x){return '<fieldset class="q"><legend>'+esc(sole?x[2]:x[1])+'</legend>'+radios("how-"+x[0],x[3],howAns(x[0]),x[4])+'</fieldset>';}).join("")+'</div></section>';
}
function bindHow(){HOW.forEach(function(x){view.querySelectorAll('input[name="how-'+x[0]+'"]').forEach(function(r){r.addEventListener("change",function(){state.how=Object.assign({},state.how||{});state.how[x[0]]=r.value;leaveExample();save();});});});}
function bindMatters(){
  view.querySelectorAll("[data-prio]").forEach(function(b){b.addEventListener("click",function(){
    var id=b.dataset.prio,v=b.dataset.v;state.prio=Object.assign({},state.prio||{});if(v==="Important")delete state.prio[id];else state.prio[id]=v;
    leaveExample();render();
    var msg=themeName(id)+": "+PRIO_LABEL[v].toLowerCase()+".";
    if(v==="High"&&nPrio("High")>=3)msg+=" You have chosen three high priorities. To choose another, set one back to important.";
    if(v==="Lower")msg+=" You can choose one lower priority. To choose a different one, set this one back to important.";
    var st=document.getElementById("pstatus");if(st)setTimeout(function(){st.textContent=msg;},50);
    var f=view.querySelector('[data-prio="'+id+'"]:not([disabled])');if(f)f.focus();
  });});
  view.querySelectorAll('input[name="pace"]').forEach(function(r){r.addEventListener("change",function(){state.pace=r.value;leaveExample();save();});});
}
// The two questions on step 3: does it cover the basics (the lights), and does it support what matters to us.
function basicsLine(done){
  var n=done.filter(function(t){return action(t)!=="Keep";}).length;
  if(!done.length)return "No tools are answered yet.";
  // W48-19 review (phase 5b): with tools waiting for answers, "Yes" is said only of the tools checked so far.
  var w=state.tools.length-done.length;
  if(w&&!n)return "So far, yes. "+(done.length===1?"The tool checked so far needs no action now. ":"None of the "+done.length+" tools checked so far needs action now. ")+(w===1?"1 tool is":w+" tools are")+" waiting for answers.";
  // 3.5 r3 (F8, text review no. 12; F18): counts in words, and the list is looked at again once a year.
  if(done.length===1)return n?"Your tool needs something doing.":"Yes. Your tool needs no action now. Look at it again once a year.";
  return n?n+" of "+done.length+" tools need"+(n===1?"s":"")+" something doing."+(SOLE()?"":" Every organisation gets the same checks."):"Yes. None of the "+done.length+" tools needs action now. Look at this list again once a year.";
}
function supportLines(entries){
  var hi=highThemes();
  if(!hi.length)return ["You did not choose any high priorities, so the most urgent actions come first."];
  return hi.map(function(id){
    if(id==="skills")return themeName(id)+": each action below starts with the smallest step"+(state.loc==="UK"?", with free help where there is some":"")+".";
    var c=entries.filter(function(e){return e.themes.indexOf(id)>=0;}).length;
    return themeName(id)+": "+(c?c+" action"+(c>1?"s":"")+" below help"+(c>1?"":"s")+" with this":"nothing below affects it")+".";});
}
// "How this works": for people who want to know why the questions were chosen and how far to trust the results.
function howWorksHtml(){
  return '<section class="panel stack" aria-labelledby="hwH"><h2 id="hwH" tabindex="-1">How this works</h2><p class="muted">For people who want to know why the questions were chosen and how far to trust the results. You do not need to read this to use the check.</p>'+
    // 9 Dec fix round (W48-19, walk-through item 8): moved here, whole and word for word, from the start screen.
    principlesHtml()+HOW_WORKS+
    // 9 Dec design review (W48-19, item 12): the footer's sources, licence, credit and the mission, moved here whole.
    HOW_FOOT+'<div class="row"><button type="button" class="btn primary" id="hwBack">Back to the check</button></div></section>';
}
var HOW_FOOT="<h3 id=\"hwFacts\" tabindex=\"-1\">Where the facts come from</h3><p>Pre-filled facts about each tool come from the suppliers' own pages, checked between 29 September and 2 December 2026. Each tool shows its own date.</p><h3 id=\"hwLicence\" tabindex=\"-1\">Licence and source code</h3><p>\u00a9 2026 Jura Labs CIC. The questions, scoring rules and text are licensed under <a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener noreferrer license\">Creative Commons Attribution 4.0 (CC BY 4.0)<span class=\"vh\"> (opens in a new tab)</span></a>. Share and adapt them as long as you credit Jura Labs. Suggested credit: \"Based on the Stay in command register by Jura Labs (juralabs.org), CC BY 4.0.\"</p><p><a href=\"https://github.com/Jura-Labs/stack-check\" rel=\"noopener noreferrer\">Source code</a> (MIT).</p><h3>About Jura Labs</h3><p>Jura Labs is a public-interest technology lab. We challenge technological dependency and build alternatives.</p><p>We make open tools and provide independent advice to help people and organisations understand the technology they rely on, retain control of their data and make their own decisions.</p><p>A Community Interest Company registered in the UK.</p>";
// Filled from the figures check (reports/precursor/figures-check-2026-11-30.md): only confirmed facts.
var HOW_WORKS="<p class=\"small\">Most of the guidance and figures here are from the UK.</p><h3>1. Why these priorities</h3><p>They come from what charity and development guidance asks organisations to think about before choosing technology: cost over the long term, the skills to run it, trying new things carefully, fit with your purpose, being able to leave, and the people affected. Keeping people's information safe cannot be lowered: charity trustees must make sure their charity has the systems it needs to comply with data protection law (<a href=\"https://www.gov.uk/government/news/regulators-issue-joint-alert-about-compliance-with-data-protection-law\" target=\"_blank\" rel=\"noopener noreferrer\">Charity Commission and Fundraising Regulator, 2016<span class=\"vh\"> (opens in a new tab)</span></a>).</p><h3>2. Guidance it draws on</h3><ul class=\"small\"><li><a href=\"https://digitalprinciples.org/principles/build-for-sustainability/\" target=\"_blank\" rel=\"noopener noreferrer\">Principles for Digital Development<span class=\"vh\"> (opens in a new tab)</span></a> (updated 2024): long-term cost and planned endings.</li><li><a href=\"https://centre.humdata.org/data-responsibility-guidelines-2025/\" target=\"_blank\" rel=\"noopener noreferrer\">OCHA Data Responsibility Guidelines<span class=\"vh\"> (opens in a new tab)</span></a> (2025): the people whose data it is.</li><li><a href=\"https://www.digitalpublicgoods.net/standard\" target=\"_blank\" rel=\"noopener noreferrer\">Digital Public Goods Standard<span class=\"vh\"> (opens in a new tab)</span></a>: being able to get your information out and not being tied to one supplier.</li><li><a href=\"https://charitydigital.org.uk/topics/the-charity-digital-code-of-practice-2025\" target=\"_blank\" rel=\"noopener noreferrer\">Charity Digital Code of Practice<span class=\"vh\"> (opens in a new tab)</span></a> (2025) and the <a href=\"https://www.ncsc.gov.uk/collection/small-organisations-guide-to-cyber-security\" target=\"_blank\" rel=\"noopener noreferrer\">NCSC small organisations guide<span class=\"vh\"> (opens in a new tab)</span></a> (2026).</li><li><a href=\"https://charitycommission.blog.gov.uk/2024/04/02/charities-and-artificial-intelligence/\" target=\"_blank\" rel=\"noopener noreferrer\">Charity Commission on AI<span class=\"vh\"> (opens in a new tab)</span></a> (2024) and the <a href=\"https://www.fundraisingregulator.org.uk/about-fundraising/resources/guidance-using-artificial-intelligence-fundraising\" target=\"_blank\" rel=\"noopener noreferrer\">Fundraising Regulator's AI guidance<span class=\"vh\"> (opens in a new tab)</span></a> (2025).</li></ul><h3>3. How the results work</h3><ul class=\"small\"><li>Two separate questions: does each tool cover the basics (the same rules as our free register spreadsheet, named in the credit below), and does it support what matters to you. They are never added into one score.</li><li>The check looks at how things are set up and who is responsible. It does not test how secure a tool actually is.</li><li>Every month we read the suppliers\' own pages behind the facts on each tool, and note where their terms have changed on AI training, where data is kept, getting your data out, sign-in security or price. This is a reading of the pages, not a new check of the facts: each tool shows both dates. The list of changes comes with this page, and your browser compares it with your tools, so nothing about your tools is sent to us. A change is a reason to look again, not a judgement of the supplier.</li><li>The questions on the environment and human rights record your values. They are not findings about the supplier, because suppliers rarely publish what you would need to judge them.</li><li>Every action has a time to look again, because a check only helps if someone comes back to it.</li><li>Your priorities change the order of actions of the same kind, and which actions say they are linked to a priority. They never change what we found.</li><li>Problems that always show: no two-step sign-in where people's information is held, no named owner, only one person who can manage a tool, work done on personal accounts, a decision nobody has taken, and a critical tool you could not leave.</li></ul><h3>4. What it can and cannot tell you</h3><p>It points out where to look and what to do first. It is not a security test, a legal review or an international compliance assessment. Irish and Danish legal duties have not yet been researched.</p><h3>5. Where the evidence is thin (UK figures)</h3><ul class=\"small\"><li>In the <a href=\"https://charitydigitalskills.co.uk/report/detailed-findings/small-charities/\" target=\"_blank\" rel=\"noopener noreferrer\">Charity Digital Skills Report 2026<span class=\"vh\"> (opens in a new tab)</span></a>, 63% of small charities (income up to £1 million) said squeezed finances were a significant barrier to moving forward with digital, the barrier they named most. 36% had an AI policy or agreed good practice in place or in development.</li><li>In the <a href=\"https://www.gov.uk/government/statistics/cyber-security-breaches-survey-20252026/cyber-security-breaches-survey-20252026\" target=\"_blank\" rel=\"noopener noreferrer\">Cyber Security Breaches Survey 2025/26<span class=\"vh\"> (opens in a new tab)</span></a> (April 2026), 38% of UK charities, of all sizes, had any two-factor authentication for their networks or applications.</li><li>Staying in control of your technology has the weakest evidence: we found no study that measures how tied charities are to their suppliers.</li><li>We still need to test this check with charities to see whether it helps them decide.</li></ul>";
// The AI decision as a choice with costs (mockup v7; the only decision with options for now, Paul 30 Nov 2026).
function aiChoice(){var o=aiOptions(),b=BOARD();
  var k="ai"+Math.random().toString(36).slice(2,7);
  return '<div class="stack aichoice"><b id="'+k+'">'+(SOLE()?"The choice":"The choice for the "+(b==="trustees"?"trustees":b==="team"?"team":"board"))+'</b><ol class="small" aria-labelledby="'+k+'">'+o.map(function(x){return '<li><b>'+esc(x[0])+'.</b> '+esc(x[1])+'</li>';}).join("")+'</ol>'+
    (PACEAI[state.pace]?'<p class="small muted">'+esc(PACEAI[state.pace])+'</p>':"")+'</div>';}
var WHYW={"We chose it":"we chose","A funder or partner asked for it":"asked for by a funder or partner","It came free or discounted":"came free or discounted","Everyone else uses it":"because everyone else uses them"};
function whyLine(why){return Object.keys(why).filter(function(k){return Object.prototype.hasOwnProperty.call(WHYW,k);}).map(function(k){return why[k]+" "+WHYW[k];}).join("; ");}
// One box for the people who decide: the decisions, what is worth knowing, why we have our tools, the next check.
function forBoardHtml(done,fix,dec){
  if(SOLE()||!done.length)return "";
  var b=BOARD(),who=b==="trustees"?"trustees":b==="team"?"team":"board",L=[];
  // A Mission concern on a tool that needs a fix first is still theirs to decide, once the fix is done.
  var later=fix.filter(pendingMission),all=dec.concat(later),ai=all.some(function(t){return t.kind==="AI tool";})?" (the options for AI are on its card)":"";
  L.push('<b>'+(all.length?all.length+" decision"+(all.length>1?"s":"")+":</b> "+esc(all.map(function(t){return t.name+(later.indexOf(t)>=0?", once its fix is done":"");}).join("; "))+ai+".":"No decisions needed.</b>"));
  if(fix.length)L.push('<b>Worth knowing:</b> most of the fixes are about agreeing who is responsible and how people sign in, not buying anything new.');
  if(howAns("rule")&&howAns("rule")!=="Yes")L.push(howAns("rule")==="No"?"There are no agreed rules yet for accounts, AI and new tools.":"Some rules for accounts, AI and new tools are not agreed yet.");
  var why=Object.create(null),n=0;done.forEach(function(t){if(OPT.whyhave.indexOf(t.whyhave)>=0){why[t.whyhave]=(why[t.whyhave]||0)+1;n++;}});
  if(n)L.push('<b>Why we have our tools:</b> '+esc(whyLine(why))+'.');
  L.push('<b>Next check:</b> once a year. Start by noting what has been done since this one.'); // 3.5 r3 (F18): one review interval for the list
  return '<div class="panel stack forboard" role="region" aria-labelledby="fbH"><h3 id="fbH">For the '+who+'</h3>'+L.map(function(x){return '<p class="small">'+x+'</p>';}).join("")+'</div>';
}
