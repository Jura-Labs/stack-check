/* example.js: The worked example: the same fictional charity as the guide and the register
   Split from the prototype (artifact version 18, 29 September 2026) by tools/split-prototype.py. */
"use strict";
// W48-19 review (bug 7): a sole trader has no staff, so the shared-devices entry reads in their words. The library id is the same.
var SOLE_NAME={byod:"Personal laptops or phones also used for work"};
function libName(l){return l&&l.id&&SOLE_NAME[l.id]&&typeof SOLE==="function"&&SOLE()?SOLE_NAME[l.id]:(l&&l.name)||"";}
// W48-19 review (phase 2): the library's job "Staff devices" reads "Work devices" for a sole trader, kept as added.
var SOLE_JOB={"Staff devices":"Work devices"};
function libJob(l){var j=(l&&l.job)||"";return SOLE_JOB[j]&&typeof SOLE==="function"&&SOLE()?SOLE_JOB[j]:j;}
function fromLib(l){
  var t={key:(l.id||"custom")+"-"+Math.random().toString(36).slice(2,7),lib:l.id||null,note:l.note||""};
  FIELDS.forEach(function(f){t[f]="";});
  t.name=libName(l);t.job=libJob(l);t.kind=l.k||"";
  if(l.k==="Devices"){t.signin=l.signin||"";}
  else if(l.id){
    // A supplier fact of "Don't know" is not pre-filled as the person's answer: "Not sure" scores
    // Control or Exit red before they have seen the question (review, 30 Sep). Blank is neutral,
    // as in the register; the facts panel still shows what we found.
    t.where=l.w&&l.w!==DK?l.w:"";t.based=l.b||"";t.open=OPENW(l.o);t.exp=l.x&&l.x!==DK?l.x:"";t.loc=l.loc&&l.loc!=="UNKNOWN"?l.loc:(l.w===ELSE?"OTHER":"");t.hq=l.hq||"";t.note="";
    // A UK data centre is only right for UK customers: elsewhere in Europe, use the EU region the supplier lists.
    if(t.loc==="GB"&&typeof state!=="undefined"&&state&&state.loc&&state.loc!=="UK"&&(l.locs||[]).some(function(c){return c!=="GB";}))t.loc=(l.locs||[]).filter(function(c){return c!=="GB";})[0];
    // Register v2.2: an app on our computers is not asked about location, supplier or export.
    if(l.k==="App on our computers"){t.where="";t.based="";t.exp="";t.loc="";t.hq="";}
    // W48-19 review (phase 4b): a program with no account and no two-step sign-in at all (our research: "no", only GIMP and
    // Inkscape) has its answer filled in as "This tool does not have it". Everywhere else the research says whether the
    // supplier offers it, not whether you have switched it on, so nothing is filled in.
    if(l.k==="App on our computers"&&l.mfa==="no")t.signin="Not offered";
  }
  // W48-19 review (phase 4b): Windows 10 stopped getting free security updates on 14 October 2025 (the card's own fact),
  // so the updates question is filled in as No, as the library's sign-in answer for it already says.
  if(l.id&&DEV_PRE[l.id])Object.keys(DEV_PRE[l.id]).forEach(function(f){t[f]=DEV_PRE[l.id][f];});
  // W48-19 review (phase 4): which answers we filled in, so each is marked "We filled this in, check it" until the person
  // answers it. A plain string of field names, so a saved file keeps it. It changes no light (markPre in app.js).
  var pre=["where","based","open","exp","loc","hq"].filter(function(f){return !!t[f];});
  if(l.id&&t.kind==="App on our computers"&&t.signin)pre.push("signin");
  if(l.id&&DEV_PRE[l.id])pre=pre.concat(Object.keys(DEV_PRE[l.id]));
  t.pre=pre.join(" ");
  return t;
}
var DEV_PRE={win10:{upd:"No"}};
function example(){
  // The example's own answers are its answers, not ones we filled in, so only the rest keep their mark.
  function mk(id,a){var t=Object.assign(fromLib(BYID[id]),a);t.pre=t.pre.split(" ").filter(function(f){return f&&!(f in a);}).join(" ");return t;}
  var tools=[
   mk("microsoft-365",{name:"Microsoft 365 Business Basic",owner:"Office manager",account:"Organisation",admins:"Two or more",cost:0,hours:2,depend:"Critical",data:"Personal",renewal:"Annual, April",signin:"Yes",where:EU,based:ELSE,open:"No",terms:"Yes",exp:"Yes",copy:"No",ai:"No",rights:"Not checked",env:"Not checked",fits:"Yes",value:"Green",decision:"Reduce dependency",next:"Set up an independent backup of mailboxes and files, and test one restore by December."}),
   mk("mailchimp",{owner:"Comms lead",account:"Organisation",admins:"One person",cost:480,hours:3,depend:"Important",data:"Personal",renewal:"Monthly",signin:"Yes",where:ELSE,based:ELSE,open:"No",terms:DK,exp:"Yes",copy:"No",ai:DK,fits:"Yes",value:"Amber",decision:"Replace",next:"Add a second admin this week. Then compare two newsletter tools that keep data in the UK or EU before the next renewal."}),
   mk("zoom",{name:"Zoom Pro",owner:"Office manager",account:"Organisation",admins:"Two or more",cost:150,hours:0,depend:"Important",data:"Internal",renewal:"Annual, June",signin:"No",where:ELSE,based:ELSE,open:"No",terms:"Yes",exp:"Partial",copy:"No",ai:DK,fits:"Yes",value:"Amber",decision:"Keep",next:"Switch on MFA for everyone."}),
   mk("dropbox",{job:"Shared files (duplicates SharePoint)",owner:"",account:"Personal",admins:DK,cost:0,hours:1,depend:"Important",data:"Sensitive",signin:DK,where:ELSE,based:ELSE,open:"No",terms:"No",exp:"Yes",copy:"No",value:"Red",decision:"Retire",next:"Move the files into SharePoint, then delete them from the personal Dropbox."}),
   mk("canva",{owner:"Comms lead",account:"Organisation",admins:"Two or more",cost:0,hours:2,depend:"Minor",data:"None",renewal:"Free plan",signin:"Yes",where:ELSE,based:ELSE,open:"No",terms:"Yes",exp:"Partial",copy:"No",value:"Green",decision:"Keep"}),
   Object.assign(fromLib({name:"Donor CRM (UK-hosted)",job:"Donors and supporters",k:"Software"}),{loc:"GB",hq:"GB",owner:"Fundraising lead",account:"Organisation",admins:"Two or more",cost:1368,hours:4,depend:"Critical",data:"Sensitive",renewal:"Annual, January",signin:"Yes",where:EU,based:EUR,open:"No",terms:"Yes",exp:"Yes",copy:"Yes",value:"Green",decision:"Keep"}),
   mk("plausible-analytics",{owner:"Comms lead",account:"Organisation",admins:"Two or more",cost:108,hours:0,depend:"Minor",data:"None",renewal:"Annual, March",signin:"Yes",where:EU,based:EUR,open:"Yes",terms:"Yes",exp:"Yes",copy:"Yes",value:"Green",decision:"Keep"}),
   mk("win10",{name:"Laptops on Windows 10 (5)",owner:"Office manager",account:"Organisation",admins:"Two or more",cost:0,hours:3,depend:"Critical",data:"Sensitive",renewal:"Updates ended Oct 2025",signin:"No",upd:"No",copy:"No",value:"Red",decision:"Replace",next:"Upgrade to Windows 11 where possible, test Linux Mint on one, and replace the rest."}),
   mk("chatgpt",{name:"ChatGPT (staff personal accounts)",job:"Drafting and summaries",owner:"",account:"Personal",admins:DK,cost:0,hours:0,depend:"Important",data:"Personal",signin:DK,where:ELSE,based:ELSE,open:"No",terms:"No",exp:"Partial",copy:"No",ai:"Yes",fits:"Needs discussion",value:"Green",decision:"Replace",next:"Agree one AI tool on an organisation account, and a one-page rule on what must never go into it."})
  ];
  // Register v2.3: the example answers Yes to account recovery where two people can manage the tool (as the spreadsheet).
  tools.forEach(function(t){if(t.admins==="Two or more"&&t.kind!=="Devices"&&t.kind!=="App on our computers")t.recovery="Yes";});
  var k=function(i){return tools[i].key;};
  // 3.0: the example's priorities and how it works (made up, like the rest of the example).
  return {v:7,prio:{independence:"High",people:"High"},pace:"careful",how:{written:"Some of them",rule:"No",call:"Not sure",skills:"Sometimes"},showLaw:true,org:"nonprofit",loc:"UK",home:"GB",ccy:"GBP",mode:"example",step:4,cur:0,jcur:0,tools:tools,journeys:[
   {title:"A supporter signs up at an event",who:"Supporter",stops:[
    {ref:"x:paper",how:""},{ref:k(5),how:"Typed in by hand"},{ref:k(1),how:"Automatic connection"},
    {ref:k(3),how:"Saved or exported as a file"},{ref:k(0),how:"Sent by email"},{ref:k(7),how:"Downloaded to a device"}]},
   {title:"A staff member replies to a supporter",who:"Supporter",stops:[
    {ref:k(0),how:""},{ref:k(8),how:"Pasted into an AI tool"}]}
  ]};
}
