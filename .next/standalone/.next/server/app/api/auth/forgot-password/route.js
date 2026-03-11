"use strict";(()=>{var e={};e.id=9118,e.ids=[9118],e.modules={20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},84770:e=>{e.exports=require("crypto")},19178:(e,r,t)=>{t.r(r),t.d(r,{originalPathname:()=>x,patchFetch:()=>y,requestAsyncStorage:()=>w,routeModule:()=>g,serverHooks:()=>m,staticGenerationAsyncStorage:()=>f});var o={};t.r(o),t.d(o,{POST:()=>h,dynamic:()=>c});var a=t(45949),s=t(85654),n=t(64053),i=t(46435),d=t(2506),p=t(84770),l=t.n(p);let c="force-dynamic";async function u(e,r,t){try{let o=`
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .header h1 { color: white; margin: 0; font-size: 24px; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
          .warning { background: #fef3c7; padding: 15px; border-radius: 8px; margin-top: 20px; color: #92400e; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>RevealIQ</h1>
          </div>
          <div class="content">
            <h2>Reset Your Password</h2>
            <p>Hi ${r||"there"},</p>
            <p>We received a request to reset your password for your RevealIQ account. Click the button below to create a new password:</p>
            <p style="text-align: center;">
              <a href="${t}" class="button">Reset Password</a>
            </p>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #6366f1;">${t}</p>
            <div class="warning">
              <strong>⚠️ Important:</strong> This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
            </div>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} RevealIQ. All rights reserved.</p>
            <p>This email was sent because someone requested a password reset for your account.</p>
          </div>
        </div>
      </body>
      </html>
    `,a=await fetch("https://medici-holding.abacus.ai/api/sendNotificationEmail",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${process.env.ABACUSAI_API_KEY}`},body:JSON.stringify({webapp_deployment_id:process.env.WEB_APP_ID,notification_id:process.env.NOTIF_ID_PASSWORD_RESET,email:e,subject:"Reset Your RevealIQ Password",html_body:o})});if(!a.ok)return console.error("Failed to send password reset email:",await a.text()),!1;return!0}catch(e){return console.error("Error sending password reset email:",e),!1}}async function h(e){try{let{email:r}=await e.json();if(!r)return i.NextResponse.json({error:"Email is required"},{status:400});let t=await d._.user.findUnique({where:{email:r.toLowerCase()}});if(!t)return console.log("Password reset requested for non-existent email:",r),i.NextResponse.json({success:!0});let o=l().randomBytes(32).toString("hex"),a=new Date(Date.now()+36e5);await d._.passwordResetToken.deleteMany({where:{userId:t.id}}),await d._.passwordResetToken.create({data:{userId:t.id,token:o,expiresAt:a}});let s=process.env.NEXTAUTH_URL||"http://localhost:3000",n=`${s}/reset-password?token=${o}`;return await u(r,t.name,n),i.NextResponse.json({success:!0})}catch(e){return console.error("Error in forgot password:",e),i.NextResponse.json({error:"Failed to process request"},{status:500})}}let g=new a.AppRouteRouteModule({definition:{kind:s.x.APP_ROUTE,page:"/api/auth/forgot-password/route",pathname:"/api/auth/forgot-password",filename:"route",bundlePath:"app/api/auth/forgot-password/route"},resolvedPagePath:"/home/xjagmwxs/reveal-iq/app/api/auth/forgot-password/route.ts",nextConfigOutput:"standalone",userland:o}),{requestAsyncStorage:w,staticGenerationAsyncStorage:f,serverHooks:m}=g,x="/api/auth/forgot-password/route";function y(){return(0,n.patchFetch)({serverHooks:m,staticGenerationAsyncStorage:f})}},2506:(e,r,t)=>{t.d(r,{Z:()=>s,_:()=>a});let o=require("@prisma/client"),a=globalThis.prisma??new o.PrismaClient({log:["error"]}),s=a}};var r=require("../../../../webpack-runtime.js");r.C(e);var t=e=>r(r.s=e),o=r.X(0,[8957,3465],()=>t(19178));module.exports=o})();