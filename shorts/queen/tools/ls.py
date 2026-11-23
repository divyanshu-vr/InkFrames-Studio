import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
for i,c in enumerate(d): print(i,c['title'][5:72],'|',str(c.get('licence',''))[:14],'|',str(c.get('date',''))[:10])
