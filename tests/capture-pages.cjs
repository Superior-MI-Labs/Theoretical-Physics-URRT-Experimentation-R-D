// Screenshots of the actual deployed Pages site. No synthetic imagery.
const {chromium}=require("playwright");
const fs=require("node:fs");
const base=process.env.LAB_URL||"https://superior-mi-labs.github.io/Theoretical-Physics-URRT-Experimentation-R-D/";
(async()=>{
 fs.mkdirSync("screenshots",{recursive:true});
 const browser=await chromium.launch({headless:true,args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const open=async(path,selector)=>{
   for(let i=0;i<8;i++){
     try{await page.goto(base+path+"?capture="+Date.now(),{waitUntil:"domcontentloaded",timeout:30000});await page.locator(selector).first().waitFor({timeout:12000});return}
     catch(e){if(i===7)throw e;await page.waitForTimeout(5000)}
   }
 };
 await open("experiments/013-black-hole.html","canvas");
 await page.getByRole("button",{name:"Pause",exact:true}).waitFor();
 await page.waitForTimeout(1600);await page.getByRole("button",{name:"Pause",exact:true}).click();
 await page.screenshot({path:"screenshots/013-black-hole.png"});
 await open("experiments/014-ball-bounce.html","#stage");
 await page.waitForTimeout(2000);await page.locator("#run").click();await page.screenshot({path:"screenshots/014-continuous-field.png",fullPage:true});
 await page.locator("#phaseMode").click();await page.locator("#run").click();await page.waitForTimeout(1200);await page.locator("#run").click();
 await page.screenshot({path:"screenshots/014-phase-nodes.png",fullPage:true});
 await open("experiments/015-field-ensemble.html","#view");
 await page.waitForTimeout(2000);await page.locator("#run").click();
 await page.screenshot({path:"screenshots/015-field-ensemble.png",fullPage:true});
 await page.locator('[data-preset="uniform"]').click();await page.locator("#view").click();
 await page.locator("#run").click();await page.waitForTimeout(1800);await page.locator("#run").click();
 await page.screenshot({path:"screenshots/015-phase-imprint.png",fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:"screenshots/015-mobile.png",fullPage:true});
 fs.writeFileSync("screenshots/browser-errors.json",JSON.stringify(errors,null,2));
 await browser.close();if(errors.length)throw Error(errors.join("\n"));
})().catch(e=>{console.error(e);process.exitCode=1});
