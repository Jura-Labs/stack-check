/* app.js: Screens and interaction
   Split from the prototype (artifact version 18, 29 September 2026) by tools/split-prototype.py. */
"use strict";
/*UI*/
// Reference cards, condensed from the guide. Since guide v1.1 (30 Sep) each full card has its own
// page under the guide (/updates/stay-in-command-of-your-technology/<card>), so "The full card"
// opens that card, not the Step 4 section.
// Other names people search for. Matched as well as the tool's name and job.
var ALIASES={"microsoft-365":"sharepoint onedrive outlook exchange word excel powerpoint office 365 o365 teams copilot","google-workspace":"gmail google drive docs sheets meet g suite","mobilepay":"vipps","whatsapp":"whatsapp business","facebook-page":"messenger meta instagram business suite business manager business portfolio","google-ads":"ad grants adwords","zettle":"izettle paypal point of sale card reader","sumup":"card reader","justgiving":"fundraising page","e-conomic":"visma","billy":"shine","x-twitter":"twitter tweet","bluesky":"bsky at protocol",
  // Search words people use (1 Nov 2026), including Danish ones.
  "google-analytics-4":"ga4 ga website statistics website stats visitors statistik","plausible-analytics":"website statistics website stats statistik","umami-cloud":"website statistics website stats statistik","matomo-cloud":"website statistics website stats piwik statistik",
  "otter-ai":"note taker notetaker meeting notes","fireflies-ai":"note taker notetaker meeting notes","trello":"projekt","asana":"projekt","openproject-cloud":"projekt",
  "foreninglet":"medlemmer","membersite":"medlemmer","conventus":"medlemmer","klubmodul":"medlemmer"};
// Shown only when someone searches for them or has ticked them (Paul, 30 Sep: fewer Money tools, as a
// charity leader would see it). These are aimed at freelancers and micro-businesses.
// Paul, 28 Oct 2026 (decisions/2026-10-28-stack-check-simplify.md, option 1): the business tools
// leave the main list too. They keep their ids and facts, so saved files still open.
// Paul, 1 Nov 2026 (decisions/2026-11-01-stack-check-open-decisions.md, 8a): the nine
// reviewer-judgement tools (team chat and projects, note-takers, a sales CRM, web analytics) too.
var SEARCH_ONLY={freeagent:1,dinero:1,billy:1,shopify:1,squarespace:1,wix:1,"sage-payroll":1,brightpay:1,brighthr:1,"breathe-hr":1,calendly:1,zapier:1,"google-ads":1,
  "mattermost-cloud":1,"openproject-cloud":1,"fireflies-ai":1,"otter-ai":1,hubspot:1,"google-analytics-4":1,"plausible-analytics":1,"umami-cloud":1,"matomo-cloud":1};
// W48-19 review (Paul, 8 Dec 2026: build all of phase 1): in the UK, Google Analytics 4 is a chip on job 6, not search-only.
// Everywhere else it stays search-only, as decided on 1 Nov 2026 (8a).
var SEARCH_ONLY_NOT={UK:{"google-analytics-4":1}};
function searchOnly(id){return !!SEARCH_ONLY[id]&&!(SEARCH_ONLY_NOT[state.loc]&&SEARCH_ONLY_NOT[state.loc][id]);}
// Paul, 1 Nov 2026 (11a): one time statement, about 3 minutes a tool, that grows with the list.
// Exact up to 30 minutes, then to the nearest 5 minutes: 12 tools take "about 35 minutes".
var MIN_PER_TOOL=3;
function timeFor(n){var m=n*MIN_PER_TOOL;if(m>30)m=Math.round(m/5)*5;if(m===60)return "about an hour";var h=Math.floor(m/60),r=m%60;
  return "about "+(h?h+" hour"+(h===1?"":"s")+(r?" "+r+" minutes":""):m+" minute"+(m===1?"":"s"));}
// The count, announced once in #pickCount after a tool is added or removed.
// W48-19 review (phase 5c; Paul, 8 Dec 2026, amending 1 Nov decision 11a, decisions/2026-12-08-technology-check-review-amendments.md):
// no running time total while choosing. The time is said for the key tools at the end of step 1 ("Your 5 key tools: about
// 15 minutes") and, on the start screen, for the first results.
function announceCount(verb,name){var pc=document.getElementById("pickCount"),nt=state.tools.length;
  if(pc)pc.textContent=verb+" "+name+". "+nt+" tool"+(nt===1?"":"s")+" chosen.";}
// The offline register templates (register v2.5), the same rules as this tool.
// Analytics (Paul, 30 Sep 2026, decision 2026-09-30-stack-check-analytics-events): Umami counts clicks on
// a few buttons and links, with fixed names and values only. Nothing a person types or chooses is sent.
var DOWNLOADS='<a href="downloads/stay-in-command-register-v2.5.xlsx" download data-umami-event="register-download" data-umami-event-format="xlsx" data-umami-event-place="start">Excel (.xlsx, 95 KB)</a> or <a href="downloads/stay-in-command-register-v2.5.ods" download data-umami-event="register-download" data-umami-event-format="ods" data-umami-event-place="start">LibreOffice (.ods, open format, 110 KB)</a>';
var GUIDE="https://juralabs.org/updates/stay-in-command-of-your-technology";
var CARDS={
 documents:{title:"Documents",anchor:"/documents",replaces:"Microsoft Word, Excel and PowerPoint, or Google Docs.",reduce:"Save finished documents as PDF or in open formats (ODF) as well as .docx, and keep templates somewhere you control.",
  options:["LibreOffice: a free desktop office suite, open source, from a German foundation.","For editing together online: the office editor that comes with a hosted Nextcloud. Collabora Online is the established option."],optLib:["libreoffice","ionos-nextcloud-workspace"],centre:"libreoffice",
  effort:"Medium. The software is easy. The friction comes from funders and partners who send complex Word files.",approach:"Do not ban Microsoft Office. Keep it on one or two machines for the documents that need it. Use LibreOffice for what you create yourself, and send documents out as PDF where you can.",stay:"You rely on Excel macros, Access databases, or complex tracked changes with partners every week."},
 files:{title:"Files and working together",anchor:"/files",replaces:"SharePoint, OneDrive, Google Drive or Dropbox.",reduce:"Keep a regular copy of important folders outside your main tool, clear out duplicates, and make sure two people can manage sharing.",
  options:["IONOS Nextcloud Workspace: files, online office, email, chat and video in one. Kept in Germany.","Hetzner Storage Share: files only, 1 TB, no user limit. Germany.","TAB.DIGITAL Business Cloud: Nextcloud with online office, up to 100 users. Germany."],optLib:["ionos-nextcloud-workspace","hetzner-storage-share",""],
  effort:"Medium.",approach:"Do not copy everything across. Clear out duplicates and dead folders first. Move one team's shared folder, not the whole organisation.",stay:"Your files are tied into Teams channels and SharePoint workflows that people use every day, and nobody has time to own a change."},
 analytics:{title:"Website analytics",anchor:"/analytics",replaces:"Google Analytics.",reduce:"Collect only what you use. Ask: how did these figures help us last month?",
  options:["Plausible: hosted in the EU by an Estonian company. Open source. No cookies.","Umami: open source. You can host it yourself. Umami's own cloud service offers EU hosting from a US company."],optLib:["plausible-analytics","umami-cloud"],
  effort:"Low.",approach:"Run it alongside Google Analytics for a month before you remove anything.",stay:"You use Google Ad Grants. Check its conversion-tracking requirements before you change anything."},
 passwords:{title:"Passwords",anchor:"/passwords",replaces:"Passwords in spreadsheets, notebooks or browsers.",reduce:"This is mainly a safety fix. Any shared password manager with two-step sign-in and two admins is better than a spreadsheet. Do not switch between good password managers just to change supplier.",
  options:["Bitwarden Teams: open source. A US company, but you can choose EU hosting when you sign up.","Proton Pass: open-source apps from a Swiss company. Nonprofit discounts on request.","KeePassXC: free and open source, stored in a file on your own device. Best for one person, not a team."],optLib:["bitwarden","proton-pass","keepassxc"],
  effort:"Low.",approach:"Create the organisation account, switch on two-step sign-in for everyone, import passwords from browsers, then turn off password saving in the browser. Name a second admin.",stay:"You already use a password manager with two-step sign-in and a second admin."},
 meetings:{title:"Meetings",anchor:"/meetings",replaces:"Zoom, Microsoft Teams or Google Meet.",reduce:"This is one of the hardest things to move, because the people you meet choose the platform too. Keep your tool, switch on two-step sign-in, and think twice before recording sensitive meetings in the cloud.",
  options:["The video tool in your file or email bundle: Nextcloud Talk with IONOS Nextcloud Workspace, or Proton Meet with Proton Workspace.","Jitsi: open source. The free public version now needs a Google, GitHub or Facebook login to start a room. Running your own server needs someone technical."],optLib:["",  "jitsi-meet"],
  effort:"Low for internal meetings.",approach:"Move internal meetings first. Keep Zoom or Teams for large external calls and webinars.",stay:"You run webinars or large events, or your funders and partners only use Teams."},
 windows10:{title:"Laptops still on Windows 10",anchor:"/windows-10",replaces:"",reduce:"Windows 10 stopped getting free security updates on 14 October 2025. Paid extended updates cost US$61 per device for the first year, then double each year.",reduceUK:" Unsupported software also fails Cyber Essentials.",
  options:["Upgrade to Windows 11 if the laptop meets Microsoft's requirements. The PC Health Check app will tell you.","Install Linux Mint: free, open source, supported until 2029, and runs well on older laptops.","Replace the device, refurbished where possible."],
  effort:"Medium. Someone comfortable installing an operating system, for an hour or two per laptop.",approach:"Start with laptops used mainly for web-based work. Back everything up, try Linux Mint from a USB stick first, install with disk encryption on.",stay:"The person relies on Windows-only software, such as a desktop finance package or a screen reader like JAWS. Upgrade or replace those machines instead."}
};
var FAMILY=[
 ["windows10",function(t){return t.lib==="win10";}],
 ["passwords",function(t){return /password/i.test(t.job||"")||/^(lastpass|1password|bitwarden|proton-pass|keepassxc)$/.test(t.lib||"");}],
 ["analytics",function(t){return /analytics/i.test(t.job||"");}],
 // Video meetings and calls only: not a video channel or a note-taker, and never an account on a platform (1 Nov 2026).
 ["meetings",function(t){return t.kind!=="Account on a platform"&&(/video ?(meetings?|calls?|conferenc)|\b(online|team) meetings?\b|\bcalls\b/i.test(t.job||"")||/^(zoom|microsoft-teams|jitsi-meet)$/.test(t.lib||""));}],
 ["files",function(t){return /shared files|files/i.test(t.job||"")&&!/email/i.test(t.job||"");}],
 ["documents",function(t){return /email, documents|documents/i.test(t.job||"");}]
];
function familyOf(t){for(var i=0;i<FAMILY.length;i++)if(FAMILY[i][1](t))return FAMILY[i][0];return "";}
// The card for a tool's family, unless the card is built around that very tool (LibreOffice and the
// Documents card): advice to replace a tool with itself is no advice (1 Nov 2026).
function cardFam(t){var f=familyOf(t);return f&&CARDS[f].centre!==t.lib?f:"";}
var DUPS=[["files and documents",function(t){var f=familyOf(t);return f==="files"||f==="documents";}],["newsletter",function(t){return /newsletter/i.test(t.job||"");}],["meetings and chat",function(t){return familyOf(t)==="meetings"||/chat/i.test(t.job||"");}],["website analytics",function(t){return familyOf(t)==="analytics";}],["passwords",function(t){return familyOf(t)==="passwords";}],["donors and supporters (CRM)",function(t){return /donors|supporters|crm/i.test(t.job||"");}],["accounts",function(t){return /accounting|bookkeeping|^accounts?$/i.test((t.job||"").trim());}],["payroll and HR",function(t){return /payroll|\bHR\b|human resources/i.test(t.job||"");}],["forms and surveys",function(t){return /form|survey/i.test(t.job||"");}],["tasks and projects",function(t){return /task|project/i.test(t.job||"");}],["AI writing and summaries",function(t){return t.kind==="AI tool"&&/writing|summar|draft/i.test(t.job||"");}],["donations, payments and tickets",function(t){return /donat|payment|ticket/i.test(t.job||"");}]];
// Cyber Essentials is a UK scheme, so its sentence is for UK organisations only (28 Oct 2026).
function reduceText(c){return c.reduce+(c.reduceUK&&state.loc==="UK"?c.reduceUK:"");}
function cardHtml(c,tools){
  // An option that recommends one of the tools the card is for is left out.
  var mine=tools.map(function(t){return t.lib;}),opts=c.options.filter(function(o,i){return !(c.optLib&&c.optLib[i]&&mine.indexOf(c.optLib[i])>=0);});
  return '<div class="card"><h3>'+esc(c.title)+'</h3><p class="small muted">For: '+esc(tools.map(function(t){return t.name;}).join(", "))+(c.replaces?'. Usually replaces '+esc(c.replaces):"")+'</p><dl>'+
    '<dt>Rely on it less without moving</dt><dd>'+esc(reduceText(c))+'</dd>'+
    '<dt>Options if you move</dt><dd><ul>'+opts.map(function(o){return '<li>'+esc(o)+'</li>';}).join("")+'</ul></dd>'+
    '<dt>Effort</dt><dd>'+esc(c.effort)+'</dd><dt>How to approach it</dt><dd>'+esc(c.approach)+'</dd><dt>When to stay put</dt><dd>'+esc(c.stay)+'</dd></dl>'+
    '<p class="small"><a href="'+GUIDE+c.anchor+'" target="_blank" rel="noopener noreferrer" data-umami-event="guide-visit" data-umami-event-place="card">The full card in the guide<span class="vh"> (opens in a new tab)</span></a></p></div>';
}
function fmtDate(d){if(!d)return "";var x=new Date(d+"T00:00:00");if(isNaN(x))return d;return x.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});}
function daysTo(d){if(!d)return null;var x=new Date(d+"T00:00:00"),n=new Date();n.setHours(0,0,0,0);return Math.round((x-n)/86400000);}
function dueChip(d){var n=daysTo(d);if(n===null)return "";return '<span class="due'+(n<0?" late":n<=30?" soon":"")+'">'+(n<0?"Overdue: ":"By ")+esc(fmtDate(d))+'</span>';}
function comingUp(){
  var items=[];
  state.tools.forEach(function(t){
    if(t.due&&t.next)items.push({d:t.due,what:t.next,tool:t.name,kind:"step",who:ownerName(t)});
    if(t.renewalDate)items.push({d:t.renewalDate,what:"Renewal or notice date",tool:t.name,kind:"renewal",who:ownerName(t)});
  });
  return items.filter(function(i){var n=daysTo(i.d);return n!==null&&n<=90;}).sort(function(a,b){return a.d<b.d?-1:1;});
}
function supplierEmail(t){
  var un=function(v){return !v||v===DK;};
  var all=[["where","In which countries is our data stored and processed, including backups?"],["hq","Which company, in which country, is our contract with, and who is its parent company?"],["terms","Do you have a data processing agreement we can sign or review?"],["sub","Which sub-processors handle our data? Please send the current list."],["exp","Can we export all our data, and in which formats?"],["notice","What notice period and exit charges apply if we leave?"],["signin","Is two-step sign-in (multi-factor authentication) available for all users?"],["ai","Is any of our data used to train AI models, and can we opt out?"]];
  var keep=all.filter(function(q){var f=q[0];if(f==="sub"||f==="notice")return true;if(f==="hq")return !t.hq&&!t.based;return un(t[f]);});
  var narrowed=keep.length<all.length;if(keep.length<=2)keep=all,narrowed=false;
  var L=["Subject: Questions about our data and our "+t.name+" account","","Hello,","","We are reviewing the tools our organisation uses. Could you answer these questions about our "+t.name+" account?",""];
  keep.forEach(function(q,i){L.push((i+1)+". "+q[1]);});
  L.push("","Thank you,","[Name], [Organisation]");
  if(narrowed)L.push("","(This list only includes the questions you answered \"Not sure\" to, plus the two everyone should ask. Record the answers in the register.)");
  return L.join("\n");
}

// ---------- Plain-English reasons ----------
// What fromLib (example.js) pre-fills from our research. A value still equal to it was not changed by the person.
function libValue(t,f){var l=t.lib&&BYID[t.lib];if(!l||l.k==="Devices"||l.k==="App on our computers")return "";return f==="where"?(l.w&&l.w!==DK?l.w:""):f==="based"?(l.b||""):f==="exp"?(l.x&&l.x!==DK?l.x:""):f==="open"?OPENW(l.o):"";}
function fromResearch(t,f){var v=libValue(t,f);return !!v&&t[f]===v;}
function prefilledAny(t){return ["where","based","exp","open"].some(function(f){return fromResearch(t,f);});}
// Decide says which reasons rest on an answer the person may not have seen: one pre-filled from our
// research, or one left blank under "More detail" (28 Oct 2026). w.from maps a reason to its field.
var DETAIL_NAME={where:"where the information is kept",based:"where the supplier is based",exp:"downloading everything",terms:"a written agreement about people's information"};
// Our research found nothing for this field (the supplier does not say), so a blank is not "not answered".
function libUnknown(t,f){var l=t.lib&&BYID[t.lib];if(!l)return false;return f==="where"?(!l.w||l.w===DK):f==="exp"?(!l.x||l.x===DK):f==="based"?!l.b:false;}
// One short line per item on Decide; the explanation is said once, above the list (review of 28 Oct).
function detailNote(t,reasons){
  var w=why(t),pre=[],blank=[];
  reasons.forEach(function(x){var f=w.from[x];if(!f)return;var n=DETAIL_NAME[f];if(fromResearch(t,f)){if(pre.indexOf(n)<0)pre.push(n);}else if(!t[f]&&!libUnknown(t,f)&&blank.indexOf(n)<0)blank.push(n);});
  var s=[];
  if(pre.length)s.push("Filled in from the supplier's pages: "+pre.join(" and ")+".");
  if(blank.length)s.push("Not answered yet: "+blank.join(" and ")+".");
  return s.join(" ");
}
// "More detail" on step 2, per tool: open when the person opened it, or came from Decide to check it.
var MORE_OPEN={};
function kindQ(t){
  // 3.5 r3 (F11): "A program on my computers" for a sole trader; the stored kind is the same.
  var qq=q("kind",t,"What kind of tool is it?","App on our computers: software with no online account, such as GIMP or KeePassXC. Account on a platform: a page or account on a site such as Facebook, LinkedIn, X or Bluesky.",SOLE()?OPT.kind.map(function(k){return k==="App on our computers"?"App on my computers":k;}):null);
  if(!t.lib||!t.kind)return qq;
  return '<details class="kindfold" id="kindFold-'+esc(t.key)+'"'+(KIND_OPEN[t.key]?" open":"")+'><summary>What kind of tool it is: <b>'+esc(t.kind)+'</b> <span class="muted">(change)</span></summary>'+qq+'</details>';
}
var KIND_OPEN={};
function why(t){
  var w={safety:[],control:[],exit:[],mission:[],from:{}};
  if(!answered(t))return w;
  if(safety(t)==="Red")w.safety.push(dev(t)?(devUnsure(t)?"You are not sure the devices are locked if lost, and still get security updates.":"Some devices are not locked if lost, or no longer get security updates."):(t.data==="Sensitive"?"It holds sensitive details":"It holds people's details")+(t.signin===DK?", and you are not sure it needs more than a password to get in.":", and a password alone gets in."));
  // Register v2.3: a tool holding personal data that offers no two-step sign-in is Amber (Paul, 30 Nov 2026).
  if(safety(t)==="Amber")w.safety.push(t.signin==="Not offered"?(t.data==="Sensitive"?"It holds sensitive details":"It holds people's details")+", and it has no two-step sign-in. Use a password you use nowhere else, keep less about people in it, and ask the supplier whether two-step sign-in is coming.":"A password alone gets in, but it holds nothing about people.");
  if(!own(t))w.control.push("Nobody is responsible for it.");
  if(t.account==="Personal"&&!app(t))w.control.push(dev(t)?(SOLE()?"They are your own personal devices.":"They are staff's own devices."):SOLE()?"It is in your personal account.":"It is in one person's name.");
  if(oneAdmin(t))w.control.push(app(t)?"Only one person can open the files.":"Only one person has full access.");
  if(t.admins===DK)w.control.push("You are not sure who has full access.");
  if(t.where===DK&&!app(t)&&!platform(t))w.control.push("You are not sure where the information is kept.");
  if(control(t)==="Amber"){
    if(platform(t)&&(t.where===DK||!t.where)){w.control.push("The platform does not say where it keeps information.");w.from["The platform does not say where it keeps information."]="where";}
    if(personal(t)&&t.terms!=="Yes"&&!dev(t)&&!app(t)&&!platform(t)){w.control.push("No written agreement about people's information is recorded.");w.from["No written agreement about people's information is recorded."]="terms";}
    var sx=t.where===ELSE?"Sensitive information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it.":"The supplier is based outside the UK, EU or EEA. Write down where your information is kept and who agreed to it.",px="Personal information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it.";
    if(t.data==="Sensitive"&&(t.where===ELSE||t.based===ELSE)){w.control.push(sx);w.from[sx]=t.where===ELSE?"where":"based";}
    else if(t.data==="Personal"&&t.where===ELSE){w.control.push(px);w.from[px]="where";}
    // Register v2.3: account recovery.
    // 3.5 r3 (F16): for a sole trader "Only me" is not a fix, but it is the reason Not just me is Check.
    if(SOLE()&&t.admins==="One person")w.control.push(dev(t)?"Nobody else could get into them if you were ill.":app(t)?"Only you can open the files. Keep a copy where someone you trust can reach it.":"Only you can get in. Keep backup sign-in codes where someone you trust can find them, and tell them where.");
    if((t.recovery==="No"||t.recovery===DK)&&!dev(t)&&!app(t)&&t.signin==="Yes")w.control.push(t.recovery==="No"?(SOLE()?"If you lost your phone or sign-in code, nobody else could get in. Keep backup sign-in codes somewhere someone you trust can reach.":"If the person with the sign-in code left or lost their phone, nobody else could get in. Keep backup sign-in codes where a second person can reach them."):(SOLE()?"You are not sure whether someone else could get in if you lose your sign-in code. Check, and keep backup sign-in codes somewhere someone you trust can reach.":"You are not sure whether someone else could get in if the sign-in code is lost. Ask the owner to check, and keep backup sign-in codes where a second person can reach them."));
  }
  var e=exitL(t);
  if(e&&e!=="Green"){
    if(!dev(t)&&!app(t)&&t.exp!=="Yes"){var ex=t.exp==="Partial"?"You can only download some of the information.":"You may not be able to get your information out.";w.exit.push(ex);w.from[ex]="exp";}
    if(t.copy!=="Yes")w.exit.push(t.depend==="Critical"?"You have no spare copy you have tried, and you rely on this tool.":"You have no spare copy you have tried.");
  }
  var m=mission(t);
  if(m==="Red"){
    if(t.fits==="No")w.mission.push("It does not fit your "+(state.org==="nonprofit"?"mission":"values")+".");
    if(t.rights==="Serious concern")w.mission.push("A serious human rights concern.");
    if(t.env==="Serious concern")w.mission.push("A serious environmental concern.");
    if(t.ai==="Yes"&&personal(t))w.mission.push("The supplier uses information about people that you keep in it to train its AI.");
  }
  // 3.5 (flow review, 1 Dec 2026): every amber or red check gives a reason, even when no specific rule above names one.
  var sf=safety(t),cf=control(t),ef=exitL(t),mf=mission(t);
  if((sf==="Amber"||sf==="Red")&&!w.safety.length)w.safety.push("Check how people sign in, and whether it needs a second step.");
  if((cf==="Amber"||cf==="Red")&&!w.control.length)w.control.push(platform(t)?"Check who can manage the account, and that it is in the organisation's name.":"Some of who is in charge is not answered or not in place: see More questions (who has full access, where the information is kept, a written agreement).");
  if((ef==="Amber"||ef==="Red")&&!w.exit.length)w.exit.push(t.exp?"You can only download some of the information, or you have no copy of your own.":"You have not said whether you can download everything: see More questions.");
  if(mf==="Amber"){
    if(t.fits==="Needs discussion")w.mission.push(SOLE()?"You said you need to think about whether you would be comfortable if your "+knowers()+" knew you used it.":"You said you need to talk about whether you would be comfortable if your "+knowers()+" knew you used it.");
    if(!t.fits)w.mission.push("You have not said whether you would be comfortable if your "+knowers()+" knew you used it.");
    if(t.rights==="Some concerns")w.mission.push("You noted some concern about its human rights record.");
    if(t.env==="Some concerns")w.mission.push("You noted some concern about its effect on the environment.");
    if(t.ai==="Yes"&&!personal(t))w.mission.push("The supplier trains its AI on what you keep in it.");
    // Decision 3 (Paul, 1 Dec 2026): the rule is unchanged; name the questions that would let it be OK.
    var vm=valuesMissing(t);if(vm.length)w.mission.push("To check it fully, answer the values questions under More questions: "+(vm.length===1?vm[0]:vm.slice(0,-1).join(", ")+" and "+vm[vm.length-1])+".");
    if(!w.mission.length)w.mission.push("Some of the values questions raise a concern, or need talking about.");
  }
  return w;
}
var CCY_FOR={UK:"GBP",EU:"EUR",CA:"CAD",US:"USD"};
var CCY={GBP:"£",EUR:"€",USD:"US$",CAD:"CA$",DKK:"DKK ",SEK:"SEK ",NOK:"NOK ",CHF:"CHF "};
// Not-for-profits only (Paul, 30 Sep): "small or medium business" is no longer offered. Its wording
// (BOARD "team") stays in the code, dormant, so a saved list that uses it still opens.
var ORGS=[["nonprofit","A charity or non-profit"],["cci","A cultural or creative organisation"],["sole","A sole trader or freelancer"]];
var ORGS_ALL=ORGS.concat([["business","A small or medium business"]]);
var LOCS=[["UK","UK"],["EU","Europe"],["CA","Canada"],["US","USA"],["OTHER","Other"]];
function NP(){return state.org==="nonprofit"||state.org==="cci";}
// 3.5 (flow review): one vocabulary. The fifth check is "Fits our values" on screen; in sentences it is "the values concern".
function ML(){return "values";}
function BOARD(){if(SOLE())return "";if(state.org==="business")return "team";return state.org==="nonprofit"&&state.loc==="UK"?"trustees":"board";}
function DATAHINT(){
  var o=state.org;
  if(o==="business")return "None: nothing about people. Internal: documents about the business, no personal details. Personal: customers, staff, suppliers. Sensitive: payroll, ID documents, health information, anything about children. Public posts only count as Internal.";
  // Sole traders who work with charities (28 Oct 2026): their clients, not "customers, staff".
  if(o==="sole")return "None: nothing about people. Internal: your own work documents, no personal details. Personal: clients, contacts, the people you work with. Sensitive: ID documents, health information, anything about children or the people a client supports. Public posts only count as Internal.";
  if(o==="cci")return "None: nothing about people. Internal: documents about the organisation, no personal details. Personal: audiences, artists, freelancers, staff. Sensitive: payroll, ID documents, health information, anything about children or young people. Public posts only count as Internal.";
  return "None: nothing about people. Internal: documents about the organisation, no personal details. Personal: supporters, staff, volunteers. Sensitive: safeguarding records, files about the people you support, health, children. Public posts only count as Internal.";
}
function PUBHINT(){
  if(SOLE())return "Would you be comfortable explaining this relationship to your clients?";
  if(state.org==="nonprofit")return "Would your "+(state.loc==="UK"?"trustees or CEO":"board")+" be comfortable explaining this relationship publicly?";
  return "Would your "+(BOARD()==="team"?"team":"board")+" be comfortable explaining this relationship to your customers and staff?";
}
function OUTSIDE_NOTE(){return (state.loc==="CA"||state.loc==="US"||state.loc==="OTHER")?'<p class="note">This check uses UK and EU data protection as its reference. Read "UK, EU or EEA" as "where our own data protection law applies".</p>':"";}
// 3.5 r3 (F20): the example's costs are in pounds, wherever the person is: they are not converted, so never relabelled.
function SYM(){return state.mode==="example"?"£":CCY[state.ccy]||"£";}
function money(n){return SYM()+Number(n||0).toLocaleString("en-GB");}
function TR(){return BOARD()||"records";}
// The register says "Keep"; the tool says "Working well" (Paul, 30 Nov 2026, register v2.3 plan choice C).
// A sole trader reads "Fix now" and "A decision for you", so "Your decision" is only the column of four decision words (Paul, 30 Nov 2026).
var CHECKS=[["safety","Safe to use","A stolen password or laptop is not enough to get in."],["control","Someone in charge","A named person is responsible, the account is the organisation's, a second person can get in, and you know where the information is kept."],["exit","Free to leave","You have your own copy you have tried, and can download everything."],["value","Worth the cost","Used, and worth the money and staff time."],["mission","Fits our values","You would be comfortable if your supporters knew you used it."]];
// W48-19 review (wording): the values question asks about the people who would know, in the organisation's own words
// (stack-check-audience: supporters for a charity, audiences for a cultural organisation, clients for a sole trader).
function knowers(){return SOLE()?"clients":state.org==="cci"?"audiences":state.org==="business"?"customers":"supporters";}
// Decision 4 (Paul, 1 Dec 2026): a sole trader reads "Not just me" and "Fits my values" on screen and in the summary; the
// register and its CSV keep the register's words.
function checkName(k){return k==="control"&&SOLE()?"Not just me":k==="mission"&&SOLE()?"Fits my values":CHECKS.find(function(c){return c[0]===k;})[1];}
function checkLine(c){if(c[0]==="mission")return "You would be comfortable if your "+knowers()+" knew you used it.";if(!SOLE())return c[2];return {control:"Someone you trust could get in if you could not, and you know where the information is kept.",value:"Used, and worth the money and your time."}[c[0]]||c[2];}
function checkVal(t,k){return k==="safety"?safety(t):k==="control"?control(t):k==="exit"?exitL(t):k==="value"?t.value:mission(t);}
function pill(v){var c=v==="Green"?"ok":v==="Amber"?"warn":v==="Red"?"bad":"none",w=v==="Green"?"OK":v==="Amber"?"Check":v==="Red"?"Problem":"Not checked";return '<span class="pill '+c+'"><i aria-hidden="true"></i>'+w+'</span>';}
// Report concept B (Paul, 1 Dec 2026): each tool's five checks at a glance, and what to do, with the reasons one click away.
// The plan: every action as one line, with its kind (0 fix, 1 decision, 2 this year), who does it, the priority
// themes it touches and a stable id for its tick (3.5, Paul 1 Dec 2026: one list for the plan, the tiles and the
// copied summary; ticks follow the tool and the kind of action, not the wording).
function planLines(done){
  function by(a){return done.filter(function(t){return action(t)===a;});}
  var sole=SOLE(),fix=by(FIX),solo=soloTools().filter(scored),grouped=solo.length>=(sole?1:2);
  function adminOnly(t){return action(t)===FIX&&safety(t)!=="Red"&&own(t)&&!(t.account==="Personal"&&personal(t))&&oneAdmin(t)&&!app(t);}
  var signs=signinTools().filter(scored),sGrouped=signs.length>=2;
  function signOnly(t){return sGrouped&&signs.indexOf(t)>=0&&own(t)&&!(t.account==="Personal"&&personal(t))&&!(oneAdmin(t)&&!(grouped&&adminOnly(t)));}
  // Fix round (audience item 8): two or more tools to fix with nobody responsible share one line, "Name someone
  // responsible for ...", as one-admin tools do. Presentation only: each tool's parts, here and on that line, are nextStep's.
  var owners=fix.filter(function(t){return !own(t);}),oGrouped=owners.length>=2;
  function ownerOnly(t){return oGrouped&&owners.indexOf(t)>=0&&!nextParts(t,grouped,sGrouped,true).length&&!(t.next&&String(t.next).trim());}
  var pri=[];ORDER.forEach(function(o){by(o[0]).forEach(function(t){if(grouped&&adminOnly(t))return;if(signOnly(t))return;if(ownerOnly(t))return;pri.push({t:t,c:o[1]});});});
  var lines=[];function names(l){return l.map(function(t){return t.name;}).join(", ");}
  function keys(l){return l.map(function(t){return t.key;});}
  // 3.5 r3: each line has an id for its tick (F1), the 3.4 wording it had (old, for ticks saved by 3.3 and 3.4: F6), and its
  // words in the copied summary (sum: F7). A line about several tools stores one tick per tool (members), so a tool that
  // joins the line unticks it.
  function addLine(o){o.i=lines.length;o.t=o.t||null;lines.push(o);}
  // The decision's reasons, in the summary's own voice: "our" for an organisation (my() makes a sole trader's "my").
  function ours(x){return sole?x:x.replace(/\byour\b/g,"our").replace(/\byou\b/g,"we");}
  if(sGrouped){var st=(signs.some(function(t){return t.signin===DK;})?"Check two-step sign-in (MFA) is on, and turn it on where it is not,":"Turn on two-step sign-in (MFA)")+(sole?"":" for everyone")+" in "+names(signs)+", so a password alone is not enough.";
    addLine({k:0,themes:["safe","people"],text:st,sum:st,old:st,who:sole?"":"Whoever is responsible for each tool",id:"signin",members:keys(signs)});}
  if(grouped)addLine({k:sole?2:0,themes:["independence","safe"],text:sole?"Write down the backup sign-in codes for "+names(solo)+", and tell someone you trust where they are.":"Give a second person full access to "+names(solo)+".",
    old:sole?"Write down the recovery codes for "+names(solo)+", and tell someone you trust where they are.":"Give a second person full access to "+names(solo)+".",who:sole?"":"Whoever is responsible for each tool",id:"admins",members:keys(solo)});
  // The tick a tool's step had before this line (on its "Name someone responsible." part, on the whole step, or on its 3.4
  // words) carries to that tool's tick on this line.
  function oldId(t){return "t0|"+t.key+"|"+fixCode(t,grouped,sGrouped);}
  if(oGrouped){var ot="Name someone responsible for "+names(owners)+".",mo={};
    owners.forEach(function(t){mo[t.key]=[djb("t0|"+t.key+"|o"),djb(oldId(t)),djb("0|"+t.name+": "+nextStep(t,grouped,sGrouped))];});
    addLine({k:0,themes:["independence"],text:ot,sum:ot,old:ot,who:runsWho(),id:"owners",members:keys(owners),memberOld:mo});}
  pri.forEach(function(p){var k=p.c==="now"?0:p.c==="dec"?1:2,t=p.t,rs=[].concat(why(t).mission).join(" "),code=p.c==="dec"?"m"+missionCode(t):fixCode(t,grouped,sGrouped,oGrouped),
      txt=p.c==="dec"?rs+" "+(sole?"Decide whether you accept it.":"Take it to your "+TR()+"."):nextStep(t,grouped,sGrouped,oGrouped),sum=txt,
      oldTxt=p.c==="dec"?txt:nextStep(t,grouped,sGrouped);
    if(p.c==="dec")sum=ours(rs)+" "+(sole?"I need to decide whether I accept it.":"Please decide whether we accept it.");
    if(!txt&&t.next&&String(t.next).trim()){txt=sum=String(t.next).trim();code="n";}
    if(!txt)return;var who=p.c==="dec"?cardMeta("dec",t).who:own(t)?ownerName(t):(sole?"":"Nobody yet"),id="t"+k+"|"+t.key+"|"+code,
      wid=p.c==="dec"||code==="n"?id:"t"+k+"|"+t.key+"|"+fixCode(t,grouped,sGrouped);
    if(code==="n")oldTxt=txt;
    // W48-19 review (phase 2, item 3): one action per tick box. A step with several parts (sign-in, a named person, a
    // second admin) is one line per part, each with its own tick. A tick saved on the whole step (whole) or on its
    // 3.4 wording (old) ticks every part.
    var parts=code!=="n"&&p.c!=="dec"?nextParts(t,grouped,sGrouped,oGrouped):[];
    if(parts.length>1){parts.forEach(function(x){addLine({k:k,themes:toolThemes(t),text:t.name+": "+x.s,sum:t.name+": "+x.s,old:t.name+": "+oldTxt,whole:wid,part:1,who:who,id:"t"+k+"|"+t.key+"|"+x.c,t:t});});return;}
    addLine({k:k,themes:toolThemes(t),text:t.name+": "+txt,sum:t.name+": "+sum,old:t.name+": "+oldTxt,whole:wid!==id?wid:undefined,who:who,id:id,t:t});});
  fix.filter(pendingMission).forEach(function(t){var rs=[].concat(why(t).mission).join(" ");
    addLine({k:1,themes:["purpose","people"],text:t.name+", after the fix above: "+rs+" "+(sole?"Decide whether you accept that.":"Ask your "+TR()+" to decide whether to accept that."),
      // Fix round (audience item 9): in the summary the fix is in section 2, not "above".
      sum:t.name+", once its fix in section 2 is done: "+ours(rs)+" "+(sole?"I need to decide whether I accept that.":"Please decide whether we accept that."),
      old:t.name+", after the fix above: "+rs+" "+(sole?"Decide whether you accept that.":"Your "+TR()+" decide whether to accept that."),who:cardMeta("dec",t).who,id:"later|"+t.key+"|"+missionCode(t),t:t});});
  orgCards(done).forEach(function(c){var tx=c.title+(c.first?": "+c.first:c.list?": "+names(c.list):"")+".";
    addLine({k:c.kind==="now"?0:2,themes:c.themes,text:tx,sum:tx,old:(c.oldTitle||c.title)+(c.list?": "+names(c.list):"")+".",who:c.meta.who,id:"org|"+c.id+(c.code?"|"+c.code:""),members:c.list?keys(c.list):null});});
  lines.forEach(function(l){l.w=weightOf(l.themes);});
  lines.sort(function(a,b){return a.k-b.k||b.w-a.w||a.i-b.i;});
  return lines;
}
// 3.5 r3 (F1): a short code for the fix a tool's line asks for, from the same rules as nextStep, so a tick stays with
// that fix: when the answers change and the fix changes, the new line starts unticked.
function fixCode(t,skipAdmin,skipSignin,skipOwner){
  var a=action(t),c="";
  if(a===FIX){
    if(safety(t)==="Red"&&!(skipSignin&&!dev(t)))c+=dev(t)?(devUnsure(t)?"q":"d"+(t.enc==="No"||t.enc==="Some of them"?"e":"")+(t.upd==="No"?"u":"")):"s";
    if(!own(t)&&!skipOwner)c+="o";
    if(oneAdmin(t)&&!(skipAdmin&&!app(t)))c+="a";
    if(t.account==="Personal"&&personal(t)&&!app(t))c+="p";
    return c;
  }
  if(a===DECIDE)return "m"+missionCode(t);
  if(a===YEAR){if(!((personal(t)&&(control(t)==="Red"||exitL(t)==="Red"))||(t.depend==="Critical"&&exitL(t)==="Red")))return "r";
    return (exitL(t)==="Red"?"e":"")+(control(t)==="Red"?(t.where===DK?"w":"c"):"");}
  return "";
}
function missionCode(t){return (t.fits==="No"?"f":"")+(t.rights==="Serious concern"?"h":"")+(t.env==="Serious concern"?"v":"")+(t.ai==="Yes"&&personal(t)?"i":"");}
// A line in the copied summary: its summary words, who (not "Nobody yet": the line already says to name someone; a sole
// trader's "You" is left out), and "Done." for a ticked one. my() in board() makes a sole trader's lines "I".
// Fix round (audience item 9): a grouped line's who is "Whoever is responsible for each tool" (was "Each tool's person responsible"), read on its own.
function runsWho(){var w=runsIt();return w.charAt(0).toUpperCase()+w.slice(1);}
function sumLine(l){var who=l.who==="Nobody yet"||(SOLE()&&l.who==="You")?"":l.who;return oneLine(l.sum||l.text)+(who?" ("+oneLine(who)+")":"")+(lineDone(l)?" Done.":"");}
function djb(x){var h=5381;for(var i=0;i<x.length;i++)h=((h*33)^x.charCodeAt(i))>>>0;return "a"+h.toString(36);}
// A ticked action is remembered by a short key made from its id (the tool, the kind and the fix), kept in this browser
// and in the saved file. A line about several tools keeps one key per tool, and is done only when every tool on it is.
function lineKey(l){return djb(l.id);}
function doneKeys(l){return l.members&&l.members.length?l.members.map(function(k){return djb(l.id+"|"+k);}):[lineKey(l)];}
function lineDone(l){var d=state.done;return !!d&&doneKeys(l).every(function(k){return d[k]===true;});}
function setDone(l,on){state.done=Object.assign({},state.done||{});doneKeys(l).forEach(function(k){if(on)state.done[k]=true;else delete state.done[k];});}
// 3.5 r3 (F6): ticks saved by 3.3 and 3.4 were keyed on the kind and the words. Each is carried to its line's new key
// once, when the plan is next shown; the old key is then dropped with the other keys no line uses.
// W48-19 review (phase 2, item 3): a step split into parts carries a tick saved on the whole step (3.5 to 3.6) to each part.
function migrateDone(lines){if(!state.done||state.mode==="example")return;lines.forEach(function(l){
  // Fix round (item 8): a grouped line carries each tool's earlier tick to that tool's own tick on it.
  if(l.memberOld)l.members.forEach(function(k){var nk=djb(l.id+"|"+k);if(state.done[nk]!==true&&(l.memberOld[k]||[]).some(function(o){return state.done[o]===true;})){state.done=Object.assign({},state.done);state.done[nk]=true;}});
  if(lineDone(l))return;if((l.old!=null&&state.done[djb(l.k+"|"+l.old)]===true)||(l.whole&&state.done[djb(l.whole)]===true))setDone(l,true);});}
