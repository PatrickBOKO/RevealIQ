"use strict";(()=>{var e={};e.id=5409,e.ids=[5409],e.modules={20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},84770:e=>{e.exports=require("crypto")},34554:(e,r,t)=>{t.r(r),t.d(r,{originalPathname:()=>y,patchFetch:()=>v,requestAsyncStorage:()=>x,routeModule:()=>g,serverHooks:()=>f,staticGenerationAsyncStorage:()=>h});var i={};t.r(i),t.d(i,{POST:()=>m,dynamic:()=>u});var o=t(45949),a=t(85654),n=t(64053),s=t(46435),l=t(61456),p=t.n(l),d=t(2506);let u="force-dynamic";async function c(e,r){try{let t=process.env.NEXTAUTH_URL||"",i=`
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 40px 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to RevealIQ!</h1>
        </div>
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">Hi ${r},</p>
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">Welcome to RevealIQ - your new Revenue Intelligence Platform!</p>
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">With RevealIQ, you can:</p>
          <ul style="color: #374151; font-size: 16px; line-height: 1.8;">
            <li>Track and manage your sales pipeline</li>
            <li>Get accurate revenue forecasts</li>
            <li>Never miss a follow-up opportunity</li>
            <li>Import your existing data via CSV</li>
          </ul>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${t}" style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Go to Dashboard</a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">If you have any questions, just reply to this email.</p>
        </div>
      </div>
    `;await fetch("https://medici-holding.abacus.ai/api/sendNotificationEmail",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({deployment_token:process.env.ABACUSAI_API_KEY,app_id:process.env.WEB_APP_ID,notification_id:process.env.NOTIF_ID_WELCOME_EMAIL,subject:`Welcome to RevealIQ, ${r}!`,body:i,is_html:!0,recipient_email:e,sender_alias:"RevealIQ"})})}catch(e){console.error("Failed to send welcome email:",e)}}async function m(e){try{let{email:r,password:t,name:i}=await e.json();if(!r||!t||!i)return s.NextResponse.json({error:"Email, password, and name are required"},{status:400});if(await d._.user.findUnique({where:{email:r}}))return s.NextResponse.json({error:"User already exists"},{status:400});let o=await p().hash(t,10),a=await d._.user.create({data:{email:r,password:o,name:i}});return c(r,i),s.NextResponse.json({user:{id:a.id,email:a.email,name:a.name,role:a.role}})}catch(e){return console.error("Signup error:",e),s.NextResponse.json({error:"Internal server error"},{status:500})}}let g=new o.AppRouteRouteModule({definition:{kind:a.x.APP_ROUTE,page:"/api/signup/route",pathname:"/api/signup",filename:"route",bundlePath:"app/api/signup/route"},resolvedPagePath:"/home/xjagmwxs/reveal-iq/app/api/signup/route.ts",nextConfigOutput:"standalone",userland:i}),{requestAsyncStorage:x,staticGenerationAsyncStorage:h,serverHooks:f}=g,y="/api/signup/route";function v(){return(0,n.patchFetch)({serverHooks:f,staticGenerationAsyncStorage:h})}},2506:(e,r,t)=>{t.d(r,{Z:()=>a,_:()=>o});let i=require("@prisma/client"),o=globalThis.prisma??new i.PrismaClient({log:["error"]}),a=o}};var r=require("../../../webpack-runtime.js");r.C(e);var t=e=>r(r.s=e),i=r.X(0,[8957,3465,1456],()=>t(34554));module.exports=i})();