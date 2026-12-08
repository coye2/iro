import json,os,glob,base64
from playwright.sync_api import sync_playwright
files=sorted(glob.glob('raw/*.svg'));out={}
JS=r"""async (list)=>{const res={};const S=300;const c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d',{willReadFrequently:true});
for(const [id,txt] of list){try{
 const url=URL.createObjectURL(new Blob([txt],{type:'image/svg+xml'}));const img=new Image();
 await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url;setTimeout(no,4000)});
 const w=img.naturalWidth||S,h=img.naturalHeight||S,k=Math.min(S/w,S/h)*0.94;
 x.fillStyle='#fff';x.fillRect(0,0,S,S);x.drawImage(img,(S-w*k)/2,(S-h*k)/2,w*k,h*k);URL.revokeObjectURL(url);
 const d=x.getImageData(0,0,S,S).data,n=S*S,dark=new Uint8Array(n);let nd=0,ncol=0,ngray=0;
 for(let i=0;i<n;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(r+g+b)/3;
  if(l<110){dark[i]=1;nd++} else if(l<215)ngray++; if(mx-mn>45&&l<235)ncol++;}
 const lab=new Int32Array(n);let regions=0,small=0;const st=[];
 for(let s=0;s<n;s++){if(dark[s]||lab[s])continue;let cnt=0,edge=false;st.push(s);lab[s]=1;
  while(st.length){const i=st.pop(),px=i%S,py=(i-px)/S;cnt++;if(px==0||py==0||px==S-1||py==S-1)edge=true;
   for(const j of [px>0?i-1:-1,px<S-1?i+1:-1,py>0?i-S:-1,py<S-1?i+S:-1])if(j>=0&&!dark[j]&&!lab[j]){lab[j]=1;st.push(j)}}
  if(!edge){if(cnt>=25)regions++;else small++;}}
 res[id]={dark:nd/n,col:ncol/n,gray:ngray/n,regions,small,w,h,thumb:c.toDataURL('image/jpeg',.7)};
}catch(e){res[id]={err:1}}}return res}"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page()
    batch=[]
    for i,f in enumerate(files):
        batch.append([os.path.basename(f)[:-4],open(f,errors='ignore').read()])
        if len(batch)==25 or i==len(files)-1:
            out.update(pg.evaluate(JS,batch));batch=[]
    b.close()
json.dump(out,open('stats.json','w'))
ok=[k for k,v in out.items() if not v.get('err') and v['col']<0.015 and 0.015<v['dark']<0.32 and v['gray']<0.12 and 4<=v['regions']<=220]
print('analyzed',len(out),'errors',sum(1 for v in out.values() if v.get('err')),'passed',len(ok))
json.dump(ok,open('passed.json','w'))