// F4: "Start with this": the first action not yet done, and who does it (a sole trader does everything, so no who).
function firstStepHtml(l){if(!l)return "";var tx=l.text,who=SOLE()?"":l.who==="Nobody yet"?"":l.who;return '<b>Start with this:</b> '+esc(tx)+(/[.!?]$/.test(tx)?"":".")+(who?' <span class="muted">Who: '+esc(who)+'.</span>':"");}
function planProgress(lines){var n=lines.filter(lineDone).length;return n+" of "+plural(lines.length,"action")+" done."+(n&&n===lines.length?" Everything on the plan is done.":"");}
// 3.5 r3 (F8): one way to count things in words: "1 tool", "2 tools".
var NONE_YET="Answer the questions for at least one tool to see what to do.";
// 9 Dec, Paul's test of 3.8.0 (W48-19): the plan with no action at all, in one line, in the organisation's own words.
function planEmptyText(){return "Nothing to fix now, nothing for "+(SOLE()?"you":"your "+TR())+" to decide, and nothing planned for this year.";}
function plural(n,one,many){return n+" "+(n===1?one:(many||one+"s"));}
function scored(t){return essentialsDone(t);}
// 3.5 r3 (decision 1, Paul 1 Dec 2026): the colour key comes first, before the cards it explains, then what the checks mean,
// the filters and the table (one card per tool on a phone).
// W48-19 review (bug 6): the key follows the rule (scoring.js, register column G): Fits our values is Not checked only
// while none of its four questions is answered, and Check until all four are.
function healthKey(){var m=checkName("mission");return '<div class="legend small hkey"><span>'+pill("Green")+' no problem found</span><span>'+pill("Amber")+' something is unclear or could be better. '+esc(m)+' also shows Check until all four of its questions are answered</span><span>'+pill("Red")+' something is wrong</span><span>'+pill("")+' not answered yet. For '+esc(m)+': none of its four questions is answered</span></div>';}
// Every reason a tool gets a Check or Problem, and the value answer's own (used by the health table and Worth a look).
// Fix round (audience item 16): Worth a look leaves out what the plan already asks for: a sole trader's tools in the
// backup sign-in codes line do not say again to keep backup codes. A tool with nothing else to say is not listed there.
function worthReasons(t){var r=allReasons(t);
  if(SOLE()&&t.admins==="One person"&&!app(t)&&soloTools().filter(scored).indexOf(t)>=0){var w=why(t);
    var codes=w.control.filter(function(x){return /backup sign-in codes|could get into them if you were ill/.test(x);});r=r.filter(function(x){return codes.indexOf(x)<0;});}
  return r;}
function worthLook(t){return action(t)==="Keep"&&([safety(t),control(t),exitL(t),mission(t)].indexOf("Amber")>=0||t.value==="Amber")&&worthReasons(t).length>0;}
function allReasons(t){var w=why(t),r=[].concat(w.safety,w.control,w.exit,w.mission);if(t.value==="Amber")r.push("You said it is only partly worth the cost.");if(t.value==="Red")r.push("You said it is hardly used, or you cannot afford it.");return r;}
// W48-19 (review of 8 Dec 2026, bug 1): the register gives each tool one suggested action, the most urgent, so a
// Problem on Free to leave or Someone in charge can sit behind a fix and have no action of its own. The rule is
// unchanged (scoring.js); this says why, worked out from the same rules: the tool as it would be once its fix or
// decision is done. Safety always gets a fix, Fits our values a decision, and Worth the cost the costs card.
// Fix round (audience item 6): in plain words. Each note is the Problem's own reasons (no "Free to leave shows
// Problem:"), with "you have no spare copy you have tried" said as what it means for this tool, and what happens to it.
// gapItems gives each note with the check it is about (c) and whether it becomes an action once the fix is done (next).
function gapItems(t){
  if(!scored(t))return [];
  var a=action(t),out=[];
  function plain(x){var cr=x.indexOf("and you rely on this tool")>=0;
    if(x.indexOf("You have no spare copy you have tried")!==0)return x;
    return "You have no copy "+(dev(t)?"of what is on "+t.name:app(t)?"of "+t.name+"'s files":"of "+t.name+"'s information")+" that you have tried opening"+(cr?", and you rely on it.":".");}
  function reasons(l){return l.map(plain).join(" ");}
  // A Problem on Fits our values that someone has agreed to: the decision is taken, so there is nothing to do.
  if(mission(t)==="Red"&&t.approved&&String(t.approved).trim())out.push({c:"mission",s:reasons(why(t).mission)+" It is not on the plan, because you recorded who agreed to keep using it: "+oneLine(t.approved).trim()+"."});
  // A This year action covers what is left: its step names a red Free to leave or Someone in charge, or asks whether you still need the tool.
  if(a===YEAR)return out;
  var c=Object.assign({},t),what=a===FIX?"the fix":a===DECIDE?"the decision":"";
  if(a===FIX){c.owner=own(t)?t.owner:"Someone";if(oneAdmin(t))c.admins="Two or more";if(t.account==="Personal"&&personal(t)&&!app(t))c.account="Organisation";
    if(safety(t)==="Red"){if(dev(t)){c.enc="Yes";c.upd="Yes";}c.signin="Yes";}}
  if(mission(c)==="Red"&&!(c.approved&&String(c.approved).trim()))c.approved="Decided";
  var after=action(c),w=why(c);
  if(after===FIX||after===DECIDE)return out;
  var reds=[["control",control(c),w.control],["exit",exitL(c),w.exit]].filter(function(x){return x[1]==="Red";});
  // The steps that come next, each its own sentence, numbered when there are two (they were run together before).
  if(after===YEAR&&reds.length){var ps=nextParts(c).map(function(p){return p.s;});
    out.push({c:reds.map(function(x){return x[0];}).join(" "),next:true,s:reds.map(function(x){return reasons(x[2]);}).join(" ")+" After "+what+", "+(ps.length>1?"there are "+ps.length+" "+YEAR+" actions: "+ps.map(function(p,i){return (i+1)+". "+p;}).join(" "):"this becomes a "+YEAR+" action: "+ps[0])});}
  else reds.forEach(function(x){
    var head=reasons(x[2]);
    // Still "Keep" once any fix is done: the register asks for an action here only when people's details are in it
    // (and, for Free to leave, when you could not work without it).
    var held=personal(t)?"":"it holds nothing about people";
    if(x[0]==="exit")out.push({c:"exit",s:head+" It is not on the plan, because "+held+(held?" and ":"")+"it is not a tool you could not work without. If it were either, keeping your own copy would be a "+YEAR+" action."});
    else out.push({c:"control",s:head+" It is not on the plan, because "+(held||"of how it is set up")+". If it held people's details, "+(c.account==="Personal"&&!app(c)?(SOLE()?"moving it to a work account in your trading name":"moving it to an account in the organisation's name")+" would be a fix to do now.":"finding out where it is kept would be a "+YEAR+" action.")});
  });
  return out;
}
function gapNotes(t){return gapItems(t).map(function(x){return x.s;});}
// The fold's heading and first line, by what is in it: Problems that come next, ones that are not on the plan, or both.
function gapWords(done){var it=[];done.forEach(function(t){it=it.concat(gapItems(t));});
  var nx=it.filter(function(x){return x.next;}).length,lead="Each tool shows one fix at a time, the most urgent first.";
  return nx===it.length?{h:"What comes after the first fix",p:lead+" These come next."}:
    !nx?{h:"Not on the plan yet, and why",p:lead+" These are not on the plan: each says why."}:
    {h:"What waits, and why",p:lead+" Some of these come next; the others say why they are not on the plan."};}
// W48-19 review (phase 2, item 1): the verdict, numbers first: how many tools need fixing now, a decision or a look this
// year (each tool's one suggested action, scoring.js), then the most urgent tool on the plan and its reasons (why()).
function verdictText(done,lines){
  var n=[FIX,DECIDE,YEAR].map(function(a){return done.filter(function(t){return action(t)===a;}).length;});
  if(!n[0]&&!n[1]&&!n[2]&&!lines.length)return "";
  // Tools, not actions (the plan counts actions): a decision waiting on a fix counts as a decision too.
  // 9 Dec design review (W48-19): under "N need attention" the counts must add up, so a tool to fix that also waits on
  // a decision is said once, as "N of them also".
  var also=done.filter(function(t){return action(t)===FIX&&pendingMission(t);}).length;
  var who=SOLE()?"your decision":"a decision from your "+TR(),first=n[0]?0:n[1]?1:2,parts=[];
  function c(i){return n[i]+" "+(i===first?(n[i]===1?"tool ":"tools "):"");}
  if(n[0])parts.push(c(0)+(n[0]===1?"needs":"need")+" fixing now"+(also?" ("+(n[0]===1?"it also needs ":also+" of them also "+(also===1?"needs ":"need "))+who+")":""));
  if(n[1])parts.push(c(1)+(n[1]===1?"needs ":"need ")+who);
  if(n[2])parts.push(c(2)+(n[2]===1?"is":"are")+" for this year");
  function and(p){return p.length>1?p.slice(0,-1).join(", ")+" and "+p[p.length-1]:p[0];}
  var s;
  if(n[0])s=and(parts)+".";
  else{
    // Fix round (audience item 16): with no tool to fix now, the verdict counts the plan's actions, as the plan below
    // does, so it never says "nothing" above a list of things to do.
    var k=[0,1,2].map(function(i){return lines.filter(function(l){return l.k===i;}).length;}),pp=[];
    if(k[0])pp.push(plural(k[0],"thing")+" to do now");
    if(k[1])pp.push(plural(k[1],"decision")+" for "+(SOLE()?"you":"your "+TR()));
    if(k[2])pp.push(plural(k[2],"thing")+" to do this year");
    s=(k[0]?"":done.length<state.tools.length?"Nothing checked so far needs fixing now. ":"Nothing needs fixing now. ")+(pp.length?(function(x){return x.charAt(0).toUpperCase()+x.slice(1);})(and(pp))+".":"");
  }
  // The most urgent: the first tool with a line of its own on the plan, or the first tool to fix in a grouped line.
  var l=lines.filter(function(x){return x.t;})[0],u=n[0]&&!(l&&action(l.t)===FIX)?done.filter(function(t){return action(t)===FIX;})[0]:l&&l.t;
  if(!u)return s;
  var w=why(u),a=action(u),r=a===FIX?[].concat(safety(u)==="Red"?w.safety:[],w.control.filter(function(x){return /^(Nobody is responsible|It is in |They are |Only one person|Only you|Only one)/.test(x);})):a===DECIDE?w.mission:[].concat(exitL(u)==="Red"?w.exit:[],control(u)==="Red"?w.control:[]);
  return s+" Most urgent: "+u.name+"."+(r.length?" "+r.slice(0,2).join(" "):"");
}
// W48-19 review (phase 2, item 2): the picture, above the plan: each tool's five checks in a strip (open, not folded),
// most urgent first, and a small map that opens the full map further down. Shapes and words, never colour alone.
function pictureHtml(done){
  if(!done.length)return "";
  var ord=[FIX,DECIDE,YEAR,"Keep"],rows=done.slice().sort(function(a,b){return ord.indexOf(action(a))-ord.indexOf(action(b));});
  var places={};done.forEach(function(t){places[placeOf(t)+"|"+siteOf(t)]=1;});var np=Object.keys(places).length;
  return '<div class="picture"><div class="pstrip"><h3 id="stripH">Each tool\'s five checks</h3><p class="small muted" id="stripKey">Shapes as well as colours: circle OK, triangle Check, square Problem, dashed not checked yet.</p>'+
    // W48-19 review (phase 6): a check that depends on an answer we filled in, not yet confirmed, is ringed and says so.
    // Paul, 8 Dec 2026 (fix round): one line for the page, not a link on each row; its button goes to the first tool
    // with such a check (that tool's page then names its questions). The line is there only when one is.
    (function(){var u=rows.filter(function(t){var pc=preChecks(t);return CHECKS.some(function(c){var v=checkVal(t,c[0]);return v&&v!=="Not checked"&&pc[c[0]];});});
      return u.length?'<p class="small muted" id="uncLine">A dotted ring: '+(u.length===1?"a check depends":"some checks depend")+' on answers we filled in. <button type="button" class="linkbtn small" data-confirm="'+esc(u[0].key)+'">Go to them in step 2</button></p>':"";})()+
    // 9 Dec design review (W48-19, items 10 and 15): the checks' names are the column heads (they were numbers 1 to 5,
    // with a key to read them by). Hidden from screen readers: each mark already says its check's name.
    // 9 Dec, Paul's test of 3.8.0 (W48-19): with four tools or fewer, each tool is its own block: its name, then its five
    // checks as the same short list as on its questions (shape, name, word), with Why where it has reasons. The grid of
    // turned column heads looked like a table, not results; it stays for five tools or more.
    (rows.length<=FEW?'<div class="tblocks">'+rows.map(toolBlock).join("")+'</div>':
    '<ul class="lstrip" aria-labelledby="stripH"><li class="shead" aria-hidden="true"><span class="lname">Checks</span><span class="marks snum">'+CHECKS.map(function(c){return '<span>'+esc(checkName(c[0]))+'</span>';}).join("")+'</span></li>'+rows.map(function(t){var pc=preChecks(t);
      return '<li><span class="lname">'+esc(t.name)+'</span>'+checkMarks(t,pc)+'</li>';}).join("")+'</ul>')+'</div>'+
    '<div class="pmap"><button type="button" class="mthumb" id="mapThumb"><span aria-hidden="true">'+overviewMap(done,true)+'</span><span>Where your information is kept: '+plural(np,"place")+'. <b>Open the map</b></span></button></div></div>';
}
// 9 Dec, Paul's test of 3.8.0 (W48-19): up to this many tools, each tool's checks are a block of its own (pictureHtml).
// The table of checks below (healthTable) is unchanged.
var FEW=4;
function whenClass(a){return a===FIX?"now":a===DECIDE?"dec":a===YEAR?"year":"ok";}
function checkWord(v){return v==="Green"?"OK":v==="Amber"?"Check":v==="Red"?"Problem":"Not checked";}
// A tool's reasons and its next step, as the table's Why shows them.
function toolWhy(t){return {r:allReasons(t).concat(gapNotes(t)),ns:nextStep(t)};}
function toolBlock(t){var pc=preChecks(t),w=toolWhy(t),id="tw-"+esc(t.key);
  return '<div class="tblock stack"><h4 class="h4 tname">'+esc(t.name)+'</h4><p class="small tact"><span class="when '+whenClass(action(t))+'">'+esc(ACT(action(t)))+'</span></p>'+checksHtml(CHECKS.map(function(c){var v=checkVal(t,c[0]);return {k:c[0],v:v,u:!!(v&&v!=="Not checked"&&pc[c[0]])};}),checkWord)+
    (w.r.length||w.ns?'<button type="button" class="btn ghost small" aria-expanded="false" aria-controls="'+id+'" data-hwhy>Why<span class="vh"> for '+esc(t.name)+'</span></button><p class="small hwhy" id="'+id+'" hidden><span class="vh">Reasons for '+esc(t.name)+': </span>'+esc(w.r.join(" "))+(w.ns?' <b>'+esc(w.ns)+'</b>':"")+valuesBtn(t)+'</p>':"")+'</div>';}
function checksMeaning(){var m=checkName("mission");
  return '<details class="facts"><summary>What the five checks mean</summary><ul class="small">'+CHECKS.map(function(c){return '<li><b>'+esc(checkName(c[0]))+':</b> '+esc(checkLine(c))+'</li>';}).join("")+'<li>The colours show what we found. The action beside each tool says what to do and when.</li><li>'+esc(m)+' shows Check until all four of its questions are answered, and Not checked while none is.</li><li>The check looks at how things are set up and who is responsible. It does not test how secure a tool actually is.</li></ul></details>';}
// W48-19 review (phase 2, item 7): a reason to come back. The line about the monthly terms check shows only when the
// watch covers one of the person's checked tools (twSection's own rule); the calendar file is made in this browser.
function comeBackHtml(){
  // The renewals counted are the ones the file will hold: its events, less the yearly reminder.
  var watched=twRun()&&twTools().length,n=(icsText(state.tools).match(/\r\nBEGIN:VEVENT\r\n/g)||[]).length-1;
  return '<div class="comeback stack" id="comeBack"><h3 id="comeBackH">Come back to it</h3>'+
    (watched?'<p class="small">Save your answers to a file, and open it here to see any changes to these suppliers\' terms.</p>':'<p class="small">Your answers are only in this browser. Save them to a file, and open it here when you look again.</p>')+
    '<div class="row"><button type="button" class="btn" id="saveHook">Save to a file</button><button type="button" class="btn" id="icsHook">Add reminders to your calendar</button><span id="hookStatus" class="toast" role="status" aria-live="polite"></span></div>'+
    '<p class="small muted">The calendar file (.ics) has '+(n?plural(n,"renewal date")+" and ":"")+'a reminder a year from today to look at your list again. It holds tool names and dates only, and is made in this browser.</p></div>';
}
function gapHtml(done){
  var g=done.map(function(t){return {t:t,n:gapNotes(t)};}).filter(function(x){return x.n.length;});
  if(!g.length)return "";
  // W48-19 review (phase 2): folded, so the plan stays near the top; a card's "See Problems with no action..." link opens it.
  var n=g.reduce(function(a,x){return a+x.n.length;},0),gw=gapWords(done);
  return '<details class="gaps" id="gaps"><summary>'+esc(gw.h)+' ('+n+')</summary><p class="small muted">'+esc(gw.p)+'</p><ul class="small">'+
    g.map(function(x){return x.n.map(function(n){return '<li><b>'+esc(x.t.name)+':</b> '+esc(n)+'</li>';}).join("");}).join("")+'</ul></details>';
}
// Decision 3 (Paul, 1 Dec 2026): the rule for Fits our values is unchanged; where its Check is only for want of answers,
// a button opens that tool's More questions, where the three values questions are.
function valuesOpen(t){return mission(t)==="Amber"&&valuesMissing(t).length>0;}
function valuesMissing(t){var m=[];if(!t.ai||t.ai===DK)m.push("AI training");if(!t.rights||t.rights==="Not checked")m.push("human rights");if(!t.env||t.env==="Not checked")m.push("the environment");return m;}
function valuesBtn(t){return valuesOpen(t)?' <button type="button" class="btn ghost small" data-detail="'+esc(t.key)+'">Answer the values questions<span class="vh"> for '+esc(t.name)+'</span></button>':"";}
function healthTable(done){
  var ord=[FIX,DECIDE,YEAR,"Keep"],rows=done.slice().sort(function(a,b){return ord.indexOf(action(a))-ord.indexOf(action(b));});
  // 9 Dec fix round (W48-19, design item 15): the checks are drawn once, above; this table has no second key, no
  // fold and no filter. What the second key said about Fits our values is kept in What the five checks mean.
  return checksMeaning()+
    '<div class="tablewrap" role="region" aria-label="Each tool\'s checks, scrolls sideways" tabindex="0"><table class="health"><thead><tr><th scope="col">Tool</th>'+CHECKS.map(function(c){return '<th scope="col">'+esc(checkName(c[0]))+'</th>';}).join("")+'<th scope="col">What to do</th><th scope="col"><span class="vh">Reasons</span></th></tr></thead><tbody>'+
    rows.map(function(t){var a=action(t),w=toolWhy(t),r=w.r,ns=w.ns,id="hw-"+esc(t.key);
      return '<tr data-hrow="'+(a==="Keep"?"ok":"act")+'"><th scope="row">'+esc(t.name)+'<div class="small muted">'+(own(t)?esc(ownerName(t)):"Nobody responsible yet")+'</div></th>'+CHECKS.map(function(c){return '<td data-label="'+esc(checkName(c[0]))+'">'+pill(checkVal(t,c[0]))+'</td>';}).join("")+
        '<td data-label="What to do"><span class="when '+whenClass(a)+'">'+esc(ACT(a))+'</span></td><td>'+(r.length||ns?'<button type="button" class="btn ghost small" aria-expanded="false" aria-controls="'+id+'" data-hwhy>Why<span class="vh"> for '+esc(t.name)+'</span></button>':"")+'</td></tr>'+
        (r.length||ns?'<tr class="hwhy" id="'+id+'" hidden><td colspan="8"><span class="vh">Reasons for '+esc(t.name)+': </span>'+esc(r.join(" "))+(ns?' <b>'+esc(ns)+'</b>':"")+valuesBtn(t)+'</td></tr>':"");}).join("")+'</tbody></table></div>';
}
function ACT(a){if(a==="Keep")return "No action needed";if(a===FIX)return SOLE()?"Fix now":FIX;if(a!==DECIDE)return a;return SOLE()?"A decision for you":BOARD()==="trustees"?DECIDE:BOARD()==="team"?"A decision for the team":"A decision for the board";}
// The heading over those decisions in the summary.
function DECS(){return SOLE()?"My decisions":BOARD()==="trustees"?"Decisions for the trustees":BOARD()==="team"?"Decisions for the team":"Decisions for the board";}
// Devices answered "Not sure" (and nothing answered No) are unknown, not failed.
// W48-19 review (phase 2): BitLocker and FileVault are Windows and Mac. Work phones, Chromebooks and Linux laptops lock
// their information another way, so each has its own hint and step. Every other device keeps the words it had.
var ENC_WAY={"work-phones":{hint:"A passcode or PIN on an iPhone or Android phone turns this on. Check each phone has one.",how:"a passcode or PIN",step:"Set a passcode or PIN on every phone, so a lost one cannot be read."},
  "chromebooks":{hint:"Chromebooks do this on their own once each person signs in with a password. Check each one needs a password.",how:"a password to sign in",step:"Make sure every Chromebook needs a password to sign in. Chromebooks then lock what is on them, so a lost one cannot be read."},
  "linux-laptops":{hint:"Usually chosen when the system was installed, as disk encryption (often called LUKS). Ask whoever set them up.",how:"disk encryption, often called LUKS",step:"Turn on disk encryption (often called LUKS) on every laptop, so a lost one cannot be read. On most systems this means reinstalling with it switched on, so copy the files first."}};
function encWay(t){return (t&&t.lib&&ENC_WAY[t.lib])||{hint:"Look for BitLocker (Windows) or FileVault (Mac) in Settings",how:"BitLocker or FileVault",step:"Turn on device locking (BitLocker or FileVault) on every laptop and phone, so a lost one cannot be read."};}
// W48-19 review (phase 6): the updates question's hints follow the device. The Windows 10 date is said only where a
// Windows laptop may be meant; phones, Chromebooks, Linux laptops and Macs say where to look instead.
var UPD_WAY={"work-phones":{no:"",unsure:"The phone's Settings shows whether it is up to date. Older phones stop getting updates."},
  "chromebooks":{no:"",unsure:"Settings, About ChromeOS, shows until when each Chromebook gets updates."},
  "linux-laptops":{no:"",unsure:"Each version of the system gets updates until a set date. Ask whoever set them up."},
  "mac":{no:"",unsure:"Software Update in System Settings shows whether a Mac is up to date."}};
function updWay(t){return (t&&t.lib&&UPD_WAY[t.lib])||{no:"Windows 10 stopped getting free updates in October 2025",unsure:""};}
function devUnsure(t){return dev(t)&&t.enc!=="No"&&t.enc!=="Some of them"&&t.upd!=="No"&&(t.enc===DK||t.upd===DK);}
// A red Mission light nobody has approved (register column AD blank) is still a decision to make.
function pendingMission(t){return mission(t)==="Red"&&!(t.approved&&String(t.approved).trim());}
// Tools grouped in the "only one admin" card. Apps on our computers are not: they have no admins.
// Two or more tools whose fix is two-step sign-in get one card and one summary line, as one-admin tools do
// (complexity review, 30 Nov 2026: the same sentence on nine cards). Devices keep their own advice.
function signinTools(){return state.tools.filter(function(t){return answered(t)&&action(t)===FIX&&safety(t)==="Red"&&!dev(t);});}
function signinAdvice(list){var dk=list.some(function(t){return t.signin===DK;});
  return dk?(SOLE()?"Check whether two-step sign-in (MFA) is on for each, and switch it on where it is not.":"Check whether two-step sign-in (MFA) is on for everyone in each, and switch it on where it is not."):(SOLE()?"Switch on two-step sign-in (MFA) for each.":"Switch on two-step sign-in (MFA) for everyone in each.");}
function soloTools(){return state.tools.filter(function(t){return answered(t)&&t.admins==="One person"&&!app(t);});}
// The one-admin card and summary line, in device words where devices are among the tools (28 Oct 2026).
function adminAdvice(list){var nd=list.filter(dev).length;
  return !nd?"Add a second admin to each.":nd===list.length?"Make sure a second person can get into each of them if the user leaves.":"Add a second admin to each tool, and make sure a second person can get into the devices if the user leaves.";}
// W48-19 review (phase 2, item 3): the step as its separate parts, one per thing to do, each with the letter fixCode uses
// for it ("s" sign-in, "o" owner, "a" admin, "p" personal account; "de" and "du" a device's locking and updates, "q" a
// device not sure, "d" a device otherwise; "e" and "c" or "w" for This year). nextStep joins them, as before; the plan
// gives each part its own tick box. The rules are scoring.js's; this only splits the words.
function nextParts(t,skipAdmin,skipSignin,skipOwner){
  var a=action(t),s=[];
  function add(c,x){s.push({c:c,s:x});}
  if(a===FIX){
    if(safety(t)==="Red"&&!(skipSignin&&!dev(t))){
      if(!dev(t))add("s",t.signin===DK?(SOLE()?"Check you use two-step sign-in (MFA), and turn it on if not.":"Check everyone uses two-step sign-in (MFA), and turn it on where they do not."):SOLE()?"Turn on two-step sign-in (MFA).":"Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough.");
      else if(devUnsure(t))add("q","Check each device is locked if lost ("+encWay(t).how+") and still gets updates.");
      else{var de=t.enc==="No"||t.enc==="Some of them",du=t.upd==="No";
        if(de)add("de",encWay(t).step);if(du)add("du","Some no longer get security updates: move them to a system that does, or replace them.");
        if(!de&&!du)add("d","Upgrade, encrypt or replace these devices.");}
    }
    if(!own(t)&&!skipOwner)add("o","Name someone responsible.");
    if(oneAdmin(t)&&!(skipAdmin&&!app(t)))add("a",app(t)?"Make sure someone else can open the files"+(t.lib==="keepassxc"?", and knows where the master password is kept.":"."):dev(t)?"Make sure a second person can get into them if the user leaves.":"Give a second person full access.");
    if(t.account==="Personal"&&personal(t)&&!app(t))add("p",dev(t)?"Agree rules for using personal devices for work, or provide work devices.":SOLE()?"Move it to a work account in your trading name.":"Move the work to an account in the organisation's name.");
    return s;
  }
  if(a===DECIDE){add("m",SOLE()?"Decide whether you accept this "+ML()+" concern, and write down your decision.":"Take the "+ML()+" concern to your "+TR()+". Record who approved the trade-off, or plan a change.");return s;}
  if(a===YEAR){
    // Two or more reds without a specific risk (v2.2's "Review at renewal"): look again before it renews.
    if(!((personal(t)&&(control(t)==="Red"||exitL(t)==="Red"))||(t.depend==="Critical"&&exitL(t)==="Red"))){add("r","Check whether you still need it, before it next renews.");return s;}
    if(exitL(t)==="Red")add("e",dev(t)?"Keep a spare copy of what is on them, and try getting it back.":app(t)?"Copy the files somewhere else, and check you can open the copy.":"Keep your own copy of everything in it, and check you can open it.");
    if(control(t)==="Red")add(t.where===DK?"w":"c",t.where===DK?"Find out where the information is kept. Ask the supplier (there is an email to copy on its page).":"Sort out who is responsible and who has access.");
    return s;
  }
  return s;
}
// W48-19 review (phase 4b): what our research found about two-step sign-in. Where every plan has it, "This tool does not
// have it" is not offered (unless it is the answer already given, as in a file saved before); where only some plans
// have it, the question says so. Our research says whether the supplier offers it, never whether you have switched it on.
function libMfa(t){var l=t&&t.lib&&BYID[t.lib];return l&&!dev(t)&&!app(t)?l.mfa||"":"";}
function signinOpts(t,sole){var o=[["Yes",sole?"Yes":"Yes, everyone","A code from a phone app or a text, as well as the password"],["No","No, just a password",""],["Not offered","This tool does not have it",""],[DK,"Not sure","What to do says how to check"]];
  return libMfa(t)==="all plans"&&t.signin!=="Not offered"?o.filter(function(x){return x[0]!=="Not offered";}):o;}
function signinFound(t){var m=libMfa(t);return m==="all plans"?" We found that every plan of "+t.name+" has it.":m==="some plans"?" We found that only some plans of "+t.name+" have it.":"";}
function nextStep(t,skipAdmin,skipSignin,skipOwner){return nextParts(t,skipAdmin,skipSignin,skipOwner).map(function(x){return x.s;}).join(" ");}

// ---------- W48-19 review (phase 4): answers we filled in, and questions for all tools ----------
// An answer can be filled in for the person: from our research on the supplier (fromLib), from the questions for all
// tools, or from the key tools chosen in step 1. Each is the same stored value the person would give, so scoring.js
// reads it as it always has; the only difference is the mark, t.pre: a space-separated list of the fields filled in
// and not yet answered by the person. Each is shown as "We filled this in, check it" until they answer it (or choose the
// same answer again). A saved file from before has no t.pre: there, an answer equal to our research counts as filled in.
// Paul, 8 Dec 2026 (fix round): choosing a key tool is the person's own answer to "How much do you rely on it?", so
// depend is not filled in for them and has no mark (it was here until then; files from before are read in files.js).
var PRE_FIELDS=["account","admins","signin","upd","where","based","open","exp","loc","hq"];
function preList(t){return typeof t.pre==="string"?t.pre.split(" ").filter(function(f){return PRE_FIELDS.indexOf(f)>=0;}):null;}
function isPre(t,f){if(!t||!t[f])return false;var l=preList(t);return l?l.indexOf(f)>=0:fromResearch(t,f);}
function markPre(t,f,on){var l=preList(t)||["where","based","open","exp"].filter(function(x){return fromResearch(t,x);});
  l=l.filter(function(x){return x!==f;});if(on)l.push(f);t.pre=l.join(" ");}
