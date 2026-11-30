import uno, json, traceback
from com.sun.star.beans import PropertyValue
V="<scratch>"
COL={"name":"A","value":"F","kind":"I","owner":"J","account":"K","admins":"L","recovery":"M","depend":"Q","data":"R","signin":"T","where":"U","based":"V","terms":"X","exp":"Y","copy":"Z","ai":"AA","rights":"AB","env":"AC","fits":"AD","approved":"AE"}
def P(n,v):
    p=PropertyValue(); p.Name=n; p.Value=v; return p
def main(*a):
    log=open(V+"/parity.log","w")
    try:
        sets=json.load(open(V+"/sets.json"))
        doc=XSCRIPTCONTEXT.getDesktop().loadComponentFromURL(uno.systemPathToFileUrl(V+"/parity.xlsx"),"_blank",0,(P("Hidden",True),))
        sh=doc.Sheets.getByName("Register"); got=[]
        for b in range(0,len(sets),60):
            batch=sets[b:b+60]
            for col in COL.values(): sh.getCellRangeByName(col+"3:"+col+"62").clearContents(1|2|4)
            for i,s in enumerate(batch):
                for k,col in COL.items():
                    v=s["t"].get(k,"")
                    if v!="": sh.getCellRangeByName("%s%d"%(col,i+3)).String=v
            doc.calculateAll()
            for i in range(len(batch)):
                got.append([sh.getCellRangeByName("%s%d"%(c,i+3)).String for c in "BCDEFG"])
        json.dump(got,open(V+"/parity-got-x.json","w"))
        doc.close(True); log.write("ok %d\n"%len(got))
    except Exception:
        log.write(traceback.format_exc())
    log.close()
g_exportedScripts=(main,)
