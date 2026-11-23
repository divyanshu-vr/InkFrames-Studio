import sys,json,urllib.request,urllib.parse
UA={"User-Agent":"RefCollector/1.0 (python-urllib)"}
def q(**p):
    p["format"]="json";u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(p)
    return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40))
for c in sys.argv[1:]:
    r=q(action="query",list="categorymembers",cmtitle=c,cmlimit=60,cmtype="file|subcat")
    print("==",c)
    for m in r["query"]["categorymembers"]: print(m["title"][:95])