// Where a filled-in answer came from.
function preFrom(t,f){var l=t&&t.lib&&BYID[t.lib];return f==="account"||f==="admins"||(f==="signin"&&!(app(t)&&l&&l.mfa==="no"))?"all":"lib";}
var PRE_WHY={lib:"from the supplier's pages",all:"from your answers for all tools"};
function preNote(t,f){if(!isPre(t,f))return "";return '<span class="prefill small" id="pre-'+f+'-'+esc(t.key)+'"><b>We filled this in, check it</b> <span class="muted">('+PRE_WHY[preFrom(t,f)]+')</span></span>';}
// W48-19 review (phase 6): which of a tool's five checks rest on an answer we filled in that the person has not
// confirmed. Worked out by scoring.js itself: a check rests on a filled-in answer if another answer to that question
// would change it. Returns {check: the first such field}. The lights are unchanged; this only says how sure they are.
function preChecks(t){var out={},base=CHECKS.map(function(c){return checkVal(t,c[0]);});
  PRE_FIELDS.forEach(function(f){if(!OPT[f]||!isPre(t,f))return;
    OPT[f].forEach(function(v){if(v===t[f])return;var c=Object.assign({},t);c[f]=v;if(f==="enc"||f==="upd")c.signin=deviceSignin(c);
      CHECKS.forEach(function(k,i){if(!out[k[0]]&&checkVal(c,k[0])!==base[i])out[k[0]]=f;});});});
  return out;}
var UNCONF="filled in, not confirmed";
// A question's words, for naming it: as on the tool's page, or with where it is when it is under More questions.
var MORE_Q={where:"Where is the information kept?",based:"Where is the supplier based?",open:"Could another supplier run the same software for you?",exp:"Can you download all your information?",terms:"Do you have a written agreement about people's information?"};
function qName(t,f){var x=toolQs(t).filter(function(q){return q.f===f;})[0];return x?x.legend:(MORE_Q[f]||f)+" (in More questions)";}
// How many of this tool's checks depend on an answer we filled in that is under More questions (not on the page).
function sumFlag(t){var n=preMore(t);return n?" ("+(n===1?"1 answer":n+" answers")+" we filled in to check)":"";}
function preMore(t){var pc=preChecks(t),on=toolQs(t).map(function(x){return x.f;}),v=liveVals(t);
  return CHECKS.filter(function(c,i){var f=pc[c[0]];return f&&v[i]&&v[i]!=="Not checked"&&on.indexOf(f)<0;}).map(function(c){return pc[c[0]];}).filter(function(f,i,a){return a.indexOf(f)===i;}).length;}
// The person answered (or chose the same answer again): the mark goes.
function answeredPre(t,f){if(!isPre(t,f))return;markPre(t,f,false);var e=document.getElementById("pre-"+f+"-"+t.key);if(e)e.remove();}

// Questions for all tools, asked once (state.all). Each answer, where it says one thing for most tools, fills in that
// answer for every tool it applies to and that the person has not answered themselves. Changing it later changes only
// the answers still marked as filled in.
var ALL_OPT={sso:["Most","Some","No",DK],mfa:["Yes","No",DK],account:["Organisation","Mixed"],admins:["Two or more","One person","Mixed"]};
// The two accounts people sign in to other tools with.
var IDP={"microsoft-365":1,"google-workspace":1};
function cleanAll(a){var o={},p=plainObject(a);Object.keys(ALL_OPT).forEach(function(k){if(typeof p[k]==="string"&&ALL_OPT[k].indexOf(p[k])>=0)o[k]=p[k];});return o;}
function allAns(k){return (state.all&&state.all[k])||"";}
// The answer the questions for all tools (and the key tools) give for this tool, or "" for none. Laptops, phones and
// programs on your computers are asked their own questions, so nothing is filled in for them; nor is sign-in for a page
// on a platform such as Facebook, which is not signed in to with a work account.
function defaultFor(t,f){
  if(dev(t)||app(t))return "";
  if(f==="account")return allAns("account")==="Organisation"?"Organisation":"";
  if(f==="admins"){var a=allAns("admins");return a==="Two or more"||a==="One person"?a:"";}
  if(f==="signin"){if(platform(t))return "";var m=allAns("mfa");if(!m)return "";
    // The Microsoft or Google account itself, or a tool people sign in to with it.
    return t.lib&&IDP[t.lib]||allAns("sso")==="Most"?m:"";}
  return "";
}
var DEF_FIELDS=["account","admins","signin"];
// Paul, 8 Dec 2026 (fix round): a key tool is one "we could not work for a week without", so choosing it answers "How
// much do you rely on it?" with Critical, as the person's own answer. Unticking it takes back only what the tick set:
// if the tick changed the answer (in this visit) and nobody has answered the question since, the answer goes back to
// what it was. Otherwise the answer is the person's and stays, and the status line says so and where to change it.
var KEY_DEP={};
function keyTick(t,on){var k=t.key,was=KEY_DEP[k];
  if(on){t.top=true;if(t.depend!=="Critical"){KEY_DEP[k]={t:t,prev:t.depend||""};t.depend="Critical";}return "";}
  delete t.top;delete KEY_DEP[k];
  if(was&&was.t===t&&t.depend==="Critical"){t.depend=was.prev;return "";}
  return t.depend==="Critical"?" It is still marked as one you could not work for a week without: you can change that on its page.":"";}
function applyDefaults(t){
  if(!t||state.mode==="example")return 0;var n=0;
  DEF_FIELDS.forEach(function(f){var v=defaultFor(t,f),filled=isPre(t,f);
    if(t[f]&&!filled)return; // the person's own answer
    if(filled&&preFrom(t,f)==="lib")return;
    if(v){if(t[f]!==v||!filled)n++;t[f]=v;markPre(t,f,true);}
    else if(filled){t[f]="";markPre(t,f,false);}});
  return n;
}
function applyAllDefaults(){var n=0;state.tools.forEach(function(t){if(applyDefaults(t))n++;});return n;}

// ---------- State ----------
var KEY="stackcheck.v5";
// The example is never saved, so looking at it cannot overwrite someone's own list.
var adopting=false;
function save(){if(!state||state.mode==="example"||adopting)return;try{var s=state.step===0?Object.assign({},state,{step:RESUME}):state;localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
function ownSaved(){var s=load();return s&&s.mode!=="example"&&s.tools&&s.tools.length?s:null;}
function load(){try{var s=JSON.parse(localStorage.getItem(KEY)||"null");if(!s||!s.tools||(s.v!==5&&s.v!==6&&s.v!==7))return null;if(s.v===5){s.tools.forEach(function(t){if(t.where==="UK or EU")t.where=EU;});s.v=6;}if(s.v===6){s.step=V6STEP[s.step]||0;s.v=7;}var m=cleanMatters(s);s.prio=m.prio;s.how=m.how;s.pace=m.pace;cleanToolAnswers(s.tools);s.done=cleanDone(s.done);s.stackTab=s.stackTab==="holders"?"holders":"layers";s.journeys=s.journeys||[];cleanKeys(s.tools,s.journeys);migrateDevices(s.tools);s.all=cleanAll(s.all);return s;}catch(e){return null;}}
// Version 7 (3.0): step numbers moved up by one for "What matters to us"; old 3 and 4 are both step 4 now.
var V6STEP={0:0,1:2,2:3,3:4,4:4};
var START_CHOICE=null;
function blank(){var src=START_CHOICE||state;return {v:7,prio:{},pace:"",how:{},showLaw:true,org:src?src.org:"nonprofit",loc:src?src.loc:"UK",home:src?src.home:"GB",ccy:src?src.ccy:"GBP",ccyMine:!!(src&&src.ccyMine),mode:"own",step:2,cur:0,jcur:0,tools:[],journeys:[],all:{}};}
var state=null;state=load()||example();
// Every visit starts on the start screen (step 0); Carry on returns to where they were.
var RESUME=state.step>0?state.step:1;state.step=0;


// ---------- Places and the data map ----------
var EU27="AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" ");
var UKEU={GB:1,EU:1,NO:1,IS:1,LI:1};EU27.forEach(function(c){UKEU[c]=1;});
var PLACE={GB:"United Kingdom",IE:"Ireland",AT:"Austria",BE:"Belgium",BG:"Bulgaria",HR:"Croatia",CY:"Cyprus",CZ:"Czechia",DK:"Denmark",EE:"Estonia",FI:"Finland",FR:"France",DE:"Germany",GR:"Greece",HU:"Hungary",IT:"Italy",LV:"Latvia",LT:"Lithuania",LU:"Luxembourg",MT:"Malta",NL:"Netherlands",PL:"Poland",PT:"Portugal",RO:"Romania",SK:"Slovakia",SI:"Slovenia",ES:"Spain",SE:"Sweden",
  EU:"UK, EU or EEA, country not stated",CH:"Switzerland",NO:"Norway",IS:"Iceland",LI:"Liechtenstein",US:"United States",OTHER:"Elsewhere",UNKNOWN:"Not sure where",OFFICE:"Your office and devices"};
// Fix round (audience item 11): for an organisation outside the UK, an EU or EEA place with no country is not offered
// the UK in its name (on the map, its table and the place list). Wording only: the stored value is still "EU".
Object.defineProperty(PLACE,"EU",{enumerable:true,get:function(){return (typeof state!=="undefined"&&state&&state.loc&&state.loc!=="UK"?"EU or EEA":"UK, EU or EEA")+", country not stated";}});
var PLACE_OPTS=["GB","IE"].concat(EU27.filter(function(c){return c!=="IE";}).sort(function(a,b){return PLACE[a].localeCompare(PLACE[b]);}),["EU","CH","NO","IS","LI","US","OTHER"]);
var SITE={"microsoft-365":"LON","microsoft-teams":"LON","microsoft-365-copilot":"LON","microsoft-copilot":"LON","hetzner-storage-share":"FAL","plausible-analytics":"FAL","mailbox-org":"BER","typeform":"VA","mattermost-cloud":"VA","matomo-cloud":"FRA","donorfy":"DUB","sage-accounting":"DUB","ticket-tailor":"DUB"};
var SITE_NAME={LON:"London and Cardiff",FAL:"Falkenstein",BER:"Berlin",VA:"Virginia",FRA:"Frankfurt",DUB:"Dublin"};
var SHORT={GB:"UK",US:"US",EU:"UK, EU or EEA"};
// A place's name in lists and tables. "Elsewhere" alone says nothing, so say what is known.
function placeName(c){return c==="OTHER"?"Outside Europe, country not stated":PLACE[c]||c;}
var USX=-153,USY=78;
var MAPS={E:{m:BASEMAP,vb:"-160 0 920 640",w:920,h:640,side:["OTHER","UNKNOWN"],box:{OTHER:[-85,270],UNKNOWN:[-85,390],OFFICE:[-85,510]}}};
function homeCode(){var h=state.home||"GB";return h;}
function officeOnSide(M){var h=homeCode();return !(h==="US"||M.m.points[h]||M.m.cities[h+"_C"]);}
function pickMap(){return MAPS.E;}
function siteOf(t){var l=t&&t.lib&&BYID[t.lib];return l&&SITE[t.lib]&&t.loc===l.loc?SITE[t.lib]:"";}
function ptIn(M,c,site){
  if(c==="OFFICE"){var hc=homeCode();if(hc==="US"){var u=US_INSET.pts.US_C;return [USX+u[0]-18,USY+u[1]+16];}if(officeOnSide(M))return M.box.OFFICE;var h=ptIn(M,hc,"");return [h[0]-30,h[1]-16];}
  if(c==="US"){var u=US_INSET.pts[site==="VA"?"VA":"US_C"];return [USX+u[0],USY+u[1]];}
  if(site&&M.m.cities[site])return M.m.cities[site];
  if(M.m.cities[c+"_C"])return M.m.cities[c+"_C"];
  if(M.box[c])return M.box[c];
  if(c==="LI")return M.m.points.AT; // Liechtenstein is inside the EEA but too small for its own point
  return M.m.points[c]||M.box.OTHER;
}
function placeLabel(M,c,site){
  if(site)return SITE_NAME[site];
  if(c==="OFFICE")return officeOnSide(M)?"":"Your office";
  if(M.box[c])return "";
    return c==="US"?"Place not stated":(c==="EU"?PLACE.EU:(SHORT[c]||PLACE[c])+", place not stated");
}
function onDevice(t){return dev(t)||app(t);}
function outside(c){return !!c&&!UKEU[c]&&c!=="UNKNOWN"&&c!=="OFFICE";}
function placeOf(t){
  if(!t)return "UNKNOWN";
  if(onDevice(t))return "OFFICE";
  if(t.loc)return t.loc;
  return t.where===EU?"EU":t.where===ELSE?"OTHER":"UNKNOWN";
}
function hqOf(t){if(!t||onDevice(t))return "";return t.hq||(t.based===ELSE?"OTHER":"");}
function lawAway(t){var h=hqOf(t);return h&&!UKEU[h]&&h!==placeOf(t)?h:"";}
function mapBase(M,held,lawTo){
  var s='<rect class="m-sea" x="-160" y="0" width="'+M.w+'" height="'+M.h+'"/><path class="m-land" d="'+M.m.land+'"/>';
  Object.keys(M.m.countries).forEach(function(c){s+='<path class="m-c '+(held[c]?"m-held":UKEU[c]?"m-ukeu":"m-eea")+'" d="'+M.m.countries[c]+'"/>';});
  s+='<rect class="m-side" x="-160" y="0" width="150" height="'+M.h+'"/><text class="m-sidehead" x="-85" y="34" text-anchor="middle">Outside Europe</text>'+
    '<text class="m-boxlabel" x="-85" y="64" text-anchor="middle">United States</text>'+
    '<g transform="translate('+USX+','+USY+')"><path class="m-c '+(held.US?"m-held":"m-eea")+'" d="'+US_INSET.d+'"/></g>'+
    (lawTo&&lawTo.US?'<text class="m-lawlabel" x="-85" y="'+(USY+US_INSET.h+18)+'" text-anchor="middle">supplier\'s home</text>':"");
  M.side.concat(officeOnSide(M)?["OFFICE"]:[]).forEach(function(k){var p=M.box[k];
    s+='<rect class="m-box'+(held[k]?" m-boxheld":"")+(k==="UNKNOWN"?" m-boxunk":"")+'" x="'+(p[0]-66)+'" y="'+(p[1]-44)+'" width="132" height="90" rx="9"/>'+
      '<text class="m-boxlabel" x="'+p[0]+'" y="'+(p[1]-26)+'" text-anchor="middle">'+esc(k==="OTHER"?"Country not stated":k==="OFFICE"?"Your office":PLACE[k])+'</text>'+
      (lawTo&&lawTo[k]?'<text class="m-lawlabel" x="'+p[0]+'" y="'+(p[1]+38)+'" text-anchor="middle">supplier\'s home</text>':"");});
  return s;
}
function labelsFor(M,places){
  var seen={},s="",boxes=[];
  function hit(x,y,w){return boxes.some(function(b){return x<b[0]+b[2]&&x+w>b[0]&&y-12<b[1]&&y>b[1]-12;});}
  places.forEach(function(o){var t=placeLabel(M,o.c,o.site);if(!t)return;var key=t+"|"+Math.round(o.p[0])+","+Math.round(o.p[1]);if(seen[key])return;seen[key]=1;
    var w=t.length*7.2,x0=o.p[0],y0=o.p[1],cands=[[x0+14,y0-10],[x0+14,y0+18],[x0-14-w,y0-10],[x0-14-w,y0+18],[x0+14,y0-26],[x0-14-w,y0+34]];
    var c=cands.find(function(q){return !hit(q[0],q[1],w);})||cands[0];boxes.push([c[0],c[1],w]);
    s+='<text class="m-label" x="'+c[0].toFixed(1)+'" y="'+c[1].toFixed(1)+'">'+esc(t)+'</text>';});
  return s;
}
function curve(a,b){
  if(Math.abs(a[0]-b[0])<1&&Math.abs(a[1]-b[1])<1)return "M"+a[0]+" "+a[1]+" c 18 -30 36 -6 0 0";
  var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1];
  return "M"+a[0].toFixed(1)+" "+a[1].toFixed(1)+" Q"+(mx-dy*.18).toFixed(1)+" "+(my+dx*.18).toFixed(1)+" "+b[0].toFixed(1)+" "+b[1].toFixed(1);
}
function svgWrap(M,inner,label){return '<svg class="map" viewBox="'+M.vb+'" role="img" aria-label="'+esc(label)+'">'+inner+'</svg>';}
function overviewMap(tools,thumb){
  var codes=tools.map(placeOf),M=pickMap(codes);
  var by={},held={},law={};
  tools.forEach(function(t){var c=placeOf(t),site=siteOf(t),key=c+"|"+site;(by[key]=by[key]||{c:c,site:site,ts:[]}).ts.push(t);held[c]=1;if(state.showLaw){var h=lawAway(t);if(h)law[h]=(law[h]||[]).concat([t]);}});
  var s=mapBase(M,held,law),lines="",pins="",places=[];
  if(state.showLaw)Object.keys(law).forEach(function(h){law[h].forEach(function(t){lines+='<path class="m-law" d="'+curve(ptIn(M,placeOf(t),siteOf(t)),ptIn(M,h,""))+'"/>';});});
  Object.keys(by).forEach(function(k){var g=by[k],p=ptIn(M,g.c,g.site),n=g.ts.length,sens=g.ts.some(function(t){return t.data==="Sensitive";}),pers=g.ts.some(personal);
    var r=Math.min(9+n*2.2,M.box[g.c]?15:20),y=p[1]+(M.box[g.c]?4:0);places.push({c:g.c,site:g.site,p:[p[0],y]});
    pins+='<g class="m-pin'+(outside(g.c)?" m-out":g.c==="UNKNOWN"?" m-unk":"")+'"><title>'+esc((g.site?SITE_NAME[g.site]:PLACE[g.c])+": "+g.ts.map(function(t){return t.name;}).join(", "))+'</title><circle cx="'+p[0]+'" cy="'+y+'" r="'+r+'"'+(sens?' class="m-sens"':pers?' class="m-pers"':"")+'/><text x="'+p[0]+'" y="'+(y+4)+'" text-anchor="middle">'+n+'</text></g>';});
  s+=lines+pins+labelsFor(M,places);
  // W48-19 review (phase 2, item 2): the same drawing, small, inside the button that goes to the map. It is hidden from
  // screen readers there: the button says what it is, and the map it opens has its own label and table.
  if(thumb)return '<svg class="mthumbsvg" viewBox="'+M.vb+'" aria-hidden="true" focusable="false">'+s+'</svg>';
  return svgWrap(M,s,"Map of where your tools keep information: "+Object.keys(by).map(function(k){return (by[k].site?SITE_NAME[by[k].site]:PLACE[by[k].c])+" "+by[k].ts.length;}).join(", ")+". The table after the map lists each place, its tools, and whose law applies.")+mapTable(by);
}
// The map as a table: every place, the tools there, and the supplier's home
// country where it differs (whose law applies). Everything the map shows.
function mapTable(by){
  var rows=Object.keys(by).map(function(k){var g=by[k];
    var law=g.ts.filter(function(t){return lawAway(t);}).map(function(t){return t.name+": "+placeName(lawAway(t));});
    return '<tr><th scope="row">'+esc(g.site?SITE_NAME[g.site]+", "+placeName(g.c):placeName(g.c))+'</th><td>'+esc(g.ts.map(function(t){return t.name+(t.data==="Sensitive"?" (sensitive details)":personal(t)?" (people's details)":"");}).join(", "))+'</td><td>'+(law.length?esc(law.join("; ")):'<span class="muted">Same country, or not stated</span>')+'</td></tr>';}).join("");
  return '<details class="maptable" open><summary>The map as a table</summary><div class="tablewrap" role="region" aria-label="The map as a table (scrolls sideways)" tabindex="0"><table class="cmp"><thead><tr><th scope="col">Where it is kept</th><th scope="col">Tools</th><th scope="col">Supplier based elsewhere (whose law applies)</th></tr></thead><tbody>'+rows+'</tbody></table></div></details>';
}
function mapLegend(){
  return '<div class="legend small"><span>Numbers: how many tools keep information there. A dark ring means sensitive details.</span>'+
    '<span><label class="s2 row"><input type="checkbox" id="lawToggle" data-law'+(state.showLaw?" checked":"")+'> Show whose law applies <span class="lg lg-law"></span></label></span></div>';
}
function bindLaw(){view.querySelectorAll("[data-law]").forEach(function(l){l.addEventListener("change",function(){state.showLaw=l.checked;render();var e=document.getElementById(l.id);if(e)e.focus();});});}
// Supplier-terms watch (W48-19, Paul 2 Dec 2026): assets/terms-watch.js, built monthly by tools/terms-watch/watch.js.
// TERMS_WATCH.tools[id].checked is a machine read of the tool's source pages, not the date the facts were checked
// (checkedOn). Change notes are reviewed by hand before they ship. A missing file, a tool with no entry or a malformed
// value shows nothing. Compared here in the browser; nothing is sent.
var TW_THEME={ai:"AI training",location:"Where data is kept",ownership:"Getting your data out",supplier:"Who you contract with",security:"Sign-in security",price:"Price or plan"};
function twDate(d){return typeof d==="string"&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d)?d:"";}
function twData(){return typeof TERMS_WATCH==="object"&&TERMS_WATCH&&typeof TERMS_WATCH.tools==="object"&&TERMS_WATCH.tools?TERMS_WATCH:null;}
function twRun(){var w=twData();return w?twDate(w.run):"";}
function twEntry(id){var w=twData();return id&&w&&Object.prototype.hasOwnProperty.call(w.tools,id)&&w.tools[id]&&typeof w.tools[id]==="object"?w.tools[id]:null;}
function twTheme(k){return Object.prototype.hasOwnProperty.call(TW_THEME,k)?TW_THEME[k]:"Other terms";}
// Changes dated in the last three months (from today), newest first.
function twRecent(id){var e=twEntry(id);if(!e||!Array.isArray(e.changed))return [];
  var s=new Date();s.setMonth(s.getMonth()-3);s=s.toISOString().slice(0,10);
  return e.changed.filter(function(c){return c&&twDate(c.date)&&c.date>=s&&typeof c.note==="string"&&c.note.trim();}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:0;});}
// The person's checked tools that the watch covers, one per library tool, with their recent changes.
function twTools(){var seen={};return state.tools.filter(scored).filter(function(t){if(!t.lib||seen[t.lib]||!twEntry(t.lib))return false;seen[t.lib]=1;return true;}).map(function(t){return {t:t,ch:twRecent(t.lib)};});}
// The read date shows only when every source page was read at the last run: an earlier date means a page was gone or
// could not be read, which is for the library review, not for users (Paul, 2 Dec 2026).
function twFacts(id){var e=twEntry(id),run=twRun(),r=e?twDate(e.checked):"",ch=twRecent(id);if(!run||r<run)r="";
  return '<div class="twfacts"><p class="small">Facts checked: '+esc(longDate(checkedOn(id)))+'.</p>'+(r?'<p class="small">Supplier\'s pages last read: '+esc(longDate(r))+'.</p>':"")+
    (ch.length?'<p class="small"><b>Recent changes to its terms:</b></p><ul class="small twchg">'+ch.map(function(c){return '<li>'+esc(longDate(c.date))+', '+esc(twTheme(c.theme))+': '+esc(c.note)+'</li>';}).join("")+'</ul>':"")+'</div>';}
function twSection(){var run=twRun();if(!run)return "";var ws=twTools();if(!ws.length)return "";var chs=ws.filter(function(x){return x.ch.length;});
  return '<section class="stack twsec" aria-labelledby="twH"><h3 id="twH">Your suppliers\' terms</h3>'+(chs.length?
    '<p class="small">Changes to the terms of your tools in the last three months:</p><ul class="small twchg">'+chs.map(function(x){return x.ch.map(function(c){return '<li><b>'+esc(x.t.name)+'</b>, '+esc(longDate(c.date))+', '+esc(twTheme(c.theme))+': '+esc(c.note)+'</li>';}).join("");}).join("")+'</ul><p class="small muted">We read suppliers\' pages every month. A change is a reason to look again, not a judgement of the supplier.</p>':
    '<p class="small">No changes recorded to your tools\' terms since '+esc(longDate(run))+'. We read suppliers\' pages every month.</p>')+'</section>';}
// A fact we could not establish is shown as "Unknown", without saying why (Paul, 1 Oct 2026).
function known(v){return v==="Don't know"||v==="unclear"?"Unknown":v;}
function factsPanel(t){
  var l=t.lib&&BYID[t.lib];
  if(!l||!l.src)return t.note?'<p class="note">'+esc(t.note)+'</p>':"";
  var AI={"yes":"Yes, by default","no":"No","depends-on-plan":"Depends on the plan","not-applicable":"Not applicable","unclear":"Unknown"};
  var RES={"yes-default":"Yes, by default","yes-some-plans":"Only on some plans","yes-on-request":"On request","no":"No","unclear":"Unknown"};
  function row(k,v){return v?'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>':"";}
  var old=notCheckedSince(l.id);
  return '<p class="note">'+esc(l.note)+'</p><details class="facts"><summary>What we found about '+esc(l.name)+' ('+(old?"not checked since ":"checked ")+longDate(checkedOn(l.id))+')</summary>'+
    (old?'<p class="small">These facts may be out of date. Check them on the supplier\'s own pages before you rely on them.</p>':"")+'<dl class="factlist">'+
    row("Company",(l.co||"")+(PLACE[l.hq]&&l.hq!=="OTHER"?", "+PLACE[l.hq]:"")+(l.par?". Owned by "+l.par+(PLACE[l.parc]?" ("+PLACE[l.parc]+")":""):""))+
    // 3.5 r3 (text review no. 15): a plain first line on where it is kept; the supplier's own wording follows.
    row("Where it is kept",plainWhere(l))+row("In the supplier's words",l.store)+row("UK or EU storage",(RES[l.res]||l.res)+(l.plans&&l.res!=="unclear"?": "+l.plans:""))+
    row("Export",known(l.x))+row("Two-step sign-in (MFA)",known(l.mfa))+row("Trains AI on your data",(AI[l.ai]||l.ai)+(l.aid?". "+l.aid:""))+
    // AI fields (Paul, 30 Nov 2026, item 1): only where researched, so other tools show nothing new.
    row("How long AI chats and content are kept",l.aik)+row("Where AI requests are processed",l.aiw)+row("Export: chats or transcripts",l.aie)+row("Export: memory",l.aiem)+row("Export: projects and custom assistants",l.aiep)+row("Model licence",l.aim)+
    row("More about it",l.more)+row("Free plan or non-profit offer",npText(l))+row("How sure we are",l.conf==="high"?"High: the supplier says so clearly":l.conf==="medium"?"Medium: partly stated, or depends on your plan":"Low: check this yourself")+
    '</dl><p class="small"><b>Sources</b></p><ul class="srcs">'+l.src.map(function(x){return '<li><a href="'+esc(x[1])+'" target="_blank" rel="noopener noreferrer">'+esc(x[0])+'<span class="vh"> (opens in a new tab)</span></a></li>';}).join("")+'</ul>'+twFacts(l.id)+'</details>';
}
// Where the supplier is based, then the two countries for the map, side by side (3.5 r3, F15).
function supplierPlace(t){return q("based",t,"Where is the supplier based?","",["UK or Europe","Elsewhere"])+placeSelect("loc",t,"Which country is the information kept in?","Optional. Used for the map.")+placeSelect("hq",t,"Which country is the supplier in?","Optional. Used for the map.");}
function plainWhere(l){var c=l.loc&&l.loc!=="UNKNOWN"?l.loc:"",w=c==="US"?"In the US.":c==="OTHER"?"Outside Europe.":c&&PLACE[c]?"In "+PLACE[c]+".":l.w===EU?"In the UK, EU or EEA.":l.w===ELSE?"Outside the UK, EU and EEA.":"";
  if(!w)return "";return w+(l.res==="no"?" You cannot choose the UK or EU.":l.res==="yes-some-plans"?" The UK or EU only on some plans.":l.res==="yes-on-request"?" The UK or EU on request.":"");}
function placeSelect(field,t,label,hint){
  var pn=preNote(t,field);
  return '<div class="field"><label for="'+field+'-'+esc(t.key)+'">'+label+'</label>'+pn+'<select id="'+field+'-'+esc(t.key)+'"'+(pn?' aria-describedby="pre-'+field+'-'+esc(t.key)+'"':"")+'><option value="">Not sure</option>'+
    PLACE_OPTS.map(function(c){return '<option value="'+c+'"'+(t[field]===c?" selected":"")+'>'+esc(PLACE[c])+'</option>';}).join("")+'</select>'+(hint?'<span class="small muted">'+hint+'</span>':"")+'</div>';
}

// ---------- Rendering helpers ----------
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
var SHAPE={Green:'<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5"/></svg>',
  Amber:'<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 10 10H0z"/></svg>',
  Red:'<svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10"/></svg>'};
function light(v,label){
  if(!v)return '<span class="light n">'+(label?esc(label)+": ":"")+'not answered</span>';
  if(v==="Not checked")return '<span class="light n">'+(label?esc(label)+": ":"")+'not checked</span>';
  var c=v==="Green"?"g":v==="Amber"?"a":"r";
  return '<span class="light '+c+'" title="'+esc((label?label+": ":"")+v)+'">'+SHAPE[v]+(label?esc(label)+" ":"")+esc(v)+'</span>';
}
function bare(v,label){ // light without label, for tables
  if(!v)return '<span class="light n">–</span>';
  if(v==="Not checked")return '<span class="light n">Not checked</span>';
  var c=v==="Green"?"g":v==="Amber"?"a":"r";
  return '<span class="light '+c+'" title="'+esc(label+": "+v)+'">'+SHAPE[v]+esc(v)+'</span>';
}
// A light in the register's Lights column: the shape and colour, the light's name, and the value for screen readers.
var DATAW={None:"Nothing about people",Internal:"Own documents",Personal:"People's details",Sensitive:"Sensitive details"};
function mini(v,label){
  var c=!v||v==="Not checked"?"n":v==="Green"?"g":v==="Amber"?"a":"r";
  var val=!v?"not answered":v==="Not checked"?"not checked":v==="Green"?"OK":v==="Amber"?"Check":"Problem";
  return '<span class="light '+c+'" title="'+esc(label+": "+val)+'">'+(SHAPE[v]||"")+esc(label)+'<span class="vh">: '+esc(val)+'</span></span>';
}
function radios(name,options,val,labels){
  return '<div class="opts">'+options.map(function(o,i){var id=name+"-"+i;
    return '<label class="opt" for="'+id+'"><input type="radio" id="'+id+'" name="'+name+'" value="'+esc(o)+'"'+(val===o?" checked":"")+'><span>'+esc(labels&&labels[i]?labels[i]:o)+'</span></label>';}).join("")+'</div>';
}
// 3.2: a question with large answers, each with an optional one-line meaning, and a line on why it is asked.
function qBig(field,t,legend,opts,why){
  var name=field+"-"+t.key,wid="why-"+field+"-"+t.key,pn=preNote(t,field),desc=(pn?"pre-"+field+"-"+t.key+" ":"")+(why?wid:"");
  return '<fieldset class="q big"'+(desc.trim()?' aria-describedby="'+esc(desc.trim())+'"':"")+'><legend>'+esc(legend)+'</legend>'+pn+'<div class="bigopts">'+opts.map(function(o,i){var id=name+"-"+i;
    return '<label class="bopt" for="'+id+'"><input type="radio" id="'+id+'" name="'+name+'" value="'+esc(o[0])+'"'+(t[field]===o[0]?" checked":"")+'><span><b>'+esc(o[1])+'</b>'+(o[2]?'<small>'+esc(o[2])+'</small>':"")+'</span></label>';}).join("")+'</div>'+(why?'<span class="hint why" id="'+wid+'">'+esc(why)+'</span>':"")+'</fieldset>';
}
function q(field,t,legend,hint,labels){
  var hid="hint-"+field+"-"+t.key,pn=preNote(t,field),desc=(pn?"pre-"+field+"-"+t.key+" ":"")+(hint?hid:"");
  return '<fieldset class="q"'+(desc.trim()?' aria-describedby="'+esc(desc.trim())+'"':"")+'><legend>'+legend+'</legend>'+pn+radios(field+"-"+t.key,OPT[field],t[field],labels)+(hint?'<span class="hint" id="'+hid+'">'+hint+'</span>':"")+'</fieldset>';
}
function txt(field,t,label,hint,ph,type){
  return '<div class="field"><label for="'+field+'-'+esc(t.key)+'">'+label+'</label><input type="'+(type||"text")+'" id="'+field+'-'+esc(t.key)+'" value="'+esc(t[field])+'"'+(ph?' placeholder="'+esc(ph)+'"':"")+(type==="number"?' min="0" step="1" inputmode="numeric"':"")+'>'+(hint?'<span class="small muted">'+hint+'</span>':"")+'</div>';
}
var view=document.getElementById("view");

// Essentials for the tick in step 2 (24a decision 13). Scoring still uses answered().
// Devices answer two plain questions (Paul, 29 Sep: the combined one was too hard). The register's
// single "Sign-in protected" column is Yes only when both are yes, No when either is no or only some.
// Saved answers from before the split: a Yes or Not sure carries over to both questions. A No
// cannot say which part failed, so both stay unanswered and the red light stays until answered.
function migrateDevices(tools){(tools||[]).forEach(function(t){if(t.kind==="Devices"&&!t.enc&&!t.upd&&(t.signin==="Yes"||t.signin==="Don't know")){t.enc=t.signin;t.upd=t.signin;}});}
function deviceSignin(t){var e=t.enc,u=t.upd;
  if(e==="No"||e==="Some of them"||u==="No")return "No";
  if(e==="Yes"&&u==="Yes")return "Yes";
  if(e&&u)return "Don't know";
  return "";}
// An app on our computers has no account to ask about (register v2.2, kept in v2.3).
function essentialsDone(t){return answered(t)&&!!t.signin&&!!t.copy&&(dev(t)||((app(t)||!!t.account)&&!!t.admins))&&!!t.depend;}
function stepCounts(){var n=state.tools.length,a=state.tools.filter(essentialsDone).length,start=state.step===0;
  var s1=document.querySelector("#nav1 .sub"),s2=document.querySelector("#nav2 .sub");
  // Not on the start screen: there the state may be the example, not the person's list (journey review).
  if(s1)s1.textContent=n&&!start?"Tools: "+n+" chosen":"Tick what you use";
  if(s2)s2.textContent=n&&!start?a+" of "+n+" answered":"For each tool";
  // 9 Dec, Paul's test of 3.8.0 (W48-19): "See what to do now" waits until one tool is fully answered, as there is
  // nothing to show before then. It appears in place as the answers come in (the Next button and the step bar stay).
  ["toResults","qfResults"].forEach(function(id){var b=document.getElementById(id);if(b)b.hidden=!a;});}
