// PULSE server: serves the site, relays real ECG over WebSocket, sends Telegram alerts.
const express=require('express'),http=require('http'),path=require('path'),{WebSocketServer}=require('ws');
const app=express(),srv=http.createServer(app),wss=new WebSocketServer({server:srv,path:'/ws'});
const CH=process.env.TS_CHANNEL||'3579817',KEY=process.env.ECG_KEY||'',TG=process.env.TG_TOKEN||'';
const CHATS=(process.env.TG_CHATS||'').split(',').map(s=>s.trim()).filter(Boolean); // your chat id, then emergency contacts
const TH={hrHi:+process.env.HR_HI||120,hrLo:+process.env.HR_LO||50,spo2Lo:+process.env.SPO2_LO||92,tHi:+process.env.T_HI||38};
app.use(express.json({limit:'100kb'}));
app.use(express.static(path.join(__dirname,'public')));
app.post('/ecg',(req,res)=>{
  if(!KEY||req.get('x-key')!==KEY)return res.sendStatus(401);
  const a=(req.body.samples||[]).map(Number).filter(Number.isFinite);
  if(a.length){const m=a.reduce((s,v)=>s+v,0)/a.length,mx=Math.max(1,...a.map(v=>Math.abs(v-m)));
    const out=JSON.stringify({ecg:a.map(v=>+((v-m)/mx).toFixed(3))});wss.clients.forEach(c=>c.readyState===1&&c.send(out))}
  res.sendStatus(204)});
async function tg(text){if(!TG)return;for(const id of CHATS){try{await fetch(`https://api.telegram.org/bot${TG}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:id,text})})}catch(e){}}}
const n=v=>v==null||v===''?NaN:+v;let lastId=0;const sent={};
async function watch(){try{
  const j=await(await fetch(`https://api.thingspeak.com/channels/${CH}/feeds.json?results=1`)).json(),f=(j.feeds||[])[0];
  if(!f||f.entry_id===lastId)return;lastId=f.entry_id;if(Date.now()-new Date(f.created_at)>120000)return;
  const hr=n(f.field1),sp=n(f.field2),t=n(f.field3),a=[];
  if(hr>TH.hrHi)a.push(`High heart rate: ${hr} bpm`);if(hr<TH.hrLo)a.push(`Low heart rate: ${hr} bpm`);
  if(sp<TH.spo2Lo)a.push(`Low SpO2: ${sp}%`);if(t>TH.tHi)a.push(`High temperature: ${t} C`);
  for(const m of a){if(Date.now()-(sent[m.split(':')[0]]||0)>300000){sent[m.split(':')[0]]=Date.now();await tg('PULSE alert: '+m)}}
}catch(e){}}
setInterval(watch,15000);
srv.listen(process.env.PORT||3000,()=>console.log('PULSE running'));
