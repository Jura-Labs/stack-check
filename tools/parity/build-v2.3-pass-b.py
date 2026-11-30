import uno, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
LBL=[('"Fix now"','"Fix it ourselves, now"'),('"Trustee decision"','"A decision for the trustees"'),('"Review this year"','"This year"'),('"Review at renewal"','"This year"')]
def main(*a):
    log=open(V+"/passb.log","w")
    try:
        desk=XSCRIPTCONTEXT.getDesktop()
        doc=desk.loadComponentFromURL(uno.systemPathToFileUrl(V+"/passA.ods"),"_blank",0,(P("Hidden",True),))
        sh=doc.Sheets.getByName("Register")
        for r in range(3,63):
            b=sh.getCellRangeByName("B%d"%r); f=b.getFormula(); s=";" if ";" in f else ","
            for o,n in LBL: f=f.replace(o,n)
            b.setFormula(f)
            c=sh.getCellRangeByName("C%d"%r); f=c.getFormula()
            old='IF(OR($T{r}="Yes"{s}$T{r}="Not offered"){s}"Green"{s}'.format(r=r,s=s)
            if old not in f: raise Exception("C anchor missing row %d: %s"%(r,f))
            f=f.replace(old,'IF($T{r}="Yes"{s}"Green"{s}IF($T{r}="Not offered"{s}IF(OR($R{r}="Personal"{s}$R{r}="Sensitive"){s}"Amber"{s}"Green"){s}'.format(r=r,s=s))+")"
            c.setFormula(f)
            d=sh.getCellRangeByName("D%d"%r); f=d.getFormula()
            anc='AND($I{r}="Account on a platform"{s}$U{r}="")'.format(r=r,s=s)
            if f.count(anc)!=1: raise Exception("D anchor row %d"%r)
            f=f.replace(anc,anc+'{s}AND(OR($M{r}="No"{s}$M{r}="Don\'t know"){s}$I{r}<>"Devices")'.format(r=r,s=s))
            d.setFormula(f)
            if r<=11 and sh.getCellRangeByName("L%d"%r).String=="Two or more" and sh.getCellRangeByName("I%d"%r).String not in ("Devices","App on our computers"):
                sh.getCellRangeByName("M%d"%r).String="Yes"
        rng=sh.getCellRangeByName("AL3:AL62"); v=rng.Validation; v.setFormula1('"Tested in another tool";"Copy kept";"No copy";"Nothing put in";"Don\'t know"'); rng.Validation=v
        # Conditional formats on the action column: rename, and drop the merged one.
        rng=sh.getCellRangeByName("B3:B62"); cf=rng.ConditionalFormat; ents=[]
        for i in range(cf.Count):
            e=cf.getByIndex(i); ents.append((e.Operator,e.Formula1,e.Formula2,e.StyleName,e.SourcePosition))
        log.write("CF before: %r\n"%[(x[1],x[3]) for x in ents])
        cf.clear(); seen=set()
        for op,f1,f2,st,pos in ents:
            if "Review at renewal" in f1: continue
            for o,n in LBL: f1=f1.replace(o,n)
            f1=f1.replace('LEFT(B3;6)="Review"','B3="This year"').replace('LEFT(B3,6)="Review"','B3="This year"')
            if f1 in seen: continue
            seen.add(f1)
            cf.addNew((P("Operator",op),P("Formula1",f1),P("Formula2",f2),P("StyleName",st),P("SourcePosition",pos)))
        rng.ConditionalFormat=cf
        log.write("CF after: %r\n"%[cf.getByIndex(i).Formula1 for i in range(cf.Count)])
        # Summary
        su=doc.Sheets.getByName("Summary")
        su.getCellRangeByName("A19").String="Fix it ourselves, now (usually free)"
        su.getCellRangeByName("B19").Formula='=COUNTIF($Register.$B$3:$B$62;"Fix it ourselves, now")'
        su.getCellRangeByName("A20").String="A decision for the trustees"
        su.getCellRangeByName("B20").Formula='=COUNTIF($Register.$B$3:$B$62;"A decision for the trustees")'
        su.getCellRangeByName("A21").String="This year"
        su.getCellRangeByName("B21").Formula='=COUNTIF($Register.$B$3:$B$62;"This year")'
        if su.getCellRangeByName("A22").String!="Review at renewal": raise Exception("Summary row 22 is "+su.getCellRangeByName("A22").String)
        su.Rows.removeByIndex(21,1)
        su.getCellRangeByName("B34").Formula='="Fixes we can make ourselves now: "&B19&". Most are free: named owners, second admins, two-step sign-in (MFA), and moving work off personal accounts."'
        su.getCellRangeByName("B35").Formula='="Decisions for the trustees: "&B20&". To do this year: "&B21&". Each has an owner and a next step in the register."'
        # Start here
        st=doc.Sheets.getByName("Start here")
        def setA(n,t): st.getCellRangeByName(n).String=t
        a3=st.getCellRangeByName("A3").String
        setA("A3",a3.replace("version 2.2, October 2026","version 2.3, December 2026"))
        setA("A25","SAFETY. Could it harm our people, data or work? Green: sign-in protected, or two-step sign-in is not offered and the tool holds no personal data. Amber: not protected but it holds no personal data, or two-step sign-in is not offered on a tool that holds personal data. Red: personal data or a device left unprotected.")
        setA("A26",st.getCellRangeByName("A26").String+" If nobody else could get in when the person with the sign-in code leaves or loses their phone, or you are not sure, Control stays at amber.")
        setA("A34","Fix it ourselves, now. A red on Safety, no owner, only one admin, or personal data on a personal account. These fixes are usually free.")
        setA("A35","A decision for the trustees. A red on Mission that nobody has approved. Outside UK charities, read “the board”.")
        setA("A36","This year. Personal data with a red on Control or Exit, a critical tool with a red on Exit, or two or more reds anywhere else.")
        if not st.getCellRangeByName("A37").String.startswith("Review at renewal"): raise Exception("Start here A37")
        st.Rows.removeByIndex(36,1)
        # after removal, Keep is A37 and AI tools text is A43
        if not st.getCellRangeByName("A43").String.startswith("List AI tools"): raise Exception("Start here A43 is "+st.getCellRangeByName("A43").String[:40])
        setA("A43",st.getCellRangeByName("A43").String+" The three AI columns at the end (content from outside, acting without a person approving, and your own copy of what you put in) are optional and do not change any light.")
        doc.calculateAll()
        log.write("B3: %s\nC3: %s\nD3: %s\n"%(sh.getCellRangeByName("B3").getFormula(),sh.getCellRangeByName("C3").getFormula(),sh.getCellRangeByName("D3").getFormula()))
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.ods"),(P("FilterName","calc8"),))
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.xlsx"),(P("FilterName","Calc MS Excel 2007 XML"),))
        doc.close(True)
        log.write("ok\n")
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