function renderStart(){
  view.querySelectorAll("details[data-fold1]").forEach(function(d){FOLD1[d.dataset.fold1]=d.open;});
  var own=state.mode!=="example"&&state.tools.length?state:ownSaved(),n=own?own.tools.length:0,a=own?own.tools.filter(essentialsDone).length:0;
  // 9 Dec design review (W48-19, item 9): the slogan is this screen's h1 (it was the page's on every screen), then two
  // sentences and the buttons, on the first screen of a phone. Start and See an example first keep the same weight
  // (Paul, 9 Dec 2026). The header's third line ("List your software and devices...") is not repeated here.
  var h='<section class="hero stack" aria-labelledby="startH"><h1 id="startH">Stay in command of your technology</h1>'+
    '<p class="tagline">A plain check of the software and devices your organisation relies on.</p>'+
    // Phase 5c (8 Dec 2026 amendment of 11a): first results after the five key tools, about 3 minutes each (timeFor), so
    // "about 15 minutes", not the review's suggested 10. Welcome back still says what is left.
    (own?'<p><b>Welcome back.</b> '+a+' of '+n+' tool'+(n===1?"":"s")+' answered in this browser. About 3 minutes a tool'+(n-a?": the "+(n-a)+" tool"+(n-a===1?"":"s")+" still to answer take"+(n-a===1?"s ":" ")+timeFor(n-a):", and every tool on your list is answered")+'. You can stop and carry on later.</p>'+
      '<div class="row"><button type="button" class="btn primary" id="carryOn">Carry on where you left off</button>':
      '<p>'+FIRST_RESULTS+'</p><div class="row startbtns">')+
    (own?'<button type="button" class="btn" id="startNew" data-umami-event="start-own" data-umami-event-place="start-new-list">Start a new list</button>':'<button type="button" class="btn primary" id="startNew" data-umami-event="start-own" data-umami-event-place="start">Start</button>')+
    '<button type="button" class="btn'+(own?"":" primary")+'" id="seeExample">See an example first <span class="btnnote">(2 minutes, nothing to fill in)</span></button></div>'+
    // Who it is set up for is chosen already, and says so; changing it is one tap away, folded (Paul, 9 Dec 2026).
    (own?"":'<details class="setup" data-fold1="setup"'+(FOLD1.setup?" open":"")+'><summary><span id="setFor"><b>Set up for:</b> '+esc(orgSummary())+'.</span> <span class="chg">Not right? Change this.</span><span class="chgdone">Done</span></summary><div class="stack setupin">'+orgFields()+'</div></details>')+
    '</section>'+previewHtml()+
    // A saved file and the spreadsheet: one line of links.
    '<p class="small muted startlinks"><input type="file" id="openFile0" class="vh" accept=".json,application/json"><label class="linklabel" for="openFile0">Open a saved file</label><span id="fileStatus" class="toast" role="status" aria-live="polite"></span> <span>Prefer a spreadsheet? Download the same check: '+DOWNLOADS+'.</span></p>';
  view.innerHTML=h;
  if(!own)bindOrg();
  var co=document.getElementById("carryOn");if(co)co.addEventListener("click",function(){state=own;RESUME=own.step>0?own.step:RESUME;go(RESUME);});
  document.getElementById("startNew").addEventListener("click",function(){if(own)openClear();else{state=blank();state.mode="own";go(2);}});
  document.getElementById("seeExample").addEventListener("click",function(){state=example();go(4);});
  bindOpenFile(document.getElementById("openFile0"),document.getElementById("fileStatus"));
}
// 9 Dec design review (W48-19, item 9): what you get at the end, as the five rows the results use (no map): one made-up
// tool, Shared files, its five checks and what to do. Read as a list, the same as the results.
function previewHtml(){
  var L=[["safety","Green"],["control","Green"],["exit","Red"],["value","Green"],["mission","Amber"]],W={Green:"OK",Amber:"Check",Red:"Problem"};
  return '<section class="preview stack" aria-labelledby="getH"><h2 id="getH">What you get at the end</h2>'+
    '<p class="toolname"><b>Shared files</b> <span class="muted small">a made-up tool</span></p>'+
    checksHtml(L.map(function(x){return {k:x[0],v:x[1]};}),function(v){return W[v];})+
    '<p><span class="muted">What to do:</span> <b>'+esc(YEAR)+'</b></p>'+
    '<p class="small muted">Each tool\'s five checks and what to do, and a map of where your information is kept.</p></section>';
}
// W48-19 review (start screen 6): the three principles, word for word, and the checks that follow from each.
function principlesHtml(){
  var P=[["Your data is yours.",checkName("exit")+", and where your information is kept."],["People make the decisions.",checkName("control")+"."],["Use what works, not what's biggest.",checkName("value")+" and "+checkName("mission")+"."]];
  return '<div class="principles"><h3>What the check is built on</h3><ul class="small">'+P.map(function(x){return '<li><b>'+esc(x[0])+'</b> <span class="muted">In the check: '+esc(x[1])+'</span></li>';}).join("")+'</ul></div>';
}
// Which of the three steps in the bar each screen belongs to.
var NAVOF={1:3,2:1,3:2,4:3};
var HOWV=false;
function renderHow(){view.innerHTML=howWorksHtml();document.getElementById("hwBack").addEventListener("click",function(){HOWV=false;render();window.scrollTo({top:0});focusHeading();});}
function showHow(){HOWV=true;render();window.scrollTo({top:0});focusHeading("#hwH");}
// 3.5 r3: what is chosen on the start screen, kept for a new list (also when only the currency changes, which does not redraw).
function keepStart(){if(state.step===0)START_CHOICE={org:state.org,loc:state.loc,home:state.home,ccy:state.ccy,ccyMine:!!state.ccyMine};}
function render(){
  // The strip under the questions (item 7) belongs to one screen.
  document.documentElement.classList.remove("sofar-on");document.documentElement.style.removeProperty("scroll-padding-bottom");
  // Who it is for, as chosen on the start screen, carries into a new list even after a look at the example.
  keepStart();
  document.getElementById("exampleBanner").hidden=state.mode!=="example"||state.step===0;
  var own=state.mode==="example"&&ownSaved(),sb=document.getElementById("startOwn");if(sb)sb.textContent=own?"Back to your list":"Start your own";
  // 3. The privacy box is one line after step 1 (Paul, 29 Sep): the claims row 28 sentence only.
  var top=document.querySelector("header.top");if(top)top.classList.toggle("compact",state.step>=2);
  // After the start screen the header is short, so a phone shows the questions sooner. The privacy
  // sentence (claims row 28) always stays (28 Oct 2026).
  if(top)top.classList.toggle("inner",state.step>=1);
  // On step 1 the link goes past "Who is this for?" to the list of tools itself.
  var sk=document.querySelector("a.skip");if(sk){sk.textContent=HOWV?"Skip to How this works":["Skip to the start","Skip to what matters","Skip to your tools","Skip to the questions","Skip to what to do"][state.step]||"Skip to the questions";sk.setAttribute("href",state.step===2&&!HOWV?(state.review&&state.mode!=="example"&&state.tools.length?"#revH":"#pickH"):"#view");}
  var pd=document.getElementById("printDate");if(pd)pd.textContent="Printed "+new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})+" from Technology Check "+document.getElementById("version").textContent+".";
  stepCounts();
  [1,2,3].forEach(function(n){var b=document.getElementById("nav"+n);if(!HOWV&&NAVOF[state.step]===n)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});
  if(HOWV)renderHow();else if(state.step===0)renderStart();else if(state.step===1)renderMatters();else if(state.step===2)renderPick();else if(state.step===3)renderAsk();else renderResults();
  if(!HOWV&&state.step>=3){view.insertAdjacentHTML("afterbegin",setLineHtml());bindSetLine();}
  // 9 Dec design review (W48-19, item 11): each screen's own heading is its h1 (the tool's name, What to do), and the
  // slogan is the start screen's h1 only. The first h2 a screen draws is made the h1, keeping its id and contents.
  // The page title (stepTitle) stays fixed for each screen, and never follows the heading.
  promoteHeading();levelHeadings();
  // Item 9: no step bar on the start screen.
  var bar=document.querySelector("nav.steps");if(bar)bar.hidden=state.step===0&&!HOWV;
  stepTitle();
  save();
  // A redraw (a step change) while the replace question is open cancels it: nothing is opened.
  if(replacePending)closeReplace();
}
// Accessibility audit M1 (9 Dec 2026): with the screen's h2 made its h1, its sections were h3, a skipped level. Each
// heading in the view takes the level its place in the outline gives it (an h3 straight under the h1 becomes an h2), and
// keeps the look of the level it was written at (class h3 or h4). Ids, classes and contents are kept.
function levelHeadings(){var hs=view.querySelectorAll("h1,h2,h3,h4,h5,h6"),stack=[];
  for(var i=0;i<hs.length;i++){var h=hs[i],L=+h.tagName.charAt(1);
    if(h.dataset.was)L=+h.dataset.was;
    while(stack.length&&stack[stack.length-1]>=L)stack.pop();stack.push(L);var want=Math.min(stack.length,6);
    if(want===+h.tagName.charAt(1))continue;
    var n=document.createElement("h"+want);for(var k=0;k<h.attributes.length;k++)n.setAttribute(h.attributes[k].name,h.attributes[k].value);
    n.dataset.was=String(L);if(L>want)n.classList.add("h"+L);while(h.firstChild)n.appendChild(h.firstChild);h.parentNode.replaceChild(n,h);}}
function promoteHeading(){if(view.querySelector("h1"))return;var h=view.querySelector("h2");if(!h)return;var n=document.createElement("h1");
  for(var k=0;k<h.attributes.length;k++)n.setAttribute(h.attributes[k].name,h.attributes[k].value);while(h.firstChild)n.appendChild(h.firstChild);h.parentNode.replaceChild(n,h);}
// The example is read-only (Paul, 29 Sep): changes are stopped before they happen (see exampleGuard),
// so nothing here turns the example into someone's own list.
function leaveExample(){}

// ---------- Step 1 ----------
var ASK="Quick question for everyone: what tools are you using for work?\n\nInclude free apps, AI tools such as ChatGPT or note-takers, WhatsApp groups, anything on your own phone or laptop, and anything you signed up for yourself.\n\nThere are no wrong answers. We just want to know what we have.";
// Step 1's folds stay as they were when the page is redrawn, for example after a change of location.
var FOLD1={};
// The tool last removed on step 1, and where it was, so it can be put back (3.5 r3, F5).
var UNDO=null;
function undoHtml(){if(!UNDO||UNDO.s!==state){UNDO=null;return "";}var had=FIELDS.some(function(f){return ["name","job","kind","key","lib","note","where","based","open","exp","loc","hq"].indexOf(f)<0&&UNDO.t[f]!==""&&UNDO.t[f]!=null;});
  return '<p class="small undo">Removed '+esc(UNDO.t.name)+(had?" and its answers":"")+'. <button type="button" class="btn small" id="undoRemove">Undo<span class="vh">: put back '+esc(UNDO.t.name)+'</span></button></p>';}
// The last "found" message in Find a tool, and the timer that writes it.
var FIND_MSG="",FIND_TIMER=null;
// The currency that follows the place: the region's, or the country's own where it has one (28 Oct 2026).
var HOME_CCY={DK:"DKK",SE:"SEK",NO:"NOK",CH:"CHF"};
function ccyDefault(loc,home){return (loc==="EU"&&HOME_CCY[home])||CCY_FOR[loc];}
// Changes the place, then sets the currency only while it is still the old default, never over one the
// person chose (ccyMine). Says so in the status line when the currency changed.
function relocate(change,focusId){
  var was=ccyDefault(state.loc||"UK",state.home),before=state.ccy;change();
  if(!state.ccyMine&&(!was||state.ccy===was))state.ccy=ccyDefault(state.loc,state.home)||state.ccy;
  save();render();var e=document.getElementById(focusId);if(e)e.focus();
  var pc=document.getElementById("orgStatus")||document.getElementById("pickCount");if(pc&&state.ccy!==before)pc.textContent="Currency for costs: "+ccyLabel()+".";
}
var CCYS=[["GBP","Pound sterling (£)"],["EUR","Euro (€)"],["USD","US dollar (US$)"],["CAD","Canadian dollar (CA$)"],["DKK","Danish krone (DKK)"],["SEK","Swedish krona (SEK)"],["NOK","Norwegian krone (NOK)"],["CHF","Swiss franc (CHF)"]];
function ccyLabel(){return (CCYS.find(function(o){return o[0]===(state.ccy||"GBP");})||CCYS[0])[1];}
// W48-19 review (job list): passwords are asked with email and files (job 1); job 7 names advertising; job 9 is the other
// everyday tools.
var JOBS=[["How do you send email, keep shared files and keep passwords?",["Email, documents and files","Passwords"]],
  ["How do you talk and meet, inside and outside the team?",["Talking and meeting"]],
  ["How do you keep in touch with SUPPORTERS and send newsletters?",["Supporters and fundraising"]],
  ["How do you take donations, payments, tickets or bookings?",["Donations, payments and events"]],
  ["How do you do the accounts, payroll and staff records?",["Money","Staff, payroll and HR"]],
  ["What runs your website and online forms?",["Websites and forms"]],
  ["Where are you on social media, and where do you advertise?",["Social media and advertising"]],
  ["Does anyone use AI tools for work, even on their own account?",["AI tools"]],
  ["What other everyday tools do you use, for tasks, notes or graphics?",["Other everyday tools","Design"]],
  ["What laptops and phones do people use for work?",["Laptops and phones"]]];
// Fix round (audience item 10): two library groups' headings follow who it is for, as the job questions do. Display only:
// the group names stay the library's keys (JOBS, BYID[...].group).
function groupName(g){var sole=SOLE(),cci=state.org==="cci";
  if(g==="Supporters and fundraising")return sole?"Clients and contacts":cci?"Audiences, supporters and fundraising":g;
  if(g==="Staff, payroll and HR")return sole?"Payroll and HR":g;
  return g;}
function farTool(t){var near=regionRank(state.loc,state.home);return (t.region==="DK"&&near.indexOf("DK")<0)||(t.region==="UK"&&state.loc!=="UK");}
// 3.5 r3 (F11): a sole trader is asked about their own work, not a team's or staff's.
var JOBS_SOLE={1:"How do you talk to and meet people?",4:"How do you do the accounts and invoices?",7:"Do you use AI tools for work?",9:"What laptops and phones do you use for work?"};
function jobQ(i){return (SOLE()&&JOBS_SOLE[i]||JOBS[i][0]).replace("SUPPORTERS",SOLE()?"clients":state.org==="cci"?"audiences":"supporters");}
// W48-19 review (phase 5a): the end of step 1. The tools chosen, grouped by job, to look over before the questions, and
// "Which could you not work for a week without?": up to five key tools, asked about first. That question is the one
// "How much do you rely on it?" asks, so a key tool's answer there is filled in as "We could not work for a week without
// it", marked "We filled this in, check it" like any other filled-in answer (the same stored value, Critical).
var TOP_MAX=5;
// Paul, 8 Dec 2026 (fix round): the start screen's time counts the list as well as the five key tools, so it says about
// 20 minutes, not timeFor(TOP_MAX)'s 15 for the key tools alone. timeFor is unchanged (the key tools' own line uses it).
// 9 Dec brand round (W48-19): the benefit first (claims row 93, word for word), then the time.
var FIRST_RESULTS="It helps you see where your data is kept, what suppliers say about AI and how hard it would be to leave. First results take about 20 minutes: list your tools, then answer for the five you rely on most. Add the rest when you can.";
var JOB_SHORT=["Email, files and passwords","Talking and meeting","Keeping in touch and newsletters","Payments, donations and bookings","Accounts, payroll and staff records","Website and forms","Social media and advertising","AI tools","Other everyday tools","Laptops and phones"];
function jobName(i){return i<0?"Added by you":SOLE()&&i===4?"Accounts and invoices":JOB_SHORT[i];}
function jobOfTool(t){var l=t.lib&&BYID[t.lib];if(!l)return -1;for(var i=0;i<JOBS.length;i++)if(JOBS[i][1].indexOf(l.group)>=0)return i;return -1;}
function topTools(){return state.tools.filter(function(t){return t.top===true;});}
// Phase 5c (Paul, 8 Dec 2026, amending 1 Nov decision 11a, decisions/2026-12-08-technology-check-review-amendments.md):
// no running total while choosing; the time is said for the key tools only.
function topTimeText(){var n=topTools().length;return n?"Your "+(n===1?"key tool":n+" key tools")+": "+timeFor(n)+".":"Choose up to five, or go on without: every tool is asked about in turn.";}
function renderReview(){
  var by={};state.tools.forEach(function(t){var j=jobOfTool(t);(by[j]=by[j]||[]).push(t);});
  var order=JOBS.map(function(x,i){return i;}).concat([-1]).filter(function(i){return by[i];});
  var h='<section class="panel stack" aria-labelledby="revH"><h2 id="revH" tabindex="-1">Your list: '+plural(state.tools.length,"tool")+'</h2>'+
    '<p class="muted">Check nothing is missing. To add or take off a tool, go back to the list.</p>'+
    '<h3 id="topQ">Which could you not work for a week without?</h3><p class="small muted" id="topHint">Choose up to five you could not manage without for a week. We ask about those first, and you can see results after them.</p>'+
    order.map(function(i){return '<div class="revjob"><h4 id="revJ'+(i+1)+'">'+esc(jobName(i))+'</h4><div class="chips" role="group" aria-labelledby="topQ revJ'+(i+1)+'">'+by[i].map(function(t){
      return '<button type="button" class="chip" data-top="'+esc(t.key)+'" aria-pressed="'+(t.top===true?"true":"false")+'"><span class="tick" aria-hidden="true"></span>'+esc(t.name)+'</button>';}).join("")+'</div></div>';}).join("")+
    '<p id="topCount" class="small" role="status" aria-live="polite"></p><p class="small"><b id="topTime">'+esc(topTimeText())+'</b></p></section>'+
    '<div class="navrow"><button type="button" class="btn" id="revBack">Back to the list</button><button type="button" class="btn primary" id="revNext">Next: questions for all your tools</button></div>'+SAVE_ROW;
  view.innerHTML=h;bindSaveRow();
  view.querySelectorAll("[data-top]").forEach(function(b){b.addEventListener("click",function(){
    var t=state.tools.find(function(x){return x.key===b.dataset.top;});if(!t)return;var st=document.getElementById("topCount");
    // At five, another is not chosen: the status line says why (the others stay pressable, not disabled).
    if(t.top!==true&&topTools().length>=TOP_MAX){st.textContent="You have chosen five. Untick one to choose "+t.name+".";return;}
    var more=keyTick(t,t.top!==true);
    save();b.setAttribute("aria-pressed",t.top===true?"true":"false");
    st.textContent=(t.top===true?"Chosen: ":"Not chosen: ")+t.name+". "+topTools().length+" of "+TOP_MAX+"."+more;
    document.getElementById("topTime").textContent=topTimeText();});});
  document.getElementById("revBack").addEventListener("click",function(){state.review=false;render();focusHeading("#pickH");});
  document.getElementById("revNext").addEventListener("click",toQuestions);
}
function topFirst(){var top=state.tools.filter(function(t){return t.top===true;});if(!top.length)return;
  // Done in place (the same array), so anything holding the list still sees it.
  // The tool being looked at stays the one looked at (Answer them, a waiting tool's button).
  var cur=state.tools[state.cur],rest=state.tools.filter(function(t){return t.top!==true;}),all=top.concat(rest);state.tools.length=0;Array.prototype.push.apply(state.tools,all);
  if(cur)state.cur=state.tools.indexOf(cur);}
// Phase 5b: the key tools come first in step 2 (the list keeps its order otherwise), after the questions for all tools.
function toQuestions(){
  topFirst();
  HOWV=false;state.review=false;state.step=3;state.howPage=false;state.grid=false;state.qmode=false;state.allPage=true;state.cur=0;UNDO=null;
  render();window.scrollTo({top:0});focusHeading("#allH");
}
// Fix round (audience item 5): the first results open at What to do, not at the list of tools still waiting.
function firstResults(){go(4);focusHeading("#todoH");}
// Fix round (audience item 14): question-first mode offers the first results too, once every key tool is answered and
// some other tool is not. It sits above the buttons, as on the tool page.
function qfQuickHtml(){var tops=topTools();if(!tops.length||!tops.every(essentialsDone))return "";
  var wait=state.tools.filter(function(x){return !essentialsDone(x);}).length;if(!wait)return "";
  return '<div class="quick" role="group" aria-labelledby="quickT"><p id="quickT"><b>Your key tools are answered.</b> You can see your first results now. The other '+plural(wait,"tool")+' will show as waiting for answers until you answer them.</p><div class="row"><button type="button" class="btn" id="quickGo">See your first results</button><span class="small muted">Or carry on with the questions.</span></div></div>';}
// Phase 5b: the quick check. After the last key tool, the first results can be seen; the others wait, and say so.
function quickHtml(i){
  var t=state.tools[i];if(!t||t.top!==true)return "";
  var later=state.tools.slice(i+1);if(later.some(function(x){return x.top===true;})||!later.length)return "";
  // Shown once every key tool is answered, so the first results always have them in.
  if(!topTools().every(essentialsDone))return "";
  var wait=state.tools.filter(function(x){return !essentialsDone(x);}).length;
  return '<div class="quick" role="group" aria-labelledby="quickT"><p id="quickT"><b>That is your last key tool.</b> You can see your first results now. '+(wait?"The other "+plural(wait,"tool")+" will show as waiting for answers until you answer them.":"")+'</p><div class="row"><button type="button" class="btn" id="quickGo">See your first results</button><span class="small muted">Or carry on with the next tool.</span></div></div>';
}
function jobProgressText(q){return q?"Showing every job that matches.":state.allJobs?"All "+JOBS.length+" jobs, on one page.":"Job "+((state.job||0)+1)+" of "+JOBS.length+".";}
function renderPick(){
  if(state.review&&state.mode!=="example"&&state.tools.length){renderReview();return;}
  var J=JOBS.length;state.job=Math.max(0,Math.min(J-1,state.job||0));var findQ=(state.findQ||"").trim();
  view.querySelectorAll("details[data-fold1]").forEach(function(d){FOLD1[d.dataset.fold1]=d.open;});
  var chosen={};state.tools.forEach(function(t){if(t.lib)chosen[t.lib]=true;});
  var customs=state.tools.filter(function(t){return !t.lib;});
  var euOpts=PLACE_OPTS.filter(function(c){return c!=="GB"&&c!=="US"&&c!=="OTHER";});
  // 3.5 r3 (F10): in the example, who it is for is the example's own and cannot be changed (it rewrote the example).
  var h=state.mode==="example"?'<p class="small muted">For: '+esc(orgSummary())+' (the example)</p>':'<details class="facts" data-fold1="org"'+(FOLD1.org?" open":"")+'><summary>For: '+esc(orgSummary())+'. <span class="chg">Not right? Change this.</span></summary><div class="s11 stack">'+orgFields()+'</div></details>';
  if(!SOLE())h+='<details class="fold" data-fold1="ask"'+(FOLD1.ask?" open":"")+'><summary>Before you start, ask your team</summary><div class="stack askfold"><p class="muted">Ask "What tools are you using for work?", not "What software does the organisation use?" People will always find tools to get their work done. Copy this message and send it round.</p>'+
    '<div class="askbox">'+esc(ASK)+'</div><div class="row"><button type="button" class="btn" id="copyAsk">Copy the message</button><span id="copied" class="toast" role="status" aria-live="polite"></span></div><textarea id="copyArea" class="copyout" readonly aria-label="Copied text" hidden></textarea></div></details>';
  h+='<section class="panel stack" aria-labelledby="pickH"><div class="s5 stack"><h2 id="pickH" tabindex="-1">Find your tools, one job at a time</h2><p class="muted">Ten everyday jobs. Tick what you use for each, or skip it. Count free tools, personal accounts used for work, and laptops. About 3 minutes a tool when you answer the questions; you can stop and carry on later.</p></div>'+
    '<div class="s6 field"><label for="findTool">Know what you use? Find a tool</label><input type="search" id="findTool" placeholder="Type to filter the list" autocomplete="off" value="'+esc(state.findQ||"")+'"><span id="findNone" class="small muted" role="status" aria-live="polite">'+(state.findQ?esc(FIND_MSG):"")+'</span></div><div class="groups">';
  var byG={};LIB.forEach(function(g){byG[g.g]=g;});
  // W48-19 review (phase 5d): people who know their tools can see all ten jobs on one page.
  h+='<div class="row small jobmode"><p id="jobProgress">'+jobProgressText(findQ)+'</p><button type="button" class="btn ghost small" id="allJobs" aria-pressed="'+(state.allJobs?"true":"false")+'">'+(state.allJobs?"Show one job at a time":"Show all jobs on one page")+'</button></div>';
  JOBS.forEach(function(job,ji){
  h+='<section class="job" data-job="'+ji+'"'+(findQ||state.allJobs||ji===state.job?"":" hidden")+' aria-labelledby="jobH'+ji+'"><h3 id="jobH'+ji+'" tabindex="-1"><span class="vh">Job '+(ji+1)+' of '+J+': </span>'+esc(jobQ(ji))+'</h3>'+
    // W48-19 review (job list): Teams and Meet are part of a bundle ticked on job 1.
    (ji===1?'<p class="small muted jobnote">Teams, OneDrive and SharePoint count as Microsoft 365. Meet and Drive count as Google Workspace. Tick them on job 1.</p>':"");
  job[1].forEach(function(gn){var g=byG[gn];if(!g)return;
    var extra=g.items.filter(function(t){return searchOnly(t.id)||farTool(t);});
    // A group whose tools are all search-only keeps its heading, with a line saying how to add one.
    // 3.5 r3 (F14): the hint names only tools from near you, and a heading with nothing under it is left out.
    var nearX=extra.filter(function(t){return !farTool(t);}),allExtra=extra.length===g.items.length,names=nearX.map(function(t){return t.name.replace(/ \(.*\)$/,"");}).join(", ");
    var shown=g.items.filter(function(t){return !(searchOnly(t.id)||farTool(t))||chosen[t.id];}).length;
    h+='<div class="group"'+(!shown&&!nearX.length?' data-empty="1"'+(findQ?"":" hidden"):"")+'><h3 id="jobG'+ji+'-'+esc(gn).replace(/[^A-Za-z0-9]/g,"")+'">'+esc(groupName(g.g))+'</h3><div class="chips" role="group" aria-labelledby="jobH'+ji+' jobG'+ji+'-'+esc(gn).replace(/[^A-Za-z0-9]/g,"")+'">';
    function chip(t){var more=searchOnly(t.id)||farTool(t);return '<button type="button" class="chip"'+(more?' data-more="1"'+(chosen[t.id]?"":" hidden"):"")+' data-find="'+esc((t.name+" "+libName(t)+" "+(t.job||"")+" "+(ALIASES[t.id]||"")).trim().toLowerCase())+'" data-lib="'+t.id+'" aria-pressed="'+(chosen[t.id]?"true":"false")+'"><span class="tick" aria-hidden="true"></span>'+esc(libName(t))+'</button>';}
    // W48-19 review (job list): tools mainly used in another part of Europe come after the rest, under "Also listed". The
    // order within each is the library's: there is no measure of how common each tool is to sort by.
    var near=regionRank(state.loc,state.home),also=function(t){var r=t.region||"Global";return r!=="Global"&&near.indexOf(r)<0&&!farTool(t);};
    var its=byRegion(g.items,state.loc,state.home),al=its.filter(also),alShown=al.some(function(t){return !(searchOnly(t.id)||farTool(t))||chosen[t.id];});
    h+=its.filter(function(t){return !also(t);}).map(chip).join("");
    if(al.length)h+='</div><p class="small muted alsohead"'+(alShown||findQ?"":" hidden")+'>Also listed: tools mainly used in Europe</p><div class="chips also">'+al.map(chip).join("");
    h+='</div>'+(!nearX.length?"":allExtra?'<p class="small muted groupmore">Such as '+esc(names)+': type a name in Find a tool.</p>':'<p class="small muted groupmore">More, such as '+esc(names)+': type a name in Find a tool.</p>')+'</div>';
  });
  h+='</section>';});
  // 9 Dec design review (W48-19, item 5): one filled button a screen. "Next job" while there are jobs to go; then the way on.
  var askMain=!!(findQ||state.allJobs||state.job===J-1);
  h+='<div class="row jobnav"'+(findQ||state.allJobs?" hidden":"")+'>'+(state.job>0?'<button type="button" class="btn" id="jobPrev">Previous job</button>':"")+(state.job<J-1?'<button type="button" class="btn" id="jobSkip">Skip</button><button type="button" class="btn'+(askMain?"":" primary")+'" id="jobNext">Next job ('+(state.job+2)+' of '+J+')</button>':"")+'</div>';
  // W48-19 review (bug 4): "Added Microsoft 365. 1 tool chosen" and Undo are below the chips and the job buttons, so a
  // message appearing never pushes the chips down under the next tap.
  h+='<p id="pickCount" class="small" role="status" aria-live="polite"></p>'+undoHtml();
  h+='</div><div class="s7 stack"><h3>Something else for this job?</h3>'+
     '<div class="addrow"><div class="field"><label for="newName">Tool name</label><input type="text" id="newName" placeholder="For example: Volunteer rota spreadsheet"><span id="newNameErr" class="small err" role="status"></span></div>'+
     '<div class="field"><label for="newJob">What you use it for</label><input type="text" id="newJob" placeholder="For example: volunteer shifts" value=""></div>'+
     '<div class="s8 field"><button type="button" class="btn" id="addTool">Add tool</button></div></div>';
  if(customs.length)h+='<div class="chips">'+customs.map(function(t){return '<span class="s9 chip">'+esc(t.name)+' <button type="button" class="s10 btn ghost small" data-remove="'+esc(t.key)+'" aria-label="Remove '+esc(t.name)+'">Remove</button></span>';}).join("")+'</div>';
  h+='</div></section><div class="navrow"><span class="muted small">'+state.tools.length+' tool'+(state.tools.length===1?"":"s")+' listed'+(state.tools.length?". You can stop and carry on later.":"")+'</span><button type="button" class="btn'+(askMain?" primary":"")+'" id="toAsk"'+(state.tools.length?"":" disabled")+'>Next: answer the questions</button></div>';
  view.innerHTML=h+(state.tools.length?SAVE_ROW:OPEN_ROW);
  bindSaveRow();
  var ca=document.getElementById("copyAsk");if(ca)ca.addEventListener("click",function(){copy(ASK);});
  bindPick();if(state.mode!=="example")bindOrg();
  function toJob(n){state.job=n;state.findQ="";render();var hh=document.getElementById("jobH"+n);if(hh)hh.focus();}
  var jp=document.getElementById("jobPrev");if(jp)jp.addEventListener("click",function(){toJob(state.job-1);});
  var js=document.getElementById("jobSkip");if(js)js.addEventListener("click",function(){toJob(state.job+1);});
  var jn=document.getElementById("jobNext");if(jn)jn.addEventListener("click",function(){toJob(state.job+1);});
  // W48-19 review (phase 5a): your own list is looked over first, with the key tools; the example goes straight on.
  var aj=document.getElementById("allJobs");if(aj)aj.addEventListener("click",function(){state.allJobs=!state.allJobs;if(!state.allJobs)state.findQ="";render();var b=document.getElementById("allJobs");if(b)b.focus();});
  document.getElementById("toAsk").addEventListener("click",function(){if(state.mode==="example"){go(3);return;}UNDO=null;state.review=true;render();window.scrollTo({top:0});focusHeading("#revH");});
}
// Step 1: who this is for (moved from the list of tools, 3.0), then what matters and how we work.
// Who this is for: organisation type, place and currency. On the start screen and, folded, above the list (3.1).
function orgFields(){
  var euOpts=PLACE_OPTS.filter(function(c){return c!=="GB"&&c!=="US"&&c!=="OTHER";});
  // Walk-through (9 Dec 2026): "EU or EEA, country not stated" first, then the countries A to Z (Ireland had been first,
  // so it looked chosen). The order only: the stored value (state.home) is as before. Its default when Europe is chosen
// follows the browser's language region where that is in the list (browserCountry, 9 Dec fix round).
  euOpts=euOpts.filter(function(c){return c==="EU";}).concat(euOpts.filter(function(c){return c!=="EU";}).sort(function(a,b){return String(PLACE[a]).localeCompare(String(PLACE[b]),"en-GB");}));
  var h=
    '<fieldset class="q"><legend>Who is this for?</legend>'+radios("org",ORGS.map(function(o){return o[0];}),state.org,ORGS.map(function(o){return o[1];}))+'</fieldset>'+
    '<fieldset class="q"><legend>Where are you based?</legend>'+radios("loc",LOCS.map(function(o){return o[0];}),state.loc||"UK",LOCS.map(function(o){return o[1];}))+'</fieldset>'+
    (state.loc==="EU"?'<div class="s3 field"><label for="home">Which country? We suggest tools from there.</label><select id="home">'+euOpts.map(function(c){return '<option value="'+c+'"'+((state.home||"EU")===c?" selected":"")+'>'+esc(PLACE[c])+'</option>';}).join("")+'</select></div>':"")+
    OUTSIDE_NOTE();
  // Step 1 is shorter (28 Oct 2026): the currency is folded, since it follows the location and is used
  // only for costs; "Open a saved file" is on the start screen; asking the team is folded, and not
  // shown to sole traders.
  h+='<details class="facts" data-fold1="ccy"'+(FOLD1.ccy?" open":"")+'><summary id="ccySum">More detail (optional: the currency for costs, now '+esc(ccyLabel())+')</summary><div class="s11 s3 field"><label for="ccy">Currency for costs</label><select id="ccy">'+CCYS.map(function(o){return '<option value="'+o[0]+'"'+((state.ccy||"GBP")===o[0]?" selected":"")+'>'+o[1]+'</option>';}).join("")+'</select><span class="small muted">It follows where you are based. Use one currency for the whole register. The check does not convert between currencies.</span></div></details>';
  h+='<p id="orgStatus" class="small" role="status" aria-live="polite"></p>';
  return h;
}
// 9 Dec fix round (W48-19, walk-through item 5): in Europe, the country chosen is named ("Denmark"), not "Europe".
function orgSummary(){var o=ORGS.find(function(x){return x[0]===state.org;}),l=LOCS.find(function(x){return x[0]===state.loc;});
  var place=state.loc==="EU"&&state.home&&state.home!=="EU"&&PLACE[state.home]?PLACE[state.home]:(l?l[1]:"");return (o?o[1]:"")+", "+place;}
// 9 Dec fix round (W48-19, walk-through items 1 and 3): who the check is set up for, on every step after the first, so
// a sole trader or a cultural organisation who skipped the set-up sees why the words say "trustees". The button opens
// the set-up choices at the top of step 1. Read in this browser only; it is not in the page title (stepTitle).
function setLineHtml(){
  // The example's set-up is fixed, and its banner already says it is a charity.
  if(state.mode==="example")return "";
  return '<p class="small muted setline" id="setLine">For: '+esc(orgSummary())+'. <button type="button" class="linkbtn" id="setChange">Not right? Change this.</button></p>';}
function bindSetLine(){var b=document.getElementById("setChange");if(!b)return;b.addEventListener("click",function(){FOLD1.org=true;go(2);
  var f=view.querySelector('details[data-fold1="org"]');if(f){f.open=true;var s=f.querySelector("summary");s.focus({preventScroll:true});s.scrollIntoView({block:"start"});}});}
// Item 5: when Europe is chosen and no country is stored yet, the region of the browser's first language (for example
// da-DK) is chosen as the country, if it is in the list; otherwise "EU or EEA, country not stated", as before. It is
// read in this browser and saved there like any choice; it is never sent, and the person can change it in the list.
// A language's region is not where someone lives (Swedish in Finland gives Sweden), so it is shown, by name.
function browserCountry(){try{var l=(navigator.languages&&navigator.languages[0])||navigator.language||"",m=/^[a-z]{2,3}-([a-z]{2})$/i.exec(l);
  if(m){var c=m[1].toUpperCase();if(PLACE_OPTS.indexOf(c)>=0&&["GB","US","OTHER","EU"].indexOf(c)<0)return c;}}catch(e){}return "EU";}
