import uno, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
def main(*a):
    log=open(V+"/passc.log","w")
    try:
        doc=XSCRIPTCONTEXT.getDesktop().loadComponentFromURL(uno.systemPathToFileUrl(V+"/cur.ods"),"_blank",0,(P("Hidden",True),))
        sh=doc.Sheets.getByName("Register")
        for r in range(3,63):
            c=sh.getCellRangeByName("C%d"%r); f=c.getFormula(); s=";" if ";" in f else ","
            old='IF($T{r}="Not offered"{s}IF(OR($R{r}="Personal"{s}$R{r}="Sensitive"){s}"Amber"{s}"Green")'.format(r=r,s=s)
            if old not in f: raise Exception("anchor row %d: %s"%(r,f))
            c.setFormula(f.replace(old,'IF($T{r}="Not offered"{s}IF(AND(OR($R{r}="Personal"{s}$R{r}="Sensitive"){s}$I{r}<>"App on our computers"){s}"Amber"{s}"Green")'.format(r=r,s=s)))
        st=doc.Sheets.getByName("Start here"); c=st.getCellRangeByName("A25")
        c.String=c.String.replace("or two-step sign-in is not offered on a tool that holds personal data.","or two-step sign-in is not offered on a tool that holds personal data (an app on your own computers, with no online account, stays green).")
        doc.calculateAll()
        log.write("C3: "+sh.getCellRangeByName("C3").getFormula()+"\n")
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.ods"),(P("FilterName","calc8"),))
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.xlsx"),(P("FilterName","Calc MS Excel 2007 XML"),))
        doc.close(True); log.write("ok\n")
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
