import {validPassword} from "../src/lib/password-policy.mjs";
import {PrismaClient} from "@prisma/client"
import {execFileSync} from "node:child_process"
const url=new URL(process.env.DATABASE_URL)
if(url.hostname!=="postgres"||url.pathname!=="/trimly"||url.search||!process.env.PLATFORM_EMAIL?.includes("@")||!validPassword(process.env.PLATFORM_PASSWORD||"",16))throw Error("Verifica la base exclusiva y las credenciales iniciales.")
const db=new PrismaClient()
try{
 const [{used}]=await db.$queryRaw`SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public') AS used`
 if(used)throw Error("Base no vacía. Se cancela la instalación inicial.")
}finally{await db.$disconnect()}
for(const args of [["node_modules/prisma/build/index.js","db","push","--skip-generate"],["--import","tsx","scripts/platform.ts","init"]])execFileSync(process.execPath,args,{stdio:"inherit"})