function bindOrg(){
  // A currency the person chose stays when they change the location (28 Oct 2026).
  document.getElementById("ccy").addEventListener("change",function(e){state.ccy=e.target.value;state.ccyMine=true;keepStart();save();var cs=document.getElementById("ccySum");if(cs)cs.textContent="More detail (optional: the currency for costs, now "+ccyLabel()+")";var pc=document.getElementById("orgStatus")||document.getElementById("pickCount");if(pc)pc.textContent="Currency for costs: "+ccyLabel()+".";});
  // The country is redrawn too: it can change the currency, and the map's office (28 Oct 2026).
  var hm=document.getElementById("home");if(hm)hm.addEventListener("change",function(e){var v=e.target.value;relocate(function(){state.home=v;},"home");});
  view.querySelectorAll('input[name="org"]').forEach(function(r){r.addEventListener("change",function(){state.org=r.value;save();render();var e=document.getElementById(r.id);if(e)e.focus();var os=document.getElementById("orgStatus");if(os)setTimeout(function(){os.textContent="Who it is for: "+(ORGS.find(function(o){return o[0]===state.org;})||["",""])[1]+".";},50);});});
  view.querySelectorAll('input[name="loc"]').forEach(function(r){r.addEventListener("change",function(){relocate(function(){state.loc=r.value;
    state.home=r.value==="UK"?"GB":r.value==="EU"?(state.home&&PLACE[state.home]&&state.home!=="GB"&&state.home!=="US"&&state.home!=="EU"?state.home:browserCountry()):r.value;},r.id);});});
}
// What matters to us (3.1, Paul 1 Dec 2026): offered after the results, to put the actions in order.
function renderMatters(){
  var h=(state.mode==="example"?'<p class="note">This is the example. Try choosing what matters: the actions are put in that order. Nothing here is saved.</p>':"")+mattersHtml()+'<div class="navrow"><button type="button" class="btn ghost" id="toHow">How this works</button><button type="button" class="btn primary" id="toResultsM">Show my actions</button></div>';
  view.innerHTML=h;
  bindMatters();
  document.getElementById("toResultsM").addEventListener("click",function(){FROM_MATTERS=true;go(4);});
  document.getElementById("toHow").addEventListener("click",showHow);
}
function bindPick(){
  var ft=document.getElementById("findTool");
  function filterTools(typed){var qv=ft.value.trim().toLowerCase(),hits=0;state.findQ=ft.value;
    var jobsAfter=function(){view.querySelectorAll(".job").forEach(function(j){j.hidden=qv?!j.querySelector("[data-lib]:not([hidden])"):!state.allJobs&&+j.dataset.job!==state.job;});};
    var jpg=document.getElementById("jobProgress");if(jpg)jpg.textContent=jobProgressText(qv);
    var jnv=view.querySelector(".jobnav");if(jnv)jnv.hidden=!!qv||!!state.allJobs;
    view.querySelectorAll(".group").forEach(function(g){var any=false;g.querySelectorAll("[data-lib]").forEach(function(c){var show=qv?c.dataset.find.indexOf(qv)>=0:(!c.dataset.more||c.getAttribute("aria-pressed")==="true");c.hidden=!show;if(show){any=true;hits++;}});g.hidden=qv?!any:!!g.dataset.empty;var gm=g.querySelector(".groupmore");if(gm)gm.hidden=!!qv;var ah=g.querySelector(".alsohead");if(ah)ah.hidden=!ah.nextElementSibling.querySelector("[data-lib]:not([hidden])");});
    jobsAfter();
    // The number found is announced too, so a screen-reader user knows the list changed (28 Oct 2026).
    // A redraw after ticking a chip does not write it again, so "found" is not announced twice; while
    // typing, it waits until the person pauses (1 Nov 2026).
    var msg=!qv?"":!hits?'Nothing called "'+ft.value.trim()+'" in the list. Add it under "Something else for this job?" below.':hits+" tool"+(hits===1?"":"s")+" found.";
    if(typed){clearTimeout(FIND_TIMER);FIND_TIMER=setTimeout(function(){var none=document.getElementById("findNone");if(none)none.textContent=msg;FIND_MSG=msg;},500);}
    if(qv&&!hits){var nn=document.getElementById("newName");if(nn&&!nn.value)nn.value=ft.value.trim();}}
  ft.addEventListener("input",function(){filterTools(true);});if(ft.value)filterTools(false);
  view.querySelectorAll("[data-lib]").forEach(function(b){b.addEventListener("click",function(){
    var id=b.dataset.lib,idx=state.tools.findIndex(function(t){return t.lib===id;});
    // 3.5 r3 (F5): a removed tool can be put back with its answers, until the next step; ticking it again does the same.
    if(idx>=0){UNDO={t:state.tools.splice(idx,1)[0],i:idx,s:state};}
    else if(UNDO&&UNDO.s===state&&UNDO.t.lib===id){state.tools.splice(Math.min(UNDO.i,state.tools.length),0,UNDO.t);UNDO=null;}
    else{state.tools.push(fromLib(BYID[id]));applyDefaults(state.tools[state.tools.length-1]);}
    leaveExample();state.cur=0;render();
    var again=view.querySelector('[data-lib="'+id+'"]');if(again)again.focus();
    // The time estimate rides on this one announcement, so it is heard no more often than the count.
    announceCount(idx>=0?"Removed":"Added",libName(BYID[id]));
  });});
  view.querySelectorAll("[data-remove]").forEach(function(b){b.addEventListener("click",function(){
    var idx=state.tools.findIndex(function(t){return t.key===b.dataset.remove;});if(idx<0)return;UNDO={t:state.tools.splice(idx,1)[0],i:idx,s:state};render();document.getElementById("newName").focus();announceCount("Removed",UNDO.t.name);});});
  var un=document.getElementById("undoRemove");if(un)un.addEventListener("click",function(){if(!UNDO||UNDO.s!==state){UNDO=null;return;}var u=UNDO;UNDO=null;state.tools.splice(Math.min(u.i,state.tools.length),0,u.t);render();
    var c=u.t.lib&&view.querySelector('[data-lib="'+u.t.lib+'"]');(c||document.getElementById("newName")).focus();announceCount("Put back",u.t.name+" with its answers");});
  document.getElementById("addTool").addEventListener("click",function(){
    var n=document.getElementById("newName").value.trim(),nm=document.getElementById("newName");if(!n){nm.setAttribute("aria-invalid","true");nm.setAttribute("aria-describedby","newNameErr");var er=document.getElementById("newNameErr");if(er)er.textContent="Type the tool's name first.";nm.focus();return;}
    state.tools.push(fromLib({name:n,job:document.getElementById("newJob").value.trim()}));applyDefaults(state.tools[state.tools.length-1]);leaveExample();render();document.getElementById("newName").focus();announceCount("Added",n);
  });
}

// ---------- Step 2: the all-tools grid was retired in 3.8.0 ----------
// 9 Dec design review (W48-19, item 16; Paul, 9 Dec 2026): one tool at a time, and question-first ("Other ways to
// answer"), are the two ways to answer. A list or file saved with state.grid set still opens: the flag is ignored and
// cleared (renderAsk), and nothing it held is lost (the grid edited the same answers as the tool pages).

// ---------- Step 2 ----------
function pdotLabel(x){return (essentialsDone(x)?'<span aria-hidden="true">✓ </span><span class="vh">Answered: </span>':"")+esc(x.name);}
// The questions page's "So far" lights and reasons, as before 3.1. Not on screen now; the scenario tests read them.
function lightsRow(t){
  var a=action(t);
  return '<span class="muted">So far:</span>'+light(safety(t),checkName("safety"))+light(control(t),checkName("control"))+light(exitL(t),checkName("exit"))+light(t.value,checkName("value"))+light(mission(t),checkName("mission"))+
    (a?'<span class="small"><b>'+(a==="Keep"?"No action needed":"Suggested: "+esc(ACT(a)))+'</b></span>':"");
}
function whyList(t){
  var w=why(t),all=[].concat(w.safety,w.control,w.exit,w.mission);
  return all.length?'<ul class="why">'+all.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>':"";
}
// 9 Dec design review (W48-19, item 8): under the questions, every tool on the list (a tick on each one answered) and the
// other ways to answer, as links. They were above the first question.
// The count of tools answered is said here, where it can be seen (the step bar's own count is for screen readers).
function allToolsText(n){return "All "+plural(n,"tool")+", "+state.tools.filter(essentialsDone).length+" answered";}
function cardMoreHtml(i,n){
  return '<div class="cardmore stack"><nav aria-labelledby="allToolsL"><p class="small muted" id="allToolsL">'+allToolsText(n)+'</p><ul class="progress" aria-label="Your tools">'+state.tools.map(function(x,j){
    return '<li><button type="button" class="pdot'+(essentialsDone(x)?" done":"")+'" data-jump="'+j+'"'+(j===i?' aria-current="true"':"")+'>'+pdotLabel(x)+'</button></li>';}).join("")+'</ul></nav>'+
    '<div role="group" aria-labelledby="otherL"><p class="small muted" id="otherL">Other ways to answer</p><ul class="links small">'+
    (n>1?'<li><button type="button" class="linkbtn" id="toQF">One question at a time, for all tools</button></li>':"")+
    '<li><button type="button" class="linkbtn" id="toAllQ">Questions for all your tools</button> <span class="muted">(asked once)</span></li><li><button type="button" class="linkbtn" id="toHowW">'+(SOLE()?"How I work":"How we work")+'</button> <span class="muted">(four questions, asked after the last tool)</span></li></ul></div></div>';}
// 3.5 r3 (F13): "Tool 2 of 3. Answered. 1 of 3 answered.", the same count as the step bar.
// W48-19 review (bug 5): the header moves with each answer: "Tool 1 of 18. 3 of 8 questions answered. 0 of 18 tools answered."
// It counts the questions on the tool's page (not More questions); a tool is Answered once its essentials are, as before.
function askFields(t){var d=dev(t),loc=app(t),custom=!t.lib&&!d&&!loc;
  return (t.lib?[]:["kind"]).concat(loc?[]:["account"],["admins","depend","data"],d?["enc","upd"]:["signin"],!d&&!loc&&t.signin==="Yes"?["recovery"]:[],["copy"],custom?["exp","where","based"]:[],["value","fits"]);}
// W48-19 review (phase 3): the tool's five checks at the top of its questions, as the answers come in. Worked out by
// scoring.js's own functions; a check shows "not answered yet" until its own questions on this page are answered, so
// a blank is never shown as a Problem the person did not give (the results score only finished tools, as before).
function liveVals(t){
  if(!answered(t))return ["","","","",""];
  var ctl=t.admins&&(app(t)||t.account)?control(t):"",ex=t.copy&&(dev(t)||app(t)||t.lib||t.exp)?exitL(t):"";
  return [safety(t),ctl,ex,t.value||"",mission(t)];
}
function liveWord(v){return v==="Green"?"OK":v==="Amber"?"Check":v==="Red"?"Problem":v==="Not checked"?"Not checked":"not answered yet";}
// 9 Dec design review (W48-19, item 6): the five checks are drawn one way: a short list of shape, name and word. The shape
// carries the colour (circle OK, triangle Check, square Problem, a dashed ring for not checked or not answered); the name
// and the word are always there, so colour is never the only sign.
function shape(v,extra){var c=v==="Green"?"ok":v==="Amber"?"warn":v==="Red"?"bad":"none";
  return '<svg class="mk5 '+c+(extra?" "+extra:"")+'" viewBox="0 0 16 16" aria-hidden="true" focusable="false">'+(c==="ok"?'<circle cx="8" cy="8" r="7"/>':c==="warn"?'<path d="M8 1.2 15.6 14.6H.4Z"/>':c==="bad"?'<rect x="1.4" y="1.4" width="13.2" height="13.2" rx="1.5"/>':'<circle cx="8" cy="8" r="6.2"/>')+'</svg>';}
// rows: [{k: the check, v: its value, u: rests on an answer we filled in}]; word: the word for a value (liveWord by default).
function checksHtml(rows,word){word=word||liveWord;
  return '<ul class="checks">'+rows.map(function(x){var c=x.v==="Green"?"ok":x.v==="Amber"?"warn":x.v==="Red"?"bad":"none";
    return '<li class="chk '+c+(x.u?" unconf":"")+'">'+shape(x.v)+'<span class="cname">'+esc(checkName(x.k))+'</span><span class="vh">: </span><span class="cword">'+esc(word(x.v))+(x.u?' <span class="uc">('+UNCONF+')</span>':"")+'</span></li>';}).join("")+'</ul>';}
// The first time a Problem appears (in this visit), one line says what it means, on that tool.
var LIVE={key:"",vals:null},PROBLEM_KEY=null,LIVE_OF=null;
// All of this belongs to one list: a new list (the example, Start your own, an opened file, Delete all) starts it again.
function liveSync(){if(LIVE_OF===state)return;LIVE_OF=state;LIVE={key:"",vals:null};PROBLEM_KEY=null;SAVE_SEEN=null;SAVE_SHOW=false;}
function liveReason(t,vals){var i=vals.indexOf("Red");if(i<0)return "";var k=CHECKS[i][0],w=why(t);
  return k==="value"?"You said it is hardly used, or you cannot afford it.":(w[k]||[])[0]||"";}
function liveHtml(t){
  liveSync();var v=liveVals(t);if(PROBLEM_KEY===null&&v.indexOf("Red")>=0)PROBLEM_KEY=t.key;
  // W48-19 review (phase 6): a check shown that depends on an answer we filled in says so, with a way to go to it.
  // Paul, 8 Dec 2026 (fix round): "Go to the answers we filled in", naming the questions still to confirm.
  var pc=preChecks(t),uc=CHECKS.filter(function(c,i){return v[i]&&v[i]!=="Not checked"&&pc[c[0]];}),un=uc.length,
    qs=uc.map(function(c){return pc[c[0]];}).filter(function(f,i,a){return a.indexOf(f)===i;}).map(function(f){return qName(t,f);});
  // 9 Dec fix round (W48-19, walk-through item 6): until one check has a value, one short line, so the first question
  // sits higher; the five rows come with the first answer that sets a check.
  if(!v.some(function(x){return !!x;}))return '<p class="small muted livehead" id="noChecks">The five checks appear here as you answer.</p>';
  return '<p class="small muted livehead">The five checks so far</p>'+checksHtml(CHECKS.map(function(c,i){var x=v[i];return {k:c[0],v:x,u:!!(x&&x!=="Not checked"&&pc[c[0]])};}))+
    (un?'<p class="small" id="uncLive"><button type="button" class="linkbtn" data-confirm="'+esc(t.key)+'">Go to the answers we filled in</button><span class="muted"> '+(un===1?"One check depends":"Some checks depend")+' on '+(qs.length===1?"it":"them")+': '+esc(qs.join("; "))+'.</span></p>':"")+
    (PROBLEM_KEY===t.key&&v.indexOf("Red")>=0?'<p class="small problemnote"><b>'+esc(checkName(CHECKS[v.indexOf("Red")][0]))+':</b> '+esc(liveReason(t,v))+'</p>':"");
}
// Said once per change, politely, only when a check's value changes (not on every key press), and never on arrival.
function liveUpdate(t,later){
  liveSync();var v=liveVals(t),box=document.getElementById("liveLights");
  if(box){var html=liveHtml(t);if(box.innerHTML!==html)box.innerHTML=html;}
  var sf=view.querySelector("details.moredetail .sumflag");if(sf){var fx=sumFlag(t);if(sf.textContent!==fx)sf.textContent=fx;}
  var msg="",vis="";
  if(LIVE.key===t.key&&LIVE.vals){var ch=[],cv=[];v.forEach(function(x,i){if(x&&x!==LIVE.vals[i]){ch.push(checkName(CHECKS[i][0])+" now shows "+liveWord(x)+".");
      // 9 Dec fix round (W48-19, walk-through item 4): the strip shows only checks that changed and have a value (OK,
      // Check or Problem), as "is now". The screen-reader sentence (msg) is as it was.
      if(x==="Green"||x==="Amber"||x==="Red")cv.push(checkName(CHECKS[i][0])+" is now "+liveWord(x)+".");}});msg=ch.join(" ");vis=cv.join(" ");
    if(msg&&PROBLEM_KEY===t.key&&v.indexOf("Red")>=0&&LIVE.vals.indexOf("Red")<0){var lr=liveReason(t,v);msg+=" "+lr;if(vis)vis+=" "+lr;}};
  var was=LIVE.vals;LIVE={key:t.key,vals:v};
  if(msg)say(msg,later);
  // The strip says what this answer did, so it goes with the next answer that changes nothing it shows.
  if(vis)soFar(v,was,vis);else hideSoFar();
}
function hideSoFar(){var s=document.getElementById("soFar");if(s)s.hidden=true;document.documentElement.classList.remove("sofar-on");document.documentElement.style.removeProperty("scroll-padding-bottom");}
// 9 Dec design review (W48-19, item 7): when an answer changes a check, a strip at the foot of the screen shows the five
// shapes and the same sentence the status line says, so a sighted person sees what their answer did. The changed shape
// settles in once (not with reduced motion). The strip is hidden from screen readers: #askStatus already says it, once.
// Written as text (a tool's name is typed by the person). Nothing is counted, scored or celebrated.
function soFar(v,was,msg){var s=document.getElementById("soFar");if(!s)return;
  s.querySelector(".five").innerHTML=CHECKS.map(function(c,i){return shape(v[i],was&&v[i]!==was[i]?"changed":"");}).join("");
  document.getElementById("soFarText").textContent=msg;s.hidden=false;document.documentElement.classList.add("sofar-on");
  // Accessibility audit M2 (9 Dec 2026): the page keeps room for the strip as it is drawn (it can be taller than the
  // stylesheet's allowance), and the control in focus is moved clear of it when the strip first appears.
  var de=document.documentElement;de.style.removeProperty("scroll-padding-bottom");
  if(getComputedStyle(s).position==="sticky")de.style.setProperty("scroll-padding-bottom",(s.getBoundingClientRect().height+24)+"px");
  var a=document.activeElement;if(a&&a!==document.body&&!s.contains(a)&&view.contains(a)){var box=a.closest("label")||a,r=box.getBoundingClientRect(),sr=s.getBoundingClientRect();
    if(getComputedStyle(s).position==="sticky"&&r.bottom>sr.top-8)window.scrollBy(0,r.bottom-sr.top+16);}}
function say(msg,later){function put(){var st=document.getElementById("askStatus");if(st)st.textContent=(later&&st.textContent?st.textContent+" ":"")+msg;}if(later)setTimeout(put,150);else put();}
// W48-19 review (phase 3): after every five tools answered (in this visit), a prompt to save to a file. It does not
// stop anything: it sits above the buttons, says itself once, and goes with "Not now" or a save.
var SAVE_SEEN=null,SAVE_SHOW=false;
function savePromptCheck(later){
  liveSync();if(state.mode==="example")return;
  var a=state.tools.filter(essentialsDone).length,m=Math.floor(a/5);
  if(SAVE_SEEN===null)SAVE_SEEN=m;
  if(m>SAVE_SEEN){SAVE_SEEN=m;SAVE_SHOW=true;drawSavePrompt();say(plural(a,"tool")+" answered. Your answers are only in this browser: you can save them to a file now.",later);}
}
function drawSavePrompt(){
  liveSync();var s=document.getElementById("savePromptSlot");if(!s)return;
  if(!SAVE_SHOW){s.innerHTML="";return;}
  var a=state.tools.filter(essentialsDone).length;
  s.innerHTML='<div class="saveprompt" role="group" aria-labelledby="savePromptT"><p id="savePromptT"><b>'+plural(a,"tool")+' answered.</b> Your answers are only in this browser. Save them to a file, so you can carry on later or on another computer.</p><div class="row"><button type="button" class="btn" id="savePromptSave">Save to a file</button><button type="button" class="btn ghost" id="savePromptLater">Not now</button></div></div>';
  document.getElementById("savePromptSave").addEventListener("click",function(){saveToFile();SAVE_SHOW=false;s.innerHTML='<p class="small saveprompt done" tabindex="-1" id="savePromptDone">Saved. Look in your downloads folder.</p>';document.getElementById("savePromptDone").focus();});
  // Focus goes to the next button: Next tool, or Next question in question-first mode (fix round, a11y item 1).
  document.getElementById("savePromptLater").addEventListener("click",function(){SAVE_SHOW=false;s.innerHTML="";var nx=document.getElementById("nextT")||document.getElementById("qfNext");if(nx)nx.focus();});
}
// Fix round (audience item 7): an answer we filled in is not counted as answered until the person confirms it.
// 9 Dec design review (W48-19, item 8): "Tool 3 of 7" only (it was four counts in one sentence). What is answered shows as
// the checks above the questions, the ticks in the list of tools under them, and the step bar.
function askCount(t,i,n){return "Tool "+(i+1)+" of "+n;}
function toHowPage(){state.howPage=true;render();window.scrollTo({top:0});focusHeading("#howH");}
function renderHowWork(){
  view.innerHTML=(state.mode==="example"?'<p class="note">This is the example. Try answering: nothing here is saved.</p>':"")+howHtml()+
    '<div class="navrow"><button type="button" class="btn" id="howBack">'+(state.qmode?"Back to the last question":"Back to the last tool")+'</button><span class="row"><button type="button" class="btn ghost" id="howSkip">Skip these questions</button><button type="button" class="btn primary" id="howNext">See what to do</button></span></div>'+SAVE_ROW;
  bindHow();bindSaveRow();
  document.getElementById("howBack").addEventListener("click",function(){state.howPage=false;state.cur=state.tools.length-1;render();window.scrollTo({top:0});focusHeading(state.qmode?"#qfH":"#askH");});
  document.getElementById("howSkip").addEventListener("click",function(){state.howSeen=true;go(4);});
  document.getElementById("howNext").addEventListener("click",function(){state.howSeen=true;go(4);});
}
// W48-19 review (wording): one group of optional questions: its heading, how many questions, and what answering them unlocks.
// The title may hold markup the caller wrote (a fixed note); everything else is fixed text or escaped by the caller.
function grp(title,unlock,inner,after,before){var n=(inner.match(/<fieldset class="q"|<div class="field"/g)||[]).length;
  return '<div class="sect"><h3>'+title+' <span class="qcount">('+plural(n,"question")+')</span></h3><p class="small muted unlocks">'+unlock+'</p>'+(before||"")+'<div class="qgrid">'+inner+'</div>'+(after||"")+'</div>';}
// W48-19 review (phase 4a): questions for all tools, asked once, before the first tool. Each answer fills in the same
// answer on every tool it applies to, marked "We filled this in, check it", and each tool's own page can change it.
function allQ(k,legend,opts,why){var name="all-"+k,wid="allwhy-"+k;
  return '<fieldset class="q big"'+(why?' aria-describedby="'+wid+'"':"")+'><legend>'+esc(legend)+'</legend><div class="bigopts">'+opts.map(function(o,i){var id=name+"-"+i;
    return '<label class="bopt" for="'+id+'"><input type="radio" id="'+id+'" name="'+name+'" value="'+esc(o[0])+'"'+(allAns(k)===o[0]?" checked":"")+'><span><b>'+esc(o[1])+'</b>'+(o[2]?'<small>'+esc(o[2])+'</small>':"")+'</span></label>';}).join("")+'</div>'+(why?'<span class="hint why" id="'+wid+'">'+esc(why)+'</span>':"")+'</fieldset>';}
function allIdp(){return state.tools.some(function(t){return t.lib&&IDP[t.lib];});}
function renderAll(){
  var sole=SOLE(),sso=allAns("sso");
  var h='<section class="panel stack" aria-labelledby="allH"><h2 id="allH" tabindex="-1">Questions for all your tools</h2>'+
    '<p class="muted">Answer these once. Where you give one answer for most of your tools, we fill it in on each of them, marked “We filled this in, check it”. You can change it on any tool.</p><div class="bigqs">'+
    allQ("sso",sole?"Do you sign in to other tools with your Microsoft or Google account?":"Do people sign in to other tools with their Microsoft or Google account?",[["Most","Yes, for most tools","With a “Sign in with Microsoft” or “Sign in with Google” button"],["Some","For some tools",""],["No","No",""],[DK,"Not sure",""]],"")+
    (sso==="Most"||sso==="Some"||allIdp()?allQ("mfa",sole?"Is two-step sign-in (MFA) on for that account?":"Is two-step sign-in (MFA) on for everyone’s Microsoft or Google account?",[["Yes",sole?"Yes":"Yes, for everyone","A code from a phone app or a text, as well as the password"],["No","No, just a password",""],[DK,"Not sure",""]],sso==="Most"?"We fill this in for the Microsoft or Google account, and for the tools you sign in to with it.":"We fill this in for the Microsoft or Google account itself."):"")+
    allQ("account",sole?"Are your tools’ accounts usually work accounts, in your own trading name?":"Are your tools’ accounts usually in the organisation’s name?",[["Organisation","Yes, usually",""],["Mixed","It varies, or not sure","You answer it on each tool"]],sole?"Not your personal account, such as a personal Gmail.":"Not one person’s, such as a personal Gmail.")+
    allQ("admins",sole?"If you were ill for a month, could someone you trust get into most of your tools?":"Do two or more people have full access to most of your tools?",sole?[["Two or more","Yes, someone else can",""],["One person","No, only me",""],["Mixed","It varies, or not sure","You answer it on each tool"]]:[["Two or more","Yes, two or more",""],["One person","No, usually only one",""],["Mixed","It varies, or not sure","You answer it on each tool"]],sole?"":"Full access means they can change settings and add or remove people.")+
    '</div><p class="small muted">Laptops, phones and programs on your computers have their own questions, so nothing is filled in for them.</p><p id="allStatus" class="small" role="status" aria-live="polite"></p></section>'+
    '<div class="navrow"><button type="button" class="btn" id="allBack">Back to your list</button><button type="button" class="btn primary" id="allNext">'+(state.tools.length?"Next: "+esc(state.tools[0].name):"Next")+'</button></div>'+SAVE_ROW;
  view.innerHTML=h;bindSaveRow();
  view.querySelectorAll('input[name^="all-"]').forEach(function(r){r.addEventListener("change",function(){
    var k=r.name.slice(4);state.all=Object.assign({},state.all||{});state.all[k]=r.value;
    var n=applyAllDefaults();save();
    // The sign-in question can bring the next one; the page is redrawn with focus where it was.
    if(k==="sso"){render();var e=document.getElementById(r.id);if(e)e.focus();}
    var st=document.getElementById("allStatus");if(st)st.textContent=n?"Filled in on "+plural(n,"tool")+". Each is marked: check it on the tool’s page.":"Nothing filled in from this answer.";});});
  document.getElementById("allBack").addEventListener("click",function(){go(2);if(state.mode!=="example"&&state.tools.length){state.review=true;render();focusHeading("#revH");}});
  document.getElementById("allNext").addEventListener("click",function(){state.allPage=false;state.cur=0;render();window.scrollTo({top:0});focusHeading("#askH");});
}
// W48-19 review (phase 6): the questions on a tool's own page, in order, as data: the tool page and question-first mode
// both draw from this one list, so a question applies to the same tools, in the same words, either way. Each is the
// stored field, the question, its answers ([stored value, words, meaning]) and why it is asked; "owner" is a text box.
function toolQs(t){
  var d=dev(t),sole=SOLE(),loc=app(t),records=!!(t.lib&&BYID[t.lib]&&BYID[t.lib].group==="Money"),custom=!t.lib&&!d&&!loc;
  var people=sole?"clients":state.org==="cci"?"audiences, artists, staff and volunteers":"supporters, staff and volunteers",L=[];
  function a(f,legend,opts,why){L.push({f:f,legend:legend,opts:opts,why:why||""});}
  if(!t.lib)a("kind","What kind of tool is it?",[["Software","Online software",""],["AI tool","An AI tool",""],["Devices","Laptops or phones",""],["App on our computers",sole?"A program on my computers":"A program on our computers","No online account, such as GIMP or KeePassXC"],["Account on a platform","A social media or public page","Such as Facebook, LinkedIn or Bluesky"],["Other","Something else",""]],"");
  L.push({f:"owner",legend:"Who is responsible for it?"});
  // Fix round (audience item 10): a sole trader is not asked about "my business's" things: a work account in their own
  // trading name, or work devices, against their personal ones. The stored values are unchanged.
  if(!loc){if(d)a("account",sole?"Are they work devices, or your personal ones?":"Who owns the devices?",[["Organisation",sole?"Work devices":"The organisation's",sole?"Bought for my work":""],["Personal",sole?"My personal devices":"Staff's own",sole?"Bought for myself, and used for work too":"Used for work, but owned by the person"]],"Rules for work on personal devices matter if someone leaves.");
    else a("account","Whose name is the account in?",[["Organisation",sole?"My work account, in my trading name":"The organisation's",""],["Personal",sole?"My own personal account":"One person's (for example, a personal Gmail)",""]],sole?"A personal account mixes work with private things, and nobody else can take it over.":"If it is in one person's name and they leave, you can lose everything in it.");}
  if(d)a("admins",sole?"If you were ill for a month, could someone you trust get into them?":"If someone leaves, can another person get into their laptop or phone?",[["Two or more","Yes",""],["One person","No",""],[DK,"Not sure",""]],"");
  else if(loc)a("admins","If the person who uses it left, could someone else open the files?",[["Two or more","Yes",""],["One person","No",""],[DK,"Not sure",""]],"");
  else a("admins",sole?"If you were ill for a month, could someone you trust get into it?":"How many people can change its settings and add or remove people?",sole?[["Two or more","Yes, someone else can",""],["One person","Only me",""],[DK,"Not sure",""]]:[["Two or more","Two or more",""],["One person","Only one",""],[DK,"Not sure",""]],sole?"":"If the only person with full access is ill or leaves, nobody can reset passwords, pay the bill or get your information out.");
  a("depend","How much do you rely on it?",[["Critical",sole?"I could not work for a week without it":"We could not work for a week without it",""],["Important","It would hurt to lose it",""],["Minor",sole?"I could manage without it":"We could manage without it",""]],"");
  a("data","What do you keep in it?",[["None","Nothing about people",""],["Internal",sole?"My own work documents":"Our own documents","No names or contact details"],["Personal","People's details","Names, emails or addresses of "+people],["Sensitive","Sensitive details","Health, safeguarding, money troubles, anything about children"]],"");
  if(d){a("enc","If one is lost or stolen, is the information on it locked?",[["Yes","Yes, all of them",""],["Some of them","Only some",""],["No","No",""],[DK,"Not sure",encWay(t).hint]],"A locked (encrypted) laptop cannot be read by whoever finds it.");
    a("upd","Do they still get security updates?",[["Yes","Yes",""],["No","No",updWay(t).no],[DK,"Not sure",updWay(t).unsure]],"");}
  else{a("signin",sole?"Do you sign in with a second step, such as a code from your phone?":"Does everyone sign in with a second step, such as a code from their phone?",signinOpts(t,sole),"Called two-step sign-in (MFA). Without it, one stolen password is enough to get in."+signinFound(t));
    if(!loc&&t.signin==="Yes")a("recovery",sole?"If you lost your phone, could you or someone you trust still get in?":"If that person left or lost their phone, could someone else still get in?",[["Yes","Yes","A second person with access, or backup sign-in codes kept where someone can find them"],["No","No",""],[DK,"Not sure",""]],"");}
  a("copy","Do you keep your own copy, and have you tried getting it back?",[["Yes",sole?"Yes, and I have tried it":"Yes, and we have tried it",""],["No","No",""],[DK,"Not sure",""]],records?"For example statements"+(state.loc==="UK"?", Gift Aid schedules or payslips":" or payslips")+" downloaded and kept somewhere else.":loc?"Files copied to a backup drive or shared folder, and opened from there once.":"\"The supplier backs it up\" only counts if you know how to get it back.");
  if(custom){a("exp","Can you download a copy of everything in it?",[["Yes","Yes",""],["Partial","Some of it",""],["No","No",""],[DK,"Not sure","A blank answer counts as no"]],"");
    // 3.5 r3 (F15): for a tool typed in, where the supplier is and the two countries follow this one, not in a closed fold.
    a("where","Where is the information kept?",[[EU,"In the UK, EU or EEA","The EEA adds Norway, Iceland and Liechtenstein"],[ELSE,"Somewhere else",""],[DK,"Not sure","Check the supplier's privacy page"]],"");}
  a("value",sole?"Is it worth the money and your time?":"Is it worth the money and staff time?",[["Green","Yes","Used, and worth it"],["Amber","Partly","Another tool does the same, or the price keeps rising"],["Red","No",sole?"Hardly used, or I cannot afford it":"Hardly used, or we cannot afford it"]],"");
  a("fits","Would you be comfortable if your "+knowers()+" knew you used it?",[["Yes","Yes",""],["Needs discussion",sole?"I need to think about it":"We need to talk about it",""],["No","No",""]],"Think about how it uses your information for AI, and its record on people and the planet.");
  return L;
}
// One way to write a chosen answer, for the tool page and question-first mode alike.
function writeAnswer(t,f,v){
  t[f]=v;leaveExample();answeredPre(t,f);
  if(f==="depend")delete KEY_DEP[t.key];
  // A tool typed in that becomes a device or a program: answers filled in for other kinds of tool go.
  if(f==="kind")applyDefaults(t);
  if(f==="enc"||f==="upd")t.signin=deviceSignin(t);
  if(f==="where"&&t.loc&&(v===DK||(v===EU)!==!!UKEU[t.loc])){t.loc="";var ls=document.getElementById("loc-"+t.key);if(ls)ls.value="";}
}
// Who is responsible, on a tool's page: the text box, and the roles already used in the list as one-tap chips.
function ownerField(t){var sole=SOLE();return txt("owner",t,"Who is responsible for it?",sole?"Usually you. Write \"Me\" if so.":"A role, such as Treasurer. Leave it blank if nobody is: naming someone is the first fix.",sole?"Me":"For example: Treasurer")+roleChips(t,"owner-"+t.key);}
// W48-19 review (phase 6): once one tool has someone responsible, the roles and names already used in this list are
// offered as one-tap buttons (most used first, at most six). A sole trader is offered "Me" from the start. A button
// writes the text box as typing would (an input event), so the example stays read-only and nothing else changes.
function usedRoles(){var n={},first={},order=[];state.tools.forEach(function(t){var o=String(t.owner||"").trim();if(!o)return;var k=o.toLowerCase();if(!n[k]){n[k]=0;first[k]=o;order.push(k);}n[k]++;});
  var r=order.sort(function(a,b){return n[b]-n[a];}).map(function(k){return first[k];}).slice(0,6);
  if(SOLE()&&!r.some(function(x){return x.toLowerCase()==="me";}))r.unshift("Me");
  return r;}
function roleChips(t,forId){var r=usedRoles();if(!r.length)return "";
  // A sole trader with nothing written yet is offered "Me" as a quick answer, not as something already used.
  var w=state.tools.some(function(x){return String(x.owner||"").trim();})?"Already used in your list":"Quick answer";
  return '<div class="rolechips" role="group" aria-label="'+w+', for '+esc(t.name)+'" data-for="'+esc(forId)+'"><span class="small muted" aria-hidden="true">'+w+':</span> '+
    r.map(function(x){return '<button type="button" class="chip rchip" data-role="'+esc(x)+'">'+esc(x)+'</button>';}).join("")+'</div>';}
function bindRoleChips(root,said){root.querySelectorAll(".rolechips[data-for]").forEach(function(g){g.querySelectorAll("[data-role]").forEach(function(b){b.addEventListener("click",function(){
  var e=document.getElementById(g.dataset.for);if(!e)return;e.value=b.dataset.role;e.dispatchEvent(new Event("input",{bubbles:true}));if(said)said(b.dataset.role);});});});}
// W48-19 review (phase 6): question-first mode. One question at a time, for every tool it applies to, on one screen
// that fits a phone (the grid scrolls sideways there). The questions, their words, their answers and the tools each
// applies to all come from toolQs, the tool page's own list, and each answer is written by writeAnswer, as the tool page
// writes it: the stored values are the same either way. The key tools come first, as on the tool pages.
var QF_ORDER=["kind","owner","account","admins","depend","data","signin","enc","upd","recovery","copy","exp","where","value","fits"];
function qfList(){var q={};state.tools.forEach(function(t){toolQs(t).forEach(function(x){(q[x.f]=q[x.f]||[]).push({t:t,x:x});});});
  return QF_ORDER.filter(function(f){return q[f];}).map(function(f){return {f:f,items:q[f]};});}
// The question's own words, as most of the tools it applies to ask it (a laptop's or a program's own words show under its name).
function qfHead(items){var n={},best=null;items.forEach(function(it){n[it.x.legend]=(n[it.x.legend]||0)+1;if(!best||n[it.x.legend]>n[best.legend])best=it.x;});return best;}
function qfDone(t,f){return f==="owner"?!!String(t.owner||"").trim():!!t[f];}
// Fix round (audience item 7): the count is of this question only, and leaves out answers we filled in.
function qfCountText(qs,qi){var q=qs[qi],p=q.items.filter(function(it){return isPre(it.t,q.f);}).length,a=q.items.filter(function(it){return qfDone(it.t,q.f)&&!isPre(it.t,q.f);}).length;
  return "Question "+(qi+1)+" of "+qs.length+". This question is answered for "+a+" of "+plural(q.items.length,"tool")+"."+(p?" "+(p===1?"1 more was":p+" more were")+" filled in by us: check "+(p===1?"it":"them")+".":"");}
