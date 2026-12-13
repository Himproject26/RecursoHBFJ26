import fs from "fs";
const c = fs.readFileSync("app/app.js","utf8");
let bt=0,dq=0,sq=0,ob=0,cb=0,op=0,cl=0;
for(let i=0;i<c.length;i++){
  if(c[i]=="`")bt++;
  if(c[i]=="\"")dq++;
  if(c[i]=="'")sq++;
  if(c[i]=="{")ob++;
  if(c[i]=="}")cb++;
  if(c[i]=="(")op++;
  if(c[i]==")")cl++;
}
console.log("BT:"+bt+",DQ:"+dq+",SQ:"+sq+",OB:"+ob+",CB:"+cb+",OP:"+op+",CL:"+cl);
console.log("Líneas totales:", c.split("\n").length);
console.log("Últimos 200 chars:", JSON.stringify(c.slice(-200)));
