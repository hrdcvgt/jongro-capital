import crypto from "node:crypto";
import {db,hash,safeEqual} from "./chat";

const basePassword=()=>process.env.CHAT_ADMIN_PASSWORD||"";
const makeHash=(password,salt=crypto.randomBytes(16).toString("hex"))=>
  salt+":"+crypto.scryptSync(password,salt,64).toString("hex");
const checkHash=(password,stored)=>{
  if(typeof stored!=="string")return false;
  const parts=stored.split(":");
  if(parts.length!==2||!/^[0-9a-f]{32}$/i.test(parts[0])||!/^[0-9a-f]{128}$/i.test(parts[1]))return false;
  const derived=crypto.scryptSync(password,parts[0],64).toString("hex");
  return safeEqual(derived,parts[1]);
};
async function row(){
  const rows=await db("chat_admin_credentials?select=password_hash&id=eq.1&limit=1");
  return rows[0]||null;
}
export async function verifyAdminPassword(password){
  if(typeof password!=="string"||!password)return false;
  const credential=await row();
  return credential?checkHash(password,credential.password_hash):
    Boolean(basePassword())&&safeEqual(password,basePassword());
}
export async function replaceAdminPassword(currentPassword,newPassword){
  if(typeof newPassword!=="string"||newPassword.length<10||newPassword.length>128)
    return {ok:false,error:"새 비밀번호는 10~128자로 입력해 주세요."};
  if(newPassword===currentPassword)return {ok:false,error:"기존과 다른 비밀번호를 입력해 주세요."};
  const old=await row();
  const valid=old?checkHash(currentPassword,old.password_hash):
    Boolean(basePassword())&&safeEqual(currentPassword,basePassword());
  if(!valid)return {ok:false,error:"현재 비밀번호가 올바르지 않습니다."};
  const hashed=makeHash(newPassword);
  if(old){
    await db("chat_admin_credentials?id=eq.1",{method:"PATCH",body:JSON.stringify({password_hash:hashed,updated_at:new Date().toISOString()})});
  }else{
    await db("chat_admin_credentials",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=representation"},body:JSON.stringify({id:1,password_hash:hashed})});
  }
  return {ok:true};
}
export async function getAdminPasswordVersion(){
  const record=await row();
  return record?hash(record.password_hash):"legacy";
}