function qfTool(t,f,x,head){
  var key=t.key,k=esc(key),own=x.legend!==head.legend?'<span class="qfown small">'+esc(x.legend)+'</span>':"",tag=t.top===true?' <span class="small muted">(key tool)</span>':"";
  if(f==="owner")return '<div class="field qft"><label for="qfo-'+k+'">'+esc(t.name)+tag+'</label><input type="text" id="qfo-'+k+'" data-qfo="'+k+'" value="'+esc(t.owner)+'" placeholder="'+(SOLE()?"Me":"For example: Treasurer")+'">'+roleChips(t,"qfo-"+key)+'</div>';
  // What this tool's question says that the top of the screen does not (the top says only what is the same for every
  // tool here): its own reason, what we found about its plans, and an answer's meaning (where to look on this device).
  var more=!x.why?"":head.why&&x.why.indexOf(head.why)===0?x.why.slice(head.why.length).trim():x.why;
  var notes=x.opts.filter(function(o){return o[2]&&head.mean[o[0]]!==o[2];}).map(function(o){return o[1]+": "+o[2];});
  if(more)notes.unshift(more);
  var pn=preNote(t,f),nid="qfn-"+f+"-"+k,desc=(pn?"pre-"+f+"-"+k+" ":"")+(notes.length?nid:"");
  return '<fieldset class="q qft"'+(desc.trim()?' aria-describedby="'+desc.trim()+'"':"")+'><legend><b>'+esc(t.name)+'</b>'+tag+(own?" ":"")+own+(own?"":'<span class="vh">: '+esc(x.legend)+'</span>')+'</legend>'+pn+
    '<div class="opts">'+x.opts.map(function(o,i){var id="qf-"+f+"-"+k+"-"+i;
      return '<label class="opt" for="'+id+'"><input type="radio" id="'+id+'" name="'+f+'-'+k+'" value="'+esc(o[0])+'"'+(t[f]===o[0]?" checked":"")+'><span>'+esc(o[1])+'</span></label>';}).join("")+'</div>'+
    (notes.length?'<span class="hint small" id="'+nid+'">'+esc(notes.join(" "))+'</span>':"")+'</fieldset>'+
    (f==="where"?'<div class="qgrid qfplace">'+supplierPlace(t)+'</div>':"");
}
function renderQF(){
  topFirst();
  var qs=qfList(),qi=Math.max(0,qs.map(function(q){return q.f;}).indexOf(state.qf));state.qf=qs[qi].f;
  var q=qs[qi],h0=q.f==="owner"?{legend:"Who is responsible for it?",why:"",opts:[]}:qfHead(q.items),sole=SOLE();
  // The top says only what every tool here shares: the reason (what we found about one tool's plans goes under that
  // tool), and each answer's meaning where it is the same for all (a phone's "Not sure" is not a laptop's).
  var whys=q.items.map(function(it){var w=it.x.why||"",c=w.indexOf(" We found");return c>0?w.slice(0,c):w;});
  var head={legend:h0.legend,why:whys.every(function(w){return w===whys[0];})?whys[0]:"",mean:{}},meanings=[];
  h0.opts.forEach(function(o){if(o[2]&&q.items.every(function(it){return it.x.opts.some(function(p){return p[0]===o[0]&&p[2]===o[2];});})){head.mean[o[0]]=o[2];meanings.push(o);}});
  var skipped=state.tools.filter(function(t){return !q.items.some(function(it){return it.t===t;});});
  var h='<section class="panel stack qf" aria-labelledby="qfH"><div class="cardhead"><p class="small" id="qfCount">'+esc(qfCountText(qs,qi))+'</p><button type="button" class="btn ghost" id="qfPages">One tool at a time</button></div>'+
    '<h2 id="qfH" tabindex="-1">'+esc(head.legend)+'</h2>'+
    (q.f==="owner"?'<p class="muted small">'+(sole?"Usually you. Write \"Me\" if so.":"A role, such as Treasurer. Leave it blank if nobody is: naming someone is the first fix.")+'</p>':"")+
    (head.why?'<p class="muted small">'+esc(head.why)+'</p>':"")+
    (meanings.length?'<ul class="small muted qfmean">'+meanings.map(function(o){return '<li><b>'+esc(o[1])+':</b> '+esc(o[2])+'</li>';}).join("")+'</ul>':"")+
    (skipped.length?'<p class="small muted">Not asked for '+esc(skipped.map(function(t){return t.name;}).join(", "))+': it does not apply to '+(skipped.length===1?"it":"them")+'.</p>':"")+
    '<p id="askStatus" class="vh" role="status" aria-live="polite"></p><div class="qftools">'+q.items.map(function(it){return qfTool(it.t,q.f,it.x,head);}).join("")+'</div></section>'+
    '<div id="quickSlot">'+qfQuickHtml()+'</div><div id="savePromptSlot"></div><div class="navrow"><button type="button" class="btn" id="qfPrev">'+(qi===0?"Back to the list":"Previous question")+'</button><span class="row">'+(qi<qs.length-1?'<button type="button" class="btn ghost" id="qfResults"'+(state.tools.some(scored)?"":" hidden")+'>See what to do now</button>':"")+'<button type="button" class="btn primary" id="qfNext">'+(qi===qs.length-1?"See what to do":"Next question")+'</button></span></div>'+SAVE_ROW;
  view.innerHTML=h;bindSaveRow();
  function counted(){var l=qfList(),j=l.map(function(x){return x.f;}).indexOf(q.f);var c=document.getElementById("qfCount");if(c&&j>=0)c.textContent=qfCountText(l,j);stepCounts();savePromptCheck(false);
    var qs=document.getElementById("quickSlot"),qh=qfQuickHtml();if(qs&&qs.innerHTML!==qh){qs.innerHTML=qh;bindQfQuick();}save();}
  function bindQfQuick(){var qg=document.getElementById("quickGo");if(qg)qg.addEventListener("click",firstResults);}bindQfQuick();
  q.items.forEach(function(it){var t=it.t,f=q.f;
    view.querySelectorAll('input[name="'+f+'-'+t.key+'"]').forEach(function(r){
      // Choosing the answer we filled in, again, makes it the person's own (as on the tool page).
      r.addEventListener("click",function(){if(r.checked&&isPre(t,f)){answeredPre(t,f);counted();}});
      r.addEventListener("change",function(){writeAnswer(t,f,r.value);
        // A tool typed in whose kind changes may now be asked other questions: the screen is drawn again.
        if(f==="kind"){render();var e=document.getElementById(r.id);if(e)e.focus();}
        counted();say(t.name+": answered.");});});
    // A tool typed in: where the supplier is, and the two countries, as on its page.
    if(f==="where"){view.querySelectorAll('input[name="based-'+t.key+'"]').forEach(function(r){r.addEventListener("change",function(){writeAnswer(t,"based",r.value);save();});});
      ["loc","hq"].forEach(function(g){var e=document.getElementById(g+"-"+t.key);if(e)e.addEventListener("change",function(){t[g]=e.value;leaveExample();answeredPre(t,g);save();});});}});
  view.querySelectorAll("[data-qfo]").forEach(function(e){var t=state.tools.find(function(x){return x.key===e.dataset.qfo;});
    e.addEventListener("input",function(){t.owner=e.value;leaveExample();counted();});
    // Once a box is left, the other tools' buttons are drawn again, so a role just typed is there for the next one.
    e.addEventListener("change",function(){if(state.mode!=="example")view.querySelectorAll("[data-qfo]").forEach(function(o){if(o===e)return;
      var u=state.tools.find(function(x){return x.key===o.dataset.qfo;}),box=o.parentNode,g=box.querySelector(".rolechips");if(g)g.remove();
      box.insertAdjacentHTML("beforeend",roleChips(u,o.id));bindRoleChips(box,saidRole);});});});
  function saidRole(r){if(state.mode!=="example")say("Responsible: "+r+".");}
  bindRoleChips(view,saidRole);
  function to(j){state.qf=qs[j].f;render();window.scrollTo({top:0});focusHeading("#qfH");say(qfCountText(qfList(),j),true);}
  document.getElementById("qfPrev").addEventListener("click",function(){if(qi===0)go(2);else to(qi-1);});
  document.getElementById("qfNext").addEventListener("click",function(){var l=qfList(),j=l.map(function(x){return x.f;}).indexOf(q.f);if(j<l.length-1){qs=l;to(j+1);}else if(state.howSeen)go(4);else toHowPage();});
  var qr=document.getElementById("qfResults");if(qr)qr.addEventListener("click",function(){go(4);});
  document.getElementById("qfPages").addEventListener("click",function(){state.qmode=false;render();window.scrollTo({top:0});focusHeading("#askH");});
  drawSavePrompt();savePromptCheck(true);
}
function toQF(){state.grid=false;state.qmode=true;render();window.scrollTo({top:0});focusHeading("#qfH");}
function renderAsk(){
  // 3.5 r3 (F17): with no tools there is nothing to ask; say so, rather than showing the list without a word.
  if(!state.tools.length){view.innerHTML='<section class="panel stack" aria-labelledby="askH"><h2 id="askH">The questions</h2><p>There are no tools on your list yet, so there are no questions to answer. Tick the tools you use first.</p><div class="row"><button type="button" class="btn primary" id="toTools1">Find your tools</button></div></section>';document.getElementById("toTools1").addEventListener("click",function(){go(2);});return;}
  // Decision 2 (Paul, 1 Dec 2026): How we work is asked once, after the last tool and before What to do.
  if(state.howPage){renderHowWork();return;}
  if(state.allPage){renderAll();return;}
  if(state.qmode){renderQF();return;}
  if(state.grid)state.grid=false; // the grid is retired (3.8.0): an old flag opens one tool at a time
  if(state.cur>=state.tools.length)state.cur=state.tools.length-1;
  view.querySelectorAll("details.kindfold").forEach(function(d){KIND_OPEN[d.id.slice(9)]=d.open;});
  view.querySelectorAll("details.moredetail").forEach(function(d){MORE_OPEN[d.dataset.key]=d.open;});
  var t=state.tools[state.cur],i=state.cur,n=state.tools.length,k=t.key,d=dev(t);
  // 9 Dec design review (W48-19, item 8): the top of the card says which tool this is ("Tool 3 of 7") and shows its checks;
  // the list of tools and the other ways to answer are under the questions (cardMoreHtml).
  var h='<section class="panel stack" aria-labelledby="askH"><div class="toolhead"><p class="muted small" id="askCount">'+askCount(t,i,n)+'</p><h2 id="askH">'+esc(t.name)+'</h2></div>'+
    '<div class="live" id="liveLights">'+liveHtml(t)+'</div>';
  // 3.1 (Paul, 1 Dec 2026, "8 + safeguards"): the questions that set the lights are on screen; everything else is
  // in one fold, More about this tool. Export and data location are asked on screen only for a tool added by hand,
  // since a blank export counts against it (journey review, 1 Dec 2026).
  var sole=SOLE(),loc=app(t),plat=platform(t),records=!!(t.lib&&BYID[t.lib]&&BYID[t.lib].group==="Money"),custom=!t.lib&&!d&&!loc;
  // 3.2 (Paul, 1 Dec 2026): one page per tool in plain English, with answers that explain themselves and a line on why
  // each question is asked (concept A, plain-English audit). Stored values are unchanged, so the rules are too.
  var people=sole?"clients":state.org==="cci"?"audiences, artists, staff and volunteers":"supporters, staff and volunteers";
  h+='<p id="askStatus" class="vh" role="status" aria-live="polite"></p><div class="bigqs">'+
    toolQs(t).map(function(x){return x.f==="owner"?ownerField(t):qBig(x.f,t,x.legend,x.opts,x.why)+(x.f==="where"?'<div class="qgrid">'+supplierPlace(t)+'</div>':"");}).join("")+
    '</div>';
  // Only where people's information is held, and not for devices (journey review: it told laptop owners to sign a contract).
  if(personal(t)&&!d&&!loc)h+='<div class="pause" role="note"><b>It holds people\'s details.</b><span>You need a written agreement with the supplier about people\'s information, and you may need a written risk check (a DPIA).</span></div>';
  // More about this tool: optional, and closed unless opened on this tool before.
  var crit=t.depend==="Critical"&&!d&&!loc;
  h+='<details class="facts moredetail" data-key="'+esc(k)+'"'+(MORE_OPEN[k]?" open":"")+'><summary>More questions (optional)<span class="small sumflag">'+esc(sumFlag(t))+'</span></summary><div class="s11 stack">'+factsPanel(t)+
    // W48-19 review (wording): the optional questions in labelled groups, each saying what it unlocks and how many questions it has.
    grp("About this tool","Shows tools that may do the same job.",txt("job",t,sole?"What I use it for":"What we use it for","Writing it down makes duplicates obvious.","For example: shared files")+(t.lib?kindQ(t):""))+
    grp("Costs and renewals","Used for your renewal list (Coming up) and the yearly cost in the results.",txt("users",t,"How many people use it","","0","number")+
    txt("cost",t,"What it costs a year ("+SYM()+")","","0","number")+
    txt("hours",t,"Hours a month spent running it or working around it","","0","number")+
    txt("renewal",t,"When it renews, and notice needed to cancel","A decision is cheapest just before it renews.","For example: Annual, April")+
    '<div class="field"><label for="renewalDate-'+esc(t.key)+'">Next renewal date</label><input type="date" id="renewalDate-'+esc(t.key)+'" value="'+esc(t.renewalDate)+'"><span class="small muted">Used for the "Coming up" list in the detail.</span></div>');
  if(loc)h+=grp("Control","Kept in the register you can download.",q("open",t,"Could another supplier run the same software for you? (open source)","Open source does not mean safer or cheaper. It means another provider could run the same software for you."));
  else if(!d){
    h+=grp("Where information is kept"+(prefilledAny(t)?' <span class="s12 muted">(some answers filled in from the supplier\'s pages: check them)</span>':""),"Used for the map, and counts towards "+checkName("control")+" and "+checkName("exit")+".",
      (custom?"":q("where",t,"Where is the information kept?",(plat?"Most platforms do not say. If you cannot find it, answer Not sure. ":"")+"The EEA is the EU plus Norway, Iceland and Liechtenstein. Switzerland counts as Elsewhere.",["UK, EU or EEA","Elsewhere","Not sure"]))+
      (custom?"":supplierPlace(t))+
      q("terms",t,"Do you have a written agreement about people's information?",plat?"Not needed for an account on a platform.":"A contract or written agreement (a data processing agreement) that says what the supplier may do with your information.",["Yes","No","Not sure"])+
      q("open",t,"Could another supplier run the same software for you? (open source)","Open source does not mean safer or cheaper. It means another provider could run the same software for you.")+
      (custom?"":q("exp",t,"Can you download all your information?","In a standard format, such as a spreadsheet (CSV) or calendar file.",["Yes","Some of it","No","Not sure"])),"",OUTSIDE_NOTE());
    if(loc||plat||(t.lib&&NO_EMAIL[t.lib]))h+='<p class="small muted">This organisation does not usually answer questions from individual customers.</p>';
    else h+='<div class="s13 row small"><button type="button" class="btn" id="askSupplier">Copy an email to ask the supplier</button><span class="muted">It asks about anything you answered Not sure, and how much notice they give of changes.</span><span id="copied" class="toast" role="status" aria-live="polite"></span></div><textarea id="copyArea" class="copyout" readonly aria-label="Copied text" hidden></textarea>';
  }
  if(t.kind==="AI tool")h+=grp("AI","Used for the warning below when the combination needs care.",q("reads",t,"Does it read content from outside, such as email, web pages, shared documents or meetings?","An email or web page can hide text that tells the AI to do something you did not ask for.",["Yes","No","Not sure"])+
    q("act",t,"Can it send, change or delete things without a person approving?","For example sending email, editing files or posting. Answer No if a person approves each action first.",["Yes","No","Not sure"])+
    q("keep",t,"Do you keep your own copy of what you have put into it?","Instructions, documents, saved prompts, memory, transcripts.",["Yes, and set it up in another tool to check","Yes, a copy, not tried elsewhere","No copy","Nothing put in it yet","Not sure"]),"",'<div id="aiFlag" aria-live="polite">'+aiFlag(t)+'</div>');
  h+=grp("People"+(crit?" and the supplier":""),(d?"For the summary":"Used for the summary, and for an action if some people cannot use it")+(crit?", and for an action on what you do not know about the supplier.":"."),(d?"":q("access",t,"Can the people who need it use it?","Including people using a screen reader, an old phone or another language.",["Yes","Some people cannot","Not sure"]))+
    q("whyhave",t,sole?"Why do you have it?":"Why do we have it?","",sole?["I chose it","A client or partner asked for it","It came free or discounted","It is what others use"]:null)+
    (crit?q("supc",t,"Do you know who to contact at the supplier?","")+q("notice",t,"Do they tell you before they change prices, terms or features?","")+q("others",t,"Do you know who else handles your information for them?","Suppliers call these sub-processors."):""));
  h+=grp("Values","Used for the "+esc(checkName("mission"))+" check: it can show OK only once the three concern questions here and the question above are answered.",q("ai",t,"Does the supplier use "+(sole?"my":"our")+" information to train its AI?","Check its privacy or AI page."+(t.lib&&BYID[t.lib]&&BYID[t.lib].ai?' <b>What we found: '+esc({"yes":"yes, by default","no":"no","depends-on-plan":"it depends on the plan","not-applicable":"not applicable","unclear":"unknown"}[BYID[t.lib].ai]||BYID[t.lib].ai)+'.</b>':""),["No","No, "+(sole?"I":"we")+" switched it off","Yes","Not sure","Not relevant"])+
    q("rights",t,"Are there human rights concerns?",'For example surveillance, discrimination or exploitation of workers. The <a href="https://www.business-humanrights.org" target="_blank" rel="noopener noreferrer">Business and Human Rights Resource Centre<span class="vh"> (opens in a new tab)</span></a> is a good place to look.')+
    q("env",t,"Are there environmental concerns?","Energy use, the energy AI uses, duplicate tools, and how long your devices last.")+
    txt("approved",t,"Who agreed to keep using it despite the concerns, and when?","",sole?"For example: Me, June 2026":"For example: Chair, June 2026"))+
    '</div></details>';
  h+='<div class="sofar" id="soFar" aria-hidden="true" hidden><span class="five"></span><p id="soFarText"></p></div>';
  h+='</section><div id="quickSlot">'+quickHtml(i)+'</div><div id="savePromptSlot"></div><div class="navrow"><button type="button" class="btn" id="prevT">'+(i===0?"Back to the list":"Previous tool")+'</button><span class="row">'+(i<n-1?'<button type="button" class="btn ghost" id="toResults"'+(state.tools.some(scored)?"":" hidden")+'>See what to do now</button>':"")+'<button type="button" class="btn primary" id="nextT">'+(i===n-1?"See what to do":"Next tool")+'</button></span></div>'+cardMoreHtml(i,n)+SAVE_ROW;
  view.innerHTML=h;
  var rerender={kind:1,data:1,depend:1,signin:1};
  Object.keys(OPT).forEach(function(f){view.querySelectorAll('input[name="'+f+'-'+k+'"]').forEach(function(r){
    // W48-19 review (phase 4): choosing the answer we filled in, again, makes it the person's own: the mark goes.
    r.addEventListener("click",function(){if(r.checked&&isPre(t,f)){answeredPre(t,f);partial();}});
    r.addEventListener("change",function(){
    writeAnswer(t,f,r.value);
    if(rerender[f]){render();var e=document.getElementById(r.id);if(e)e.focus();
      if(f==="kind"){var st=document.getElementById("askStatus");if(st)st.textContent="Questions changed for "+r.value+": "+view.querySelectorAll("fieldset.q").length+" questions now.";}}else partial();});});});
  ["job","owner","renewal","approved"].forEach(function(f){var e=document.getElementById(f+"-"+k);e.addEventListener("input",function(){t[f]=e.value;leaveExample();partial();});});
  bindRoleChips(view,function(r){if(state.mode!=="example")say("Responsible: "+r+".");});
  ["loc","hq","renewalDate"].forEach(function(f){var e=document.getElementById(f+"-"+k);if(e)e.addEventListener("change",function(){t[f]=e.value;leaveExample();answeredPre(t,f);save();});});
  var asks=document.getElementById("askSupplier");if(asks)asks.addEventListener("click",function(){copy(supplierEmail(t));});
  var kf=document.getElementById("kindFold-"+k);if(kf)kf.addEventListener("toggle",function(){KIND_OPEN[k]=kf.open;});
  ["cost","hours","users"].forEach(function(f){var e=document.getElementById(f+"-"+k);if(e)e.addEventListener("input",function(){t[f]=e.value===""?"":Math.max(0,Number(e.value)||0);leaveExample();save();});});
  view.querySelectorAll("[data-jump]").forEach(function(b){b.addEventListener("click",function(){state.cur=+b.dataset.jump;render();focusHeading("#askH");});});
  document.getElementById("prevT").addEventListener("click",function(){if(i===0)go(2);else{state.cur--;render();window.scrollTo({top:0});focusHeading("#askH");}});
  var tr=document.getElementById("toResults");if(tr)tr.addEventListener("click",function(){go(4);});
  function bindQuick(){var qg=document.getElementById("quickGo");if(qg)qg.addEventListener("click",firstResults);}bindQuick();
  var hw=document.getElementById("toHowW");if(hw)hw.addEventListener("click",toHowPage);
  var aq=document.getElementById("toAllQ");if(aq)aq.addEventListener("click",function(){state.allPage=true;render();window.scrollTo({top:0});focusHeading("#allH");});
  var tq=document.getElementById("toQF");if(tq)tq.addEventListener("click",toQF);
  bindSaveRow();
  document.getElementById("nextT").addEventListener("click",function(){if(i===n-1){if(state.howSeen)go(4);else toHowPage();}else{state.cur++;render();window.scrollTo({top:0});focusHeading("#askH");}});
  // W48-19 review (phase 3): the live checks and the save prompt, after a redraw (said a moment later, once drawn).
  drawSavePrompt();liveUpdate(t,true);savePromptCheck(true);
  function partial(){
    liveUpdate(t,false);savePromptCheck(false);
    // The quick check appears once the last key tool is answered (not announced: it sits above the buttons).
    var qs=document.getElementById("quickSlot");if(qs){var qh=quickHtml(i);if(qs.innerHTML!==qh){qs.innerHTML=qh;bindQuick();}}
    // Write the note only when it changes: a live region re-reads a replaced node on every keystroke (a11y audit of PR #47).
    var af=document.getElementById("aiFlag"),fh=aiFlag(t);if(af&&af.innerHTML!==fh)af.innerHTML=fh;
    var ps=document.getElementById("peopleSum");if(ps){var cr=t.depend==="Critical"&&!dev(t)&&!app(t),fs=["access","whyhave"].concat(cr?["supc","notice","others"]:[]);ps.textContent="People"+(cr?" and the supplier":"")+" (optional, "+fs.filter(function(f){return t[f];}).length+" of "+fs.length+" answered)";}
    var sm=document.getElementById("missionSum");if(sm)sm.textContent=ML()+" check (optional, "+["ai","rights","env","fits"].filter(function(f){return t[f];}).length+" of 4 answered)";
    var ac=document.getElementById("askCount");if(ac)ac.textContent=askCount(t,i,n);
    var dot=view.querySelector('[data-jump="'+i+'"]');if(dot){dot.classList.toggle("done",essentialsDone(t));dot.innerHTML=pdotLabel(t);}stepCounts();
    var atl=document.getElementById("allToolsL");if(atl)atl.textContent=allToolsText(n);
    save();
  }
}

