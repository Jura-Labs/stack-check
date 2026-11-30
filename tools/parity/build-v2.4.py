# Register v2.4 (Paul, 30 Nov 2026; brain products/technology-check-v3-plan.md): a "What matters to us" tab
# (priorities, approach to new technology, How we work) and five optional, unscored columns AM to AQ.
# No formula column moves, so no light or suggested action changes. Run inside LibreOffice (see README).
import uno, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
def lst(rng,items):
    v=rng.Validation; v.Type=6; v.ShowList=1; v.setFormula1(";".join('"%s"'%i for i in items)); rng.Validation=v
NEW=[("AM","Can everyone who needs it use it",["Yes","Some people cannot","Not sure"]),
     ("AN","Why we have it",["We chose it","A funder or partner asked for it","It came free or discounted","Everyone else uses it"]),
     ("AO","Critical tools: we know who to contact at the supplier",["Yes","No"]),
     ("AP","Critical tools: they tell us before changes",["Yes","No","Not sure"]),
     ("AQ","Critical tools: we know who else handles our information for them",["Yes","No","Not sure"])]
THEMES=["Keeping costs manageable","Our team's skills and confidence","Exploring new technology","Supporting our purpose and values","Staying in control of our technology","The people affected by our technology"]
PACE=["We would rather wait until others have tried it","We test new tools carefully before bringing them in","We are happy to try new tools early"]
ORG=[("Are the steps for your key tools written down where others can find them?",["Yes","Some of them","No"]),
     ("Have you agreed rules for accounts, AI and new tools?",["Yes","Some of them","No"]),
     ("If someone took over one of your accounts, would you know who to call?",["Yes","Not sure"]),
     ("Do skills or time hold you back from using your tools well?",["Often","Sometimes","Rarely"])]
def main(*a):
    log=open(V+"/v24.log","w")
    try:
        doc=XSCRIPTCONTEXT.getDesktop().loadComponentFromURL(uno.systemPathToFileUrl(V+"/in.ods"),"_blank",0,(P("Hidden",True),))
        sh=doc.Sheets.getByName("Register")
        def ra(r): return sh.getCellRangeByName(r).RangeAddress
        def ca(c): return sh.getCellRangeByName(c).CellAddress
        if sh.getCellRangeByName("AM2").String: raise Exception("AM2 not empty")
        for col,head,items in NEW:
            sh.copyRange(ca(col+"1"),ra("AK1:AK62"))
            sh.getCellRangeByName(col+"1:"+col+"62").clearContents(1|2|4|16)
            sh.Columns.getByName(col).Width=sh.Columns.getByName("AK").Width+600
            sh.getCellRangeByName(col+"2").String=head
            lst(sh.getCellRangeByName(col+"3:"+col+"62"),items)
        sh.getCellRangeByName("AM1").String="MORE ABOUT EACH TOOL (optional, not scored)"
        # The What matters to us tab, after Start here.
        doc.Sheets.insertNewByName("What matters to us",1)
        w=doc.Sheets.getByName("What matters to us"); yel=sh.getCellRangeByName("R3").CellBackColor
        def put(c,t,bold=False):
            x=w.getCellRangeByName(c); x.String=t
            if bold: x.CharWeight=150
            return x
        put("A1","What matters to us",True).CharHeight=16
        put("A2","Fill this in together before the Register tab. It takes about ten minutes. It does not change the lights or the suggested actions: use it to decide which actions to do first, and to show your trustees what you weighed.")
        put("A4","Our priorities",True)
        put("A5","Choose up to three high priorities and one lower priority for now. Everything else stays important.")
        put("A6","Theme",True); put("B6","Priority",True)
        put("A7","Keeping people's information safe"); put("B7","Always checked")
        for i,t in enumerate(THEMES):
            put("A%d"%(8+i),t); c=w.getCellRangeByName("B%d"%(8+i)); c.String="Important"; c.CellBackColor=yel
            lst(c,["High priority","Important","Lower priority for now"])
        put("A15","How we approach new technology",True)
        c=w.getCellRangeByName("A16"); c.CellBackColor=yel; lst(c,PACE)
        put("A18","How we work",True)
        for i,(q,o) in enumerate(ORG):
            put("A%d"%(19+i),q); c=w.getCellRangeByName("B%d"%(19+i)); c.CellBackColor=yel; lst(c,o)
        put("A24","Someone else in your organisation may see this differently, and that is useful: talk it through.")
        for c in ("A2","A5","A24"): w.getCellRangeByName(c).IsTextWrapped=True
        w.Columns.getByName("A").Width=11000; w.Columns.getByName("B").Width=5500
        for c in ("A16",): w.getCellRangeByName(c).IsTextWrapped=True
        # Start here: the new step, the new columns, the version.
        st=doc.Sheets.getByName("Start here")
        def A(n): return st.getCellRangeByName("A%d"%n)
        if not A(10).String.startswith("2. Open the Register tab"): raise Exception("A10 is "+A(10).String)
        st.Rows.insertByIndex(9,1)
        A(10).String="2. Start with the What matters to us tab: choose your priorities, how you approach new technology, and answer four questions about how you work. It does not change the lights."
        for n,old,new in ((11,"2. ","3. "),(12,"3. ","4. "),(13,"4. ","5. ")):
            t=A(n).String
            if not t.startswith(old): raise Exception("A%d is %s"%(n,t))
            A(n).String=new+t[len(old):]
        r=None
        for n in range(40,50):
            if A(n).String=="AI tools": r=n
        if r is None: raise Exception("AI tools heading")
        st.Rows.insertByIndex(r+1,2)
        A(r+2).String=""
        A(r+3).String="More about each tool (optional, not scored). Five columns at the end of the Register: can everyone who needs it use it, including people using a screen reader, an old phone or another language; why you have it; and, for critical tools, whether you know who to contact at the supplier, whether they tell you before changes, and whether you know who else handles your information for them."
        A(r+3).IsTextWrapped=True
        t=A(r+1).String
        if "The three AI columns at the end" not in t: raise Exception("A%d: %s"%(r+1,t))
        A(r+1).String=t.replace("The three AI columns at the end","The three AI columns")
        n=0
        for s in doc.Sheets.ElementNames:
            x=doc.Sheets.getByName(s); rd=x.createReplaceDescriptor(); rd.SearchString="version 2.3"; rd.ReplaceString="version 2.4"; n+=x.replaceAll(rd)
        log.write("v2.3 replaced %d\n"%n)
        doc.calculateAll()
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.4.ods"),(P("FilterName","calc8"),))
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.4.xlsx"),(P("FilterName","Calc MS Excel 2007 XML"),))
        doc.close(True); log.write("ok\n")
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
