"use strict";(()=>{var e={};e.id=1004,e.ids=[1004],e.modules={20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},84770:e=>{e.exports=require("crypto")},14904:(e,t,a)=>{a.r(t),a.d(t,{originalPathname:()=>g,patchFetch:()=>b,requestAsyncStorage:()=>y,routeModule:()=>m,serverHooks:()=>f,staticGenerationAsyncStorage:()=>h});var r={};a.r(r),a.d(r,{POST:()=>u,dynamic:()=>d});var n=a(45949),s=a(85654),o=a(64053),i=a(46435),p=a(2506),c=a(8826);let d="force-dynamic";async function l(e,t,a,r,n,s){try{let o=`
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .header h1 { color: white; margin: 0; font-size: 24px; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .success-badge { display: inline-block; background: #10b981; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; margin: 20px 0; }
          .details { background: white; padding: 20px; border-radius: 10px; margin: 20px 0; }
          .details-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
          .details-row:last-child { border-bottom: none; }
          .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }
          .button { display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>RevealIQ</h1>
          </div>
          <div class="content">
            <p style="text-align: center;"><span class="success-badge">✓ Payment Successful</span></p>
            <h2>Thank you for your payment!</h2>
            <p>Hi ${t||"there"},</p>
            <p>Your payment has been successfully processed. Here are the details:</p>
            <div class="details">
              <div class="details-row">
                <span>Plan</span>
                <strong>${n}</strong>
              </div>
              <div class="details-row">
                <span>Amount</span>
                <strong>${r} ${a.toFixed(2)}</strong>
              </div>
              <div class="details-row">
                <span>Payment ID</span>
                <span style="font-family: monospace; font-size: 12px;">${s}</span>
              </div>
              <div class="details-row">
                <span>Date</span>
                <span>${new Date().toLocaleDateString("en-US",{dateStyle:"long"})}</span>
              </div>
            </div>
            <p>You now have full access to all features included in your ${n} plan.</p>
            <p style="text-align: center;">
              <a href="${process.env.NEXTAUTH_URL||"http://localhost:3000"}/dashboard" class="button">Go to Dashboard</a>
            </p>
            <p style="color: #6b7280; font-size: 14px;">If you have any questions about your subscription, please contact our support team.</p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} RevealIQ. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,i=await fetch("https://medici-holding.abacus.ai/api/sendNotificationEmail",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${process.env.ABACUSAI_API_KEY}`},body:JSON.stringify({webapp_deployment_id:process.env.WEB_APP_ID,notification_id:process.env.NOTIF_ID_PAYMENT_CONFIRMATION,email:e,subject:`Payment Confirmed - RevealIQ ${n} Plan`,html_body:o})});if(!i.ok)return console.error("Failed to send payment confirmation email:",await i.text()),!1;return!0}catch(e){return console.error("Error sending payment confirmation email:",e),!1}}async function u(e){try{let t=await e.formData(),a={};t.forEach((e,t)=>{a[t]=e.toString()}),console.log("PayFast ITN received:",a);let r=Object.entries(a).filter(([e])=>"signature"!==e).map(([e,t])=>`${e}=${encodeURIComponent(t).replace(/%20/g,"+")}`).join("&");if(!await (0,c.bc)(a,r))return console.error("PayFast ITN validation failed"),i.NextResponse.json({error:"Invalid ITN"},{status:400});let n=a.m_payment_id,s=a.payment_status,o=a.pf_payment_id,d=parseFloat(a.amount_gross),u=await p.Z.payment.findUnique({where:{id:n},include:{subscription:!0,user:{select:{email:!0,name:!0}}}});if(!u)return console.error("Payment not found:",n),i.NextResponse.json({error:"Payment not found"},{status:404});if(Math.abs(Number(u.amount)-d)>.01)return console.error("Amount mismatch:",{expected:u.amount,received:d}),i.NextResponse.json({error:"Amount mismatch"},{status:400});if("COMPLETE"===s){if(await p.Z.payment.update({where:{id:n},data:{status:"completed",gatewayPaymentId:o,gatewayReference:a.m_payment_id,paymentMethod:a.payment_method||"credit_card",paidAt:new Date,metadata:a}}),u.subscriptionId){let e=new Date,t=u.subscription?.billingCycle||"monthly",a=new Date(e);"yearly"===t?a.setFullYear(a.getFullYear()+1):a.setMonth(a.getMonth()+1),await p.Z.subscription.update({where:{id:u.subscriptionId},data:{status:"active",currentPeriodStart:e,currentPeriodEnd:a}})}if(u.user){let e=u.subscription?.plan?u.subscription.plan.charAt(0).toUpperCase()+u.subscription.plan.slice(1):"Subscription";await l(u.user.email,u.user.name,Number(u.amount),u.currency,e,u.id)}console.log("Payment completed successfully:",n)}else"FAILED"===s?(await p.Z.payment.update({where:{id:n},data:{status:"failed",metadata:a}}),u.subscriptionId&&await p.Z.subscription.update({where:{id:u.subscriptionId},data:{status:"cancelled"}}),console.log("Payment failed:",n)):"CANCELLED"===s&&(await p.Z.payment.update({where:{id:n},data:{status:"failed",metadata:a}}),u.subscriptionId&&await p.Z.subscription.update({where:{id:u.subscriptionId},data:{status:"cancelled"}}),console.log("Payment cancelled:",n));return i.NextResponse.json({success:!0})}catch(e){return console.error("Error processing PayFast ITN:",e),i.NextResponse.json({error:"Internal server error"},{status:500})}}let m=new n.AppRouteRouteModule({definition:{kind:s.x.APP_ROUTE,page:"/api/payments/webhook/route",pathname:"/api/payments/webhook",filename:"route",bundlePath:"app/api/payments/webhook/route"},resolvedPagePath:"/home/xjagmwxs/reveal-iq/app/api/payments/webhook/route.ts",nextConfigOutput:"standalone",userland:r}),{requestAsyncStorage:y,staticGenerationAsyncStorage:h,serverHooks:f}=m,g="/api/payments/webhook/route";function b(){return(0,o.patchFetch)({serverHooks:f,staticGenerationAsyncStorage:h})}},8826:(e,t,a)=>{a.d(t,{_A:()=>u,_J:()=>d,bc:()=>l,dO:()=>p,x5:()=>o});var r=a(84770),n=a.n(r);let s={sandbox:"true"===process.env.PAYFAST_SANDBOX,merchantId:process.env.PAYFAST_MERCHANT_ID||"",merchantKey:process.env.PAYFAST_MERCHANT_KEY||"",passphrase:process.env.PAYFAST_PASSPHRASE||"",returnUrl:process.env.NEXTAUTH_URL+"/billing?status=success",cancelUrl:process.env.NEXTAUTH_URL+"/billing?status=cancelled",notifyUrl:process.env.NEXTAUTH_URL+"/api/payments/webhook"},o=s.sandbox?"https://sandbox.payfast.co.za/eng/process":"https://www.payfast.co.za/eng/process",i=s.sandbox?"https://sandbox.payfast.co.za/eng/query/validate":"https://www.payfast.co.za/eng/query/validate",p={starter:{id:"starter",name:"Starter",description:"Perfect for freelancers and solo consultants",priceMonthly:299,priceYearly:2990,features:["Up to 100 contacts","Up to 50 deals","Basic reporting","Email support","1 user"]},professional:{id:"professional",name:"Professional",description:"Ideal for growing businesses",priceMonthly:599,priceYearly:5990,features:["Unlimited contacts","Unlimited deals","Advanced reporting","Priority support","Up to 5 users","API access","Custom fields"],popular:!0},enterprise:{id:"enterprise",name:"Enterprise",description:"For large teams and organizations",priceMonthly:1299,priceYearly:12990,features:["Everything in Professional","Unlimited users","Dedicated support","Custom integrations","SSO authentication","Advanced security","Custom branding"]}};function c(e,t){let a=e=>encodeURIComponent(e).replace(/%20/g,"+").replace(/'/g,"%27"),r=[],s=["merchant_id","merchant_key","return_url","cancel_url","notify_url","name_first","name_last","email_address","m_payment_id","amount","item_name","item_description","subscription_type","frequency","cycles"];for(let t of s)t in e&&""!==e[t]&&void 0!==e[t]&&r.push(`${t}=${a(e[t])}`);for(let t of Object.keys(e))s.includes(t)||"signature"===t||""===e[t]||void 0===e[t]||r.push(`${t}=${a(e[t])}`);let o=r.join("&");return t&&(o+=`&passphrase=${a(t)}`),n().createHash("md5").update(o).digest("hex")}function d(e){let t={merchant_id:s.merchantId,merchant_key:s.merchantKey,return_url:s.returnUrl,cancel_url:s.cancelUrl,notify_url:s.notifyUrl,m_payment_id:e.paymentId,amount:e.amount.toFixed(2),item_name:e.itemName.substring(0,100),email_address:e.email};return e.itemDescription&&(t.item_description=e.itemDescription.substring(0,255)),e.firstName&&(t.name_first=e.firstName),e.lastName&&(t.name_last=e.lastName),e.subscriptionType&&(t.subscription_type=e.subscriptionType.toString(),e.frequency&&(t.frequency=e.frequency.toString()),void 0!==e.cycles&&(t.cycles=e.cycles.toString())),t.signature=c(t,s.passphrase),t}async function l(e,t){let a={...e};if(delete a.signature,c(a,s.passphrase)!==e.signature)return console.error("PayFast signature mismatch"),!1;try{let e=await fetch(i,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:t}),a=await e.text();return"VALID"===a}catch(e){return console.error("PayFast validation error:",e),!1}}function u(){return!!(s.merchantId&&s.merchantKey)}},2506:(e,t,a)=>{a.d(t,{Z:()=>s,_:()=>n});let r=require("@prisma/client"),n=globalThis.prisma??new r.PrismaClient({log:["error"]}),s=n}};var t=require("../../../../webpack-runtime.js");t.C(e);var a=e=>t(t.s=e),r=t.X(0,[8957,3465],()=>a(14904));module.exports=r})();