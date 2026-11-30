import uno, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
def main(*a):
    log=open(V+"/passd.log","w")
    try:
        doc=XSCRIPTCONTEXT.getDesktop().loadComponentFromURL(uno.systemPathToFileUrl(V+"/cur.ods"),"_blank",0,(P("Hidden",True),))
        st=doc.Sheets.getByName("Start here")
        def c(n): return st.getCellRangeByName(n)
        c("A25").String="SAFETY. Could it harm our people, data or work? Green: sign-in protected, or the tool does not offer two-step sign-in and holds no personal data. Amber: sign-in not protected but no personal data, or the tool does not offer two-step sign-in and holds personal data (an app on your own computers, with no online account, stays green). Red: personal data or a device left unprotected."
        t=c("A26").String
        if "data protection terms in place" not in t: raise Exception("A26: "+t[:200])
        c("A26").String=t.replace("data protection terms in place","data protection terms in place, someone else can get in if the sign-in code is lost",1)
        c("A35").String=c("A35").String.replace("“the board”",'"the board"')
        c("A36").String="This year. Personal data with a red on Control or Exit, a critical tool with a red on Exit, or two or more reds on any other tool. Look at those before their renewal date."
        t=c("A43").String
        c("A43").String=t.replace("(content from outside, acting without a person approving, and your own copy of what you put in) are optional and do not change any light.","(reads content from outside, acts without a person approving, and own copy of what we put in) are optional and do not change any light or the suggested action.")
        su=doc.Sheets.getByName("Summary")
        su.getCellRangeByName("B35").Formula='="Decisions for the trustees: "&B20&". This year we will look at: "&B21&". Each has an owner and a next step in the register."'
        doc.calculateAll()
        log.write("A43: "+c("A43").String[-120:]+"\nB35: "+su.getCellRangeByName("B35").String+"\n")
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.ods"),(P("FilterName","calc8"),))
        doc.storeToURL(uno.systemPathToFileUrl(V+"/stay-in-command-register-v2.3.xlsx"),(P("FilterName","Calc MS Excel 2007 XML"),))
        doc.close(True); log.write("ok\n")
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
