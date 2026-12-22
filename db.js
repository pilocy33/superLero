/* db.js — база данных админов и пользователей «Рядом».
   SEED — записи, «зашитые» в этот файл (видны на любом устройстве).
   Новые регистрации сохраняются в браузере; в админ-панели (вкладка «База данных»)
   кнопка «Скачать db.js» собирает обновлённый файл — замените им этот. */
var DB=(function(){
var SEED={"admins":[],"users":[]};
var KEY="ryadom_db";
function raw(){
  try{var d=JSON.parse(localStorage.getItem(KEY));if(d)return d}catch(e){}
  var d={admins:[],users:[],removed:[]};
  try{ /* перенос старых аккаунтов */
    var old=JSON.parse(localStorage.getItem("ryadom_users")||"[]");
    old.forEach(function(u){d[u.role==="admin"?"admins":"users"].push(u)});
    if(old.length){put(d);localStorage.removeItem("ryadom_users")}
  }catch(e){}
  return d;
}
function put(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function all(t){
  var d=raw(),rm=d.removed||[],seen={},out=[];
  (SEED[t]||[]).concat(d[t]||[]).forEach(function(u){
    if(seen[u.email]||rm.indexOf(t+":"+u.email)>-1)return;seen[u.email]=1;out.push(u)});
  return out;
}
function find(t,email){email=String(email).toLowerCase();return all(t).filter(function(u){return u.email===email})[0]}
function add(t,rec){var d=raw();(d[t]=d[t]||[]).push(rec);d.removed=(d.removed||[]).filter(function(x){return x!==t+":"+rec.email});put(d)}
function remove(t,email){var d=raw();d[t]=(d[t]||[]).filter(function(u){return u.email!==email});(d.removed=d.removed||[]).push(t+":"+email);put(d)}
function exportJs(src){
  var j=JSON.stringify({admins:all("admins"),users:all("users")},null,1);
  return src.replace(/var SEED=\{[\s\S]*?\};\nvar KEY/,function(){return "var SEED="+j+";\nvar KEY"});
}
return {all:all,find:find,add:add,remove:remove,exportJs:exportJs};
})();
