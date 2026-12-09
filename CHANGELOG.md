# Changelog

Technology Check (formerly Stack Check) has its own version. Each release
names the register version it implements: Technology Check 3.0.x implements
register v2.4.

## 3.8.0 (9 December 2026)

The design review of 9 December 2026 (W48-19), as Paul chose it that day: the whole proposal, the theme following
the device, the all-tools grid retired, the example kept beside Start, and "Who is this for?" folded. No light or
suggested action changes: `scoring.js` is unchanged, the register stays v2.5, and the copied summary, the register
and the CSV are as they were. Nothing new leaves the browser: the analytics are unchanged, and the Content Security
Policy changes in one place only, `font-src 'self'` for the heading font served from this site (brand round, below).

- **One sheet of warm paper.** Warmer colours, a warm dark theme (#262220), larger text (17px) in five sizes, no
  capitals, no outlines round every box, answers drawn as real radio buttons, and the three steps as words.
- **The theme follows your device**, and is light where the device does not say. A choice made with the switch
  (now in the footer) is still remembered and wins.
- **One filled button a screen.** Start and See an example first keep the same weight.
- **The five checks are drawn one way**: a short list of shape, name and word.
- **What your answer did stays in view**: a strip at the foot of a tool's card shows the five shapes and the checks
  that changed and have a value ("Safe to use is now OK."). It goes with the next answer that changes nothing it
  shows, and with the next tool. Screen readers hear the same sentence as before, once. The strip keeps room for its
  own height and moves the answer in focus clear of it, and does not move with reduced motion.
- **A tool's card is shorter at the top**: "Tool 3 of 7", then its checks and questions. The list of tools and the
  other ways to answer are under the questions.
- **The start screen**: the slogan, two sentences and the buttons first; what you get as five rows; "Set up for:
  A charity or non-profit, UK. Not right? Change this." folds the two set-up questions; no step bar.
- **What to do** leads with what is fine, then the verdict and "Start with this", one line about the plan, the plan,
  and then each tool's checks with their names as column heads.
- **Each screen's heading is its main heading**; the header is the Jura Labs wordmark and "Technology Check".
- **The footer** is one sentence and a row of links. The licence, suggested credit, where the facts come from, the
  source code and the mission moved, word for word, to the end of How this works.
- **The all-tools grid is retired.** Answer one tool at a time, or one question at a time for all tools. A list or
  file saved with the grid open opens one tool at a time, with every answer kept.
- When half the actions or more are linked to a high priority, that is said once above the plan.
- **Fix round of 9 December 2026** (the walk-through and the accessibility audit of this release):
  - Who the check is set up for is shown on every step and printed with What to do, with a button that opens the
    set-up choices; in Europe it names the country ("Denmark"). When Europe is chosen and no country is stored, the
    region of the browser's first language (for example da-DK) is chosen as the country if it is in the list, and can
    be changed there; it is read in this browser and never sent. A language's region is not where someone lives.
  - What to do draws the five checks once: the table of each tool has no second key, no fold and no filters. What the
    second key said about Fits our values is in "What the five checks mean".
  - A tool's card shows one line until a check has a value, so the first question sits higher.
  - "What the check is built on" moved, word for word, from the start screen to How this works.
  - Headings no longer skip a level (an h3 straight under a screen's h1 is now an h2, and keeps its look); tool chips
    are a group named by the job and its heading; the fallback copy box has a border; the open set-up says "Done";
    How we work has its own page title (a fixed one: a tool's name is never in the title); the amber text colour
    (#865700) is 4.5:1 on the tinted background; on a narrow screen with large text, tool names sit above their
    five marks instead of breaking mid-word.
- With nothing answered yet, What to do offers one filled button, "Answer them", and nothing to copy.
- The EU country list starts with "EU or EEA, country not stated", then the countries A to Z (the stored answer
  is unchanged).

New or changed words on screen:

- Header: "Technology Check" (was "Technology Check by Jura Labs"). Removed: "List your software and devices. Get a
  short list of what to fix, what to decide and what to look at this year." The slogan and "A plain check of the
  software and devices your organisation relies on." are now on the start screen only.
- Start screen: no "Start here" heading. "Welcome back." begins the returning visitor's sentence. "Set up for: A
  charity or non-profit, UK." with "Not right? Change this." (fix round; first "Change"; was "... You can change this later."). "What you get at the end",
  "Shared files a made-up tool", "What to do: This year", "Each tool's five checks and what to do, and a map of
  where your information is kept." "Open a saved file" is a link.
- Tool card: "Tool 3 of 7" (was "Tool 3 of 7, key tool 1 of 2. 1 of 8 questions answered. 2 of 7 tools answered.").
  "All 7 tools, 2 answered", "Other ways to answer". The first Problem note starts with the check's name (was "Problem means
  something is wrong."). Removed: "The same questions. The grid suits a wide screen."
- Key tools: "Choose up to five you could not manage without for a week. We ask about those first, and you can see
  results after them." (fix round; was "Tap up to five. ... Choosing one answers “How much do you rely on it?” for
  it.")
- What to do: "4 of your 9 tools are fine. 5 need attention." (was "5 of your 9 tools need attention. 4 are
  fine."). "Most of these actions (9 of 10) are about what matters most to you: ..." (or "Every action here is about ...", or
  "This action is about ..."; "to this charity" in the example; fix round, was "9 of these 10 actions are linked to
  your high priorities: ..."). "Shapes as well as colours: circle OK, triangle Check, square Problem, dashed not
  checked yet." (said once; the numbered key and the table's second key are gone). When no tool is fine: "All 3 tools
  need something. Start with the first fix below." (or "... the first action below." when nothing is to fix now;
  "All 3 tools checked so far need something." with tools still to answer; was "3 of your 3 tools need attention.").
  "What comes after the first fix" (was "Problems that get an action once the first fix is done"), "Not on the
  plan yet, and why" (was "Problems not on the plan, and why"), "What waits, and why" (fix round; was "Problems that get an action later, or are not on the plan").
- Footer: "Technology Check 3.7.0 by Jura Labs, a Community Interest Company registered in the UK. This is general
  guidance, not legal advice." (fix round; was "... Stay in command register: Jura Labs provides general guidance and
  not legal advice."; the version is set at release). Links "Where the facts come from" and
  "Licence and source code" (new). How this works: headings "Where the facts come from", "Licence and source code"
  and "About Jura Labs" (new) over the footer's old text.
- Step bar: the steps' second lines ("Tick what you use", "Tools: 2 chosen", "1 of 3 answered", "Fixes, decisions,
  this year") are still read by screen readers but no longer shown; the count of tools answered is shown under a
  tool's questions instead.
- The not-answered notice is now after the plan, and reads "Xero, Zoom and WhatsApp are still to do." with "Answer
  them" (fix round; was "Not answered yet: Xero, Zoom, WhatsApp. They still have questions to answer, so they are not
  checked yet."). On a phone with more than three: "12 tools are still to do." (was "12 tools not answered yet. They
  are not checked yet.").
- Fix round, also new: "Set up for: A charity or non-profit, UK. Not right? Change this." on the start screen (was
  "... Change"), with "Done" when open; "For: A charity or non-profit, UK. Not right? Change this." on step 1 (was
  "For: ... (change)") and, as a line with a button, on the questions and What to do; "The five checks appear here
  as you answer." on a tool's card before any check has a value; the strip's "Safe to use is now OK." (screen readers
  still hear "Safe to use now shows OK."); in What the five checks mean: "Fits our values shows Check until all four
  of its questions are answered, and Not checked while none is."; How we work's page title "How we work: Technology
  Check". Removed: the filter buttons "All 9", "Needs something (5)", "No action needed (4)", the fold "The five
  checks for each tool (9)" and the table's key.
- Removed with the grid: "Answer all tools in one grid", "Answer for all your tools at once" and the grid's words,
  "Back to the grid".

Paul's test of 9 December 2026 (two tools, nothing to do; and a list with no tool finished). What to do "looked
like the table from step 2". No light, suggested action, summary, register or CSV changes:

- **Nothing to do is one line**: "Nothing to fix now, nothing for your trustees to decide, and nothing planned for
  this year." ("your board" outside the UK and for cultural organisations; "you" for a sole trader). With one action
  or more, the three kinds all show, "None yet" where a kind has none, as before (Paul, 8 December).
- **The lead is honest.** Tools with nothing to do but a Check are "fine for now", and the lead names those checks
  and links to Worth a look: "Both of your tools are fine for now. 4 checks are worth a look: Free to leave and Fits
  our values for Xero and Canva. See why, under Worth a look." (or "Each tool's checks are below, with Why." when
  Worth a look does not list every tool named). A long tool name wraps in Worth a look. "Working well" is kept for tools with no Check. Two tools are "Both": "Both of your tools are
  working well." (was "All 2 of your tools are working well."), "Both tools need something." (was "All 2 tools need
  something."); "All 3 of your tools ..." from three.
- **Each tool's checks, with four tools or fewer**, are a block per tool: its name, what to do, the five checks as
  shape, name and word (as on a tool's card), and "Why". From five tools the grid with the checks' names as column
  heads stays. The table "How each tool is doing" below is unchanged. "Share the summary" waits for a tool to be
  answered too.
- **"See what to do now"** (on a tool's card and in one question at a time) shows once one tool is fully answered.
  The Next button and the step bar are as they were.
- **With no tool fully answered**, What to do is one line: "Xero and Canva are still to do. Answer the questions
  for at least one tool to see what to do." with "Answer them" (was the same two sentences apart, above empty
  results). The detail fold, its zero tiles and empty tables, the reminders, the suppliers' terms and Print are
  hidden until a tool is answered.

Brand round of 9 December 2026 (W48-19): the tool against the Jura Labs brand book, as Paul decided it. No light,
suggested action, register or CSV changes; `scoring.js` is unchanged. The privacy sentence is unchanged.

- **Montserrat for headings**, served from this site: one file, `assets/fonts/montserrat-latin-wght.woff2`
  (37,956 bytes; the Latin subset of the variable font, which has æ, ø, å, é, ü, £ and €), with its SIL Open Font
  License beside it (`assets/fonts/OFL.txt`) and in NOTICE and the README. `font-display: swap`. Body text stays on
  the system fonts. The Content Security Policy's one change: `font-src 'none'` is now `font-src 'self'` in
  `index.html`, and `404.html` gains `font-src 'self'`. No other site is named; the no-egress test still passes.
  - `index.html`: `default-src 'none'; script-src 'self' https://analytics.juralabs.org; style-src 'self'; img-src 'self'; connect-src https://analytics.juralabs.org; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; manifest-src 'self'`
  - `404.html`: `default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'`
- **Terracotta** on the start screen's heading ("Stay in command of your technology") and on links, which keep their
  underline; other screens' headings stay charcoal.
- **Brand colours** for the sheet (#FBF8EF), secondary text (#5E574B) and hairlines (#DACDB0) in the light theme.
  The amber text colour stays #865700 and controls keep their 3:1 edge.
- **Type towards the brand scale**: screen headings up to 36px, the start heading up to 48px (hyphenated if it must
  break on a narrow screen with large text), section headings 26px, sub-headings 20px, the line under the start
  heading 20px. Small text stays 15px.
- **Corners**: buttons and tabs are pills (rounded at 1.5rem, so a wrapped label stays readable), cards 12px,
  fields, answers and tags 4px.
- **Hairlines, not shadows**: the strip at the foot of a tool's card and the fixed prompts lose their shadows; the
  strip has a 3:1 edge.
- **48px between the sections of What to do** (not on a tool's card).
- The tool card's section heads ("Costs and renewals", ...) are in sentence case, not capitals.
- The favicon is #A04838 (it was the retired #A9533B; `favicon.png` and the wordmark were already right).
- **With four tools or fewer**, "How each tool is doing" is hidden: each tool's block already draws its checks, so
  they are drawn once. From five tools the table shows as before.
- In those blocks, "(filled in, not confirmed)" is on its own line under the word.

New or changed words on screen:

- Start screen: "It helps you see where your data is kept, what suppliers say about AI and how hard it would be to
  leave. First results take about 20 minutes: list your tools, then answer for the five you rely on most. Add the
  rest when you can." (was "See your first results in about 20 minutes: list your tools, ..."). The first sentence
  is claims row 93, word for word.
- A tool's More questions: "Used for ..." (was "Unlocks ...", five group lines), and for People "Used for the
  summary, and for an action if some people cannot use it" (was "Unlocks an action if some people cannot use it,
  and the summary").
- Copied summary heading: "Technology Check: summary" (was "Technology check: summary").
- Tools doing a similar job: "(Offering donors a choice of how to pay is fine.)" says "audiences" for a cultural
  organisation and "clients" for a sole trader.
- Every action, in order: "No action needed" (was "Working well") over the tools with nothing to do, some of which
  may show Check.
- Come back to it: "Save your answers to a file, and open it here to see any changes to these suppliers' terms."
  (was "We check these suppliers' terms every month. Open your saved file to see changes."; "every month" is said
  once, under Your suppliers' terms).
- What the five checks mean: "The check looks at how things are set up and who is responsible. It does not test
  how secure a tool actually is." (copied from How this works).
- How this works: About Jura Labs is the approved public story: "Jura Labs is a public-interest technology lab. We
  challenge technological dependency and build alternatives. We make open tools and provide independent advice to
  help people and organisations understand the technology they rely on, retain control of their data and make their
  own decisions." (was "Building ethical technology that serves people and the planet."). Section 3 says "our free
  register spreadsheet, named in the credit below" (was "the free Stay in command register spreadsheet"), so the
  register's name appears once, in the credit.
- Page description (search results): "A free, plain check of the software and devices your organisation relies on.
  It helps you see where your data is kept, what suppliers say about AI and how hard it would be to leave. No
  account. Your answers stay in this browser and are never sent anywhere." (was "... get a recommendation on what to
  do ..."). The title and the og tags are unchanged.

## 3.7.0 (8 December 2026)

Changes from the Technology Check review of 8 December 2026 (W48-19,
Paul in the terminal, decisions/2026-12-08-technology-check-review-amendments.md).
No light or suggested action changes: `scoring.js` is unchanged, and the
register stays v2.5. Tried first on the staging copy at test.check.juralabs.org.

- **First results sooner.** At the end of step 1 your list is shown by job,
  and you pick up to five tools you could not work for a week without
  (that is your answer to "How much do you rely on it?"). Step 2 starts with
  them, and once they are answered you can see your first results. The start
  screen says "See your first results in about 20 minutes". There is no
  running time total while choosing (decision 11a amended).
- **Questions for all your tools.** Four questions asked once (sign-in with a
  Microsoft or Google account, two-step sign-in on it, accounts in the
  organisation's name, two or more people with full access) fill in each
  tool's answers. Filled-in answers, and those from our supplier research,
  say "We filled this in, check it", and any answer on a tool overrides them.
  A check that depends on a filled-in answer you have not confirmed, where a
  different answer would change it, gets a dotted ring.
- **One question at a time, for all tools**: a phone-friendly way through
  step 2. Roles already used are offered as one-tap answers to "Who is
  responsible?".
- **Live checks.** Each tool's five checks update as you answer. After every
  five tools you are offered "Save to a file".
- **What to do** opens with a verdict sentence with numbers, then each tool's
  five checks and a button to the map, then the plan. Each action has its own
  tick box; ticks saved before carry over. Fixes, decisions and this year's
  list always show, with "None yet". Tools with nobody responsible share one
  card. Problems that get an action only after the first fix are listed, in
  plain words. See the summary before you copy it; it says how many tools it
  covers. "Come back to it" offers Save to a file and a calendar file (.ics)
  of renewal dates and a yearly check, made in this browser.
- **Start screen**: a picture of a finished result, the three principles
  ("Your data is yours." "People make the decisions." "Use what works, not
  what's biggest."), the defaults shown ("You can change this later") and
  "See an example first (2 minutes, nothing to fill in)".
- **Step 1**: password managers move to job 1; "Other everyday tools";
  "Social media and advertising"; work phones, Chromebooks and Linux laptops
  added (facts Unknown); Google Analytics 4 shown in the UK (decision 8a
  amended); tools mainly used in Europe under "Also listed"; all jobs on one
  page; the count no longer pushes the chips down.
- **Wording**: the values question asks "Would you be comfortable if your
  supporters knew you used it?" (audiences, clients); the rules question
  asks which of accounts, AI and new tools have agreed rules; optional
  questions are grouped by what they unlock; sole trader and cultural
  organisation wording in more places; "EU or EEA, country not stated" on the
  map outside the UK; device hints for phones, Chromebooks, Linux and Macs.
- **Fixes**: progress counts per tool; "N waiting for answers" instead of
  "None listed"; the legend matches the values check; "Delete all my
  answers" moved to the bottom as a warning; the chip tick is drawn, not
  read out; focus fixes; the light theme is now really tested.
- **Privacy**: no new requests and no new analytics events. The network test
  now walks the new features; spreadsheet cells starting with hidden
  characters are also guarded; SECURITY.md describes the calendar file.
- **Accessibility** (audit of 9 December): answer cards have a visible
  edge (3:1 or more, light and dark); the chosen cell in the all-tools grid
  shows in Windows high contrast; the map thumbnail is named by its sentence;
  results put focus on the "What to do" heading; the "Show whose law applies"
  tick box is 24px; the example and clear-everything notices are labelled
  sections. Real screen-reader checks are still owed.

## 3.6.0 (3 December 2026)

The suppliers' terms watch comes into the tool, with the December library
re-check. No light or suggested action changes: `scoring.js` is unchanged,
and the register stays v2.5.

- Canva and BrightHR AI wording (W48-19, Paul, 3 December 2026), from the suppliers' own pages read on 2 December and re-read in a browser on 3 December. Canva: AI training now "Depends on the plan" (was "No"): the privacy policy allows training on your content subject to Privacy settings; Teams, Business and Enterprise content is not used; whether the Canva for Nonprofits team counts as a Teams account is now a question to ask. The line "the default is off" is removed: no Canva page states the default. BrightHR: its AI Policy (29 May 2026) says everything its AI software produces becomes the intellectual property of Bright HR. Checked dates unchanged; no light or suggested action changes.
- Library re-check (W48-19, 2 December 2026), on the suppliers' own pages: ChatGPT plans now include Business storage; ChatGPT workspaces cannot require two-step sign-in; Claude storage stated for commercial plans; Mistral hosted in the EEA; Gemini review and Workspace wording; Otter training wording and export link; Fireflies processing in the US; Zoom AI Companion two-step sign-in; Microsoft Copilot wording for 9 December 2026; Microsoft Forms in the Microsoft 365 entry; X terms in force; Trello data contribution; Sage offer and opt-out scope; Proton Pass locations; Jotform, Umami, monday.com and Zoom data regions; Windows 10 paid updates. Third-party sources replaced with suppliers' own pages for Airtable, Notion, Eventbrite, Zoom, Salesforce (MFA), mailbox and LastPass; adequacy sources added for Proton, Infomaniak and Matomo. Checked dates move to 2 December 2026 for the eight AI tools only; footer range now ends 2 December 2026. Stale sources from the terms-watch baseline (2 December 2026): 69 moved and 5 gone links replaced with the suppliers' current pages or removed where another source already holds the fact (34 tools; checked dates unchanged). Facts changed: Eventbrite non-profit pricing only where Pro is still offered; BrightPay for Business keeps payroll data in the UK and becomes cloud-only from January 2027 (the cloud FAQ line about saving a payroll file is gone); Element hosting regions Frankfurt, Stockholm, London or Ohio; Airtable's annual-billing discount does not apply to non-profit plans; e-conomic 2FA is required for password sign-in, with passkeys as the alternative. Mollie: privacy statement re-read at its new address (version of 2 November 2026); AI training stays Yes for customers' data, not payers'. Donorfy: whether Access Evo features are switched on automatically is now a question to ask. Unknown points inside texts (Proton, Proton Pass, ChatGPT, Otter, Jotform, Sage) are now stated as facts or as what to ask. Typo fixed in the X note.
- **Suppliers' terms** (W48-19, Paul, 2 December 2026). The page loads `assets/terms-watch.js`, the monthly machine read of the suppliers' pages behind the library. Each tool's facts panel says "Facts checked" (as before) and "Supplier's pages last read", and lists any reviewed change to its terms in the last three months. What to do has a short "Your suppliers' terms" section for the person's own checked tools: the recent changes, or "No changes recorded to your tools' terms since ...". The copied summary gets one line only when there are changes. How this works explains the monthly read. Sources the watch could not read are not shown. A missing file or a tool with no entry shows nothing. No light or suggested action changes.
- Beside Share the summary (touch-screen phones): "Share passes the summary to the app you choose." (Paul, 2 December 2026). SECURITY.md describes Copy and Share.

## 3.5.0 (1 December 2026)

What to do comes first, and says where to start (Paul, 1 December 2026,
after the flow and senior reviews). No light or suggested action changes:
`scoring.js` is unchanged, and the register stays v2.5.

- **Plan first.** The report opens on What to do: one line, a first step
  ("Start with this: ... Who: ..."), the plan with a box to tick for each
  action, Worth a look and Copy summary. Then How each tool is doing (on a
  phone, folded as "The five checks for each tool", with the colour key
  first), then the glance and the map together in one fold, "See how it
  fits together", then the detail.
- **One list of actions** for the plan, the tiles and the copied summary,
  counted the same way in all three. The summary is written to its reader
  ("Please decide whether we accept that"), keeps the first step of the
  How we work card, and includes Worth a look.
- **Only fully answered tools are checked.** A tool with questions still
  to answer gets no light, action or map count anywhere (the register
  table, the copied register, the CSV, the map's strip and the tiles), and
  is named once: "Not answered yet: ... Answer them".
- **Every Check and Problem has a reason,** all of them in the health
  table and in Worth a look. Where Fits our values is a Check only because
  the values questions are not answered, it names them (AI training, human
  rights, the environment) and a button opens them.
- **Ticks follow the fix.** A ticked action stays with its tool, its kind
  of action and its fix; if the answers change the fix, the new line starts
  unticked, and a tool joining a grouped line unticks it. Ticks saved by
  3.3 and 3.4 are carried over once.
- **How we work** moves from What matters to the end of the questions:
  asked once, after the last tool, and it can be skipped. Priorities and
  the approach to new technology stay on What matters; plan lines say
  which are linked to a priority, and coming back says so.
- **Undo.** Removing a tool from your list offers Undo, with its answers,
  until you move on.
- **Sole traders** read "Not just me", "Fits my values", and questions and
  a summary in their own words ("I", "my"). The register keeps its words.
- **The example stays the example:** who it is for cannot be changed
  inside it, its costs are always in pounds, priorities, How we work and
  ticks can be tried without saving, and Keep exploring returns to where
  you were.
- **Where you are:** tools from another country are offered only when you
  search for them; for a tool you type in, where the supplier is and the
  two countries for the map are asked on its page.
- **Plain words throughout:** information (not data), backup sign-in
  codes, OK, Check and Problem, one count helper ("1 tool"), "Your tool
  needs attention", the list looked at again once a year, a three-line key
  for the glance, and a plain first line on where each supplier keeps
  information.
- **Smaller fixes:** the currency chosen on the start screen is kept; Clear
  and start lands on step 1; Change answers opens a tool's page; an empty
  What to do still offers Delete all my answers; a file with no tools says
  it opened; step 2 with no tools says why; the questions' header updates
  as you answer; copy offers Select all, and Share on a phone; the step bar
  scrolls with the page on phones, so it never covers a button.

## 3.4.0 (1 December 2026)

- **Register v2.5** (`downloads/stay-in-command-register-v2.5.*`) uses the
  same plain words as the tool (Paul, 1 December 2026, "Full rename"): the
  five checks are Safe to use, Someone in charge, Free to leave, Worth the
  cost and Fits our values; "Keep" is "No action needed"; the decision words
  are Keep, Rely on it less, Replace and Stop using; "owner" is "who is
  responsible"; Start here and the Summary tab are in plain English. No rule
  changes: 300 of 300 random answer sets match `scoring.js` in both formats.
  v2.4, v2.3 and v2.2 stay for older links.
- The copied register and the CSV use v2.5's column names and words, so
  they paste straight into the new spreadsheet.

## 3.3.0 (1 December 2026)

- **What to do is a plan you can tick off.** Three columns (fix it
  ourselves now, a decision for the trustees, this year), one card per
  action with who does it and a box to tick. Ticks are kept in this browser
  and in the saved file, and the plan says how many are done.
- **Your technology at a glance,** in two views beside the map. *What sits
  on what*: devices, the main account people sign in with, everyday tools
  and AI tools, each tool coloured by what to do and sized by how much you
  rely on it, with the five checks marked on it. The main account is our
  guess (the email and files tool you rely on most) and says so. *Who holds
  our information*: tools grouped by where the information is kept, then by
  the company that holds it. Each view has a table version.
- No light or suggested action changes.

## 3.2.0 (1 December 2026)

Plainer words and the chosen designs (Paul, after the UI audit of
1 December 2026). The rules, the five checks and the suggested actions
are unchanged; the register spreadsheet keeps its own names until
register v2.5.

- **Plain English throughout**, from an audit of every screen: "people's
  details" and "information" for data, "full access" for admin, "someone
  responsible" for owner, "a spare copy you have tried" for a tested
  backup, "download a copy of everything" for export, "a written agreement
  about people's information" for data protection terms. Two-step sign-in
  keeps (MFA) in brackets once.
- **The five checks have plain names on screen:** Safe to use, Someone in
  charge, Free to leave, Worth the cost, Fits our values. "Working well" is
  now "No action needed".
- **Find your tools one job at a time:** ten everyday questions, such as
  "How do you send newsletters?", with the search kept for people who know
  what they use.
- **One page per tool, with big answers** that say what each choice means,
  and a line on why each question is asked. Or **answer all tools in one
  grid**, one row per tool, with the same answers.
- **The report starts with each tool at a glance:** the five checks as
  words and shapes as well as colours, what to do, and the reasons one
  click away. Then the list of what to do, then the map, then the detail.
- The copied summary counts match the lines under them, and a decision
  that waits on a fix is no longer shown under "(0): None".

## 3.1.0 (1 December 2026)

A simpler version (Paul, after the journey review of 1 December 2026). The
rules, the five lights and the suggested actions are unchanged.

- **Start with who it is for, then your tools.** Organisation type and place
  are on the start screen. The three steps are Your tools, The questions and
  What to do.
- **About ten questions for each tool on screen:** who owns it, whose account,
  who can manage it, how much you depend on it, what it holds, two-step sign-in
  (and recovery, when it is on), a backup, whether it is worth it, and whether
  it fits your mission and values. A tool you add by hand is also asked whether
  you can get the data out and where it is kept, because a blank answer counts
  against it. Everything else is under "More about this tool (optional)".
- **What to do is one screen:** one sentence, then what to fix yourselves now,
  what your trustees must decide and what to look at this year, one line each
  with who does it, and the summary to copy for your trustees. The detail (the
  lights, the register and your decisions, owners, the map, downloads) opens
  below it.
- **What matters to us comes after the results,** as a way to put the actions
  in order.
- Fixed: a tool whose only problems were in grouped cards got an empty card;
  laptop advice ignored the answers given; the start screen showed the
  example's counts; the personal data note showed on devices.
- Lists saved by earlier versions may not open in the same place.
## 3.0.3 (1 December 2026)

- Security fix (privacy check of 1 December 2026): in 3.0.2 the decision
  count on What to do showed tool names without escaping them, so a tool
  name containing page markup, typed in or in an opened file, could change
  the page or send part of the list to another website. Names are now
  shown as text there. The copied summary also keeps every tool name,
  owner and next step on one line, so a name cannot start a line that a
  spreadsheet reads as a formula. Tests added for both.

## 3.0.2 (1 December 2026)

- Text check of the ten hardest sentences (Paul, after the journey
  review): a plainer tagline; the start screen says what you get (what
  to fix, what your trustees must decide, what to look at this year);
  "can only be managed by one person"; "You have no backup you have
  tested"; information kept outside the UK, EU or EEA says to write down
  where and who agreed; the decision tile counts decisions waiting on a
  fix and names the tool; "Your priorities set the order. Serious
  problems always show." No light or action changes.

## 3.0.1 (1 December 2026)

- Text only, after the claims check of 3.0.0: the start screen no longer
  gives a second time estimate for What matters to us, beside the one for
  the tools; the README lists every script and says user testing has not
  yet taken place; this file no longer says the version follows the
  register's.

## 3.0.0 (30 November 2026)

The "What matters to us" design (Paul, 30 November 2026), with register
v2.4. No light and no suggested action changes: the same answers give
the same results as 2.3.1.

- **Three steps instead of four.** 1. What matters to us. 2. Look at our
  technology (tick your tools, then the questions). 3. What to do next,
  with where your data lives at the end of the same page. Lists saved in
  this browser or in a file by 2.x open on the matching step.
- **What matters to us.** Choose up to three high priorities and one
  lower priority among six: keeping costs manageable, our team's skills
  and confidence, exploring new technology, supporting our purpose and
  values, staying in control of our technology, and the people affected
  by our technology. Keeping people's information safe is always
  checked. Then how you approach new technology, and four questions
  about how you work (asked once).
- **Priorities change the order, never the findings.** Within each kind
  of action, actions linked to a high priority come first and say so.
  No priority moves an action to another kind, hides it, or changes a
  count (a test tries every combination).
- **What to do next** starts with two questions: does our technology
  cover the basics (the lights, as before), and does it support what
  matters to us. Each action now says who, when, and when to look again,
  with free help where there is some.
- **New cards about the organisation, not one tool:** agree how we work
  (who to call if an account is taken over, short rules, one page per
  critical tool), tools not worth what they cost, whether everyone can
  use a tool, and where you stand with critical suppliers. They never
  change a tool's suggested action or the counts.
- **The AI decision** sets out three options with their costs, worded by
  your approach to new technology.
- **For the trustees** (or the board): one box with the decisions, what
  is worth knowing, why you have your tools, and the next check.
- **New optional questions on each tool:** can everyone who needs it use
  it, why you have it, and, for critical tools, the supplier contact,
  notice of changes and who else handles your information. Unscored.
- **How this works:** why these priorities, the guidance it draws on,
  how the results work, what it cannot tell you, and where the evidence
  is thin. Every figure was checked against the full report on
  30 November 2026.
- **Register v2.4** (`downloads/stay-in-command-register-v2.4.*`): a What
  matters to us tab and five optional, unscored columns (AM to AQ). The
  copy and CSV exports have the same 43 columns. Formulas unchanged:
  300 of 300 random answer sets match `scoring.js` in both formats.
  v2.3 and v2.2 stay for older links.
- Free help now links to the NCSC small organisations guide: the Small
  Charity Guide link no longer works.

## 2.3.1 (30 November 2026)

- A new version number only, so that browsers which opened 2.3.0 earlier
  on 30 November load the changes made after Paul's review (the
  sole-trader labels, and the account-recovery question only when
  two-step sign-in is on). Nothing else changes.

## 2.3.0 (30 November 2026)

- After Paul's review of 2.3.0 (30 November 2026):
  - The account-recovery question is asked only when two-step sign-in is
    on, and only then can it keep Control at amber (in the spreadsheet
    too).
  - A sole trader reads "Fix now" and "A decision for you", so "Your
    decision" appears only once on Decide, as the column of decision
    words. "Plan for it" stays.

- **Register v2.3** (Paul, 30 November 2026), in the tool and in the
  spreadsheet together (`downloads/stay-in-command-register-v2.3.*`):
  - Three kinds of action: "Fix it ourselves, now", "A decision for the
    trustees" ("the board" or "the team" elsewhere, "Your decision" for
    sole traders) and "This year". v2.2's "Review at renewal" (two or
    more reds) is now part of "This year", with its own step: look at
    whether you still need it before it renews. "Keep" is unchanged.
  - Two-step sign-in "Not offered" on a tool that holds personal data
    is now amber on Safety, with a reason and a step. It does not make
    the tool a fix. Apps on your own computers stay green.
  - A new question after Admins: if the person with the sign-in code
    leaves or loses their phone, can someone else still get in? "No" or
    "Not sure" keeps Control at amber. Not asked for devices or apps on
    your own computers. Lists saved before v2.3 have no answer, which
    changes nothing.
  - The register gains three optional AI columns at the end (content
    from outside, acting without a person approving, own copy), which do
    not change any light. The register export has 38 columns.
  - Lights that change for saved lists: a tool holding personal data
    with "Not offered" sign-in moves from green to amber on Safety. No
    suggested action changes because of it.
  - The v2.2 spreadsheets stay downloadable until March 2027 for older
    links.
  - "Keep" stays in the register; the tool shows those tools under
    "Working well". Tools that stay "Working well" but have one of the
    new ambers are listed under "Worth a look", with their step.
  - The summary for trustees has a fourth section, "What we will look
    at this year".
  - The account-recovery question comes straight after the two-step
    sign-in question, and every new reason says what to do. Wording
    from a plain-language review and a simulated walk (30 Nov 2026).
  - Parity: the worked example, 63 rule cases and 300 answer sets
    recalculated in LibreOffice match `scoring.js` in both the .ods and
    the .xlsx.

- "What to do" groups repeated fixes: when two or more tools need two-step
  sign-in, they share one card ("4 tools need two-step sign-in") and one
  line in the summary, as tools with only one admin already did. A tool
  with other fixes too keeps its own card for those. Devices keep their
  own advice. The Fix now count, the lights and the suggested actions are
  unchanged.

- Library: Microsoft Copilot (formerly Microsoft 365 Copilot) is back as
  its own AI tool, covering Copilot Chat, which comes with Microsoft 365,
  and the paid add-on, with a work account (Paul, 30 November 2026). It
  has the same AI facts as the other AI tools, including the Claude
  setting Microsoft changes on 9 December 2026. Files saved with the old
  Copilot entry, merged into Microsoft 365 on 28 October, still open as
  Microsoft 365. The main list now has 89 tools, and the footer's
  checked dates run to 30 November 2026.

- Library: four AI facts for the seven AI tools (ChatGPT, Claude, Google
  Gemini, Mistral Vibe, Otter.ai, Fireflies.ai, Zoom AI Companion), read
  on the suppliers' own pages on 30 November 2026: how long AI chats and
  content are kept, where AI requests are processed, what you can export,
  and the model licence. 16 of them, and the corrections below, were
  checked a second time in a browser the same day. Export is shown in
  three parts (chats or transcripts, memory, projects and custom
  assistants), each Unknown where not established. The model licence is
  Closed (explained on the page) for ChatGPT, Claude and Gemini, whose suppliers run their own
  models and publish no weights, and Unknown for the rest (Paul,
  30 November 2026). The evidence, with quotes and addresses, is in
  research/ai-fields-check-2026-11-30.csv.
- Library corrections found on the way, same dates:
  - Google Gemini: the personal-account settings are now History and
    Chat content, on by default for adults; with History off, chats are
    kept for around two months, not 72 hours. On Workspace Business
    Standard and Plus, Gemini prompts and responses follow the data
    region for storage at rest.
  - Mistral Vibe: Free, Pro, Team and Student are trained on by default;
    Enterprise is opted out.
  - ChatGPT Business: a new workspace can choose where its content is
    stored at checkout (storage only, not processing).
  - Otter.ai: Enterprise workspaces are opted out of AI training by
    default; the training answer is now "depends on the plan".
  - Zoom AI Companion: ZM+ is Zoom-Hosted Models Plus, used by accounts
    hosted in the EU or Australia.
  - Google Workspace: the EU data region on Business Standard and above
    covers data at rest; in-region processing needs Enterprise Data
    Regions or Assured Controls.
- research/tool-facts.csv gains six columns: ai_retention,
  ai_processing, ai_export_chats, ai_export_memory, ai_export_projects,
  ai_model_licence.

- Three optional questions for AI tools, under "AI (optional)": "Does it
  read content from outside, such as email, web pages, shared documents
  or meetings?", "Can it send, change or delete things without a person
  approving?" and "Do you keep your own copy of what you have put into
  it (instructions, documents, saved prompts, memory, transcripts)?",
  which can be answered "Nothing put in it yet" (Paul, 30 November 2026). When an AI tool holds
  personal data, reads outside content and can act without a person
  approving, a note says the combination needs care, on the tool's page
  and on the one-page summary.
- The one-page summary says for how many AI tools you keep your own
  copy of what you have put in, and for how many you have set that copy
  up in another tool to check, asks you to check an AI tool when you were not sure whether it
  can act, and says when two or more critical tools come from one
  company (library tools only, grouped by parent company).
- None of this changes a light or the suggested action. The register
  v2.2 has no columns for the new answers, so they are kept in the saved
  file but are not in the copied rows or the CSV.

- Library: the open-source fact re-checked on the suppliers' own pages
  for the other 90 library entries, 16 November 2026. 86 stay "No"; the
  evidence is in research/open-source-check-2026-11-16.csv. For
  mailbox.org, Enthuse, WordPress.com and X it is not established, so the
  tool no longer pre-fills an answer for them.
- The one-page summary says how many critical tools have a full export
  and a tested copy (devices and desktop apps: a tested backup), from the
  answers already given. The lights and the suggested action are
  unchanged. There is no open-source count (Paul, 16 November 2026).
- One rule for the library's open-source fact: Yes when the supplier
  publishes the core software that holds your data under an open-source
  (OSI-approved) licence, open core included; No for open-source apps on
  a closed server or an open protocol alone. Plausible, Umami Cloud,
  Mattermost Cloud, Element, pretix and Matomo Cloud are corrected to Yes,
  from the licences already among their sources (read 16 November 2026).
  A tool you add yourself no longer starts with "No": only a checked value
  pre-fills the answer.
- New hint on "Open source?": "Open source does not mean safer or cheaper.
  It means another provider could run the same software for you."
- The tool is now called **Technology Check by Jura Labs** (formerly Stack
  Check), on the page, in the browser tab, the link preview, the printout,
  the footer, the save and open messages, the README and SECURITY.md.
  The web address, the repository name and saved files are unchanged:
  files saved under the old name still open.
- The suggested credit in LICENSE-CONTENT and the NOTICE use the new name;
  credits that name Stack Check remain valid. The link-preview image
  (assets/social.png) is redrawn with the new name, and no longer says
  "The 2-hour technology check". Its source is tools/social-image.html.
- Library: Microsoft 365 re-checked against Microsoft's own pages on
  15 November 2026. Teams meeting recordings are now saved to the
  organiser's OneDrive, not the OneDrive of the person who pressed record
  (Microsoft changed this; its page was updated on 12 November). The AI
  training text uses Microsoft's new product names and drops a sentence
  about the consumer Copilot app that Microsoft's pages do not support.
  The flex-routing text now follows Microsoft's own page (on by default
  for EU and EFTA tenants created after 25 March 2026) and cites it in
  place of a third-party article. The lights and suggested actions are
  unchanged.
- Footer: supplier facts checked between 29 September and 15 November 2026.

## 2.2.14 (3 November 2026)

Large text, and Clear everything with two tabs open.

- With very large text, the page header and the step bar stay inside
  the screen: the theme button, the logo and the privacy sentence wrap.
  The steps are one row of four, two rows of two, or one to a row.
- On Decide, the decision and the date sit one under the other when
  they do not fit side by side, so neither is squeezed too small to use.
  On a laptop the decision column is wider, so "Reduce dependency" fits.
- On Decide, a priority's label sits above its advice on a narrow
  screen with large text, so the page no longer scrolls sideways.
- "Copy for owners": each named owner's line now starts with "Owner:",
  so no line starts with whatever was typed as the owner. Unusual line
  breaks pasted into a name or a next step are turned into spaces, here
  and in the register copy.
- If the tool is open in two tabs and you use Clear everything in one,
  the other tab drops its copy of the list and goes back to the start
  screen, so it cannot save the old list again, and says why. The same
  happens when another tab opens a different list.

## 2.2.13 (2 November 2026)

The step bar never covers what you are working on.

- On a narrow screen with large text, a step name that does not fit
  moves to a second row instead of breaking in the middle of the word.
- When large text makes the step bar more than a fifth of the screen
  tall, it scrolls away with the page instead of staying at the top.
- Where the bar stays at the top, a control you move to with the
  keyboard is scrolled clear of it, also after the text size changes.

## 2.2.12 (1 November 2026)

Paul's decisions of 1 November 2026, and new tools for not-for-profits.

- Eleven tools join the list, each checked on the supplier's own pages
  on 28 October 2026 (some again on 1 November): LibreOffice, Google Forms, Microsoft Forms, a
  YouTube channel, a TikTok account, Localgiving, CAF Donate, Charitylog,
  Lamplight, Conventus and Klubmodul.
- Nine tools leave the main list: Mattermost Cloud, OpenProject (cloud),
  Fireflies.ai, Otter.ai, HubSpot, Google Analytics 4, Plausible
  Analytics, Umami Cloud and Matomo Cloud. Type a name in "Find a tool"
  to find them. Saved files that use any of them still open. The main
  list now has 88 tools.
- The nonprofit offer row is now "Free plan or non-profit offer". It
  says "Free" whenever there is a free option a small charity can use,
  whether or not it is only for non-profits, and the line names it and
  its limits. Figma, WhatsApp, Signal, Calendly, ChatGPT, Mistral Vibe,
  HubSpot, SurveyMonkey, Billy, Zapier, Conventus, "Facebook and
  Instagram", LinkedIn, X and Bluesky now say Free. Mattermost Cloud's
  offer is "On request".
- A new offer label, "Not applicable", is for tools built only for
  charities, non-profits or associations, with no free plan, where the
  normal price is the charity price: Localgiving, CAF Donate,
  ForeningLet and Membersite.
- Mollie: where data is kept is now Unknown.
- The time it takes is one statement: the essentials take about 3
  minutes a tool, so 10 tools take about 30 minutes. On step 1 the
  estimate grows as you add tools, and "Welcome back" gives the time for
  the tools still to answer. "The 2-hour technology check" is now "The
  technology check".
- Where the storage option is Unknown, the plan text is no longer shown
  after it.
- TikTok, YouTube and meeting note-takers no longer get the Meetings
  advice, and a card no longer suggests the tool it is about (for
  example, LibreOffice no longer gets the Documents card). A tool you
  mark Replace or Retire that has no card now gets one line saying so.
- "Find a tool" knows more words, such as "ga4", "note taker",
  "website stats", "statistik", "projekt" and "medlemmer".
- Screen readers: the number of tools found is read once, after you stop
  typing, and not again when you tick a tool. The register table can be
  reached with the keyboard even when it is empty.

## 2.2.11 (1 November 2026)

- Opening a saved file when you already have a list in progress now asks
  "Replace your current list?" first. "Keep my list" leaves your answers
  as they are; "Replace it" opens the file. With no list of your own, the
  file opens straight away as before.

## 2.2.10 (30 October 2026)

A shorter library for small charities (Paul's decisions of 28 October
2026, options 1 to 4 and 8).

- Business tools leave the main list: Shopify, Squarespace, Wix,
  FreeAgent, Sage Payroll, BrightPay, BrightHR, Breathe, Calendly,
  Zapier and Google Ads. Type a name in "Find a tool" to find them.
  The "Staff, payroll and HR" group keeps its heading and says so.
  Meta Business Suite is merged into "Facebook and Instagram" (below).
  Saved files that use any of them still open.
- Near-duplicates are merged: Microsoft 365 now covers Teams and Copilot,
  WhatsApp covers WhatsApp Business, and "Facebook and Instagram" covers
  a Facebook Page, an Instagram professional account and Meta Business
  Suite. A file saved with one of the old tools opens with the merged
  entry; if it held two of them, they open as one tool with the first
  one's answers. The note above the questions is kept to about three
  sentences, and the rest is under "More about it" in the facts.
  Zoom and Zoom AI Companion stay separate, because their facts about
  where data is kept differ.
- Each tool's nonprofit offer is now one of Free, Discount, On request,
  None or Unknown, with one short line. Prices and percentages are in
  the linked sources. The offer is always shown, in the facts and in
  the comparison.
- Library text no longer describes what a supplier's pages do not say.
  Where a fact is not known, it says "Unknown", and a sentence that
  only said a point was unknown is removed.
- Tools in each group are listed with those from where you are first:
  UK tools for the UK, Danish and then EU tools for Denmark, EU tools
  elsewhere in Europe.
- A tool whose facts have not been checked for six months says "not
  checked since" and the date.
- Nonprofit offers for Calendly, Dropbox, Enthuse, Mattermost Cloud and
  Zoom AI Companion were checked on 28 October 2026 on the suppliers' own
  pages. Calendly offers special pricing on request; for Dropbox it is
  unknown. The footer's range now runs to 28 October 2026.
- The main list has 86 tools; 99 in all with those found by searching.

## 2.2.9 (28 October 2026)

Simpler steps for small charities, and three bug fixes. The lights and
the suggested action are unchanged.

- Fixed: choosing where you are based no longer replaces a currency you
  chose yourself, and a saved file remembers that you chose it. In
  Europe, the country now sets its own currency where it has one
  (Denmark, Sweden, Norway, Switzerland).
- Fixed: a sole trader's copied summary is written as "I" throughout
  ("My decisions", "What I depend on", the review lines). The recovery
  codes have their own heading, "Plan for it", so "fixing now (0)" never
  sits above a line.
- Fixed: step 1 no longer asks you to include online banking, and the
  example tool name is one that is not already in the list.
- After the start screen the header is shorter, so the questions start
  sooner on a phone. The privacy sentence stays.
- Step 1: "Are you returning?" is gone. "Open a saved file" is on the
  start screen and in the save bar on steps 1, 2 and 4. The currency is
  folded under More detail and follows where you are based; a change is
  announced to screen readers. "Ask your team" is folded, and not shown
  to sole traders. Folds stay open when the page is redrawn.
- Find a tool says how many tools it found.
- Step 2: plain questions ("Who owns it?", "Whose account is it?", "Who
  can manage it?", and for devices "Who can get into them if the user
  leaves?"). For a tool from the list, its kind is folded behind
  "(change)". More detail no longer opens by itself for a tool you added.
  A note outside the fold says when answers are pre-filled from our
  research.
- Decide: a step that rests on an answer filled in from the supplier's
  pages, or not yet given under More detail, now says so in one short
  line, with a button that opens that tool's More detail in step 2.
- Where one person can get into devices, the advice is to make sure a
  second person can get into them, not to "add a second admin".
- Gift Aid and Cyber Essentials are mentioned to UK organisations only.
- When you are not sure two-step sign-in is on, the suggested step is to
  check it first.
- Sole traders get their own hint for the kinds of data, and their own
  example of who approved a trade-off.
- Print leaves out the copy and save buttons and "Thinking of changing a
  tool?", and prints the date.
- The skip link says where it goes on each step, and on step 1 it goes to
  the list of tools. "Questions" no longer breaks across two lines in the
  step bar on small phones, and with large text the bar no longer makes
  the page scroll sideways.

## 2.2.8 (28 October 2026)

- Each tool's facts now show the date that tool was last checked. The
  footer said every fact was checked on 29 September 2026; it now gives
  the range, 29 September to 8 October 2026.
- Library: Adobe Express added (data location "Don't know"; Adobe says it
  does not train generative AI on your content). Adobe Creative Cloud AI
  training is now "no", from Adobe's General Terms of Use. Box is removed
  from the MobilePay entry: MobilePay says a Box is for private use only.

## 2.2.7 (8 October 2026)

- Library: the open review items were checked on suppliers' own pages in
  a browser, and 21 tools are corrected.
- Changed facts: Betalingsservice data location is now "Don't know".
  Google Ads names Google Commerce Limited as the contracting company for
  "eligible non-business use", otherwise Google Ireland Limited. Zapier is
  Zapier, Inc. in the US and offers no EU-only storage. Sage Payroll
  contracts through Sage (UK) Ltd and two-factor sign-in is mandatory.
  BrightHR does not train AI on what you enter. LinkedIn Company Page AI
  training is "unclear", as Facebook and Instagram are. Two-step sign-in
  is "all plans" for Shopify, Wix, Google Ads and BrightHR.
- Corrected text: e-conomic is hosted on Google Cloud and Microsoft Azure.
  Adobe points non-profit teams to discounted Education Teams plans. A
  MobilePay Box is for private use only. Zettle's product library exports
  as an Excel file. Smaller corrections to Shopify, Stripe, Tally,
  Facebook Page, Instagram, Bluesky, Figma, Affinity, Billy, Membersite,
  FreeAgent, SumUp and Breathe HR.

## 2.2.6 (8 October 2026)

- "Clear everything" now clears everything. The kind of organisation,
  the region, the country and the currency used to stay in the browser
  after the tools and answers were removed. They now go back to the
  defaults. "Start a new list" asks the same question and does the same.
- "Copy for owners": an owner's name that starts with =, +, - or @ is
  copied with an apostrophe in front, like a cell in the register. A line
  break inside a tool's name or next step no longer starts a new line.

## 2.2.5 (8 October 2026)

- Security: the CSV download now also protects a cell where a formula
  sits behind a space, a tab or a return. The copy button has done this
  since 2.2.4. A new test fails on the old code.

## 2.2.4 (8 October 2026)

- Security: "Copy register for a spreadsheet" now protects cells that
  start with =, +, - or @, the same way the CSV download already did. A
  tool name written as a formula, typed in or opened from someone else's
  file, is pasted as text and cannot run. The same goes for a cell that
  hides the formula behind spaces, a tab or a double quote. Found by a
  check of the live site. Two new tests fail on the old code.

## 2.2.3 (1 October 2026)

- Library review of all 103 tools. Text about a supplier now states facts
  and advice only: where something could not be established it says
  "Unknown", without describing the research. 49 entries reworded.
- Facts re-checked on suppliers' own pages for 32 tools. Newly recorded:
  export for Adobe Creative Cloud, Affinity, GIMP, Inkscape, Infomaniak
  kSuite, Dinero and Billy (yes) and for Calendly, Zoom AI Companion and
  BrightHR (partial); two-step sign-in for Calendly, Zettle, Tally,
  e-conomic and ForeningLet; data location for Betalingsservice (Denmark)
  and Sage Payroll (Ireland, low confidence); Wix trains AI on user
  content; nonprofit offers for FreeAgent and Zoom.
- The facts panel and the comparison table show "Unknown" for anything not
  established.
- "The full card in the guide" now opens that card's own page
  (juralabs.org/updates/stay-in-command-of-your-technology/files and so
  on), published with guide v1.1, instead of the Step 4 section.

## 2.2.2 (30 September 2026)

- Accessibility fixes from the live check: map labels on coloured
  countries have a halo, example text in fields is easier to read, a
  screen reader hears when changing the kind changes the questions, the
  "not answered yet" warning on Decide is announced, the theme button's
  icon is decorative, small text is a little larger, and checkboxes are
  bigger.
- Analytics: Umami counts three clicks, with fixed names only: Start your
  own, register template downloads, and links to the guide (decision
  2026-09-30-stack-check-analytics-events). Nothing you type or choose is
  sent, and which tools you use is not collected.

## 2.2.1 (30 September 2026)

- Reference card links go to the cards on the live guide page ("Step 4.
  Move"; Windows 10 has its own anchor). The separate cards page they
  pointed to does not exist.
- Security: a crafted save file could put HTML into the page through a
  tool's internal key and send the page to another site. Keys are now
  checked when a file is opened and when answers load from the browser,
  and escaped wherever they are written. Found by the live privacy check.
- The 404 page sends no referrer, like the main page.

## 2.2.0 (30 September 2026)

- Launched at https://check.juralabs.org (decision 2026-09-30-stack-check-launch).

- Register v2.2 (decision 2026-09-30): two new kinds. "App on our
  computers" (no online account, such as GIMP or KeePassXC) is not asked
  about account, data location, supplier, terms or export, and its Exit
  light follows the Devices rule. "Account on a platform" (such as a
  Facebook Page, LinkedIn Page, X or Bluesky) gets amber, not red, when the
  platform does not say where it keeps data, and needs no data protection
  terms for green. The spreadsheet and the tool change together; the
  scoring matches the spreadsheet on the worked example, 36 branch cases
  and 153 random answer sets recalculated in LibreOffice.
- The register's "Where data is kept" dropdown offers "UK, EU or EEA" as
  one option again, in Excel as well as LibreOffice.
- The register templates (.xlsx and .ods) can be downloaded from the start
  screen and the footer, to work offline.
- Script and stylesheet links carry the version, so a browser cannot mix old
  and new files after an update.

- Final walk-through fixes (30 September 2026):
  - For an account on a platform, a blank "where the data is kept" counts as
    not sure (amber), as the map shows. Register v2.2 changed to match.
  - HMRC online services, e-Boks, Digital Post and online banking are no
    longer in the library. Add them as your own tools if you use them.
  - Jotform is recorded as keeping data in the US by default.
  - A Mission or Values concern on a tool that needs a fix first is shown
    on the decision tile, in the admin card, in your trustees' or board's
    list and in the summary. An approved trade-off is not raised again.
  - Apps on your computers are never told to "add a second admin".
  - Devices: "Not sure" is no longer reported as "not encrypted"; staff's
    own devices get their own next step.
  - Sole traders get their own wording, and the summary includes the
    recovery-codes line.
  - Map: clearer place names ("UK, EU or EEA, country not stated", "Country
    not stated"), Liechtenstein inside Europe, Microsoft 365 not pinned to
    London for organisations outside the UK, and "Not sure" clears the
    country.
  - "No costs entered" instead of "£0 a year listed"; "Not sure" for Admins.
  - Phones: the step bar is one short row.
- Scenario tests (tests/scenarios.spec.js): 20 scenarios checked by hand
  against every view.

## 2.1.0 (not released; folded into 2.2.0)

- Copy review (30 September 2026): clearer wording on the start, list,
  Decide and Your data steps, and a new line under the title.
- "Follow one person" removed from Your data, which now shows where your
  data lives. Journeys in saved files are kept, so nothing is lost.
- The register table has four columns (tool, lights, suggested action,
  your decision) and fits the page; on a phone each tool is a card.
- Light and dark theme switch in the header, remembered in this browser.
- Larger Jura Labs logo, linked to juralabs.org, and a fuller footer.
- Dark theme by default. The browser icon is now the juralabs.org icon.
- Colours follow the Jura Labs brand (terracotta, cream and charcoal), in
  both themes. The green, amber and red lights are unchanged.
- Tool groups reorganised: Websites and forms; Money; Security and task
  management; and a new Design group. Calendly moved to Talking and meeting.
  FreeAgent, Dinero and Billy are found by searching, so Money shows the
  tools most charities use.
- Six design tools added to the library, researched 30 September 2026:
  Adobe Creative Cloud, Adobe Express, Figma, Affinity, GIMP and Inkscape.
- X and Bluesky added to Social media and advertising (30 September 2026).
- Fewer false red lights where questions do not fit: a supplier's "Don't
  know" is no longer pre-filled as your answer; apps on your own computers
  (KeePassXC, GIMP, Inkscape, Affinity) count as on your devices; no
  supplier email for HMRC, social platforms or desktop apps; backup and
  cost questions reworded; a Mission concern reaches trustees even when a
  fix comes first. Scoring is unchanged. See docs/register-v2.2-proposal.md.
- Reference card links go to the cards on the guide page; the separate
  cards page they pointed to does not exist.
- Moved from the private prototype (Claude artifact, version 18,
  29 September 2026) into this repository, split into separate files with
  no change in behaviour.
- Privacy line reworded: "No account. Your answers stay in this browser and
  are never sent anywhere."
- Content Security Policy: the page can load only its own files and the
  visit counter at analytics.juralabs.org.
- The decision, next-step and date fields in the register table now have
  names that screen readers announce.
- Checks on every change: scoring matches the register, every step loads,
  nothing you enter is sent anywhere, and automated accessibility checks.
- Tool facts checked against suppliers' own pages on 29 September 2026. The
  sources are in `research/`.
- Save your answers to a file and open them again, on any computer. Nothing
  is uploaded: the file goes where you choose.
- Download the register as a CSV file, in the register spreadsheet's column
  order. Cells that look like spreadsheet formulas cannot run as formulas.
- Print or save as PDF, with a print layout for a board paper.
- On each step change, focus moves to the step's heading, and the browser
  tab names the step.
- The register and compare tables can be scrolled from the keyboard.
- Focused fields are kept clear of the sticky step bar.
- 27 tools added to the library, researched from suppliers' own pages on
  29 September 2026: UK money and admin (HMRC online services, FreeAgent,
  Zettle, SumUp), staff, payroll and HR (BrightPay, Sage Payroll, BrightHR,
  Breathe HR), websites and shops (Shopify, Squarespace, Wix), Calendly,
  Zapier, social media and advertising (Facebook Page, Instagram, LinkedIn
  Company Page, Meta Business Suite, Google Ads), and Danish tools
  (e-conomic, Dinero, Billy, MobilePay, Betalingsservice, ForeningLet,
  Membersite, e-Boks, Digital Post). The library now has 100 tools.
- Two accounting tools are now grouped under "Tools doing the same job"
  (the rule matched no real accounting tool before), and payroll and HR
  tools are grouped too.
- A start screen: what the check is, the four steps and how long it takes;
  Start your own, See the example, Open a saved file; and for returning
  visitors, Welcome back with progress and Carry on.
- The worked example is read-only. Changing it offers Start your own (or
  Back to your list) instead of quietly turning the example into your own,
  and looking at it never overwrites your own list.
- Decide is summary first and about half as long: the board panel comes
  before the folded Before you move and Compare two tools, and it has a
  print button at the end. The Critical tile is gone; Personal data reads
  "tools hold this data".
- Step 4 is now Your data: the map of where everything is kept, then
  Follow one person, with a way back and a print button.
- Find a tool knows other names (SharePoint, Gmail, Vipps...), keeps your
  search, and says when nothing matches. The step bar shows how many tools
  are chosen and answered. Save to a file on every step.
- After step 1 the privacy note is one line. Small businesses see "your
  team" rather than "board".
- Visits are counted with Umami (page views only, on check.juralabs.org
  only, never the page address's query or hash, Do Not Track respected).
