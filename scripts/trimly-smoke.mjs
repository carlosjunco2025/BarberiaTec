const origin=new URL(process.argv[2]||"http://127.0.0.1:3311")
if(origin.username||origin.password||origin.pathname!=="/"||origin.search||origin.hash||(origin.protocol!=="https:"&&origin.hostname!=="127.0.0.1")) throw Error("Usa un origen HTTPS o el servidor local.")
for(const path of ["/api/health","/","/login","/blog","/manifest.webmanifest","/sw.js","/sin-conexion.html","/bt-192.png","/bt-512.png","/plataforma/pilotos"]){
 const start=performance.now()
 const response=await fetch(new URL(path,origin),{redirect:"manual",signal:AbortSignal.timeout(20000)})
 const restricted=path==="/plataforma/pilotos"
 let ok=restricted?([302,303,307,308].includes(response.status)&&new URL(response.headers.get("location"),origin).pathname==="/login"):response.status===200
 if(ok&&!restricted){
 if(path==="/api/health")ok=(await response.json()).ok===true
 else if(path==="/manifest.webmanifest")ok=(await response.json()).short_name==="Trimly"
 else if(path.endsWith(".png"))ok=response.headers.get("content-type")==="image/png"
 else ok=/trimly/i.test(await response.text())
 }
 console.log(path,ok?"OK":"Revisar",response.status,Math.round(performance.now()-start)+"ms")
 if(!ok)process.exitCode=1
}
