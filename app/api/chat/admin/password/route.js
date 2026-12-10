import {NextResponse} from "next/server";
import {adminSessionOk} from "../../../../../lib/chat";
import {replaceAdminPassword} from "../../../../../lib/admin-password";

export async function POST(request){
  try{
    if(!await adminSessionOk(request))return NextResponse.json({error:"다시 로그인해 주세요."},{status:401});
    const {currentPassword,newPassword}=await request.json();
    if(typeof currentPassword!=="string"||typeof newPassword!=="string"||
      currentPassword.length>256||newPassword.length>128)
      return NextResponse.json({error:"비밀번호 입력을 확인해 주세요."},{status:400});
    const result=await replaceAdminPassword(currentPassword,newPassword);
    if(!result.ok)return NextResponse.json({error:result.error},{status:400});
    const response=NextResponse.json({ok:true,message:"비밀번호가 변경되었습니다. 다시 로그인해 주세요."},{headers:{"Cache-Control":"no-store"}});
    response.cookies.set("jongro_admin","",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:0});
    return response;
  }catch(e){return NextResponse.json({error:"비밀번호를 변경하지 못했습니다."},{status:500});}
}
