import uno, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
def main(*a):
    log=open(V+"/passa.log","w")
    try:
        desk=XSCRIPTCONTEXT.getDesktop()
        doc=desk.loadComponentFromURL(uno.systemPathToFileUrl(V+"/in.ods"),"_blank",0,(P("Hidden",True),))
        sh=doc.Sheets.getByName("Register"); cols=sh.Columns
        cols.insertByIndex(12,1)
        cols.insertByIndex(35,3)
        def ra(r): return sh.getCellRangeByName(r).RangeAddress
        def ca(c): return sh.getCellRangeByName(c).CellAddress
        for dc in ["M","AJ","AK","AL"]:
            sh.copyRange(ca(dc+"1"), ra("X1:X62"))
            cols.getByName(dc).Width=cols.getByName("X").Width
        flags=1|2|4|16  # VALUE, DATETIME, STRING, FORMULA
        for dc in ["M","AJ","AK","AL"]:
            sh.getCellRangeByName(dc+"1:"+dc+"62").clearContents(flags)
        sh.getCellRangeByName("M2").String="Someone else can get in if the code is lost"
        sh.getCellRangeByName("AJ1").String="AI TOOLS (optional, not scored)"
        sh.getCellRangeByName("AJ2").String="Reads content from outside"
        sh.getCellRangeByName("AK2").String="Acts without a person approving"
        sh.getCellRangeByName("AL2").String="Own copy of what we put in"
        rng=sh.getCellRangeByName("AL3:AL62"); v=rng.Validation; v.setFormula1('"Yes, tested elsewhere";"Yes, a copy";"No copy";"Nothing put in";"Don\'t know"'); rng.Validation=v
        doc.calculateAll()
        doc.storeToURL(uno.systemPathToFileUrl(V+"/passA.ods"),(P("FilterName","calc8"),))
        doc.close(True)
        log.write("ok\n")
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
