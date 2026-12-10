import {NextResponse} from "next/server";
import {sign} from "../../../../../lib/chat";
import {verifyAdminPassword,getAdminPasswordVersion} from "../../../../../lib/admin-password";

export async function POST(request){
  try{
    const {password}=await request.json();
    if(!process.env.CHAT_SESSION_SECRET)return NextResponse.json({error:"관리자 인증 설정이 필요합니다."},{status:503});
    if(!await verifyAdminPassword(password))return NextResponse.json({error:"비밀번호가 올바르지 않습니다."},{status:401});
    const issued=String(Date.now());
    const version=await getAdminPasswordVersion();
    const payload=issued+"."+version;
    const response=NextResponse.json({ok:true});
    response.cookies.set("jongro_admin",issued+"."+version+"."+sign(payload),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:43200});
    return response;
  }catch(e){return NextResponse.json({error:"로그인 처리 중 문제가 발생했습니다."},{status:500});}
}