// ---------- Step 3 ----------
var ORDER=[[FIX,"now",FIX],[DECIDE,"dec",DECIDE],[YEAR,"year",YEAR]];
// The report's folds remember whether they are open. The health table's fold (3.5 r3) is open on wider screens and
// closed on phones until the person opens or closes it; it is not saved.
var HEALTH_OPEN=null,FROM_MATTERS=false;
function foldRead(d){if(d.hidden)return;var f=d.dataset.fold;if(f==="cards")state.foldCards=d.open;else if(f==="detail")state.foldDetail=d.open;else if(f==="fits")state.foldFits=d.open;else if(f==="health")HEALTH_OPEN=d.open;else if(f==="cmp")state.foldCmp=d.open;}
function narrow(){return !!(window.matchMedia&&matchMedia("(max-width:560px)").matches);}
function renderResults(){
  // A fold's "toggle" event comes after the click, so a redraw straight after it could miss it: read the folds first.
  view.querySelectorAll("details[data-fold]").forEach(foldRead);
  var ts=state.tools,done=ts.filter(scored);
  if(!ts.length){view.innerHTML='<section class="panel stack" aria-labelledby="todoH"><h2 id="todoH">What to do</h2><p>Add your tools first, and answer the questions for each. Then this page shows what to do.</p><div class="row"><button type="button" class="btn primary" id="toTools0">Find your tools</button>'+(state.mode==="example"?"":'<button type="button" class="btn ghost" id="clearAll">Delete all my answers</button>')+'<span id="fileStatus" class="toast" role="status" aria-live="polite"></span></div></section>';document.getElementById("toTools0").addEventListener("click",function(){go(2);});var cz=document.getElementById("clearAll");if(cz)cz.addEventListener("click",openClear);return;}
  function by(a){return done.filter(function(t){return action(t)===a;});}
  var fix=by(FIX),dec=by(DECIDE),year=by(YEAR),later=fix.filter(pendingMission);
  var pers=done.filter(personal).length,crit=done.filter(function(t){return t.depend==="Critical";}).length;
  var cost=ts.reduce(function(s,t){return s+(Number(t.cost)||0);},0);
  var h='',banner='';
  // 3.5 r3 (F2): a tool not fully answered is not checked anywhere (no light, no action, no map count), and is named here once.
  var notYet=ts.filter(function(t){return !scored(t);});
  // Fix round (audience item 5): on a phone, a long list of names is folded behind a count, so What to do is near the top.
  var nyNames=esc(notYet.map(function(t){return t.name;}).join(", "));
  function andList(a){return a.length>1?a.slice(0,-1).join(", ")+" and "+a[a.length-1]:a[0]||"";}
  if(notYet.length)banner+='<div class="banner" role="status" id="notYet">'+(narrow()&&notYet.length>3?'<span><b>'+plural(notYet.length,"tool")+' are still to do.</b>'+(done.length?"":" "+NONE_YET)+'</span><details class="nyfold"><summary>Which ones</summary><p class="small">'+nyNames+'.</p></details>':
    // 9 Dec fix round (W48-19, walk-through item 9): softer, with the button to answer them.
    '<span><b>'+esc(andList(notYet.map(function(t){return t.name;})))+'</b> '+(notYet.length===1?"is":"are")+' still to do.'+(done.length?"":" "+NONE_YET)+'</span>')+'<button type="button" class="btn'+(done.length?"":" primary")+'" id="finish">Answer them</button></div>';
  var lines0=planLines(done),nk=function(k){return lines0.filter(function(l){return l.k===k;}).length;};
  h+='<div class="tiles">'+
   '<div class="tile"><span class="eyebrow">Tools checked</span><span class="num">'+done.length+'</span><span class="small muted">'+(notYet.length?"of "+ts.length+" listed. ":"")+(cost>0?money(cost)+' a year listed':'No costs entered')+'</span></div>'+
   '<div class="tile"><span class="eyebrow">People\'s details</span><span class="num">'+pers+'</span><span class="small muted">'+(pers===1?"tool holds them":"tools hold them")+'</span></div>'+
   '<div class="tile'+(nk(0)?" alert":"")+'"><span class="eyebrow">'+esc(ACT(FIX))+'</span><span class="num">'+nk(0)+'</span><span class="small muted">action'+(nk(0)===1?"":"s")+'</span></div>'+
   '<div class="tile'+(nk(1)?" warn":"")+'"><span class="eyebrow">'+esc(ACT(DECIDE))+'</span><span class="num">'+nk(1)+'</span><span class="small muted">'+(later.length?"including "+later.length+" once "+esc(later.map(function(t){return t.name;}).join(", "))+(later.length>1?" are":" is")+" fixed":"decision"+(nk(1)===1?"":"s"))+'</span></div>'+
   '<div class="tile'+(nk(2)?" warn":"")+'"><span class="eyebrow">'+YEAR+'</span><span class="num">'+nk(2)+'</span><span class="small muted">action'+(nk(2)===1?"":"s")+'</span></div></div>';
  var solo=soloTools().filter(scored),grouped=solo.length>=(SOLE()?1:2);
  function adminOnly(t){return action(t)===FIX&&safety(t)!=="Red"&&own(t)&&!(t.account==="Personal"&&personal(t))&&oneAdmin(t)&&!app(t);}
  // A tool shown only in the group card keeps its Mission concern visible there.
  var cardMission=grouped?solo.filter(function(t){return adminOnly(t)&&pendingMission(t);}):[];
  var signs=signinTools().filter(scored),sGrouped=signs.length>=2;
  // A tool whose only fix is sign-in is shown in the sign-in card only.
  function signOnly(t){return sGrouped&&signs.indexOf(t)>=0&&own(t)&&!(t.account==="Personal"&&personal(t))&&!(oneAdmin(t)&&!(grouped&&adminOnly(t)));}
  var signMission=sGrouped?signs.filter(function(t){return signOnly(t)&&pendingMission(t);}):[];
  // Fix round (audience item 8): tools to fix with nobody responsible share one card, as in planLines.
  var owners=done.filter(function(t){return action(t)===FIX&&!own(t);}),oGrouped=owners.length>=2;
  function ownerOnly(t){return oGrouped&&owners.indexOf(t)>=0&&!nextParts(t,grouped,sGrouped,true).length&&!(t.next&&String(t.next).trim());}
  var pri=[];ORDER.forEach(function(o){by(o[0]).forEach(function(t){if(grouped&&adminOnly(t))return;if(signOnly(t))return;if(ownerOnly(t))return;pri.push({t:t,c:o[1],w:ACT(o[2])});});});
  var ownerCard=oGrouped?'<li><span class="when now">'+esc(ACT(FIX))+'</span><div class="s15 stack"><h3>Nobody is responsible for '+owners.length+' tools</h3><p class="small muted">'+esc(owners.map(function(t){return t.name;}).join(", "))+'.</p><p class="small">With nobody responsible, nobody notices when something goes wrong, or when it renews. <b>Name someone responsible for each.</b></p>'+
    owners.filter(function(t){return ownerOnly(t)&&pendingMission(t);}).map(function(t){return '<p class="small"><b>'+esc(t.name)+' also has a '+esc(ML())+' concern.</b> '+esc([].concat(why(t).mission).join(" "))+' After the fix, take it to your '+esc(TR())+'.</p>';}).join("")+
    prioLine(["independence"])+metaHtml({who:runsWho(),when:"Start this week",look:"In four weeks: is it done?"})+'</div></li>':"";
  var signCard=sGrouped?'<li><span class="when now">'+esc(ACT(FIX))+'</span><div class="s15 stack"><h3>'+signs.length+' tools need two-step sign-in</h3><p class="small muted">'+esc(signs.map(function(t){return t.name;}).join(", "))+'.</p><p class="small">They hold people\'s details, and without two-step sign-in one stolen password is enough to get in. <b>'+esc(signinAdvice(signs))+(SOLE()?"":" Ask each tool\'s person responsible to do this.")+'</b></p>'+
    signMission.map(function(t){return '<p class="small"><b>'+esc(t.name)+' also has a '+esc(ML())+' concern.</b> '+esc([].concat(why(t).mission).join(" "))+' '+(SOLE()?"After the fix, decide whether you accept it.":"After the fix, take it to your "+TR()+".")+'</p>';}).join("")+
    prioLine(["safe","people"])+metaHtml({who:SOLE()?"You":"Whoever looks after your tools day to day, with each tool's owner",when:"Start this week",look:"In four weeks: is it done?"},helpFor(null,"passwords and two-step sign-in"))+'</div></li>':"";
  var groupCard=grouped?'<li><span class="when '+(SOLE()?"year":"now")+'">'+(SOLE()?YEAR:FIX)+'</span><div class="s15 stack"><h3>'+(SOLE()?"You are the only person who can get into "+solo.length+" tool"+(solo.length===1?"":"s"):solo.length+" tools can only be managed by one person")+'</h3><p class="small muted">'+esc(solo.map(function(t){return t.name;}).join(", "))+'.</p><p class="small"><b>'+(SOLE()?"For each one, write down the backup sign-in codes and keep them somewhere a person you trust can reach if you cannot. Tell them where.":adminAdvice(solo)+" If that is not possible, write down the backup sign-in codes and keep them with "+(BOARD()==="trustees"?"the chair":BOARD()==="team"?"someone else in your team":"the chair of the board")+".")+'</b></p>'+
    cardMission.filter(function(t){return !signOnly(t);}).map(function(t){return '<p class="small"><b>'+esc(t.name)+' also has a '+esc(ML())+' concern.</b> '+esc([].concat(why(t).mission).join(" "))+' '+(SOLE()?"After the fix, decide whether you accept it.":"After the fix, take it to your "+TR()+".")+'</p>';}).join("")+
    prioLine(["independence","safe"])+metaHtml(SOLE()?{who:"You",when:"This month",look:"In six months"}:{who:"Whoever looks after your tools day to day, with a second trusted person",when:"Start this week",look:"In four weeks: is it done?"})+'</div></li>':"";
  var anyNote=false;
  var entries=[];
  if(groupCard)entries.push({k:SOLE()?2:0,themes:["independence","safe"],html:groupCard});
  if(signCard)entries.push({k:0,themes:["safe","people"],html:signCard});
  if(ownerCard)entries.push({k:0,themes:["independence"],html:ownerCard});
  var items=pri.map(function(p){if(!nextStep(p.t,grouped,sGrouped,oGrouped)&&!(p.t.next&&String(p.t.next).trim())&&p.c!=="dec")return "";var w=why(p.t),r=[].concat(w.safety.filter(function(){return safety(p.t)==="Red"&&!(sGrouped&&!dev(p.t));}),w.control.filter(function(x){return !(grouped&&!app(p.t)&&x==="Only one person has full access.")&&!(oGrouped&&p.c==="now"&&x==="Nobody is responsible for it.");}),w.exit.filter(function(){return exitL(p.t)==="Red";}),w.mission);
    return '<li><span class="when '+p.c+'">'+esc(p.w)+'</span><div class="s15 stack"><h3>'+esc(p.t.name)+'</h3>'+(r.length?'<p class="small muted">'+esc(r.join(" "))+'</p>':"")+(function(n){if(!n)return "";anyNote=true;return '<p class="small muted srcnote">'+esc(n)+' <button type="button" class="btn ghost small" data-detail="'+esc(p.t.key)+'">Check it in step 2<span class="vh"> for '+esc(p.t.name)+'</span></button></p>';})(detailNote(p.t,r))+'<p class="small"><b>'+esc(nextStep(p.t,grouped,sGrouped,oGrouped))+(p.c!=="dec"&&pendingMission(p.t)?" "+(SOLE()?"Then decide whether you accept the "+ML()+" concern.":"Then take the "+ML()+" concern to your "+TR()+"."):"")+'</b></p>'+(p.t.next?'<p class="small">Your next step: '+esc(p.t.next)+' '+dueChip(p.t.due)+'</p>':"")+
      // W48-19 review (bug 1): where a Problem named above has no action of its own yet, say so, and where it is explained.
      (gapNotes(p.t).length?'<p class="small muted gapref">This step does not cover every Problem above. See <a href="#gaps">'+esc(gapWords(done).h)+'</a>.</p>':"")+
      prioLine(toolThemes(p.t))+(p.t.kind==="AI tool"&&pendingMission(p.t)?aiChoice():"")+metaHtml(cardMeta(p.c,p.t,p.c==="year"&&nextStep(p.t)==="Check whether you still need it, before it next renews."),p.c==="now"?helpFor(null,safety(p.t)==="Red"&&!(sGrouped&&!dev(p.t))?(dev(p.t)?"devices":"passwords and two-step sign-in"):p.t.account==="Personal"&&personal(p.t)?"accounts":""):"")+'</div></li>';});
  items.forEach(function(html,i){var p=pri[i];if(!html)return;entries.push({k:p.c==="now"?0:p.c==="dec"?1:2,themes:toolThemes(p.t),html:html});});
  var orgs=orgCards(done);orgs.forEach(function(c){entries.push({k:c.kind==="now"?0:2,themes:c.themes,html:orgCardHtml(c),org:1});});
  var lines=planLines(done);
  // Ticks for actions no longer on the plan are dropped, so the saved ticks stay few (privacy check, 1 Dec 2026).
  migrateDone(lines);
  if(state.done&&state.mode!=="example"){var keep={};lines.forEach(function(l){doneKeys(l).forEach(function(k){if(state.done[k]===true)keep[k]=true;});});state.done=keep;}
  // Priorities change the order within one kind of action only (Paul, 30 Nov 2026): never the kind, never what is shown.
  entries.forEach(function(e,i){e.i=i;e.w=weightOf(e.themes);});
  entries.sort(function(a,b){return a.k-b.k||b.w-a.w||a.i-b.i;});
  // Two questions, never added together (mockup v7): the basics are the lights; what matters is the priorities.
  var slow=prioOf("skills")==="High"||howAns("skills")==="Often";
  h+='<section class="stack" aria-labelledby="basicsH"><div class="two"><div class="panel stack"><h2 id="basicsH" class="h3">Does '+(SOLE()?"my":"our")+' technology cover the basics?</h2><p class="small">'+esc(basicsLine(done))+'</p></div>'+
    '<div class="panel stack"><h2 class="h3" id="supportH">Does it support what matters to '+(SOLE()?"me":"us")+'?</h2><ul class="small">'+supportLines(entries).map(function(x){return "<li>"+esc(x)+"</li>";}).join("")+'</ul>'+
    (paceText()?'<p class="small muted">'+(SOLE()?"My":"Our")+' approach to new technology: '+esc((SOLE()?paceText():paceText().charAt(0).toLowerCase()+paceText().slice(1)))+'.</p>':"")+
    '<p class="small muted">Your priorities set the order. Serious problems always show.</p></div></div></section>';
  h+='<section class="stack" aria-labelledby="prioH"><div class="s4 stack"><h2 id="prioH">Every action, in order</h2>'+(slow&&entries.length?'<p class="small">You said skills or time hold you back, so start each action with its first step, and do one at a time.</p>':"")+'<p class="muted">'+(entries.length?"Everything not listed here can stay as it is. Look at this list again once a year.":"Nothing needs attention. Look at this list again once a year, or when "+(SOLE()?"you start":"someone starts")+" using a new tool.")+(notYet.length?" "+(notYet.length===1?"1 tool is":notYet.length+" tools are")+" waiting for answers, and not checked yet.":"")+'</p>'+
    (anyNote?'<p class="small muted" id="srcIntro">Some answers were filled in for you from the suppliers\' own pages, or are still blank. Where a step below depends on one, it says so, with a link to check it.</p>':"")+'</div>';
  if(entries.length)h+='<ol class="prio">'+entries.map(function(e){return e.html;}).join("")+'</ol>';
  h+=forBoardHtml(done,fix,dec);
  // Register v2.3: tools that stay "Keep" but have one of the new ambers still get their step (audience walk, 30 Nov 2026).
  var worth=done.filter(function(t){return action(t)==="Keep"&&((t.signin==="Not offered"&&safety(t)==="Amber")||((t.recovery==="No"||t.recovery===DK)&&!dev(t)&&!app(t)&&t.signin==="Yes"));});
  var fine=done.filter(function(t){return action(t)==="Keep"&&worth.indexOf(t)<0;});
  // 3.5: Worth a look is beside the plan now, on the first screen.
  if(fine.length)h+='<div class="s4 stack"><h3>No action needed</h3><p class="small">'+esc(fine.map(function(t){return t.name;}).join(", "))+'. Nothing to do: look at them again once a year.</p></div>';
  h+='<p class="small muted"><b>Note:</b> Before you move to a new tool, weigh the cost now, in money and '+(SOLE()?"your ":"")+'time, against what you gain later. You could also rely on this one less.</p></section>';

  // Who does what
  var byO=ownerTasks(),owners=Object.keys(byO);
  h+='<section class="stack" aria-labelledby="ownH"><div class="s4 stack"><h2 id="ownH">Who does what</h2><p class="muted">Every tool needs one named person. Tools with nobody responsible come first.</p></div>';
  if(owners.length)h+='<div class="owners">'+owners.map(function(o){return '<div class="s16 panel stack"><h3>'+esc(o)+'</h3><ul class="flags">'+byO[o].map(function(x){return '<li class="'+x.lvl+'">'+(x.lvl==="ok"?'<span aria-hidden="true">·</span>':(x.lvl==="risk"?SHAPE.Red:SHAPE.Amber))+'<span><b>'+esc(x.tool)+':</b> '+esc(x.task)+'</span></li>';}).join("")+'</ul></div>';}).join("")+'</div><div class="row"><button type="button" class="btn" id="copyOwners">Copy each person\'s list</button></div>';
  else h+='<p class="small muted">No actions for anyone yet.</p>';
  h+='</section>';

  // Coming up
  var cu=comingUp();
  if(cu.length){h+='<section class="stack" aria-labelledby="cuH"><div class="s4 stack"><h2 id="cuH">Coming up</h2><p class="muted">Next steps with a date, and renewals, in the next 90 days.</p></div><ul class="dup">'+cu.map(function(i){return '<li class="s17 row"><span><b>'+esc(i.tool)+':</b> '+esc(i.what)+(i.who?' <span class="muted">('+esc(i.who)+')</span>':"")+'</span>'+dueChip(i.d)+'</li>';}).join("")+'</ul></section>';}
  // Tools doing the same job
  var dupGroups=[];DUPS.forEach(function(f){var g=ts.filter(f[1]);if(g.length>=2)dupGroups.push({name:f[0],tools:g});});
  if(dupGroups.length){h+='<section class="stack" aria-labelledby="dupH"><div class="s4 stack"><h2 id="dupH">Tools that may be doing a similar job</h2><p class="muted">Can any of these tools be retired?</p></div><ul class="dup">'+dupGroups.map(function(g){var c=g.tools.reduce(function(a,t){return a+(Number(t.cost)||0);},0);return '<li><b>'+esc(g.name.charAt(0).toUpperCase()+g.name.slice(1))+':</b> '+esc(g.tools.map(function(t){return t.name;}).join(", "))+(c?'. <span class="muted">Together: '+money(c)+' a year.</span>':"")+(g.name==="donations, payments and tickets"?' <span class="muted">(Offering '+(SOLE()?"clients":state.org==="cci"?"audiences":state.org==="business"?"customers":"donors")+' a choice of how to pay is fine.)</span>':"")+'</li>';}).join("")+'</ul></section>';}
  // Where your data lives: a one-line summary here; the map is on step 4 (Paul, 29 Sep)
  var zc=function(f){return done.filter(f).length;};
  h+='<section class="stack" aria-labelledby="whereSumH"><div class="s17 row"><h2 id="whereSumH">Where your information is kept, in short</h2><button type="button" class="btn" id="toData">See it on the map below</button></div><p class="muted">'+zc(function(t){return !onDevice(t)&&t.where===EU;})+' in the UK, EU or EEA, '+zc(function(t){return !onDevice(t)&&t.where===ELSE;})+' outside, '+zc(function(t){return !onDevice(t)&&(t.where===DK||!t.where);})+' not sure, and '+zc(onDevice)+' on your devices.</p></section>';

  // Register table: four columns so it fits the page (Paul, 30 Sep: twelve were too many).
  // The five lights share one column; decision, next step and date stack in the last.
  h+='<section class="stack" aria-labelledby="regH"><div class="s17 row"><h2 id="regH">Your list of tools</h2></div>'+
   '<div class="tablewrap" role="region" aria-label="Register table" tabindex="0"><table class="reg"><thead><tr><th scope="col">Tool</th><th scope="col">The five checks</th><th scope="col">What to do</th><th scope="col">What we decided</th></tr></thead><tbody>';
  done.forEach(function(t){
    h+='<tr><td><b>'+esc(t.name)+'</b>'+(t.job?'<div class="small muted">'+esc(t.job)+'</div>':"")+
      '<div class="small">Responsible: '+(own(t)?esc(ownerName(t)):'<span class="light r">'+SHAPE.Red+'Nobody</span>')+'</div><div class="small muted">Kept in it: '+esc(DATAW[t.data]||"not answered")+'</div></td>'+
      '<td data-label="The five checks"><div class="minis">'+mini(safety(t),checkName("safety"))+mini(control(t),checkName("control"))+mini(exitL(t),checkName("exit"))+mini(t.value,checkName("value"))+mini(mission(t),checkName("mission"))+'</div></td>'+
      '<td data-label="Suggested action">'+esc(ACT(action(t))||"–")+'</td>'+
      '<td class="decision"><div class="decgrid"><div class="field"><label for="dec-'+esc(t.key)+'">Decision<span class="vh"> for '+esc(t.name)+'</span></label><select id="dec-'+esc(t.key)+'" data-dec="'+esc(t.key)+'"><option value="">Choose</option>'+OPT.decision.map(function(d){return '<option value="'+d+'"'+(t.decision===d?" selected":"")+'>'+({"Reduce dependency":"Rely on it less","Retire":"Stop using"}[d]||d)+'</option>';}).join("")+'</select></div>'+
      '<div class="field"><label for="due-'+esc(t.key)+'">By<span class="vh"> (date) for '+esc(t.name)+'</span></label><input type="date" id="due-'+esc(t.key)+'" data-due="'+esc(t.key)+'" value="'+esc(t.due)+'"></div>'+
      '<div class="field decnext"><label for="next-'+esc(t.key)+'">Next step<span class="vh"> for '+esc(t.name)+'</span></label><input type="text" id="next-'+esc(t.key)+'" data-next="'+esc(t.key)+'" value="'+esc(t.next)+'" placeholder="One concrete action"></div></div></td></tr>';
  });
  h+='</tbody></table></div><p class="small muted">Write what you decide: Keep, Rely on it less, Replace or Stop using. Add one next step and a date.</p><p id="decStatus" class="small toast" role="status" aria-live="polite"></p></section>';
  h+='<section class="panel stack" aria-labelledby="outH"><div class="s4 stack"><h2 id="outH">'+(SOLE()?"Keep a summary":"Take it to your "+TR())+'</h2><p class="muted">'+(SOLE()?"Copy three things for your records: what I depend on, what I am fixing now, and what I need to decide":"Copy three things for your "+TR()+": what we depend on, what we are fixing now, and what we need you to decide")+'. Or copy the full register: the columns match the register spreadsheet.</p></div>'+
   '<div class="row"><button type="button" class="btn" id="copyBoard">'+(SOLE()?"Copy a summary":"Copy summary for your "+TR())+'</button><button type="button" class="btn" id="copyRows">Copy register for a spreadsheet</button><span id="copied" class="toast" role="status" aria-live="polite"></span></div>'+
   '<div class="row"><button type="button" class="btn" id="dlCsv">Download the register (CSV)</button><button type="button" class="btn" id="printIt">Print or save as PDF</button></div>'+
   '<div class="s4 stack"><h3>Save your check</h3><p>Your answers are only in this browser. Save them to a file to keep them, and open the file here later.</p></div>'+
   '<div class="row"><button type="button" class="btn" id="saveFile">Save to a file</button><input type="file" id="openFile" class="vh" accept=".json,application/json"><label class="btn" for="openFile">Open a saved file</label><span id="fileStatus" class="toast" role="status" aria-live="polite"></span></div>'+
   '<textarea id="copyArea" class="copyout" readonly aria-label="Copied text" hidden></textarea></section>';
  // Thinking of changing a tool? Reference cards and Compare, folded (Paul, 29 Sep)
  h+='<section class="stack" aria-labelledby="chgH"><div class="s4 stack"><h2 id="chgH">Thinking of changing a tool?</h2></div>';
  // Reference cards for tools you plan to change
  // A tool marked Replace or Retire with no card gets one plain line, not silence (1 Nov 2026).
  var byFam={},reduceLines=[],noCard=[];
  ts.forEach(function(t){var f=cardFam(t);if(!f){if(t.decision==="Replace"||t.decision==="Retire")noCard.push(t);return;}if(t.decision==="Replace"||t.decision==="Retire")(byFam[f]=byFam[f]||[]).push(t);else if(t.decision==="Reduce dependency")reduceLines.push([t,CARDS[f]]);});
  var famKeys=Object.keys(byFam),nChg=famKeys.reduce(function(a,f){return a+byFam[f].length;},0)+reduceLines.length+noCard.length;
  if(nChg){
    h+='<details class="fold" data-fold="cards"'+(state.foldCards?" open":"")+'><summary>Before you move: '+nChg+' tool'+(nChg===1?"":"s")+' you plan to change</summary><section class="stack" aria-labelledby="cardH"><div class="s4 stack"><h3 id="cardH">Before you move</h3><p class="muted">From the guide, for the tools you have marked Replace, Retire or Reduce dependency. Pick one tool, pilot it for at least four weeks with at least two people, and then decide.</p></div>';
    if(noCard.length)h+='<ul class="dup nocard">'+noCard.map(function(t){var l=t.lib&&BYID[t.lib];return '<li>There is no card for '+esc(t.name)+'.'+(l&&l.src?' Compare it with another tool below.':'')+'</li>';}).join("")+'</ul>';
    if(reduceLines.length)h+='<ul class="dup">'+reduceLines.map(function(x){return '<li><b>'+esc(x[0].name)+', reduce dependency:</b> '+esc(reduceText(x[1]))+'</li>';}).join("")+'</ul>';
    h+=famKeys.map(function(f){return cardHtml(CARDS[f],byFam[f]);}).join("")+'</section></details>';
  }
  // Compare two tools
  var libAll=[];LIB.forEach(function(g){g.items.forEach(function(l){if(l.src)libAll.push(l);});});
  var mine=ts.filter(function(t){return t.lib&&BYID[t.lib]&&BYID[t.lib].src;});
  var ca=state.cmpA&&BYID[state.cmpA]?state.cmpA:(mine[0]?mine[0].lib:libAll[0].id);
  var same=libAll.filter(function(l){return l.id!==ca&&l.group===BYID[ca].group;});
  var cb=state.cmpB&&BYID[state.cmpB]&&state.cmpB!==ca?state.cmpB:(same[0]?same[0].id:libAll.find(function(l){return l.id!==ca;}).id);
  function sel(id,val){return '<select id="'+id+'">'+LIB.map(function(g){var its=g.items.filter(function(l){return l.src;});if(!its.length)return "";return '<optgroup label="'+esc(g.g)+'">'+its.map(function(l){return '<option value="'+l.id+'"'+(l.id===val?" selected":"")+'>'+esc(l.name)+'</option>';}).join("")+'</optgroup>';}).join("")+'</select>';}
  var A=BYID[ca],B=BYID[cb];
  var AIW={"yes":"Yes, by default","no":"No","depends-on-plan":"Depends on the plan","not-applicable":"Not applicable","unclear":"Unknown"};
  var RESW={"yes-default":"Yes, by default","yes-some-plans":"Only on some plans","yes-on-request":"On request","no":"No","unclear":"Unknown"};
  function crow(k,fa,fb){return '<tr><th scope="row">'+k+'</th><td>'+esc(known(fa)||"Unknown")+'</td><td>'+esc(known(fb)||"Unknown")+'</td></tr>';}
  function co(l){return (l.co||"")+(PLACE[l.hq]&&l.hq!=="OTHER"?", "+PLACE[l.hq]:"")+(l.par?". Owned by "+l.par:"");}
  h+='<details class="fold" data-fold="cmp"'+(state.foldCmp?" open":"")+'><summary>Compare two tools: supplier facts side by side</summary><section class="stack" aria-labelledby="cmpH"><div class="s4 stack"><h3 id="cmpH">Compare two tools</h3><p class="muted">Facts from the suppliers\' own pages, checked between '+longDate(CHECKED)+' and '+longDate(lastChecked())+'. This compares what we found. It does not recommend.</p></div>'+
    '<div class="qgrid"><div class="field"><label for="cmpA">This tool</label>'+sel("cmpA",ca)+'</div><div class="field"><label for="cmpB">Compared with</label>'+sel("cmpB",cb)+'</div></div>'+
    (same.length?'<div class="row small"><span class="muted">Same group:</span>'+same.slice(0,8).map(function(l){return '<button type="button" class="pdot" data-cmpb="'+l.id+'"'+(l.id===cb?' aria-current="true"':"")+'>'+esc(l.name)+'</button>';}).join("")+'</div>':"")+
    '<div class="tablewrap" role="region" aria-label="Comparison table (scrolls sideways)" tabindex="0"><table class="cmp"><thead><tr><th scope="col"><span class="vh">Question</span></th><th scope="col">'+esc(A.name)+'</th><th scope="col">'+esc(B.name)+'</th></tr></thead><tbody>'+
    crow("In one line",A.note,B.note)+crow("Company",co(A),co(B))+crow("Where data is kept",A.store,B.store)+crow("UK or EU storage",(RESW[A.res]||A.res)+(A.plans&&A.res!=="unclear"?": "+A.plans:""),(RESW[B.res]||B.res)+(B.plans&&B.res!=="unclear"?": "+B.plans:""))+
    crow("Full export",A.x,B.x)+crow("Two-step sign-in",A.mfa,B.mfa)+crow("Trains AI on your data",(AIW[A.ai]||A.ai)+(A.aid?". "+A.aid:""),(AIW[B.ai]||B.ai)+(B.aid?". "+B.aid:""))+crow("Open source",OPENW(A.o)||"Unknown",OPENW(B.o)||"Unknown")+(A.aik||B.aik?crow("How long AI chats and content are kept",A.aik||"Unknown",B.aik||"Unknown")+crow("Where AI requests are processed",A.aiw||"Unknown",B.aiw||"Unknown")+crow("Export: chats or transcripts",A.aie||"Unknown",B.aie||"Unknown")+crow("Export: memory",A.aiem||"Unknown",B.aiem||"Unknown")+crow("Export: projects and custom assistants",A.aiep||"Unknown",B.aiep||"Unknown")+crow("Model licence",A.aim||"Unknown",B.aim||"Unknown"):"")+crow("Free plan or non-profit offer",npText(A),npText(B))+
    crow("How sure we are",A.conf,B.conf)+'<tr><th scope="row">Sources</th><td><ul class="srcs">'+A.src.map(function(x){return '<li><a href="'+esc(x[1])+'" target="_blank" rel="noopener noreferrer">'+esc(x[0])+'<span class="vh"> (opens in a new tab)</span></a></li>';}).join("")+'</ul></td><td><ul class="srcs">'+B.src.map(function(x){return '<li><a href="'+esc(x[1])+'" target="_blank" rel="noopener noreferrer">'+esc(x[0])+'<span class="vh"> (opens in a new tab)</span></a></li>';}).join("")+'</ul></td></tr>'+
    '</tbody></table></div></section></details>';

  h+='</section>';
  var needs=done.filter(function(t){return action(t)!=="Keep";}).length,fine0=done.filter(function(t){return action(t)==="Keep";});
  // 3.5 r3 (F8): counts in words through plural(); one tool is "your tool".
  // W48-19 review (phase 5b): with tools still waiting for answers (after the quick check), the lead speaks only of the
  // tools checked so far, so it never says the others are fine.
  var wt=notYet.length;
  // 9 Dec, Paul's test of 3.8.0 (W48-19): two tools are "Both", not "All 2". A tool with nothing to do but a check that
  // shows Check (or Problem) is "fine for now", not "working well", and the lead names those checks and points to Worth a look.
  function allOf(n){return (n===2?"Both":"All "+n)+(wt?" tools checked so far":" of your tools");}
  var looks=fine0.map(function(t){return {t:t,c:CHECKS.filter(function(c){var v=checkVal(t,c[0]);return v==="Amber"||v==="Red";}).map(function(c){return checkName(c[0]);})};}).filter(function(x){return x.c.length;}),
    nLook=looks.reduce(function(a,x){return a+x.c.length;},0),lookGroups=[];
  looks.forEach(function(x){var k=x.c.join("|"),g=lookGroups.find(function(y){return y.k===k;});if(g)g.t.push(x.t.name);else lookGroups.push({k:k,c:x.c,t:[x.t.name]});});
  var leadMore="";
  var lead=!done.length?NONE_YET:
    // 9 Dec design review (W48-19, item 10): what is fine comes first, then what needs attention.
    needs?(done.length===1?(wt?"The tool checked so far needs attention.":"Your tool needs attention."):fine0.length?fine0.length+" of "+(wt?"the "+done.length+" tools checked so far":"your "+done.length+" tools")+" "+(fine0.length===1?"is":"are")+" fine. "+needs+" need"+(needs===1?"s":"")+" attention.":(done.length===2?"Both":"All "+done.length)+" tools"+(wt?" checked so far":"")+" need something."+(lines.filter(function(l){return l.k===0;}).length?" Start with the first fix below.":" Start with the first action below.")):
    nLook?(done.length===1?(wt?"The tool checked so far is":"Your tool is"):allOf(done.length)+" are")+" fine for now. "+(nLook===1?"1 check is":nLook+" checks are")+" worth a look"+(lookGroups.length>3?", on "+plural(looks.length,"tool")+".":": "+lookGroups.map(function(g){return andList(g.c)+(done.length===1?"":" for "+andList(g.t));}).join("; ")+"."):
    (done.length===1?(wt?"The tool checked so far is working well.":"Your tool is working well."):allOf(done.length)+" are working well.")+(lines.length?" "+(lines.length===1?"There is one thing to plan for.":"There are "+lines.length+" things to plan for."):" Look at this list again once a year.");
  // Worth a look is pointed to only when it lists every tool named; otherwise each tool's block has its Why.
  if(done.length&&!needs&&nLook)leadMore=(looks.every(function(x){return worthLook(x.t);})?' <a href="#worthLook">See why, under Worth a look</a>.':done.length<=FEW?" Each tool's checks are below, with Why.":" Each tool's checks are below.")+(lines.length?" "+(lines.length===1?"There is one thing to plan for.":"There are "+lines.length+" things to plan for."):"");
  // F4: one place to start: the first action not yet done, and who does it.
  var first=lines.filter(function(l){return !lineDone(l);})[0];
  // F9: the plan says which actions are linked to a high priority.
  // 9 Dec design review (W48-19, item 13): when half the actions or more are linked to a high priority, that is said once
  // above the plan, not on each line.
  function hiOf(l){return l.themes.filter(function(id){return id!=="safe"&&prioOf(id)==="High";});}
  var tagged=lines.filter(function(l){return hiOf(l).length;}).length,tagOnce=lines.length>0&&tagged*2>=lines.length;
  function prioTag(l){if(tagOnce)return "";var hi=l.themes.filter(function(id){return id!=="safe"&&prioOf(id)==="High";}).map(themeName);return hi.length?'<span class="small whyprio" title="'+esc(hi.join(", "))+'">Linked to your '+(hi.length>1?"priorities":"priority")+'<span class="vh">: '+esc(hi.join(", "))+'</span></span>':"";}
  var wl=fine0.filter(worthLook);
  var hi0=highThemes();
  var todo='<section class="stack todo" aria-labelledby="todoH"><h2 id="todoH">What to do</h2>'+(done.length?'<p class="lead">'+esc(lead)+leadMore+'</p>':"")+
    // 9 Dec design review (W48-19, item 10): what is fine, the verdict, the one thing to start with, one line about the
    // plan, the plan, and then the drawing of each tool's checks (it was above the plan).
    (verdictText(done,lines)?'<p class="verdict" id="verdict">'+esc(verdictText(done,lines))+'</p>':"")+
    (lines.length?'<p class="firststep" id="firstStep"'+(first?"":" hidden")+'>'+firstStepHtml(first)+'</p>':"")+
    (FROM_MATTERS?'<p class="small" id="prioDone">'+esc(hi0.length?"Your actions are now in the order of your priorities: "+hi0.map(themeName).join(", ")+".":"You chose no high priorities, so the most urgent actions come first.")+'</p>':"")+
    // W48-19 review (phase 2, item 5): what a tick does, and what it does not.
    // Item 10: the plan's three lines are one: how many, what a tick does, how many are done (and, in the example, that
    // nothing is saved). planProgress keeps its own status region.
    (lines.length?'<p class="small planmeta"><b>'+plural(lines.length,"action")+'.</b> Ticking marks the job as done. To update the checks, change your answer in step 2. <span id="planProgress" role="status" aria-live="polite">'+planProgress(lines)+'</span>'+(state.mode==="example"?' <span class="muted">This is the example: you can tick actions to see how the plan works, but nothing is saved.</span>':"")+'</p>':"")+
    (tagOnce?(function(){var hs=highThemes().filter(function(id){return id!=="safe";}).map(themeName);
      // 9 Dec fix round (W48-19, walk-through string table): plainer words; in the example, it is the charity's choice.
      return '<p class="small whyprio" id="prioOnce">'+(tagged===lines.length?(tagged===1?"This action is":"Every action here is"):"Most of these actions ("+tagged+" of "+lines.length+") are")+' about what matters most to '+(state.mode==="example"?"this charity":"you")+': '+esc(hs.join(", "))+'.</p>';})():"")+
    // W48-19 review (phase 2, item 4): the three kinds of action are always shown, with "None yet" where a kind has none.
    // 9 Dec, Paul's test of 3.8.0 (W48-19): with no action of any kind, one line, not three empty kinds. With one action
    // or more, the three kinds are all shown, "None yet" where a kind has none (Paul, 8 Dec 2026).
    (done.length&&!lines.length?'<p class="planempty" id="planEmpty">'+esc(planEmptyText())+'</p>':"")+
    (done.length&&lines.length?'<div class="plan">'+[[0,ACT(FIX)],[1,ACT(DECIDE)],[2,YEAR]].map(function(g){var ls=lines.filter(function(l){return l.k===g[0];});
      return '<div class="todogroup pcol k'+g[0]+(ls.length?"":" empty")+'"><h3><span class="when '+["now","dec","year"][g[0]]+'">'+esc(g[1])+'</span> <span class="small muted">('+ls.length+')</span></h3>'+(ls.length?'<ul>'+ls.map(function(l){var key=lineKey(l),on=lineDone(l);
        return '<li class="pcard'+(on?" done":"")+'"><label><input type="checkbox" data-done="'+key+'"'+(on?" checked":"")+'><span>'+esc(l.text)+(l.who?' <span class="small muted">('+esc(l.who)+')</span>':"")+'</span></label>'+prioTag(l)+'</li>';}).join("")+'</ul>':'<p class="small muted nonyet">None yet</p>')+'</div>';}).join("")+'</div>':"")+gapHtml(done)+
    // Walk-through (9 Dec 2026): the tools not answered yet are named after the plan (they were above it); with nothing
    // checked yet there is no plan, so they follow the lead as the one thing to do. Still a status message.
    banner+pictureHtml(done)+
    // Worth a look: every reason, and the values questions' button where that is all that is missing (F16, decision 3).
    (wl.length?'<div class="worthlook" id="worthLook"><h3 id="worthLookH" tabindex="-1">Worth a look</h3><p class="small muted">No action needed, but each has something unclear or that could be better.</p><ul class="small">'+wl.map(function(t){return '<li><b>'+esc(t.name)+':</b> '+esc(worthReasons(t).join(" "))+valuesBtn(t)+'</li>';}).join("")+'</ul></div>':"")+
    (fine0.length&&needs?'<p class="small"><b>No action needed:</b> '+esc(fine0.map(function(t){return t.name;}).join(", "))+'.</p>':"")+
    // W48-19 review (phase 2, item 6): the summary can be read here before it is copied.
    // Item 14: with nothing checked yet there is nothing to copy, so the summary's buttons wait (they stay in the page, hidden).
    '<div class="row"><button type="button" class="btn" id="previewTop" aria-expanded="false" aria-controls="sumPreview"'+(done.length?"":" hidden")+'>See the summary first</button><button type="button" class="btn primary" id="copyBoardTop"'+(done.length?"":" hidden")+'>'+(SOLE()?"Copy a summary":"Copy summary for your "+TR())+'</button><button type="button" class="btn" id="shareTop" hidden aria-describedby="shareNote">Share the summary</button><button type="button" class="btn" id="toMatters"'+(done.length?"":" hidden")+'>Choose what matters most to '+(SOLE()?"me":"us")+'</button><span id="copiedTop" class="toast" role="status" aria-live="polite"></span></div><p class="small muted" id="shareNote" hidden>Share passes the summary to the app you choose.</p><textarea id="copyAreaTop" class="copyout" readonly aria-label="Summary to copy" hidden></textarea><button type="button" class="btn ghost small" id="selAllTop" hidden>Select all</button>'+
    '<div id="sumPreview" class="sumprev stack" hidden><p class="small muted">'+(SOLE()?"This is the summary Copy a summary copies.":"This is the summary for your "+esc(TR())+". Copy summary copies exactly this.")+'</p><pre id="sumPreviewText" class="copyout" tabindex="0" role="region" aria-label="The summary"></pre></div></section>'+
    // 9 Dec, Paul's test of 3.8.0 (W48-19): with no tool fully answered there are no results: What to do is one line
    // (the banner, with Answer them), and what would look like results (the terms, the reminders, the detail fold with
    // its zero tiles and empty tables, Print) is in the page for its controls but hidden, and the fold stays closed.
    (done.length?twSection()+comeBackHtml():'<div hidden>'+twSection()+comeBackHtml()+'</div>');
  FROM_MATTERS=false;
  // Decision 1 (Paul, 1 Dec 2026): plan first, then how each tool is doing (folded on a phone, key first), then the glance
  // and the map together in one fold, then the detail.
  var hOpen=HEALTH_OPEN==null?!narrow():HEALTH_OPEN;
  // 9 Dec brand round (W48-19), from Paul's thin-results test: with four tools or fewer each tool's block above already
  // draws its checks, so the table is hidden (kept in the page, as the hidden results are) and the checks are drawn once.
  var health=done.length?'<section class="stack health-s" aria-labelledby="healthH"'+(done.length<=FEW?" hidden":"")+'><h2 id="healthH">How each tool is doing</h2>'+healthTable(done)+'</section>':"";
  var fits=done.length?'<details class="fold fits" data-fold="fits"'+(state.foldFits?" open":"")+'><summary>See how it fits together: your tools at a glance, and where your information is kept</summary><div class="stack">'+stackSection(done,ts.filter(function(t){return !scored(t);}))+whereSection()+'</div></details>':"";
  h=todo+health+fits+'<details class="fold detail" data-fold="detail"'+(!done.length?" hidden":state.foldDetail?" open":"")+'><summary>See the detail: results for each tool, who does what, and downloads</summary><div class="stack detailbody">'+h+'</div></details>';
  h+='<div class="navrow"><button type="button" class="btn" id="back2">Change answers</button><button type="button" class="btn ghost" id="toHow2">How this works</button><span class="row"><button type="button" class="btn" id="printDecide"'+(done.length?"":" hidden")+'>Print or save as PDF</button></span></div>';
  // W48-19 review (bug 8): deleting everything is not beside Print: it is last on the page, set apart and marked as a warning.
  if(state.mode!=="example")h+='<div class="row dangerzone"><button type="button" class="btn danger" id="clearAll">Delete all my answers</button><span class="small muted">This removes your list and every answer from this browser. Save to a file first if you want to keep them.</span></div>';
  view.innerHTML=h;

  bindLaw();
  var co=document.getElementById("copyOwners");if(co)co.addEventListener("click",function(){copy(ownersText());});
  // The map is at the end of this step now (3.0): the button scrolls to it.
  // W48-19 review (phase 2, item 2): the small map above the plan opens the full map the same way.
  function toMap(){var ff=view.querySelector('details[data-fold="fits"]');if(ff&&!ff.open){ff.open=true;state.foldFits=true;save();}var w=document.getElementById("whereH");if(w){w.setAttribute("tabindex","-1");w.focus({preventScroll:true});w.scrollIntoView({block:"start"});}}
  document.getElementById("toData").addEventListener("click",toMap);
  var mt=document.getElementById("mapThumb");if(mt)mt.addEventListener("click",toMap);
  view.querySelectorAll('a[href="#worthLook"]').forEach(function(a){a.addEventListener("click",function(e){var w=document.getElementById("worthLookH");if(!w)return;e.preventDefault();w.focus({preventScroll:true});w.scrollIntoView({block:"start"});});});
  view.querySelectorAll('a[href="#gaps"]').forEach(function(a){a.addEventListener("click",function(e){var g=document.getElementById("gaps");if(!g)return;e.preventDefault();g.open=true;var s=g.querySelector("summary");s.focus({preventScroll:true});s.scrollIntoView({block:"center"});});});
  document.getElementById("toHow2").addEventListener("click",showHow);
  document.getElementById("printDecide").addEventListener("click",function(){window.print();});
  view.querySelectorAll("details[data-fold]").forEach(function(d){d.addEventListener("toggle",function(){foldRead(d);save();});});
  document.getElementById("copyBoardTop").addEventListener("click",function(){copy(board(),"Top");});
  // W48-19 review (phase 2, items 6 and 7): the summary shown before copying (as text, never as markup), and the way back.
  var pv=document.getElementById("previewTop");
  function showPreview(){var box=document.getElementById("sumPreview");if(!box.hidden)document.getElementById("sumPreviewText").textContent=board();}
  pv.addEventListener("click",function(){var box=document.getElementById("sumPreview"),open=box.hidden;box.hidden=!open;pv.setAttribute("aria-expanded",open?"true":"false");pv.textContent=open?"Hide the summary":"See the summary first";showPreview();});
  document.getElementById("saveHook").addEventListener("click",function(){saveToFile();document.getElementById("hookStatus").textContent="Saved. Look in your downloads folder.";});
  document.getElementById("icsHook").addEventListener("click",function(){downloadIcs();document.getElementById("hookStatus").textContent="Calendar file saved. Open it to add the reminders.";});
  // F12: on a phone that has a share sheet, the summary can go straight to Mail or a message (the person chooses where).
  var sh=document.getElementById("shareTop");if(sh&&done.length&&navigator.share&&window.matchMedia&&matchMedia("(pointer:coarse)").matches){sh.hidden=false;var sn=document.getElementById("shareNote");if(sn)sn.hidden=false;sh.addEventListener("click",function(){navigator.share({text:board()}).catch(function(){});});}
  var sa=document.getElementById("selAllTop");if(sa)sa.addEventListener("click",function(){var a=document.getElementById("copyAreaTop");a.focus();a.select();});
  view.querySelectorAll("[data-done]").forEach(function(c){c.addEventListener("change",function(){var l=lines.find(function(x){return lineKey(x)===c.dataset.done;});if(!l)return;setDone(l,c.checked);leaveExample();save();
    c.closest("li").classList.toggle("done",c.checked);var pp=document.getElementById("planProgress");if(pp)pp.textContent=planProgress(lines);
    var fs=document.getElementById("firstStep"),nx=lines.filter(function(x){return !lineDone(x);})[0];if(fs){fs.innerHTML=firstStepHtml(nx);fs.hidden=!nx;}showPreview();});});
  bindStack();
  // W48-19 review (bug 3): "2 waiting for answers" opens the first of them in step 2.
  view.querySelectorAll("[data-wait]").forEach(function(b){b.addEventListener("click",function(){var i=ts.findIndex(function(x){return x.key===b.dataset.wait;});if(i<0)return;state.cur=i;state.grid=false;state.qmode=false;state.howPage=false;go(3);});});
  view.querySelectorAll("[data-hwhy]").forEach(function(b){b.addEventListener("click",function(){var r=document.getElementById(b.getAttribute("aria-controls")),o=b.getAttribute("aria-expanded")==="true";b.setAttribute("aria-expanded",o?"false":"true");r.hidden=o;});});
  view.querySelectorAll("[data-hf]").forEach(function(f){f.addEventListener("click",function(){view.querySelectorAll("[data-hf]").forEach(function(x){x.setAttribute("aria-pressed",x===f?"true":"false");});
    view.querySelectorAll("tr[data-hrow]").forEach(function(tr){var show=f.dataset.hf==="all"||f.dataset.hf===tr.dataset.hrow,nx=tr.nextElementSibling;tr.hidden=!show;if(nx&&nx.classList.contains("hwhy")){var b=tr.querySelector("[data-hwhy]");nx.hidden=!show||!b||b.getAttribute("aria-expanded")!=="true";}});
    var hs=document.getElementById("hfStatus"),all=view.querySelectorAll("tr[data-hrow]").length,shown=view.querySelectorAll("tr[data-hrow]:not([hidden])").length;if(hs)hs.textContent="Showing "+shown+" of "+all+" tools.";});});
  document.getElementById("toMatters").addEventListener("click",function(){go(1);});
  document.getElementById("dlCsv").addEventListener("click",downloadCsv);
  document.getElementById("printIt").addEventListener("click",function(){window.print();});
  document.getElementById("saveFile").addEventListener("click",function(){saveToFile();document.getElementById("fileStatus").textContent="Saved. Look in your downloads folder.";});
  bindOpenFile(document.getElementById("openFile"),document.getElementById("fileStatus"));
  var f=document.getElementById("finish");if(f)f.addEventListener("click",function(){state.cur=ts.findIndex(function(t){return !scored(t);});state.grid=false;state.qmode=false;state.howPage=false;go(3);});
  view.querySelectorAll("[data-dec]").forEach(function(s){s.addEventListener("change",function(){var t=ts.find(function(x){return x.key===s.dataset.dec;});t.decision=s.value;leaveExample();render();var e=document.getElementById(s.id);if(e)e.focus();var ds=document.getElementById("decStatus");if(ds&&(s.value==="Replace"||s.value==="Retire"||s.value==="Reduce dependency")&&cardFam(t))ds.textContent="Advice for "+t.name+" is under Thinking of changing a tool, below.";});});
  view.querySelectorAll("[data-next]").forEach(function(s){s.addEventListener("input",function(){var t=ts.find(function(x){return x.key===s.dataset.next;});t.next=s.value;leaveExample();save();});});
  view.querySelectorAll("[data-due]").forEach(function(s){s.addEventListener("change",function(){var t=ts.find(function(x){return x.key===s.dataset.due;});t.due=s.value;leaveExample();render();var e=document.getElementById(s.id);if(e)e.focus();});});
  var cA=document.getElementById("cmpA"),cB=document.getElementById("cmpB");
  cA.addEventListener("change",function(){state.cmpA=cA.value;state.cmpB="";render();document.getElementById("cmpA").focus();});
  cB.addEventListener("change",function(){state.cmpB=cB.value;render();document.getElementById("cmpB").focus();});
  view.querySelectorAll("[data-cmpb]").forEach(function(b){b.addEventListener("click",function(){state.cmpB=b.dataset.cmpb;render();var e=view.querySelector('[data-cmpb="'+b.dataset.cmpb+'"]');if(e)e.focus();});});
  document.getElementById("back2").addEventListener("click",function(){state.grid=false;state.qmode=false;state.howPage=false;if(state.cur>=ts.length)state.cur=0;go(3);});
  // "Check it in step 2": that tool's questions, with More detail open and focused.
  view.querySelectorAll("[data-detail]").forEach(function(b){b.addEventListener("click",function(){var key=b.dataset.detail,i=ts.findIndex(function(x){return x.key===key;});if(i<0)return;
    MORE_OPEN[key]=true;state.cur=i;state.grid=false;state.qmode=false;go(3);var s=view.querySelector("details.moredetail>summary");if(s){s.focus({preventScroll:true});s.scrollIntoView({block:"center"});}});});
  var ca0=document.getElementById("clearAll");if(ca0)ca0.addEventListener("click",openClear);
  document.getElementById("copyRows").addEventListener("click",function(){copy(tsv());});
  document.getElementById("copyBoard").addEventListener("click",function(){copy(board());});
}
function ownerTasks(){
  var out={},NOBODY="Nobody yet: name an owner",BOARDK=SOLE()?"You":BOARD()==="trustees"?"Your trustees":"Your board";
  function add(o,x){(out[o]=out[o]||[]).push(x);}
  state.tools.forEach(function(t){
    if(!scored(t))return;
    var a=action(t),o=own(t)?ownerName(t):NOBODY;
    var mine=t.next&&String(t.next).trim()?String(t.next).trim():"";
    if(a===FIX){add(o,{tool:t.name,task:nextStep(t),lvl:"risk"});if(pendingMission(t))add(BOARDK,{tool:t.name,task:(SOLE()?"After the fix, decide whether you accept the ":"After the fix, decide on the ")+ML()+" concern. "+[].concat(why(t).mission).join(" "),lvl:"watch"});}
    else if(a===DECIDE)add(BOARDK,{tool:t.name,task:nextStep(t),lvl:"watch"});
    else if(a===YEAR)add(o,{tool:t.name,task:mine||nextStep(t),lvl:"watch"});
    else if(mine)add(o,{tool:t.name,task:mine,lvl:"ok"});
    else if(t.decision==="Replace"||t.decision==="Retire")add(o,{tool:t.name,task:"Decision is to "+t.decision.toLowerCase()+" it. Plan the move before it renews.",lvl:"watch"});
  });
  var keys=Object.keys(out).sort(function(a,b){return a===NOBODY?-1:b===NOBODY?1:a===BOARDK?1:b===BOARDK?-1:a.localeCompare(b);});
  var r={};keys.forEach(function(k){r[k]=out[k];});return r;
}
// A tab or a line break inside a name or a next step must not start a new line or column in copied text.
// Unicode line and paragraph separators, VT, FF and NEL count as line breaks too (privacy check, PR #35).
function oneLine(v){return String(v==null?"":v).replace(/[\t\n\r\v\f\u0085\u2028\u2029]+/g," ");}
function ownersText(){
  var by=ownerTasks(),L=[];
  // Each line starts with fixed text, never with what was typed: "Owner: " or "- " (#19). The tool's
  // own group names ("Nobody yet: name an owner", "Your trustees") are fixed text already.
  var FIXED=["Nobody yet: name an owner","Your trustees","Your board","You"],typed={};
  state.tools.forEach(function(t){if(own(t))typed[ownerName(t)]=1;});
  Object.keys(by).forEach(function(o){L.push(FIXED.indexOf(o)>=0&&!typed[o]?o:"Owner: "+oneLine(o).trim());by[o].forEach(function(x){L.push("- "+oneLine(x.tool)+": "+oneLine(x.task));});L.push("");});
  return L.join("\n");
}

