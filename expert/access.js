(function(root){
'use strict';
const enc=new TextEncoder(),dec=new TextDecoder();
const raw=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const b64=buf=>{let s='';for(const b of new Uint8Array(buf))s+=String.fromCharCode(b);return btoa(s)};
const aes=(k,usage)=>crypto.subtle.importKey('raw',raw(k),'AES-GCM',false,[usage]);
async function seal(key,obj){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 return {iv:b64(iv),data:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(key,'encrypt'),enc.encode(JSON.stringify(obj))))};
}
async function open(key,box){
 return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw(box.iv)},await aes(key,'decrypt'),raw(box.data))));
}
const curve={name:'ECDSA',namedCurve:'P-256'},algo={name:'ECDSA',hash:'SHA-256'};
async function sign(priv,config){
 const k=await crypto.subtle.importKey('jwk',priv,curve,false,['sign']);
 return {config,sig:b64(await crypto.subtle.sign(algo,k,enc.encode(JSON.stringify(config))))};
}
async function verify(pub,obj){
 const k=await crypto.subtle.importKey('jwk',pub,curve,false,['verify']);
 if(!await crypto.subtle.verify(algo,k,raw(obj.sig),enc.encode(JSON.stringify(obj.config))))throw Error('Configuração sem assinatura válida.');
 return ExpertEngine.validate(obj.config);
}
root.ExpertAccess={seal,open,sign,verify};
})(globalThis);
