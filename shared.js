/* Рядом — общий модуль: хранилище, аккаунты, обращения, оформление писем.
   Всё хранится в localStorage браузера (без сервера). */
var RY=(function(){
var P="ryadom_";
/* Код доступа для регистрации администратора — измените на свой */
var CFG={ADMIN_CODE:"RYADOM-ADMIN-2026"};
var DEF={events:[
  {id:0,date:"12 дек · 11:00",city:"Алматы",title:"Субботник в парке и сортировка вторсырья",desc:"Уборка аллей и сбор мусора в Центральном парке. Перчатки, мешки и горячий чай выдаём на месте.",spots:12},
  {id:1,date:"13 дек · 14:00",city:"Астана",title:"Фасовка продуктовых наборов для семей",desc:"Собираем базовые наборы круп, масла и чая в штабе на ул. Достык, 13 и готовим адресную доставку.",spots:7},
  {id:2,date:"15 дек · 16:30",city:"Шымкент",title:"Практикум по первой помощи",desc:"Отработка навыков помощи при травмах, ожогах и потере сознания с инструктором.",spots:5},
  {id:3,date:"19 дек · 12:00",city:"Караганда",title:"Помощь приюту: выгул и уборка вольеров",desc:"Прогулки с собаками, утепление будок и подготовка тёплых лежанок к зиме.",spots:9}
],needs:[
  {ico:"i-bed",title:"Тёплая лежанка для приюта",cat:"Животным",desc:"Водонепроницаемая ортопедическая лежанка для спасённых собак в зимний вольер.",raised:16000,goal:30000},
  {ico:"i-bowl",title:"Мешок сухого корма (20 кг)",cat:"Животным",desc:"Сбалансированный корм для 15 подопечных кошек и собак на неделю.",raised:21500,goal:25000},
  {ico:"i-basket",title:"Продуктовый набор для семьи",cat:"Еда нуждающимся",desc:"Крупы, растительное масло, сахар, чай, макароны и мука на месяц.",raised:42000,goal:60000},
  {ico:"i-bandage",title:"Учебная аптечка первой помощи",cat:"Первая помощь",desc:"Жгуты, перевязочные пакеты и тренировочные наборы для курсов.",raised:28000,goal:45000},
  {ico:"i-glove",title:"Набор для уборки парка (50 пар перчаток и мешки)",cat:"Экология",desc:"Инвентарь для ближайшего городского субботника по уборке территории от мусора.",raised:12000,goal:15000}
]};
function load(k,d){try{var v=localStorage.getItem(P+k);return v?JSON.parse(v):d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(P+k,JSON.stringify(v))}catch(e){}}
function get(k){var v=load(k,null);return v||JSON.parse(JSON.stringify(DEF[k]))}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function pad(n){return n<10?"0"+n:""+n}

/* ---- аккаунты ---- */
function hash(s){
  s="ryadom:"+s;
  if(window.crypto&&crypto.subtle){
    return crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)).then(function(b){
      return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0")}).join("")});
  }
  var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;
  return Promise.resolve("f"+h);
}
function session(){return load("session",null)}
function logout(){try{localStorage.removeItem(P+"session")}catch(e){}}
function start(u){save("session",{id:u.id,role:u.role,name:u.name,email:u.email,phone:u.phone||""})}
function tbl(role){return role==="admin"?"admins":"users"}
function register(role,d){
  if(role==="admin"&&d.code!==CFG.ADMIN_CODE)return Promise.reject("Неверный код доступа администратора");
  var em=d.email.toLowerCase();
  if(DB.find(tbl(role),em))return Promise.reject("Этот email уже зарегистрирован — перейдите во вкладку «Вход»");
  return hash(d.password).then(function(h){
    var u={id:Date.now(),role:role,name:d.name,email:em,phone:d.phone||"",hash:h,created:Date.now()};
    DB.add(tbl(role),u);start(u);return u});
}
function login(role,email,pw){
  return hash(pw).then(function(h){
    var u=DB.find(tbl(role),email);
    if(!u||u.hash!==h)throw "Неверный email или пароль";
    start(u);return u});
}
/* ---- папки обращений ---- */
var FOLDERS=["Волонтёры","Смены","Первая помощь","Запросы помощи","Подписки","Вручную"];
var FMAP={"Заявка волонтёра":"Волонтёры","Запись на смену":"Смены","Запись на обучение первой помощи":"Первая помощь","Запрос на получение помощи":"Запросы помощи","Подписка на уведомления":"Подписки"};
function folder(t){return FMAP[t.type]||"Вручную"}

/* ---- письма Gmail в стиле службы поддержки ---- */
var LINE="────────────────────────────────────";
function gmailUrl(to,su,body){
  return "https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(to||"")+"&su="+encodeURIComponent(su)+"&body="+encodeURIComponent(body);
}
function stamp(d){return pad(d.getDate())+"."+pad(d.getMonth()+1)+"."+d.getFullYear()+", "+pad(d.getHours())+":"+pad(d.getMinutes())}
/* o: {type,to,name,subject,sections:[[заголовок,[[поле,значение],...]],...],note} */
function mail(o){
  var d=new Date(),no="RYD-"+String(d.getFullYear()).slice(2)+pad(d.getMonth()+1)+pad(d.getDate())+"-"+Math.floor(1000+Math.random()*9000),when=stamp(d);
  var L=["Здравствуйте, команда «Рядом»!","","С сайта поступило новое обращение. Все данные собраны ниже.","",LINE,"ОБРАЩЕНИЕ № "+no,LINE,"Тип:     "+o.type,"Дата:    "+when,"Статус:  Новое",""];
  o.sections.forEach(function(s){
    L.push("■ "+s[0].toUpperCase());
    s[1].forEach(function(r){L.push("     "+r[0]+":  "+r[1])});
    L.push("");
  });
  if(o.note){L.push("■ КОММЕНТАРИЙ","     "+o.note,"")}
  L.push(LINE,"Просим ответить заявителю в течение 1–2 рабочих дней.","Номер обращения "+no+" указан в теме письма.",LINE,"","С уважением,",o.name,"Отправлено через сайт «Рядом»");
  var subject="["+no+"] "+o.subject+" — "+o.name,body=L.join("\n");
  var t={no:no,type:o.type,subject:subject,to:o.to,name:o.name,sections:o.sections,note:o.note||"",status:"new",created:d.getTime(),when:when};
  var all=load("tickets",[]);all.unshift(t);save("tickets",all);
  return {no:no,subject:subject,body:body,ticket:t,url:gmailUrl(o.to,subject,body)};
}
function ticketEmail(t){
  for(var i=0;i<t.sections.length;i++)for(var j=0;j<t.sections[i][1].length;j++){
    var r=t.sections[i][1][j];if(/^e-?mail$|^почта$/i.test(r[0])&&/@/.test(r[1]))return r[1];}
  return "";
}
/* Ответ администратора заявителю — тоже в структурированном виде */
function reply(t,text){
  var L=["Здравствуйте, "+t.name+"!","","Спасибо, что обратились в «Рядом». Это ответ на ваше обращение.","",LINE,"Обращение № "+t.no,"Тема: "+t.type,LINE,"",text||"…","",LINE,"Если остались вопросы — просто ответьте на это письмо, номер обращения сохранится в теме.",LINE,"","С уважением,","Служба поддержки «Рядом»","WhatsApp: +7 (747) 370-08-42 · ежедневно, 09:00–20:00"];
  return gmailUrl(ticketEmail(t),"Re: "+t.subject,L.join("\n"));
}
return {FOLDERS:FOLDERS,folder:folder,CFG:CFG,load:load,save:save,get:get,esc:esc,register:register,login:login,session:session,logout:logout,mail:mail,reply:reply,ticketEmail:ticketEmail,stamp:stamp,tickets:function(){return load("tickets",[])}};
})();