// ---------- Step 4: your data ----------
function whereSection(){
  var done=state.tools.filter(scored),h='';
  var zones=[["UK, EU or EEA","",function(t){return !onDevice(t)&&t.where===EU;}],["Outside the UK, EU or EEA","out",function(t){return !onDevice(t)&&t.where===ELSE;}],["Not sure","unk",function(t){return !onDevice(t)&&(t.where===DK||!t.where);}],["On your devices","dev",onDevice]];
  h+='<section class="stack" aria-labelledby="whereH"><div class="s4 stack"><h2 id="whereH">Where your information is kept: the map</h2><p class="muted">Where a company is based matters less than whether you know where your information is and who can reach it.</p></div>'+overviewMap(done)+mapLegend()+'<p class="small muted">Tools with a heavy border hold sensitive details.</p><div class="strip">';
  zones.forEach(function(z){var here=done.filter(z[2]);
    h+='<div class="zone '+z[1]+'"><h3>'+esc(z[0])+' <span class="muted small">('+here.length+')</span></h3><div class="tchips">'+(here.length?here.map(function(t){return '<span class="tchip'+(t.data==="Sensitive"?" sens":t.data==="Personal"?" pers":"")+'">'+esc(t.name)+(t.based===ELSE&&z[1]===""?' <span class="muted">(supplier elsewhere)</span>':"")+'</span>';}).join(""):'<span class="small muted">None</span>')+'</div></div>';});
  h+='</div></section>';

  return h;
}
// "Open a saved file" is here too, so it can be reached after "Start your own" (28 Oct 2026).
// With no tools yet there is nothing to save, so only Open is offered.
var OPEN_ANY='<input type="file" id="openAny" class="vh" accept=".json,application/json"><label class="btn ghost" for="openAny">Open a saved file</label>';
var SAVE_ROW='<div class="row small savebar"><button type="button" class="btn ghost" id="saveAny">Save to a file</button><span class="muted">to carry on later or on another computer.</span>'+OPEN_ANY+'<span id="saveAnyStatus" class="toast" role="status" aria-live="polite"></span></div>';
var OPEN_ROW='<div class="row small savebar"><span class="muted">Saved your answers to a file before?</span>'+OPEN_ANY+'<span id="saveAnyStatus" class="toast" role="status" aria-live="polite"></span></div>';
function bindSaveRow(){var b=document.getElementById("saveAny");if(b)b.addEventListener("click",function(){saveToFile();document.getElementById("saveAnyStatus").textContent="Saved. Look in your downloads folder.";});bindOpenFile(document.getElementById("openAny"),document.getElementById("saveAnyStatus"));}
// Step 4 (Your data) is now the end of step 3's screen (3.0). Journeys in saved files are kept as data.
// The combination both pieces of research (20 Nov 2026) name as the danger: one AI tool that holds personal data,
// reads outside content and can act without a person approving. A note, not a light (Paul, 30 Nov 2026).
function aiRisk(t){return t.kind==="AI tool"&&personal(t)&&t.reads==="Yes"&&t.act==="Yes";}
function aiFlag(t){return aiRisk(t)?'<div class="pause" role="note"><b>This combination needs care.</b><span>You said '+esc(t.name)+' holds people\'s details, reads content from outside and can act without a person approving. Someone could hide instructions in an email, page or document it reads, and it might follow them; no setting fully prevents this. To lower the risk, limit what it can reach (such as email or a shared drive) or what it can do, or have a person approve each action.</span></div>':"";}
// Library entries that belong to the same company (Paul, 30 Nov 2026, item 4). Kept by hand: the library's company
// fields name contracting entities, which differ by country. Any other library tool is its own supplier; a tool
// typed in by hand has no supplier we know, so it is not counted.
var COMPANY={"microsoft-365":"Microsoft","microsoft-copilot":"Microsoft","microsoft-forms":"Microsoft","linkedin-company-page":"Microsoft",
  "google-workspace":"Google","google-gemini":"Google","google-analytics-4":"Google","google-forms":"Google","youtube-channel":"Google","google-ads":"Google",
  "whatsapp":"Meta","facebook-page":"Meta","slack":"Salesforce","salesforce-nonprofit-cloud":"Salesforce",
  "mailchimp":"Intuit","quickbooks-online":"Intuit","e-conomic":"Visma","dinero":"Visma",
  "adobe-creative-cloud":"Adobe","adobe-express":"Adobe","paypal":"PayPal","zettle":"PayPal",
  "sage-accounting":"Sage","sage-payroll":"Sage","proton":"Proton","proton-pass":"Proton","zoom":"Zoom","zoom-ai-companion":"Zoom"};
function companyOf(t){var l=t.lib&&BYID[t.lib];if(!l||l.k==="Devices"||l.k==="App on our computers")return "";return COMPANY[l.id]||l.id;}
// Columns in the same order as the register spreadsheet v2.4 (A to AQ)
function critTool(t){return t.depend==="Critical"&&!dev(t)&&!app(t);}
function registerRows(){
  // Register v2.5 column names (Paul, 1 Dec 2026, "Full rename"), in the spreadsheet's order (A to AQ).
  var H=["Tool","Suggested action","SAFE TO USE","SOMEONE IN CHARGE","FREE TO LEAVE","WORTH THE COST (you judge)","FITS OUR VALUES","Job it does","Kind","Who is responsible (a role)","Whose name the account is in","People with full access","Someone else can get in if the code is lost","Users","Cost per year ("+(state.ccy||"GBP")+")","Staff hours per month","How much we rely on it","What we keep in it","Renewal or notice date","Two-step sign-in on (MFA)","Where the information is kept","Supplier based in","Open source","Written agreement about people's information","Can download everything","Own copy, tried getting it back","Uses our information to train AI?","Human rights concerns","Environmental concerns","Happy to say in public that we use it","Who agreed to keep using it, and when","What we decided","Next step","Next renewal date","Next step by","Reads content from outside","Acts without a person approving","Own copy of what we put in","Can everyone who needs it use it","Why we have it","Critical tools: we know who to contact at the supplier","Critical tools: they tell us before changes","Critical tools: we know who else handles our information for them"];
  var KEEPW={Tested:"Tested in another tool",Kept:"Copy kept",No:"No copy",Nothing:"Nothing put in","Don't know":"Don't know"};
  // 3.5 r3 (F2): a tool not fully answered has its answers, but no action and no checks, as on screen.
  var rows=state.tools.map(function(t){var sc=scored(t),a=sc?action(t):"";return [t.name,!sc?"":a==="Keep"?"No action needed":a===FIX?a:ACT(a),sc?safety(t):"",sc?control(t):"",sc?exitL(t):"",sc?t.value:"",sc?mission(t):"",t.job,t.kind,t.owner,t.account,t.admins,dev(t)||app(t)?"":t.recovery,t.users,t.cost,t.hours,t.depend,t.data,t.renewal,t.signin,t.where,t.based,dev(t)?"":t.open,t.terms,t.exp,t.copy,t.ai,t.rights,t.env,t.fits,t.approved,({"Reduce dependency":"Rely on it less","Retire":"Stop using"}[t.decision]||t.decision),t.next,t.renewalDate,t.due,t.kind==="AI tool"?t.reads:"",t.kind==="AI tool"?t.act:"",t.kind==="AI tool"?(KEEPW[t.keep]||""):"",dev(t)?"":t.access,t.whyhave,critTool(t)?t.supc:"",critTool(t)?t.notice:"",critTool(t)?t.others:""]
    .map(function(v){return String(v==null?"":v).replace(/[\t\n\r]/g," ");});});
  return [H].concat(rows);
}
function tsv(){return registerRows().map(function(r){return r.map(tsvCell).join("\t");}).join("\n");}
function board(){
  var d=state.tools.filter(scored);
  function by(a){return d.filter(function(t){return action(t)===a;});}
  var fix=by(FIX),dec=by(DECIDE),year=by(YEAR);
  var crit=d.filter(function(t){return t.depend==="Critical";}).length,pers=d.filter(personal).length,ai=state.tools.filter(function(t){return t.kind==="AI tool";}).length;
  var cost=state.tools.reduce(function(s,t){return s+(Number(t.cost)||0);},0);
  var today=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
  // A sole trader's summary is written as "I" throughout; everyone else's as "we" (28 Oct 2026).
  var me=SOLE(),my=function(s){return me?s.replace(/\byour\b/g,"my").replace(/\byou (hold|still|can|accept|need|keep)\b/g,"I $1").replace(/\bcheck you can\b/g,"check I can").replace(/\byou trust\b/g,"I trust").replace(/\b[Yy]ou are\b/g,function(m){return m[0]==="Y"?"I am":"I am";}).replace(/\bYou (can|have|said|noted|keep|need|may)\b/g,"I $1").replace(/\byou (have|said|noted|may|rely)\b/g,"I $1"):s;};
  var L=[(me?"Technology Check: summary":"Technology Check: summary for our "+TR())+", "+today,""];
  // What matters to us (3.0): said first, so the reader knows what was weighed. It changes no count below.
  var hi=highThemes(),lo=THEMES.filter(function(x){return prioOf(x[0])==="Lower";});
  if(hi.length||lo.length||paceText()){
    if(hi.length)L.push((me?"My":"Our")+" priorities: "+hi.map(themeName).join("; ")+". "+SAFE_NAME+" is always checked.");
    if(lo.length)L.push("Lower priority for now: "+themeName(lo[0][0])+".");
    if(paceText())L.push((me?"My":"Our")+" approach to new technology: "+(SOLE()?paceText():paceText().charAt(0).toLowerCase()+paceText().slice(1))+".");
    L.push("");}
  var open=state.tools.length-d.length;
  L.push(me?"1. What I depend on":"1. What we depend on");
  // Fix round (audience item 9): with tools still waiting, the counts say they are of the tools answered so far; and the
  // critical count says how many are devices or desktop apps, as the lines after it count those apart.
  var crT=d.filter(function(t){return t.depend==="Critical"&&!dev(t)&&!app(t);}).length,crD=crit-crT,
    critW=crit+(crT&&crD?" ("+plural(crT,"tool")+" and "+plural(crD,"device or desktop app","devices or desktop apps")+")":"");
  L.push((me?"I use ":"We use ")+state.tools.length+" tool"+(state.tools.length===1?"":"s")+(ai?", including "+ai+" AI tool"+(ai===1?"":"s"):"")+". "+
    (open&&!d.length?"None of them is answered yet.":open?(me?"So far I have answered for ":"So far we have answered for ")+d.length+" of them. Of those, "+(me?"I":"we")+" could not work without "+critW+", and "+pers+" "+(pers===1?"holds":"hold")+" information about people.":
      (me?"I could":"We could")+" not work without "+critW+". "+pers+" "+(pers===1?"holds":"hold")+" information about people.")+(cost>0?" Together they cost "+money(cost)+" a year.":""));
  // Exit for critical tools (Paul, 16 Nov 2026, decisions/2026-11-16-stack-check-open-source.md, item 2): how many
  // could be moved, from the Exit answers the tool already has, in place of an open-source count. Summary only: the
  // lights and the suggested action are unchanged. Devices and desktop apps have no export question, so they are counted
  // on their own, by their backup.
  var cr=d.filter(function(t){return t.depend==="Critical";}),our=me?"my":"our";
  function exitLine(list,noun,nouns,has){if(!list.length)return;var g=list.filter(function(t){return exitL(t)==="Green";}).length;
    L.push(list.length===1?(me?"My ":"Our ")+"critical "+noun+(g?" "+has[0]:" "+has[1])+".":g+" of "+our+" "+list.length+" critical "+nouns+" "+(g===1?has[0]:has[2])+".");}
  exitLine(cr.filter(function(t){return !dev(t)&&!app(t);}),"tool","tools",me?["lets me download everything and has a spare copy I have tried","does not yet let me download everything with a spare copy I have tried","let me download everything and have a spare copy I have tried"]:["lets us download everything and has a spare copy we have tried","does not yet let us download everything with a spare copy we have tried","let us download everything and have a spare copy we have tried"]);
  exitLine(cr.filter(function(t){return dev(t)||app(t);}),"device or desktop app","devices or desktop apps",me?["has a spare copy I have tried","does not yet have a spare copy I have tried","have a spare copy I have tried"]:["has a spare copy we have tried","does not yet have a spare copy we have tried","have a spare copy we have tried"]);
  // One company behind several critical tools (Paul, 30 Nov 2026, item 4): one outage or one account problem then
  // reaches all of them. Only library tools, grouped by company; only companies with two or more.
  var byCo={};cr.forEach(function(t){var c=companyOf(t);if(c)(byCo[c]=byCo[c]||[]).push(t);});
  var many=Object.keys(byCo).filter(function(c){return byCo[c].length>1;});
  many.forEach(function(c){var ts=byCo[c],l=BYID[c];
    L.push(ts.length+" of "+our+" "+cr.length+" critical tools come from one company, "+(l?l.name:c)+": "+ts.map(function(t){return oneLine(t.name);}).join(", ")+". An outage or account problem there can reach all of them.");});
  if(many.length&&cr.some(function(t){return !companyOf(t)&&!dev(t)&&!app(t);}))L.push("Tools typed in by hand are not counted in this, because their company is not known.");
  // AI (Paul, 30 Nov 2026, items 2 and 3). Summary only: the lights and the suggested action are unchanged.
  var ais=d.filter(function(t){return t.kind==="AI tool";});
  // Only clear answers count: the question is optional, "Not sure" is neither a yes nor a no (audience test, 30 Nov),
  // and a tool with nothing put in it has nothing to copy (Paul, 30 Nov 2026).
  var aisA=ais.filter(function(t){return t.keep==="Tested"||t.keep==="Kept"||t.keep==="No";});
  if(aisA.length){var kt=aisA.filter(function(t){return t.keep==="Tested";}).length,kc=kt+aisA.filter(function(t){return t.keep==="Kept";}).length,n=aisA.length,We=me?"I":"We",we=me?"I":"we",
      put=" own copy of what "+we+" have put into ",tools=n===1?our+" AI tool":kc<n?kc+" of "+our+" "+n+" AI tools":n===2?"both "+our+" AI tools":"all "+n+" of "+our+" AI tools";
    if(!kc)L.push(We+" do not keep "+our+put+(n===1?our+" AI tool.":our+" "+n+" AI tools."));
    else L.push(We+" keep "+our+put+tools+(kt===kc?", and "+(kc===1?"have set it up":"have set each up")+" in another tool to check.":kt?", and have set "+kt+" of them up in another tool to check.":", but have not tried "+(kc===1?"it":"them")+" in another tool."));}
  // Names start no line and carry no line break, so a pasted summary cannot turn a name into a spreadsheet formula.
  var risky=ais.filter(aiRisk);
  if(risky.length)L.push((risky.length===1?"One AI tool, "+oneLine(risky[0].name)+", holds":risky.length+" AI tools ("+risky.map(function(t){return oneLine(t.name);}).join(", ")+") hold")+" information about people, read"+(risky.length===1?"s":"")+" content from outside and can act without a person approving. Limit what "+(risky.length===1?"it":"each")+" can reach or do, or have a person approve each action.");
  // Not sure whether it can act, with the other two parts true: a line to check, not a warning (audience test, 30 Nov).
  ais.filter(function(t){return personal(t)&&t.reads==="Yes"&&t.act==="Don't know";}).forEach(function(t){L.push("Check whether "+oneLine(t.name)+" can act without a person approving: it holds information about people and reads content from outside.");});
  if(open)L.push(plural(open,"tool")+" "+(open===1?"is":"are")+" not answered yet and not included below.");
  L.push("");
  // 3.5 (Paul, 1 Dec 2026): the same list as the plan on screen, in the same kinds and counts, with done ones marked.
  var plan=planLines(d),me2=me;
  function sec(k,head,none){var ls=plan.filter(function(l){return l.k===k;});L.push(head+" ("+ls.length+")");
    ls.forEach(function(l){L.push("- "+my(sumLine(l)));
      if(k===1&&l.t&&l.t.kind==="AI tool")aiOptions().forEach(function(x,i){L.push("  Option "+(i+1)+": "+x[0]+". "+x[1]);});});
    if(!ls.length)L.push("- "+none);L.push("");}
  var nDone=plan.filter(lineDone).length;
  if(plan.length)L.push(plan.length+" action"+(plan.length===1?"":"s")+(nDone?", "+nDone+" done":"")+".","");
  sec(0,me2?"2. What I am fixing now":"2. What we are fixing now","Nothing");
  sec(1,me2?"3. What I need to decide":"3. What we need you to decide","None");
  sec(2,me2?"4. What I will look at this year":"4. What we will look at this year","None");
  // 3.5 r3 (F7): Worth a look reaches the summary too: no action, but something unclear or that could be better.
  var wl=d.filter(worthLook);
  if(wl.length){L.push("Worth a look (no action needed):");wl.forEach(function(t){var r=oneLine(worthReasons(t).join(" "));L.push("- "+oneLine(t.name)+": "+(me?my(r).replace(/\bYou\b/g,"I").replace(/\byou\b/g,"I"):r.replace(/\bYou\b/g,"We").replace(/\byour\b/g,"our").replace(/\byou\b/g,"we")));});L.push("");}
  // Supplier-terms watch (W48-19): one line, only when a checked tool's terms changed in the last three months.
  var tw=twRun()?twTools().filter(function(x){return x.ch.length;}):[];
  if(tw.length)L.push("Changes to the terms of "+our+" tools in the last three months: "+tw.map(function(x){return x.ch.map(function(c){return oneLine(x.t.name)+", "+longDate(c.date)+", "+twTheme(c.theme)+": "+oneLine(c.note).replace(/[.;\s]+$/,"");}).join("; ");}).join("; ")+".","");
  var cu=comingUp();if(cu.length){L.push("");L.push("Coming up in the next 90 days:");cu.forEach(function(i){L.push("- "+fmtDate(i.d)+": "+oneLine(i.tool)+", "+oneLine(i.what)+(i.who?" ("+oneLine(i.who)+")":""));});}
  L.push("");L.push(me?"Everything else stays as it is. I look at this list again once a year, and whenever I start using a new tool.":"Everything else stays as it is. We look at this list again once a year, and whenever someone starts using a new tool.");
  return L.join("\n");
}
function copy(text,where){
  var area=document.getElementById("copyArea"+(where||"")),msg=document.getElementById("copied"+(where||""));
  area.value=text;
  function fallback(){area.hidden=false;var sa=document.getElementById("selAll"+(where||""));if(sa)sa.hidden=false;area.focus();area.select();msg.textContent="Select all and copy the text below.";}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){area.hidden=true;var sa=document.getElementById("selAll"+(where||""));if(sa)sa.hidden=true;msg.textContent="Copied. Paste it where you need it.";},fallback);}
  else fallback();
}
var STEP_NAMES=["Your tools","The questions","What to do"];
// The title is sent with every counted visit (Umami), so it must never depend on an answer or a choice (privacy
// check, 1 Dec 2026): one fixed title per screen, whatever the organisation type.
function stepTitle(){document.title=HOWV?"How this works: Technology Check":state.step===3&&state.howPage?"How we work: Technology Check":state.step===1?"What matters: Technology Check":state.step?"Step "+NAVOF[state.step]+" of 3, "+STEP_NAMES[NAVOF[state.step]-1]+": Technology Check":"Technology Check by Jura Labs: stay in command of your technology";}
// On a step change, move focus to the new step's first heading, so keyboard and
// screen-reader users start at the top of the new content (WCAG 2.4.3).
function focusHeading(sel){var h=document.querySelector(sel||"#view > .banner, #view h1");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true});}}
function go(n){if(n===3&&state.step!==3)topFirst();HOWV=false;state.step=n;state.howPage=false;state.allPage=false;state.review=false;if(n!==2)UNDO=null;render();window.scrollTo({top:0});focusHeading(n===4&&document.getElementById("todoH")?"#todoH":undefined);}
// Keep focused fields clear of the sticky step bar (WCAG 2.2, 2.4.11). A bar taller than a fifth of
// the screen (large text on a phone) scrolls with the page instead, and then needs no padding (2 Nov 2026).
// Above phone width the three steps are one row where they fit, otherwise one a row (3.0), never
// two and one (a11y audit of PR #35; 3.0: "full" is set only after measuring the row without it).
function stepRows(nav){nav.classList.remove("half","full");if(!matchMedia("(min-width:561px)").matches)return;
  function rows(){var t={};[].forEach.call(nav.querySelectorAll("li"),function(l){t[l.offsetTop]=1;});return Object.keys(t).length;}
  if(rows()===1)return;nav.classList.add("full");}
function padForSteps(){var nav=document.querySelector("nav.steps");if(!nav)return;stepRows(nav);var h=nav.offsetHeight;nav.classList.toggle("tall",h>innerHeight/5);
  document.documentElement.style.scrollPaddingTop=getComputedStyle(nav).position==="sticky"?(h+8)+"px":"";}
window.addEventListener("resize",padForSteps);
var PRINT_OPENED=null;
window.addEventListener("beforeprint",function(){PRINT_OPENED=[];document.querySelectorAll('#view details[data-fold="detail"], #view details[data-fold="fits"], #view details[data-fold="health"], #view details.gaps').forEach(function(d){if(!d.open){d.open=true;PRINT_OPENED.push(d);}});});
window.addEventListener("afterprint",function(){if(PRINT_OPENED){PRINT_OPENED.forEach(function(d){d.open=false;});PRINT_OPENED=null;}});
// Text size can change without a resize, so the bar's own size is watched too.
if(window.ResizeObserver&&document.querySelector("nav.steps"))new ResizeObserver(function(){padForSteps();}).observe(document.querySelector("nav.steps"));

document.querySelectorAll("nav.steps [data-step]").forEach(function(b){b.addEventListener("click",function(){
  if(state.mode==="example"&&state.step===0){var own=ownSaved();if(own)state=own;else{state=blank();state.mode="own";}}
  go(+b.dataset.step);});});
document.getElementById("startOwn").addEventListener("click",function(){var own=ownSaved();if(own){state=own;go(own.step>0?own.step:2);}else{state=blank();state.mode="own";go(2);}});
document.getElementById("footHow").addEventListener("click",function(){showHow();});
// 9 Dec design review (W48-19, item 12): the footer's two other links open How this works at the text moved there.
function showHowAt(id){showHow();var h=document.getElementById(id);if(h){h.scrollIntoView();focusHeading("#"+id);}}
document.getElementById("footFacts").addEventListener("click",function(){showHowAt("hwFacts");});
document.getElementById("footLicence").addEventListener("click",function(){showHowAt("hwLicence");});
document.getElementById("exStart").addEventListener("click",function(){document.getElementById("exampleEdit").hidden=true;document.getElementById("startOwn").click();});
// 3.5 r3 (F10): back to the control that was tried (found again after a redraw), or the heading if it is gone.
document.getElementById("exKeep").addEventListener("click",function(){document.getElementById("exampleEdit").hidden=true;var e=null;try{e=exReturn&&view.querySelector(exReturn);}catch(x){}if(e&&e.offsetParent!==null)e.focus();else focusHeading();});
document.getElementById("exampleEdit").addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();document.getElementById("exKeep").click();}});
// The example is read-only. Changes are stopped in the capture phase, before any handler
// runs; looking around (steps, folds, compare, the map's law toggle, search) still works.
var EX_EDIT='input,select,textarea,[data-lib],[data-remove],#addTool';
// 3.5 (Paul, 1 Dec 2026): in the example, the priorities, How we work and the plan's ticks can be tried. The example is
// never saved, so nothing is kept; each screen says so.
var EX_OK='#findTool,#newName,#newJob,#cmpA,#cmpB,[data-law],[name="org"],[name="loc"],#ccy,#home,[type="file"],[data-prio],[name="pace"],[name^="how-"],[data-done]';
var exReturn="";
function exTarget(el){if(state.mode!=="example"||!el||!el.closest)return null;var c=el.closest(EX_EDIT);return c&&!c.matches(EX_OK)&&view.contains(c)?c:null;}
function exampleEdit(c){exReturn=!c?"":c.id?"#"+c.id:c.dataset&&c.dataset.lib?'[data-lib="'+c.dataset.lib+'"]':c.dataset&&c.dataset.remove?'[data-remove="'+c.dataset.remove+'"]':c.name?'[name="'+c.name+'"]':"";var b=document.getElementById("startOwn");document.getElementById("exStart").textContent=b?b.textContent:"Start your own";document.getElementById("exampleEdit").hidden=false;document.getElementById("exStart").focus();}
// W48-19 review (phase 6): "Confirm the answers we filled in" (live checks) and "Filled in, not confirmed" (the results'
// strip) open the tool's page at the first such answer a check rests on, with More questions open if it is there.
function confirmPre(key){var i=state.tools.findIndex(function(x){return x.key===key;});if(i<0)return;var t=state.tools[i],pc=preChecks(t);
  var f=PRE_FIELDS.filter(function(g){return Object.keys(pc).some(function(k){return pc[k]===g;});})[0];if(!f)return;
  // The page reads its folds back before it redraws, so an open fold on screen is opened too.
  if(!toolQs(t).some(function(x){return x.f===f;})){MORE_OPEN[key]=true;view.querySelectorAll("details.moredetail").forEach(function(d){if(d.dataset.key===key)d.open=true;});}
  state.cur=i;state.grid=false;state.qmode=false;state.howPage=false;state.allPage=false;
  if(state.step!==3)go(3);else{render();window.scrollTo({top:0});}
  var r=view.querySelector('input[name="'+f+'-'+key+'"]:checked')||view.querySelector('input[name="'+f+'-'+key+'"]');
  if(r){r.focus({preventScroll:true});r.closest("fieldset").scrollIntoView({block:"center"});}}
view.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-confirm]");if(b)confirmPre(b.dataset.confirm);});
view.addEventListener("click",function(e){var c=exTarget(e.target);if(!c||c.matches("input[type=text],input[type=date],input[type=number],input[type=search],select,textarea"))return;e.preventDefault();e.stopImmediatePropagation();exampleEdit(c);},true);
// Stop both events, then redraw once afterwards. Redrawing inside the first event would detach
// the field, and its second event (a select fires input then change) would skip this guard.
var exPending=false;
["change","input"].forEach(function(ev){view.addEventListener(ev,function(e){var c=exTarget(e.target);if(!c)return;e.stopImmediatePropagation();if(exPending)return;exPending=true;setTimeout(function(){exPending=false;render();exampleEdit(c);},0);},true);});
// M2: the clear-everything question starts on the safe answer; Escape keeps the answers.
function closeClear(){document.getElementById("confirmClear").hidden=true;var c=document.getElementById("clearAll");if(c)c.focus();}
document.getElementById("clearNo").addEventListener("click",closeClear);
document.addEventListener("keydown",function(e){if(e.key!=="Escape")return;var cc=document.getElementById("confirmClear"),ee=document.getElementById("exampleEdit");if(cc&&!cc.hidden){e.preventDefault();closeClear();}else if(ee&&!ee.hidden){e.preventDefault();document.getElementById("exKeep").click();}});
// Opening a saved file over work in progress asks first (Paul, 30 Oct 2026); "Keep my list" is the safe answer and gets focus.
var replacePending=null;
function hasOwnWork(){return !!((state.mode!=="example"&&state.tools.length)||ownSaved());}
// While it is open, Escape anywhere keeps the list, and focused fields scroll clear of the pinned banner (WCAG 2.4.11, a11y audit 30 Oct 2026).
function replaceEsc(e){if(e.key==="Escape"){e.preventDefault();closeReplace();}}
function showReplace(on){var b=document.getElementById("confirmReplace");b.hidden=!on;document.documentElement.style.scrollPaddingBottom=on?(b.offsetHeight+16)+"px":"";if(on)document.addEventListener("keydown",replaceEsc);else document.removeEventListener("keydown",replaceEsc);}
function askReplace(input,status,apply){if(!hasOwnWork()){apply();return;}replacePending={input:input,status:status,apply:apply};document.getElementById("confirmClear").hidden=true;showReplace(true);status.textContent="Replace your current list?";document.getElementById("replaceNo").focus();}
// Keep my list. If the page was redrawn meanwhile (a step change), the open control is gone: focus the heading and say it in the status line there now.
function closeReplace(){var p=replacePending;replacePending=null;showReplace(false);if(!p)return;var msg="Your list is unchanged. Nothing was opened.";
  if(document.body.contains(p.input)){p.status.textContent=msg;p.input.focus();}else{var st=document.getElementById("fileStatus")||document.getElementById("saveAnyStatus");if(st)st.textContent=msg;focusHeading("#view h2");}}
// Clear everything and the replace question never show together: opening one cancels the other.
function openClear(){if(replacePending)closeReplace();document.getElementById("confirmClear").hidden=false;document.getElementById("clearNo").focus();}
document.getElementById("replaceNo").addEventListener("click",closeReplace);
document.getElementById("replaceYes").addEventListener("click",function(){var p=replacePending;replacePending=null;showReplace(false);if(p)p.apply();});
document.getElementById("clearYes").addEventListener("click",function(){document.getElementById("confirmClear").hidden=true;// Clear everything means everything: the kind of organisation, place and currency go back to the defaults too.
  // 3.5 r3 (F17): and lands on step 1, a new empty list.
  state=null;START_CHOICE=null;try{localStorage.removeItem(KEY);}catch(e){}state=blank();go(2);});
// Another tab cleared the saved list, or replaced it with a different one (#21). This tab drops its
// own copy and shows the start screen with what is saved now, so it never writes an old list back
// after Clear everything. An edit to the same list in another tab does not reset this one. It does
// not save while doing so, or the two tabs could keep resetting each other.
// "The same list" means the same tools and the same kind of organisation, place and currency, so a
// clear is noticed even when the list has no tools yet (privacy check, PR #35).
function listKeys(s){return s&&s.mode!=="example"&&s.tools?[s.org,s.loc,s.home,s.ccy].join("|")+"\n"+JSON.stringify([s.prio||{},s.pace||"",s.how||{}])+"\n"+s.tools.map(function(t){return t.key;}).sort().join("\n"):"";}
window.addEventListener("storage",function(e){
  if(e.storageArea!==localStorage||(e.key!==KEY&&e.key!==null))return;adoptSaved();});
// A page brought back with the Back button may have missed the storage event while it was away.
window.addEventListener("pageshow",function(e){if(e.persisted)adoptSaved();});
function adoptSaved(){
  if(!state||state.mode==="example")return;
  if(listKeys(load())===listKeys(state))return;
  replacePending=null;showReplace(false);document.getElementById("confirmClear").hidden=true;
  var s=load();state=s||example();RESUME=s&&s.step>0?s.step:1;state.step=0;
  adopting=true;try{render();}finally{adopting=false;}
  // The control that had focus is gone, so focus goes to the heading, and the reason is said once
  // (after a moment, so a status line that has just been drawn is read out).
  window.scrollTo({top:0});focusHeading();
  setTimeout(function(){var st=document.getElementById("fileStatus");if(st)st.textContent="Your list was cleared or replaced in another tab.";},150);
}
render();
padForSteps();
