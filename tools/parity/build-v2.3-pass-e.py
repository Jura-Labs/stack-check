import uno, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
def main(*a):
    log=open(V+"/passe.log","w")
    try:
        doc=XSCRIPTCONTEXT.getDesktop().loadComponentFromURL(uno.systemPathToFileUrl(V+"/cur.ods"),"_blank",0,(P("Hidden",True),))
        sh=doc.Sheets.getByName("Register")
        for r in range(3,63):
            d=sh.getCellRangeByName("D%d"%r); f=d.getFormula(); s=";" if ";" in f else ","
            old='AND(OR($M{r}="No"{s}$M{r}="Don\'t know"){s}$I{r}<>"Devices")'.format(r=r,s=s)
            if f.count(old)!=1: raise Exception("D anchor %d"%r)
            d.setFormula(f.replace(old,'AND(OR($M{r}="No"{s}$M{r}="Don\'t know"){s}$I{r}<>"Devices"{s}$T{r}="Yes")'.format(r=r,s=s)))
        st=doc.Sheets.getByName("Start here"); c=st.getCellRangeByName("A26")
        t=c.String; o="If nobody else could get in when the person with the sign-in code leaves or loses their phone, or you are not sure, Control stays at amber."
        if o not in t: raise Exception("A26")
        c.String=t.replace(o,"If two-step sign-in is on and nobody else could get in when the person with the sign-in code leaves or loses their phone, or you are not sure, Control stays at amber. Answer this only for tools with two-step sign-in on.")
        c.String=c.String.replace("someone else can get in if the sign-in code is lost","someone else can get in if the sign-in code is lost (where two-step sign-in is on)")
        doc.calculateAll()
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.ods"),(P("FilterName","calc8"),))
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.xlsx"),(P("FilterName","Calc MS Excel 2007 XML"),))
        doc.close(True); log.write("ok\n")
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
