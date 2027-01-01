export const scenes=[
 {theme:'A',name:'Cehennem Mahzenleri',color:'#ffaf4a',start:[623,636],altar:[840,516],range:126,exit:[1456,185],sound:'Güneş mührü uyandı',
 sources:[[184,376,56],[973,125,49],[1577,357,57]],
 reflections:[[316,725],[942,350],[1380,294]],
 path:[[83,675],[310,548],[532,438],[690,395],[893,306],[977,298],[1161,204],[1270,211],[1420,147],[1532,194],[1509,327],[1431,418],[1324,499],[1174,603],[1042,660],[916,769],[778,853],[577,890],[357,799],[256,786],[194,718]]},
 {theme:'B',name:'Lanetli Hapishane',color:'#66f9e3',start:[681,635],altar:[484,506],range:82,exit:[1378,255],sound:'Parmaklıkların ardında bir ruh var',
 sources:[[136,408,1],[1022,95,1],[1427,843,1]],
 reflections:[[165,792],[584,503],[1314,400]],
 path:[[67,708],[274,579],[321,551],[542,462],[617,406],[805,354],[876,294],[1038,282],[1180,333],[1268,289],[1320,232],[1477,268],[1441,358],[1496,438],[1298,539],[1098,653],[936,763],[744,805],[575,892],[316,873],[123,809]]},
 {theme:'C',name:'Ölüm Köprüsü',color:'#69bfff',start:[687,534],altar:[934,428],range:115,exit:[1450,180],sound:'Geçidin mavi alevleri yükseldi',
 sources:[[496,331,64],[1066,136,51],[1276,412,59],[760,656,64]],
 reflections:[[583,494],[1133,255],[1146,525],[594,715]],
 path:[[57,737],[301,619],[525,520],[680,437],[733,362],[833,311],[950,324],[1086,277],[1249,200],[1320,198],[1413,117],[1518,157],[1455,257],[1310,366],[1210,417],[1188,488],[1065,563],[996,562],[830,655],[771,603],[695,643],[667,748],[451,850],[274,902],[85,858]]}
]
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function navigation(poly){
 function inside([x,y]){
   let yes=false
   for(let i=0,j=poly.length-1;i<poly.length;j=i++){
     const [a,b]=poly[i],[u,v]=poly[j]
     if((b>y)!=(v>y)&&x<(u-a)*(y-b)/(v-b)+a)yes=!yes
   }
   return yes
 }
 function project(p){
   if(inside(p))return p
   let best=Infinity,point
   for(let i=0;i<poly.length;i++){
    const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length],a=u-x,b=v-y
    const f=Math.max(0,Math.min(1,((p[0]-x)*a+(p[1]-y)*b)/(a*a+b*b)))
    const q=[x+a*f,y+b*f],d=dist(p,q)
    if(d<best){best=d;point=q}
   }
   return point
 }
 function clear(a,b){
   const n=Math.ceil(dist(a,b)/6)
   for(let i=1;i<n;i++){
    const p=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]
    if(!inside(p)&&dist(p,project(p))>1.5)return false
   }
   return true
 }
 function route(a,b){
   const end=project(b)
   if(clear(a,end))return [end]
   const pts=[a,end,...poly],done=new Set(),cost=pts.map(()=>Infinity),prev=[]
   cost[0]=0
   while(done.size<pts.length){
     let m=-1
     for(let i=0;i<pts.length;i++)if(!done.has(i)&&(m<0||cost[i]<cost[m]))m=i
     if(m===1||!isFinite(cost[m]))break
     done.add(m)
     for(let i=1;i<pts.length;i++)if(!done.has(i)){
      const d=cost[m]+dist(pts[i],pts[m])
      if(d<cost[i]&&clear(pts[m],pts[i])){prev[i]=m;cost[i]=d}
     }
   }
   const path=[]
   for(let m=1;m;m=prev[m])path.unshift(pts[m])
   return isFinite(cost[1])?path:[]
 }
 return {route,project,inside}
}
