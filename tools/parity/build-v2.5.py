# Register v2.5 (Paul, 1 Dec 2026, "Full rename"): the plain names the tool uses since 3.2, in the spreadsheet.
# Labels and words only: "Keep" becomes "No action needed" and the decision words become Keep / Rely on it less /
# Replace / Stop using. No rule changes. Run inside LibreOffice (see README).
import uno, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
def lst(rng,items):
    v=rng.Validation; v.setFormula1(";".join('"%s"'%i for i in items)); rng.Validation=v
HEAD={"C2":"SAFE TO USE","D2":"SOMEONE IN CHARGE","E2":"FREE TO LEAVE","F2":"WORTH THE COST (you judge)","G2":"FITS OUR VALUES",
 "J2":"Who is responsible (a role)","K2":"Whose name the account is in","L2":"People with full access","M2":"Someone else can get in if the code is lost",
 "Q2":"How much we rely on it","R2":"What we keep in it","T1":"2. SAFE TO USE","T2":"Two-step sign-in on (MFA)","U1":"3. SOMEONE IN CHARGE","U2":"Where the information is kept",
 "X2":"Written agreement about people's information","Y1":"4. FREE TO LEAVE","Y2":"Can download everything","Z2":"Own copy, tried getting it back",
 "AA1":"5. FITS OUR VALUES (optional)","AA2":"Uses our information to train AI?","AD2":"Happy to say in public that we use it","AE2":"Who agreed to keep using it, and when",
 "AF1":"WHAT WE DECIDED","AF2":"What we decided"}
