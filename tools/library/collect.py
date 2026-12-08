import re,time,json,subprocess,urllib.parse
def get(url):
    return subprocess.run(['curl','-s','-m','25',url],capture_output=True,text=True).stdout
seen={}
sources=[('tag/coloring',256),('tag/coloring%20book',335),('tag/colouring',66),('tag/coloring-book',28),('search/?query=coloring',791),('search/?query=coloring+book',491),('search/?query=coloring+page',130)]
for path,total in sources:
    pages=(total+31)//32
    for p in range(1,pages+1):
        sep='&' if '?' in path else '?'
        html=get(f'https://openclipart.org/{path}{sep}p={p}')
        found=re.findall(r'href="/detail/(\d+)/([^"]+)"',html)
        for i,slug in found:
            seen.setdefault(i,slug)
        time.sleep(0.3)
    print(path,len(seen),flush=True)
json.dump(seen,open('ids.json','w'))
print('total',len(seen))