DEC={"Reduce dependency":"Rely on it less","Retire":"Stop using"}
START={
 "five":["The five checks",
  "SAFE TO USE. Could a stolen password or a lost laptop let someone in? Green: two-step sign-in (MFA) is on, or the tool has none and holds nothing about people. Amber: a password alone gets in but it holds nothing about people, or the tool has no two-step sign-in and holds people's details. Red: people's details behind a password alone, or devices not locked if lost or no longer updated. A program on your own computers with no online account is green.",
  "SOMEONE IN CHARGE. Is someone named responsible, and could the organisation carry on without one person? Green: a person responsible, the account in the organisation's name, two or more people with full access, you know where the information is kept, a written agreement about people's information, and someone else can get in if the sign-in code is lost (where two-step sign-in is on). Red: nobody responsible, an account in one person's name, only one person with full access, or you do not know where the information is kept.",
  "   Where a company is based matters less than whether you understand the relationship. If a tool holds sensitive details and the supplier is based outside Europe, or keeps people's details outside the UK, EU or EEA, this check stays amber.",
  "FREE TO LEAVE. Could you leave, and keep going if it stopped tomorrow? Green: you can download everything and have your own copy you have tried getting back. Red: you cannot get your information out, or a tool you rely on has no copy of your own. Programs on your own computers are checked like devices: green with your own copy of the files.",
  "WORTH THE COST (you judge). Is it worth the money and staff time? Green: used, and worth it. Amber: another tool does the same, or the price keeps rising. Red: hardly used, or you cannot afford it.",
  "FITS OUR VALUES (optional). Would you be happy to say in public that you use it? Five questions: does the supplier use your information to train AI; any human rights concerns; any environmental concerns; would your trustees or chief executive be happy to explain it; and who agreed to keep using it. Shows Not checked until you answer one."],
 "keep":"No action needed. Everything else. Look again next year.",
 "words":"Then write what you decide in one of four words: Keep, Rely on it less, Replace or Stop using.",
 "rely":"Rely on it less means keeping the tool but making sure it cannot trap you: two people with full access, your own copy you have tried getting back, open formats where you can, and known renewal and notice dates.",
}
def main(*a):
    log=open(V+"/v25.log","w")
    try:
        doc=XSCRIPTCONTEXT.getDesktop().loadComponentFromURL(uno.systemPathToFileUrl(V+"/in.ods"),"_blank",0,(P("Hidden",True),))
        sh=doc.Sheets.getByName("Register")
        for c,t in HEAD.items(): sh.getCellRangeByName(c).String=t
        for r in range(3,63):
            b=sh.getCellRangeByName("B%d"%r); f=b.getFormula()
            if f.count('"Keep"')!=1: raise Exception("B%d Keep count %d"%(r,f.count('"Keep"')))
            b.setFormula(f.replace('"Keep"','"No action needed"'))
            af=sh.getCellRangeByName("AF%d"%r)
            if af.String in DEC: af.String=DEC[af.String]
        lst(sh.getCellRangeByName("AF3:AF62"),["Keep","Rely on it less","Replace","Stop using"])
        rng=sh.getCellRangeByName("B3:B62"); cf=rng.ConditionalFormat; ents=[]
        for i in range(cf.Count):
            e=cf.getByIndex(i); ents.append((e.Operator,e.Formula1.replace('"Keep"','"No action needed"'),e.Formula2,e.StyleName,e.SourcePosition))
        cf.clear()
        for op,f1,f2,st,pos in ents: cf.addNew((P("Operator",op),P("Formula1",f1),P("Formula2",f2),P("StyleName",st),P("SourcePosition",pos)))
        rng.ConditionalFormat=cf
        su=doc.Sheets.getByName("Summary")
        def S(c,t): su.getCellRangeByName(c).String=t
        def F(c,t): su.getCellRangeByName(c).Formula=t
        if su.getCellRangeByName("A22").String!="Keep": raise Exception("Summary A22")
        S("A6","Tools we could not work without for a week");S("A7","Tools holding people's details");S("A12","Who is in charge");S("A13","Tools with nobody responsible");S("A14","Tools only one person can fully manage");S("A15","Tools in one person's name");S("A16","People's details kept outside the UK, EU or EEA")
        S("A22","No action needed");F("B22",'=COUNTIF($Register.$B$3:$B$62;"No action needed")')
        S("A24","Problems found (red)");S("A25","Safe to use");S("A26","Someone in charge");S("A27","Free to leave");S("A28","Worth the cost");S("A29","Fits our values");S("A30","Values check not done yet")
        F("B33",'="We use "&B5&" tools. We could not work without "&B6&", and "&B7&" hold people\'s details."')
        F("B34",'="Things we can fix ourselves now: "&B19&". Most are free: naming someone responsible, giving a second person full access, two-step sign-in (MFA), and moving work out of personal accounts."')
        S("A37","Look at this list again once a year, and whenever someone starts using a new tool.")
        st=doc.Sheets.getByName("Start here")
        def A(n): return st.getCellRangeByName("A%d"%n)
        idx={}
        for r in range(1,80):
            t=A(r).String
            if t=="Five lights": idx["five"]=r
            if t.startswith("Keep. Everything else"): idx["keep"]=r
            if t.startswith("Then record your own decision"): idx["words"]=r
            if t.startswith("Reduce dependency means"): idx["rely"]=r
            if t.startswith("2. Start with the What matters to us tab"): A(r).String=t.replace("It does not change the lights.","It does not change the checks.")
            if t.startswith("Personal data: information about identifiable people"): A(r).String="People's details: information about people you could identify, such as supporters, staff and volunteers. Sensitive details: the high-risk examples above."
            if t.startswith("MFA: multi-factor"): A(r).String="Two-step sign-in (MFA): a second step when you sign in, such as a code from a phone app, as well as the password."
            if t.startswith("Data protection terms:"): A(r).String="Written agreement about people's information (data protection terms): a contract or data processing agreement that says what the supplier may do with it."
            if t.startswith("Own copy:"): A(r).String="Own copy: a recent copy of the information that you keep separately, and that you have tried getting back."
            if t.startswith("The register scores what you enter"): A(r).String="The register checks what you enter and suggests what to do. Then write what you decide and a next step."
            if t.startswith("If it holds personal data, pause"): A(r).String="If it holds people's details, pause"
        for k in ("five","keep","words","rely"):
            if k not in idx: raise Exception("Start here: "+k)
        f=idx["five"]
        for i,t in enumerate(START["five"]): A(f+i).String=t
        A(idx["keep"]).String=START["keep"]; A(idx["words"]).String=START["words"]; A(idx["rely"]).String=START["rely"]
        n=0
        for s in doc.Sheets.ElementNames:
            x=doc.Sheets.getByName(s); rd=x.createReplaceDescriptor(); rd.SearchString="version 2.4"; rd.ReplaceString="version 2.5"; n+=x.replaceAll(rd)
        log.write("version replaced %d\n"%n)
        doc.calculateAll()
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.5.ods"),(P("FilterName","calc8"),))
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.5.xlsx"),(P("FilterName","Calc MS Excel 2007 XML"),))
        doc.close(True); log.write("ok\n")
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
