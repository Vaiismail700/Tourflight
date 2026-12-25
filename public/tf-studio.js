(()=>{
'use strict';
const admin=document.getElementById('tf-review'),trigger=document.querySelector('#tf-contribute button');
if(!admin&&!trigger)return;
let bn=false;
try{bn=localStorage.getItem('tfAdminLanguage')==='bn'}catch{}
const lex=new Map(),bound=new WeakMap();
function pair(k,en,bd){lex.set(k,[en,bd])}
for(const line of `
My password|আমার পাসওয়ার্ড
Current password|বর্তমান পাসওয়ার্ড
New admin password|নতুন অ্যাডমিন পাসওয়ার্ড
Confirm new password|আবার নতুন পাসওয়ার্ড লিখুন
Change password|পাসওয়ার্ড পরিবর্তন করুন
Use at least 4 characters without leading or trailing spaces.|অন্তত ৪টি অক্ষর বা সংখ্যা দিন। শুরুতে বা শেষে স্পেস দেবেন না।
Numbers or letters alone are allowed. Longer passwords are safer. You will be signed out on all devices.|শুধু সংখ্যা বা শুধু অক্ষরও চলবে। বড় পাসওয়ার্ড বেশি নিরাপদ। পরিবর্তনের পর সব ডিভাইস থেকে লগআউট হবে।
Passwords do not match.|নতুন পাসওয়ার্ড দুটি মেলেনি।
Password changed. Sign in again.|পাসওয়ার্ড পরিবর্তন হয়েছে। আবার লগইন করুন।
Too many attempts. Please wait 30 minutes.|অনেকবার ভুল হয়েছে। ৩০ মিনিট পর আবার চেষ্টা করুন।
Employee Manager|কর্মী ব্যবস্থাপনা
Delete employee|কর্মী মুছুন
Delete permanently|স্থায়ীভাবে মুছুন
Confirm the exact user ID.|সঠিক ইউজার আইডি লিখুন।
Enter the user ID to confirm|নিশ্চিত করতে ইউজার আইডি লিখুন
This deletes the account and signs the employee out. Articles and activity history will remain.|অ্যাকাউন্টটি মুছে যাবে ও কর্মী লগআউট হবেন। লেখা ও কাজের ইতিহাস থাকবে।
Employee deleted.|কর্মীর অ্যাকাউন্ট মুছে ফেলা হয়েছে।
Account saved.|অ্যাকাউন্ট সংরক্ষিত হয়েছে।
Account details|অ্যাকাউন্টের তথ্য
Permissions|অনুমতিসমূহ
Activity log|কাজের ইতিহাস
Dashboard|ড্যাশবোর্ড
Sign out|লগআউট
User ID|ইউজার আইডি
Email|ইমেইল
Password|পাসওয়ার্ড
Employee list|কর্মীদের তালিকা
+ Create employee|+ নতুন কর্মী যোগ করুন
Manage|পরিচালনা
Search by name, ID, email or role|নাম, আইডি, ইমেইল বা রোল দিয়ে খুঁজুন
No matching employees|কোনো কর্মী মেলেনি
No employees saved yet|এখনও কোনো কর্মী সংরক্ষিত নেই
Active|সক্রিয়
Disabled|নিষ্ক্রিয়
Enable|চালু করুন
Disable|বন্ধ করুন
Save changes|পরিবর্তন সংরক্ষণ
Create account|অ্যাকাউন্ট তৈরি করুন
Owner managed|মালিকের নিয়ন্ত্রণে
editor|সম্পাদক
moderator|মডারেটর
Open|খুলুন
Publish|প্রকাশ
Unpublish|প্রকাশ প্রত্যাহার
Save draft|খসড়া সংরক্ষণ
Edit draft|খসড়া সম্পাদনা
Preview|প্রিভিউ
Edit|সম্পাদনা
Cancel|বাতিল
Add|যোগ করুন
Remove|সরান
Bold|গাঢ়
Italic|বাঁকা
Title|শিরোনাম
SEO description|এসইও বিবরণ
Link text|লিংকের লেখা
Destination URL|গন্তব্যের লিংক
Insert link|লিংক যোগ করুন
Remove request|অনুরোধ সরান
+ Backlink request|+ ব্যাকলিংকের অনুরোধ
Replace image|ছবি বদলান
Alt text|ছবির বিকল্প লেখা
Caption / credit|ক্যাপশন ও কৃতজ্ঞতা
Pending|অপেক্ষমাণ
Published|প্রকাশিত
History|ইতিহাস
No requests in this view.|এখানে কোনো অনুরোধ নেই।
Older requests|আগের অনুরোধ
Recommend|সুপারিশ করুন
Needs work|সংশোধন প্রয়োজন
Delete|মুছুন
Restore original|আগেরটি ফিরিয়ে আনুন
Pause|বিরতি
Paused|বন্ধ
Paused globally|সব বন্ধ
● Active|● সক্রিয়
Existing AdSense on guides|গাইডে বিদ্যমান অ্যাডসেন্স
Publisher ID configured|পাবলিশার আইডি যুক্ত আছে
← Edit requests|← সংশোধনের অনুরোধ
Visitor edits|ভিজিটরের প্রস্তাব
Live ↗|প্রকাশিত পেজ ↗
Upload text · TXT / MD|লেখা আপলোড · TXT / MD
Username taken|ইউজার আইডি ইতিমধ্যে ব্যবহৃত
Incorrect username or password.|ইউজার আইডি বা পাসওয়ার্ড ঠিক নেই।
Please sign in again.|আবার লগইন করুন।
Permission denied.|অনুমতি নেই।
Email already assigned.|ইমেইল ইতিমধ্যে ব্যবহৃত।
Email login is not configured. Use your user ID and password.|ইমেইল লগইন চালু নেই। আইডি ও পাসওয়ার্ড ব্যবহার করুন।
`.trim().split('\n')){const [a,b]=line.split('|');pair(a,a,b)}
for(const line of `
সাইন ইন · Tourflight|Sign in · Tourflight
প্রবেশ করুন|Sign in
OTP যাচাই করে প্রবেশ করুন|Verify OTP and sign in
৬ সংখ্যার OTP লিখুন।|Enter the six-digit OTP.
৬ সংখ্যার OTP|Six-digit OTP
পাসওয়ার্ড ছাড়া লগইন|Passwordless sign-in
কন্ট্রোল প্যানেল|Control panel
+ নতুন আর্টিকেল|+ New article
গাইড সম্পাদনা|Edit guides
বিজ্ঞাপন|Ads
Team ও Activity|Employees & activity
প্রকাশিত লেখা দেখুন ↗|View published articles ↗
লেখা খুঁজুন|Search articles
নিজের আর্টিকেল লিখুন|Write own articles
অন্যের খসড়া সম্পাদনা (Write সহ)|Edit other drafts (requires Write)
সব আর্টিকেল প্রকাশ ও প্রত্যাহার|Publish and unpublish all articles
গাইড সম্পাদনা ও জমা|Edit and submit guides
পর্যালোচনা ও সুপারিশ|Review and recommend
পর্যালোচনা, অনুমোদন, বাতিল ও Undo|Review, approve, reject and undo
বিজ্ঞাপন পরিচালনা|Manage ads
ইউজার পরিচালনা|Manage employees
কাজের ইতিহাস|View activity
নতুন ইউজার|New employee
পূর্ণ নাম|Full name
Role · বদলালে ডিফল্ট টিক বসবে|Role · changing resets permissions
নতুন পাসওয়ার্ড · ঐচ্ছিক|New password · optional
যে কাজের অনুমতি দিতে চান শুধু সেটিতে টিক দিন। পরিবর্তন সংরক্ষণ করলে সেই ইউজারকে আবার লগইন করতে হবে।|Select permissions. After saving changes the employee must sign in again.
সাম্প্রতিক ১০০টি কাজ|Last 100 activities
নাম ও সঠিক ইমেইল দিন।|Enter a name and valid email.
কমপক্ষে ৮ অক্ষর, ইংরেজি বর্ণ, সংখ্যা ও চিহ্ন দিন।|Use at least 8 characters with a letter, number and symbol.
কমপক্ষে ৮ অক্ষর। অন্তত একটি ইংরেজি বর্ণ, একটি সংখ্যা ও একটি চিহ্ন (! @ # ইত্যাদি) আবশ্যক। নমুনা Tora#482 — নিজের আলাদা পাসওয়ার্ড দিন।|At least 8 characters with a letter, number and symbol. Example Tora#482. Choose your own password.
বিদ্যমান পেজের লিংক পেস্ট করুন|Paste an existing page URL
লিংক খুলুন|Open link
আর্টিকেল লিখুন|Write an article
শহর খুঁজে নিন|Find a city
+ একদম নতুন পেজ|+ Create a new page
TXT / MD ফাইল থেকে লিখুন|Import TXT or MD
নতুন আর্টিকেল|New article
পুরো গাইড সম্পাদনা|Edit full guide
নতুন URL · ইংরেজি শিরোনাম থেকে তৈরি হবে|URL generated from the English title
মূল পেজ ↗|Original page ↗
আগে লেখাটি সিলেক্ট করুন।|Select text first.
+ ছবি|+ Image
সংশোধন সংরক্ষণ করুন|Save revision
খালি অংশ পূরণ করুন অথবা Remove চাপুন।|Fill or remove empty blocks.
অনুমোদনের জন্য জমা হয়েছে|Submitted for approval
অনুমোদন হলে পরিবর্তনগুলো একসঙ্গে প্রকাশিত হবে।|Changes will be published together after approval.
+ কভার ছবি|+ Cover image
একসঙ্গে পুরো লেখা সম্পাদনা করুন। ছবি, টেবিল ও লিংক তাদের জায়গায় থাকবে।|Edit the full text. Existing photos, tables and links stay in place.
শুধু রিভিউয়ের জন্য। অন্য সাইটে স্বয়ংক্রিয়ভাবে লিংক বসবে না।|For review only. Links are not automatically added to other sites.
URL · /articles/  যেমন dubai-guide|URL under /articles/ e.g. dubai-guide
Article · সাবহেডিংয়ের আগে ## লিখুন|Article · use ## before a subheading
Save draft করার পর ড্যাশবোর্ডে মালিক Publish করতে পারবেন।|After saving a draft, the owner can publish it from the dashboard.
প্রস্তাব সম্পাদনা|Edit submission
প্রস্তাবিত লেখা|Proposed text
প্রথমে জমা দেওয়া প্রস্তাব|Original submission
OTP সঠিক নয় অথবা মেয়াদ শেষ। প্রয়োজনে নতুন কোড নিন।|Invalid or expired OTP. Request another code if needed.
`.trim().split('\n')){const [a,b]=line.split('|');pair(a,b,a)}
pair('Save settings','Save settings','সেটিংস সংরক্ষণ');
pair('Note · ঐচ্ছিক','Note (optional)','নোট (ঐচ্ছিক)');
pair('SEO description · সারাংশ','SEO description','এসইও সারাংশ');
pair('Source URL · কোন সাইটের কোন পেজ থেকে','Source URL','উৎস পেজের লিংক');
pair('Target URL · Tourflight-এর কোন পেজে','Target URL','গন্তব্য পেজের লিংক');
pair('Banner rotation · সেকেন্ড (2–60)','Banner rotation in seconds (2–60)','ব্যানার পরিবর্তনের সময় (২–৬০ সেকেন্ড)');
pair('Published + draft','Published + draft','প্রকাশিত ও খসড়া');
pair('Draft','Draft','খসড়া');
pair('8+ characters with a letter, digit and symbol.','8+ characters with a letter, digit and symbol.','কমপক্ষে ৮ অক্ষর, ইংরেজি বর্ণ, সংখ্যা ও চিহ্ন দিন।');pair('কমপক্ষে ৮ অক্ষর, ইংরেজি বর্ণ, সংখ্যা ও চিহ্ন দিন।','8+ characters with a letter, digit and symbol.','কমপক্ষে ৮ অক্ষর, ইংরেজি বর্ণ, সংখ্যা ও চিহ্ন দিন।');
pair('Approve and set password','Approve and set password','অনুমোদন ও পাসওয়ার্ড সেট করুন');pair('অনুমোদন ও পাসওয়ার্ড সেট করুন','Approve and set password','অনুমোদন ও পাসওয়ার্ড সেট করুন');
pair('Decline','Decline','বাতিল');pair('বাতিল','Decline','বাতিল');
pair('Enter a new password.','Enter a new password.','নতুন পাসওয়ার্ড লিখুন।');pair('নতুন পাসওয়ার্ড লিখুন।','Enter a new password.','নতুন পাসওয়ার্ড লিখুন।');
pair('Enter your user ID first.','Enter your user ID first.','আগে ইউজার আইডি লিখুন।');pair('আগে ইউজার আইডি লিখুন।','Enter your user ID first.','আগে ইউজার আইডি লিখুন।');
pair('For an active employee ID, a request goes to the owner. Contact the owner privately.','For an active employee ID, a request goes to the owner. Contact the owner privately.','সক্রিয় কর্মীর আইডি হলে অনুরোধটি অ্যাডমিনের কাছে যাবে। সরাসরি তাঁর সঙ্গে যোগাযোগ করুন।');pair('সক্রিয় কর্মীর আইডি হলে অনুরোধটি অ্যাডমিনের কাছে যাবে। সরাসরি তাঁর সঙ্গে যোগাযোগ করুন।','For an active employee ID, a request goes to the owner. Contact the owner privately.','সক্রিয় কর্মীর আইডি হলে অনুরোধটি অ্যাডমিনের কাছে যাবে। সরাসরি তাঁর সঙ্গে যোগাযোগ করুন।');
pair('Forgot password?','Forgot password?','পাসওয়ার্ড ভুলে গেছেন?');pair('পাসওয়ার্ড ভুলে গেছেন?','Forgot password?','পাসওয়ার্ড ভুলে গেছেন?');
pair('New password','New password','নতুন পাসওয়ার্ড');pair('নতুন পাসওয়ার্ড','New password','নতুন পাসওয়ার্ড');
pair('Password requests','Password requests','পাসওয়ার্ডের অনুরোধ');pair('পাসওয়ার্ডের অনুরোধ','Password requests','পাসওয়ার্ডের অনুরোধ');
pair('Password updated','Password updated','পাসওয়ার্ড পরিবর্তন হয়েছে');pair('পাসওয়ার্ড পরিবর্তন হয়েছে','Password updated','পাসওয়ার্ড পরিবর্তন হয়েছে');
pair('Request declined','Request declined','অনুরোধ বাতিল হয়েছে');pair('অনুরোধ বাতিল হয়েছে','Request declined','অনুরোধ বাতিল হয়েছে');
pair('Verify identity directly before approval. Share the new password privately.','Verify identity directly before approval. Share the new password privately.','আগে কর্মীর পরিচয় যাচাই করুন। নতুন পাসওয়ার্ড গোপনে দিন।');pair('আগে কর্মীর পরিচয় যাচাই করুন। নতুন পাসওয়ার্ড গোপনে দিন।','Verify identity directly before approval. Share the new password privately.','আগে কর্মীর পরিচয় যাচাই করুন। নতুন পাসওয়ার্ড গোপনে দিন।');
function translate(s){
 if(typeof s!=='string')return s;
 if(/^(Password requests|পাসওয়ার্ডের অনুরোধ) \(\d+\)$/.test(s))return (bn?'পাসওয়ার্ডের অনুরোধ':'Password requests')+s.slice(s.lastIndexOf(' '));
 if(bn&&/^Review · /.test(s))return s.replace('Review','পর্যালোচনা');
 if(bn&&/^Edit requests · /.test(s))return s.replace('Edit requests','সংশোধন').replace('pending','অপেক্ষমাণ');
 if(bn&&/^\d+ articles · /.test(s))return s.replace('articles','আর্টিকেল').replace('published','প্রকাশিত');
 if(lex.has(s))return lex.get(s)[+bn];
 if(s.startsWith('শহরের নাম লিখুন · '))return s.replace('শহরের নাম লিখুন',bn?'শহরের নাম লিখুন':'Find a city');
 if(s.startsWith('সংযুক্ত পেজ · '))return s.replace('সংযুক্ত পেজ',bn?'সংযুক্ত পেজ':'Linked page');
 if(s.startsWith('নতুন আর্টিকেল · '))return s.replace('নতুন আর্টিকেল',bn?'নতুন আর্টিকেল':'New article');
 if(s.includes(' · ')&&/[ঀ-৿]/.test(s)&&/^[A-Za-z+]/.test(s))return s.split(' · ')[+bn];
 return s
}
function localText(s){
 const node=document.createTextNode(translate(s));bound.set(node,s);return node
}
function languageMenu(){
 const pick=el('select');pick.style.width='auto';pick.setAttribute('aria-label','Language / ভাষা');
 pick.append(new Option('English','en'),new Option('বাংলা','bn'));pick.value=bn?'bn':'en';
 document.documentElement.lang=pick.value;
 pick.onchange=()=>{
  bn=pick.value==='bn';document.documentElement.lang=pick.value;
  try{localStorage.setItem('tfAdminLanguage',pick.value)}catch{}
  const walker=document.createTreeWalker(view,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){const n=walker.currentNode;if(bound.has(n))n.data=translate(bound.get(n))}
 };
 return pick
}
const t=(en,bd)=>bn?bd:en;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.append(localText(text));if(cls)n.className=cls;return n};
const frame=admin||el('dialog');if(!admin){
 frame.style.cssText='width:min(650px,94vw);max-height:89dvh;padding:0;border:0;border-radius:20px;margin:auto;overflow:auto;box-shadow:0 20px 100px #001d3680';
 document.body.append(frame);
}
const root=el('div');
if(root!==frame)frame.append(root);
const tree=root.attachShadow({mode:'open'});
const css=el('style',`
*{box-sizing:border-box}section{background:#fff;color:#123047;font:16px/1.55 system-ui,sans-serif;max-width:1060px;margin:auto;padding:clamp(16px,4vw,32px);overflow-wrap:anywhere}
h1,h2,p{margin:0 0 .65rem}h1{font-size:24px;line-height:1.25}h2{font-size:16px}small{color:#536879}b{color:#086258}
input,textarea,select,button{font:inherit;color:inherit;border:1px solid #a6b8c4;border-radius:9px;padding:10px 12px;background:white}
input,textarea,select{width:100%;display:block;margin-top:5px}textarea{resize:vertical}
button{font-weight:600;cursor:pointer;min-height:44px}button:hover{border-color:#05786e}button:disabled{opacity:.55;cursor:wait}
.primary{background:#06665f;border-color:#06665f;color:white}.danger{color:#a33125}.row,.pair{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0}.pair{align-items:stretch}.pair>div{flex:1 1 280px;min-width:0}
label{display:block;font-weight:600;margin:14px 0}label>*{font-weight:400}article{border-top:1px solid #c2d1d6;margin:22px 0;padding-top:18px}
.box,.new{padding:14px;border-radius:10px;background:#f0f4f7;white-space:pre-wrap;max-height:300px;overflow:auto}.new{background:#e7f6ef}
a{color:#075965}header{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:16px}header b{letter-spacing:.13em;font-size:13px}
[role=status]{color:#9b351e;font-weight:600;margin:8px 0}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #299f99;outline-offset:2px}`);
css.textContent+=' .switch input{display:inline;width:20px;height:20px;vertical-align:middle;accent-color:#06665f}.adgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:16px}.group{grid-column:1/-1;font-size:19px;margin:14px 0 0}.adcard{border:1px solid #d0dfdf;border-radius:14px;padding:15px;min-width:0}.adcard img:not([hidden]){width:100%;height:175px;border-radius:8px;background:#f1f5f7;object-fit:contain;display:block;margin-bottom:12px}.adcard .row{margin-bottom:0}.adcard b{font-size:13px}.adcard h2{margin:4px 0}.box input[type=number]{max-width:130px}';
css.textContent+=`
 .composer{border:1px solid #a2bdbf;border-radius:14px;margin:14px 0;background:white}
 .storyCanvas{min-height:42vh;outline:none;padding:clamp(14px,3vw,30px);font:17px/1.8 system-ui;overflow-wrap:anywhere;white-space:pre-wrap;caret-color:#168876}
 .storyCanvas h1{font-size:clamp(24px,4vw,34px)}.storyCanvas h2{font-size:23px}.storyCanvas h3{font-size:20px}
 .storyCanvas p,.storyCanvas div{margin:0 0 14px}.storyCanvas figure{cursor:pointer}.storyCanvas figure:hover{outline:2px solid teal}
 .storyCanvas h1:has(>br:only-child):before,.storyCanvas h1:empty:before{content:'Article title';opacity:.48;pointer-events:none}
 .storyCanvas h1+p:has(>br:only-child):before{content:'Start writing…';opacity:.48;pointer-events:none}
 .ribbon,.inlineTools{display:flex;align-items:center;flex-wrap:wrap;gap:5px;padding:9px;background:#edf6f5;position:sticky;top:var(--pin,0px);z-index:3;border-radius:13px 13px 0 0}
 .inlineTools{top:calc(var(--pin,0px) + var(--bar,62px));border-radius:0;max-height:36dvh;overflow:auto;border-bottom:1px solid #88aeaa}
 .inlineTools label{flex:1 1 150px;margin:0}
 .ribbon button,.ribbon select,.inlineTools button,.inlineTools select{width:auto;min-height:36px;padding:5px 9px;font-size:14px;margin:0}
 .ribbon button{min-width:34px}details>summary{cursor:pointer;padding:10px 0;font-weight:600}
 .row>button.primary:last-child{margin-left:auto}
 :host(.night) section,:host(.night) header,:host(.night) .composer{background:#111e2d;color:#e6effa}
 :host(.night) :is(input,select,textarea,button,.box,.new,.ribbon,.inlineTools,.adcard){background:#203449;color:#edf7ff;border-color:#516b82}
 :host(.night) button.primary{background:#116d64}:host(.night) :is(a,small,b,summary,[role=status],.danger){color:#98e7da}
 [hidden]{display:none!important}
 `;
 const setMode=()=>root.classList.toggle('night',document.documentElement.dataset.theme==='dark');
 setMode();window.addEventListener('tfcolor',setMode);
 const view=el('section'),status=el('div');status.setAttribute('role','status');tree.append(css,view);
const button=(text,fn,cls)=>{let b=el('button',text,cls);b.type='button';b.onclick=async()=>{b.disabled=true;status.textContent='';try{await fn()}catch(e){status.textContent=translate(e.message);status.scrollIntoView({block:'nearest'})}finally{b.disabled=false}};return b};
const label=(text,n)=>{const l=el('label',text);l.append(n);return l};
function header(title,action){
 const h=el('header');h.append(el('b','TOURFLIGHT  /  '+(admin?'REVIEW':'COMMUNITY')));h.style.flexWrap='wrap';h.append(languageMenu());if(me)h.append(button('Dashboard',home),button('Sign out',logout));if(action&&!['Sign out','লগআউট'].includes(action.textContent))h.append(action);
 status.textContent='';view.replaceChildren(h,el('h1',title),status);
}
let key='',tab='pending',sequence=0;
async function request(url,obj){
 const headers=obj?{'Content-Type':'application/json'}:{'X-Tourflight-Editor':'1'};
 if(obj&&admin)headers.Authorization='Bearer '+key;
 const res=await fetch(url,{method:obj?'POST':'GET',headers,body:obj?JSON.stringify(obj):undefined,cache:'no-store',redirect:'error',credentials:'same-origin'});
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Please reload this page.');
 const data=await res.json();
 if(!res.ok)throw Error(data.error||'Request failed.');
 return data;
}
const close=()=>button(t('Close','বন্ধ করুন'),()=>frame.close());
function webURL(s){
 try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&!/[\s"'<>\\()]/.test(s)&&u.href}catch{return null}
}
function photoData(v){
 try{if(v.startsWith('!photo:')){const a=JSON.parse(decodeURIComponent(v.slice(7)));if(/^[a-f0-9]{64}$/.test(a[0]))return a}}catch{}
}
function picture(a){
 const [id,align,width,alt,caption]=a,fig=el('figure'),img=el('img');
 fig.style.width=width+'%';fig.style.margin=align==='left'?'0 auto 0 0':align==='right'?'0 0 0 auto':'auto';
 img.style.width='100%';img.style.borderRadius='10px';img.src='/story-photo/'+id;img.alt=alt;
 fig.append(img,el('figcaption',caption));return fig
}
function choosePhoto(done){
 const f=el('input');f.type='file';f.accept='image/png,image/jpeg,image/webp';
 f.onchange=async()=>{
  try{
   const file=f.files[0];if(!file)return;
   if(file.size>12000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Select JPG, PNG or WebP up to 12 MB.');
   status.textContent=t('Preparing image…','Preparing image…');
   const bitmap=await createImageBitmap(file),c=el('canvas'),scale=Math.min(1,1500/Math.max(bitmap.width,bitmap.height));
   c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
   const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
   let data=c.toDataURL('image/jpeg',.82);if(data.length>1050000)data=c.toDataURL('image/jpeg',.54);
   const result=await request('/api/suggest-edit',{photo:data.split(',')[1]});
   status.textContent='';done('!photo:'+encodeURIComponent(JSON.stringify([result.id,'center',100,'',''])));
  }catch(e){status.textContent=translate(e.message);status.scrollIntoView()}
 };f.click()
}
function attachBox(){
 const wrap=el('div','','box'),url=el('input'),out=el('p');url.type='url';url.placeholder='https://tourflight.fly/hotels/…';
 let serial=0;
 async function open(){
  const n=++serial;if(!url.value.trim())return;
  try{
   const u=new URL(url.value.trim(),location.origin);
   if(![location.origin,'https://tourflight.fly','https://www.tourflight.fly'].includes(u.origin)||!/^\/(hotels|articles|flights)\//.test(u.pathname)||u.searchParams.has('page'))throw Error('Enter a Tourflight article or city page URL.');
   out.textContent='Opening page…';
   const result=await request(u.pathname);
   if(n!==serial)return;
   if(!result.document)throw Error('This page has no editable article.');
   fullGuide(result);
  }catch(e){out.textContent=e.message}
 }
 url.oninput=()=>{serial++;out.textContent=''};
 url.onkeydown=e=>{if(e.key==='Enter')open()};
 wrap.append(label('Paste an existing page URL',url),button('Open link',open),out);return wrap;
}
function startStory(){
 if(admin&&can('write'))return blankArticle();
 if(!admin&&!frame.open)frame.showModal();
 header('Write an article',admin?null:close());
 if(!admin||can('guides'))view.append(attachBox());
 if(admin&&can('guides'))view.append(button('Find a city',guides));
 if(!admin||can('write'))view.append(button('Create a new page',blankArticle,'primary'));
 if(admin&&can('write'))view.append(button('Import a TXT or MD file',()=>writePost({})));
}
function formatted(v){
 const d=document.createDocumentFragment();let pos=0;
 for(const m of v.matchAll(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g)){
  d.append(v.slice(pos,m.index),el(m[1]?'strong':'em',m[1]||m[2]));pos=m.index+m[0].length
 }
 d.append(v.slice(pos));return d
}
function reading(rows){
 const paper=el('div');paper.style.cssText='max-width:720px;margin:auto;line-height:1.8;padding:16px 0';
 for(const [,tag,value] of rows){
  if(photoData(value)){paper.append(picture(photoData(value)));continue}
  const node=el(['p','h1','h2','h3','h4','h5','h6'].includes(tag)?tag:'p');let pos=0;
  for(const m of value.matchAll(/\[([^\[\]\n]{1,200})\]\(([^()\n]{1,2000})\)/g)){
   const url=webURL(m[2]);if(!url)continue;
   const a=el('a',m[1]);a.href=url;a.target='_blank';a.rel='noopener noreferrer nofollow ugc';a.title=url;
   node.append(formatted(value.slice(pos,m.index)),a);pos=m.index+m[0].length
  }
  node.append(formatted(value.slice(pos)));paper.append(node)
 }
 return paper
}
function proposalInfo(b){
 const pane=el('div');
 if(b.summary)pane.append(el('p',b.summary));
 for(const [,tag,v] of b.rows)for(const m of v.matchAll(/\[([^\[\]\n]{1,200})\]\(([^()\n]{1,2000})\)/g))pane.append(el('p','↗ '+m[1]+' → '+m[2]));
 for(const l of b.backlinks||[])pane.append(el('p','Backlink request · '+l.anchor+' · '+l.from+' → '+l.to));
 return pane;
}
function blankArticle(){
 if(!admin&&!frame.open)frame.showModal();
 fullGuide({page:location.pathname,document:{block:'new',base:0,text:JSON.stringify({fingerprint:'new',rows:[[0,'h1',''],[1,'p','']]})}})
}
function seoFields(initial={}){
 const box=el('div'),title=el('input'),description=el('textarea');
 box.style.cssText='padding:16px;margin:12px 0;border:1px solid #749c99;border-radius:14px;background:#1284780a';
 title.value=initial.title||'';description.value=initial.description||'';
 title.maxLength=180;description.maxLength=350;description.rows=3;
 title.placeholder='Use the default page title';description.placeholder='Use the default page description';
 box.append(el('b','Search appearance · Optional'));
 for(const [name,field] of [['SEO Title (Title Tag)',title],['Meta Description',description]]){
  const count=el('small');
  field.oninput=()=>count.textContent=field.value.length+' / '+field.maxLength;
  field.oninput();box.append(label(name,field),count);
 }
 return {box,read:()=>({title:title.value.trim(),description:description.value.replace(/[\r\n]+/g,' ').trim()})};
}
function fullGuide(data,pending){
 const doc=data.document;
 if(!doc)throw Error('Full guide not available.');
 header(data.draft?'Edit draft':doc.block==='new'?'New article':'Edit full page',admin?null:close());
 const sheet=el('div'),note=el('textarea'),bar=el('div','','row'),preview=el('div');
 const source=JSON.parse(pending?pending.proposed:doc.text);
 const seo=seoFields(source.seo);seo.box.oninput=()=>sheet.dataset.dirty='1';
 if(data.slot&&!pending){for(const r of source.rows.slice(0,3))r[2]=''}
 if(!data.hotel&&pending&&data.page.startsWith('/hotels/'))data.hotel=true;
 if(doc.block!=='new')view.append(el('p','Linked page · '+decodeURI(data.page)));
 if(data.hotel)view.append(el('small','Start with the title, then a short introduction on a new line. Add the main text below it.'));
 const isNew=doc.block==='new';
 const slug=el('input'),summary=el('textarea'),backs=el('div');
 slug.value=source.slug||'';slug.disabled=!!pending||!!data.draft;summary.value=source.summary||'';summary.maxLength=350;
 slug.placeholder='example-travel-guide';
 if(isNew)view.append(label('Article summary',summary),label('Page URL slug · Generated from the English title',slug));
 const addBack=(v={})=>{
  const box=el('div','','box');
  for(const [key,name] of [['from','Source URL'],['to','Target URL on Tourflight'],['anchor','Link text']]){
   const f=el('input');f.dataset.key=key;f.value=v[key]||(key==='to'?'https://tourflight.fly'+(isNew?'/articles/'+slug.value:data.page):'');
   box.append(label(name,f))
  }
  box.append(button('Remove request',()=>box.remove()));backs.append(box)
 };
 for(const l of source.backlinks||[])addBack(l);
 const backlinkRows=()=>Array.from(backs.children,b=>Object.fromEntries(Array.from(b.querySelectorAll('input'),f=>[f.dataset.key,f.value.trim()])));
 const link=el('a','Original page ↗');link.href=data.page;link.target='_blank';link.rel='noopener';
 if(!admin)frame.style.width='min(970px,97vw)';
 const options=el('details'),box=el('div','','composer'),tools=el('div','','ribbon'),panel=el('div','','inlineTools'),counter=el('small');
 options.append(el('summary','Page settings, links & notes'));
 if(isNew)options.append(summary.parentElement,slug.parentElement);
 if(!(admin&&isNew&&!pending))options.append(button('+ Backlink request',()=>addBack()),backs);
 if(!pending&&!(admin&&isNew))options.append(label('Private note',note));
 if(admin&&isNew&&!pending){
  const file=el('input');file.type='file';file.accept='.txt,.md';
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   if(f.size>400000||!/[.](txt|md)$/i.test(f.name)){status.textContent='Choose .txt or .md under 400 KB';return}
   if(sheet.textContent.trim()&&!confirm('Replace current draft text?'))return;
   const lines=(await f.text()).split(/\r?\n/).filter(l=>l.trim());
   const title=lines[0]?.startsWith('# ')?lines.shift().slice(2):f.name.replace(/\.[^.]+$/,'');
   sheet.replaceChildren(leaf('h1',title,0));
   for(const line of lines){
    const m=line.match(/^(#{2,6}) /);sheet.append(leaf(m?'h'+m[1].length:'p',m?line.slice(m[0].length):line,1))
   }
   if(!lines.length)sheet.append(leaf('p','',1));sync()
  };
  options.append(label('Upload text · TXT / MD',file));
 }
 note.maxLength=700;summary.rows=2;slug.oninput=()=>slug.dataset.manual='1';
 sheet.className='storyCanvas';sheet.contentEditable='true';sheet.role='textbox';sheet.setAttribute('aria-multiline','true');sheet.setAttribute('aria-label','Article editor');
 sheet.spellcheck=true;
 const clean=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n};
 function leaf(tag,value,i){
  const ph=photoData(value);
  const node=ph?picture(ph):clean(tag,'');
  node.dataset.idx=i;
  if(ph){node.contentEditable='false';node.dataset.photo=value;node.title='Edit image';return node}
  if(value){
   const tmp=reading([[i,tag,value]]).firstChild;
   node.append(...tmp.childNodes)
  }else node.append(el('br'));
  return node;
 }
 for(const [i,tag,value] of source.rows)sheet.append(leaf(tag,value,i));
 let range;
 const selection=()=>tree.getSelection?.()||window.getSelection();
 function remember(){
  const s=selection();
  if(s.rangeCount&&sheet.contains(s.anchorNode)&&sheet.contains(s.focusNode))range=s.getRangeAt(0).cloneRange()
 }
 function restore(){
  const saved=range?.cloneRange();sheet.focus();range=saved;const s=selection();
  if(range&&sheet.contains(range.commonAncestorContainer)){s.removeAllRanges();s.addRange(range)}
 }
 function block(){
  let n=range?.startContainer;
  while(n&&n.parentNode!==sheet)n=n.parentNode;
  return n||sheet.lastElementChild
 }
 function caret(n,end=true){
  range=document.createRange();range.selectNodeContents(n);range.collapse(!end);restore()
 }
 function markup(n){
  if(n.nodeType===3)return n.data;
  if(n.nodeName==='BR')return '\n';
  const str=Array.from(n.childNodes,markup).join('');
  if(!str.trim())return str;
  if(n.nodeName==='A'){
   const href=webURL(n.href);
   if(!href||n.textContent.length>200||/[\[\]\n]/.test(n.textContent))throw Error('Check link text and URL.');
   return '['+n.textContent+']('+href+')';
  }
  if(/^(B|STRONG)$/.test(n.nodeName))return '**'+str+'**';
  if(/^(I|EM)$/.test(n.nodeName))return '__'+str+'__';
  if(/^(DIV|P|H[1-6]|LI)$/.test(n.nodeName))return '\n'+str+'\n';
  return str;
 }
 function readRows(){
  const rows=[];let last=0;
  for(const n of sheet.childNodes){
   const idx=Number(n.dataset?.idx);
   if(Number.isInteger(idx)&&idx>=last)last=idx;
   const value=n.dataset?.photo||markup(n);
   for(const line of value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)){
    const tag=rows.length===0?'h1':/^H[2-6]$/.test(n.nodeName)?n.nodeName.toLowerCase():'p';
    rows.push([isNew?(rows.length?1:0):last,tag,line]);
   }
  }
  if(!rows.length||rows[0][2].startsWith('!photo:')||!(sheet.firstChild?.textContent||'').trim()&& !sheet.firstElementChild?.textContent.trim())throw Error('Add an article title.');
  if(data.hotel&&!isNew){
   const max=JSON.parse(doc.text).rows.at(-1)?.[0]??0;
   const intro=rows.findIndex((r,i)=>i>0&&!photoData(r[2]));
   if(intro<0||rows[intro][1]!=='p')throw Error('Add an introductory paragraph between the title and the first section heading.');
   rows[0][0]=0;
   rows.splice(1,0,rows.splice(intro,1)[0]);
   rows[1][0]=1;
   if((data.directorySlot||data.slot)&&!rows.slice(2).some(r=>r[1]==='p'&&!photoData(r[2])))throw Error('Add a body paragraph after the introduction.');
   let anchor=Math.min(2,max);
   for(const row of rows.slice(2)){
    anchor=Math.min(max,Math.max(anchor,row[0]));
    row[0]=anchor;
   }
  }
  if(rows[0][0]!==0)throw Error('Add an article title.');
  return rows
 }
 function sync(){
  if(isNew&&!pending&&!data.draft&&!slug.dataset.manual)slug.value=(sheet.firstElementChild?.textContent||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,80).replace(/^-|-$/g,'');
  counter.textContent=(sheet.innerText.trim().match(/\S+/g)||[]).length+' words';
 }
 sheet.oninput=()=>{
  if(!sheet.firstElementChild){
   const title=leaf('h1',sheet.textContent,0);
   sheet.replaceChildren(title,leaf('p','',1));caret(title)
  }
  remember();sync()
 };sheet.onkeyup=sheet.onmouseup=sheet.onfocus=remember;
 sheet.addEventListener('touchend',()=>setTimeout(remember,30));
 sheet.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
 sheet.ondrop=e=>e.preventDefault();
 sheet.onkeydown=e=>{
  remember();
  if(e.key==='Enter'&&block()===sheet.firstElementChild){
   e.preventDefault();let n=sheet.children[1];
   if(!n||n.dataset.photo){n=leaf('p','',isNew?1:0);sheet.firstElementChild.after(n)}
   caret(n,false);
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();linkTool()}
 };
 function act(text,fn){
  const b=button(text,fn);b.onmousedown=e=>{remember();e.preventDefault()};tools.append(b);return b
 }
 function command(c,v){
  restore();document.execCommand(c,false,v);remember();sync()
 }
 function hide(){panel.replaceChildren();panel.hidden=true}
 function show(...nodes){panel.replaceChildren(...nodes,button('×',hide));panel.hidden=false}
 function movePart(direction){
  const n=block();if(!n)return;const other=direction<0?n.previousElementSibling:n.nextElementSibling;
  const fixed=x=>!x||x===sheet.firstElementChild||(data.hotel&&x===sheet.children[1]);
  if(fixed(n)||fixed(other))return;
  const index=n.dataset.idx;n.dataset.idx=other.dataset.idx||0;other.dataset.idx=index||0;
  if(direction<0)other.before(n);else other.after(n);
  caret(n);sync()
 }
 act('• List',()=>{
  const n=block();
  if(!n||n===sheet.firstElementChild||n.dataset.photo)return;
  if(n.firstChild?.nodeType===3&&n.firstChild.data.startsWith('• '))n.firstChild.deleteData(0,2);
  else n.prepend(document.createTextNode('• '));
  caret(n);sync()
 });
 act('↑',()=>movePart(-1)).title='Move up';
 act('↓',()=>movePart(1)).title='Move down';
 function linkTool(){
  remember();
  if(!sheet.firstElementChild)throw Error('Write a title and paragraph first.');
  if(!range)caret(sheet.querySelector('p')||sheet.lastElementChild);
  const selected=range?.toString()||'';
  const n=range?.startContainer;
  const old=(n?.nodeType===3?n.parentElement:n)?.closest?.('a');
  const title=el('input'),url=el('input');title.maxLength=200;
  title.value=old?.textContent||selected;url.value=old?.href||'';url.placeholder='https://…';
  const apply=button('Apply link',()=>{
   const v=title.value.trim(),href=webURL(url.value.trim().replaceAll('(','%28').replaceAll(')','%29'));
   if(!href||!v||/[\[\]\n]/.test(v)||v.length>200)throw Error('Check link text and URL.');
   if(old){old.href=href;old.textContent=v;caret(old)}
   else{
    restore();remember();
    if(!range||!sheet.contains(range.commonAncestorContainer)||range.toString().includes('\n'))throw Error('Select text in one paragraph.');
    const a=clean('a',v);a.href=href;a.target='_blank';a.rel='noopener noreferrer nofollow ugc';
    range.deleteContents();range.insertNode(a);range.setStartAfter(a);range.collapse(true);restore()
   }
   hide();sync()
  },'primary');
  show(label('Link text',title),label('URL',url),apply);
  if(old)panel.append(button('Unlink',()=>{old.replaceWith(document.createTextNode(old.textContent));hide();sync()}));
  (title.value?url:title).focus()
 }
 function editPhoto(node){
  const a=photoData(node.dataset.photo),align=el('select'),width=el('select'),alt=el('input'),cap=el('input');
  for(const k of ['left','center','right'])align.append(new Option(k,k));
  for(const k of [35,50,75,100])width.append(new Option(k+'%',k));
  align.value=a[1];width.value=a[2];alt.value=a[3];cap.value=a[4];alt.maxLength=250;cap.maxLength=500;
  function update(){
   const data=[a[0],align.value,+width.value,alt.value,cap.value];
   const next=leaf('p','!photo:'+encodeURIComponent(JSON.stringify(data)),node.dataset.idx);
   node.replaceWith(next);node=next;sync()
  }
  for(const f of [align,width,alt,cap])f.oninput=update;
  show(label('Alt text',alt),label('Caption / credit',cap),align,width,button('Replace image',()=>choosePhoto(v=>{a[0]=photoData(v)[0];update()})),button('Remove',()=>{node.remove();hide();sync()}),button('Done',hide,'primary'))
 }
 function photo(cover){
  remember();let at=cover?sheet.firstElementChild:block();
  if(!at)throw Error('Write a title first.');
  if(data.hotel&&at===sheet.firstElementChild&&sheet.children[1])at=sheet.children[1];
  choosePhoto(v=>{
   const n=leaf('p',v,isNew?1:at.dataset.idx||0);at.after(n);
   if(!n.nextSibling)n.after(leaf('p','',n.dataset.idx));
   editPhoto(n);n.scrollIntoView({block:'center'})
  })
 }
 sheet.onclick=e=>{
  const fig=e.target.closest('figure');if(fig)return editPhoto(fig);
  if(e.target.closest('a')){e.preventDefault();const a=e.target.closest('a');caret(a);linkTool()}
 };
 const kind=el('select');kind.setAttribute('aria-label','Text style');
 for(const k of ['p','h2','h3','h4','h5','h6'])kind.append(new Option(k==='p'?'Paragraph':k.toUpperCase(),k));
 kind.onmousedown=remember;
 kind.onchange=()=>{
  const n=block();
  if(!n||n===sheet.firstElementChild||n.dataset.photo||(data.hotel&&n===sheet.children[1]))return;
  const changed=el(kind.value);changed.dataset.idx=n.dataset.idx||0;changed.append(...n.childNodes);n.replaceWith(changed);caret(changed);sync()
 };
 tools.append(kind);
 act('B',()=>command('bold')).style.fontWeight='900';act('I',()=>command('italic')).style.fontStyle='italic';
 act('↗ Link',linkTool);act('+ Photo',()=>photo(false));act('★ Cover',()=>photo(true));
 act('↶',()=>command('undo')).title='Undo';act('↷',()=>command('redo')).title='Redo';
 hide();
 const toggle=button('Preview',()=>{
  if(!sheet.hidden){preview.replaceChildren(reading(readRows()));if(isNew&&summary.value)preview.prepend(clean('p',summary.value))}
  sheet.hidden=!sheet.hidden;preview.hidden=!sheet.hidden;tools.hidden=sheet.hidden;hide();
  toggle.textContent=sheet.hidden?'Edit':'Preview'
 });
 preview.hidden=true;box.append(tools,panel,sheet,preview);
 const send=button(pending?'Save changes':isNew&&admin?'Save draft':'Submit for review',async()=>{
  const rows=isNew?readRows().flatMap(([i,t,v])=>t==='p'&&v?v.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>[i,t,x]):[[i,t,v]]):readRows();
  if(!rows.slice(1).some(r=>r[1]==='p'&&!photoData(r[2])))throw Error('Add a paragraph.');
  if(isNew&&!summary.value.trim())summary.value=rows.slice(1).find(r=>r[1]==='p'&&!photoData(r[2]))[2].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*|__/g,'').slice(0,350);
  if(isNew&&!slug.value)slug.value='story-'+Date.now();
  if(rows.some(r=>!r[2]))throw Error('Complete the empty sections or remove them.');
  const proposal={page:data.page,...doc,proposed:JSON.stringify({fingerprint:source.fingerprint,seo:seo.read(),rows,backlinks:backlinkRows(),...(isNew?{slug:slug.value.trim(),summary:summary.value.trim()}:{})}),note:note.value};
  if(pending)return saveRevision(pending,doc,proposal.proposed);
  if(isNew&&admin){
   const content=rows.slice(1).map(([,t,v])=>t==='p'?v:'#'.repeat(Number(t[1]))+' '+v).join('\n');
   await review({action:'save',id:data.draft?.id,rev:data.draft?.rev,title:rows[0][2],summary:summary.value,slug:slug.value,body:content,seo:seo.read()});return home()
  }
  if(isNew)await request('/api/suggest-edit',{...proposal,newStory:true});else if(admin)await review({...proposal,action:'guide'});else await request('/api/suggest-edit',proposal);
  header('Submitted for review',admin?null:close());view.append(el('p','Your changes will appear after approval.'));
  frame.scrollTop=0;window.scrollTo(0,0)
 },'primary');

 bar.append(toggle,counter);
 if(!isNew)bar.append(link);
 if(pending)bar.append(button('Cancel',()=>load()));
 bar.append(send);
 view.append(box,seo.box,bar,options);
 if(isNew&&!pending&&!data.draft){const attach=el('details');attach.append(el('summary','Open an existing Tourflight page'),attachBox());if(!admin||can('guides'))view.append(attach)}
 if(admin)window.scrollTo(0,0);else frame.scrollTop=0;
 if(isNew&&!pending&&!data.draft)caret(sheet.firstElementChild,false);
 const adjust=()=>{
  const h=view.querySelector('header');
  box.style.setProperty('--pin',(!admin&&h?h.offsetHeight:0)+'px');
  box.style.setProperty('--bar',tools.offsetHeight+'px');
 };
 const observer=new ResizeObserver(()=>{if(!box.isConnected)observer.disconnect();else adjust()});
 observer.observe(tools);adjust();sync();
}
async function suggest(){
 header(t('Suggest an edit','সংশোধনের প্রস্তাব দিন'),close());
 if(!frame.open)frame.showModal();
 status.textContent=t('Loading…','অপেক্ষা করুন…');
 const data=await request(location.pathname+location.search);
 status.textContent='';
 if(data.document)return fullGuide(data);
 if(!data.blocks.length){status.textContent=t('No editable text here. Please contact info@tourflight.fly.','এখানে সম্পাদনাযোগ্য লেখা নেই। info@tourflight.fly-এ জানান।');return;}
 const choice=el('select'),before=el('div','','box'),after=el('textarea'),note=el('textarea'),draft=new Map();
 after.rows=6;note.rows=2;note.maxLength=700;
 const search=el('input');search.type='search';search.placeholder=t('Find words on this page','এই পেজে শব্দ খুঁজুন');
 let current=-1;
 function change(){
  if(current>=0)draft.set(current,after.value);
  current=choice.selectedIndex<0?-1:Number(choice.value);
  const b=data.blocks[current];
  after.disabled=!b;choice.disabled=!b;
  if(!b){before.textContent=t('No matching passage.','কোনো লেখা পাওয়া যায়নি।');after.value='';return;}
  before.textContent=b.text;after.maxLength=b.label==='p'?6000:300;after.value=draft.get(current)??b.text;
 }
 function filter(){
  const term=search.value.trim().toLowerCase(),list=document.createDocumentFragment();
  for(const [i,b] of data.blocks.entries()){
   const pos=b.text.toLowerCase().indexOf(term);if(pos<0)continue;
   const start=Math.max(0,pos-24);
   list.append(new Option((i+1)+' · '+(start?'…':'')+b.text.slice(start,start+95),String(i)));
  }
  choice.replaceChildren(list);change();
 }
 choice.onchange=change;search.oninput=filter;filter();
 const submit=button(t('Send for review','অনুমোদনের জন্য পাঠান'),async()=>{
  if(current<0)throw Error(t('Select a passage.','লেখা নির্বাচন করুন।'));
  const b=data.blocks[current],proposed=after.value.trim();
  if(!proposed||proposed===b.text.trim())throw Error(t('Change the text before sending.','আগে লেখাটি সংশোধন করুন।'));
  await request('/api/suggest-edit',{page:data.page,...b,proposed,note:note.value});
  header(t('Thank you','ধন্যবাদ'),close());view.append(el('p',t('Your edit is awaiting the site owner’s review. The page has not changed yet.','প্রস্তাবটি মালিকের অনুমোদনের অপেক্ষায় আছে। পেজের লেখা এখনো বদলায়নি।')));
 },'primary');
 view.append(el('p',t('Edit one passage at a time. Only the owner can publish changes.','একবারে একটি অংশ সংশোধন করুন। শুধু সাইটের মালিক প্রকাশ করতে পারবেন।')),label(t('Search text','লেখা খুঁজুন'),search),label(t('Choose a passage','লেখা নির্বাচন করুন'),choice),before,label(t('Your revision','আপনার সংশোধন'),after),label(t('Reason or source (optional, private)','কারণ বা তথ্যসূত্র (ঐচ্ছিক, শুধু মালিক দেখবেন)'),note),el('p',t('We store the proposal and note for review. Do not include personal details. Approved text becomes public.','প্রস্তাব ও নোট সংরক্ষিত থাকবে। ব্যক্তিগত তথ্য দেবেন না। অনুমোদিত লেখা প্রকাশিত হবে।')),submit);
}
if(!admin){
 trigger.textContent='✎ '+t('Suggest an edit','সংশোধনের প্রস্তাব দিন');
 const fresh=document.getElementById('tf-new-story');if(fresh)fresh.onclick=blankArticle;
 trigger.onclick=()=>suggest().catch(e=>status.textContent=translate(e.message));
 frame.addEventListener('close',()=>view.replaceChildren());return;
}
const review=o=>request('/api/review-edits',o);
const slots={top:'Top banner · উপরে',left:'Left banner · বামে',right:'Right banner · ডানে',offer:'Flight offers · অফার'};
function checks(text,on){
 const input=el('input');input.type='checkbox';input.checked=on;
 const row=el('label','', 'switch');row.append(input,localText(text));return {row,input};
}
async function showAds(){
 const seq=++sequence;
 const cfg=await review({action:'ads'});
 if(seq===sequence)adsPanel(cfg);
}
function adsPanel(cfg,saved=''){
 const seq=++sequence;
 header('Ads · বিজ্ঞাপন',button('Sign out',login));
 const nav=el('div','','row');
 nav.append(button('← Edit requests',()=>load()),button('+ Add ad · নতুন বিজ্ঞাপন',()=>editor({name:'',url:'',group:'top',enabled:true}),'primary'));
 view.append(nav);
 if(saved)view.append(el('p',saved,'new'));
 async function save(op,params={}){
  const next=await review({action:'ads',op,revision:cfg.revision,...params});
  if(seq===sequence)adsPanel(next,'Saved · পরিবর্তন সংরক্ষিত হয়েছে।');
 }
 const global=el('div','','box'),enabled=checks('Show ads · সব বিজ্ঞাপন চালু',cfg.enabled),google=checks('Existing AdSense on guides',cfg.google);
 const seconds=el('input');seconds.type='number';seconds.min=2;seconds.max=60;seconds.value=cfg.seconds;
 global.append(enabled.row,google.row,el('small',cfg.googleConfigured?'Publisher ID configured':'No publisher ID configured. This switch does not add AdSense.'),label('Banner rotation · সেকেন্ড (2–60)',seconds),button('Save settings',()=>save('settings',{enabled:enabled.input.checked,google:google.input.checked,seconds:Number(seconds.value)}),'primary'));
 view.append(global);
 if(!cfg.enabled)view.append(el('p','All ads paused · সব বিজ্ঞাপন বন্ধ আছে।','box'));
 const grid=el('div','','adgrid');view.append(grid);
 for(const [group,title] of Object.entries(slots)){
  const ads=cfg.ads.filter(a=>a.group===group);
  grid.append(el('h2',title+' ('+ads.length+')','group'));
  for(const ad of ads){
   const card=el('div','','adcard');
   if(ad.image){const img=el('img');img.src=ad.image;img.alt=ad.name;card.append(img)}
   const name=Object.assign(el('h2'),{textContent:ad.name}),state=el('b',!cfg.enabled?'Paused globally':ad.enabled?'● Active':'Paused');
   card.append(state,name,el('small',new URL(ad.url).hostname));
   const row=el('div','','row');
   row.append(button('Edit · পরিবর্তন',()=>editor(ad),'primary'),button(ad.enabled?'Pause':'Enable',()=>save('save',{...ad,enabled:!ad.enabled})));
   card.append(row);grid.append(card);
  }
 }
 function editor(ad){
  header(ad.id?'Edit ad · পরিবর্তন':'New ad · নতুন বিজ্ঞাপন',button('Cancel',()=>adsPanel(cfg)));
  const name=el('input'),url=el('input'),group=el('select'),file=el('input'),preview=el('img'),hint=el('small'),on=checks('Enabled · চালু',ad.enabled);
  name.value=ad.name;name.maxLength=150;url.value=ad.url;url.type='url';url.placeholder='https://';url.maxLength=2048;
  for(const [id,text] of Object.entries(slots))group.add(new Option(text,id));
  group.value=ad.group;
  file.type='file';file.accept='image/jpeg,image/png,image/webp';
  const media=el('div','','adcard');
  if(ad.image)preview.src=ad.image;else preview.hidden=true;
  preview.alt='Banner preview';
  const layout=()=>{media.hidden=group.value==='offer';hint.textContent=(group.value==='top'?'1200 × 150':'300 × 1200')+' px recommended · JPG, PNG, WebP · max 2 MB'};
  group.onchange=layout;layout();
  let upload='';
  const submit=button('Save ad · সংরক্ষণ',async()=>{
   if(group.value==='offer'&&ad.image&&!confirm('Switch to a text link and remove this banner image?'))return;
   await save('save',{id:ad.id,name:name.value,url:url.value,enabled:on.input.checked,group:group.value,upload:group.value==='offer'?'':upload});
  },'primary');
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   submit.disabled=true;status.textContent='';upload='';
   try{
    if(f.size>2097152||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();
    const src=await new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});
    preview.src=src;await preview.decode();preview.hidden=false;upload=src;
   }catch{status.textContent='Choose a valid JPG, PNG or WebP up to 2 MB.';file.value='';preview.hidden=!ad.image;if(ad.image)preview.src=ad.image;}
   finally{submit.disabled=false}
  };
  media.append(preview,hint,label('Replace image · ছবি পরিবর্তন',file));
  const row=el('div','','row');row.append(submit);
  if(ad.id){
   if(/^(top|left|right|offer)-\d+$/.test(ad.id))row.append(button('Restore original',()=>confirm('Restore original image, position and link?')&&save('restore',{id:ad.id})));
   row.append(button('Delete',()=>confirm('Permanently remove this ad? Use Pause to keep it for later.')&&save('delete',{id:ad.id}),'danger'));
  }
  view.append(label('Position · অবস্থান',group),label('Ad name · নাম',name),label('Destination · HTTPS লিংক',url),on.row,media,row);
  window.scrollTo(0,0);
 }
 window.scrollTo(0,0);
}

css.textContent+='summary{cursor:pointer}details[open]>summary{color:#06665f}.danger{border-color:#be6262}.box[hidden]{display:none}details .box{white-space:normal;max-height:none}.dash small{display:block}.row>button{max-width:100%}';
let me=null;
const input=(v='',type='text')=>{const n=el('input');n.type=type;n.value=v;return n};
const can=k=>me?.rights.includes(k);
const ownerMode=()=>me?.role==='owner';
const row=(...items)=>{const r=el('div','','row');r.append(...items);return r};
css.textContent+='section{min-height:100vh}header{border-bottom:1px solid #cee2df;padding-bottom:14px;flex-wrap:wrap}.dash{background:#083e42;color:white;padding:22px;border-radius:16px;margin:12px 0 22px}.dash small{color:#bcf2ed}article{border-top:1px solid #dbe6ea;padding:15px 0}textarea{line-height:1.6}label{margin:12px 0}';
function myPassword(){
 if(!ownerMode())return;
 header('My password');
 const current=input('','password'),next=input('','password'),again=input('','password');
 current.autocomplete='current-password';
 next.autocomplete=again.autocomplete='new-password';
 const save=button('Change password',async()=>{
  if(next.value!==again.value)throw Error('Passwords do not match.');
  if(Array.from(next.value).length<4||next.value.trim()!==next.value)throw Error('Use at least 4 characters without leading or trailing spaces.');
  await review({action:'changeOwnerPassword',current:current.value,password:next.value});
  current.value=next.value=again.value='';
  login();status.textContent=translate('Password changed. Sign in again.');
 },'primary');
 again.onkeydown=e=>{if(e.key==='Enter')save.click()};
 view.append(el('p','Numbers or letters alone are allowed. Longer passwords are safer. You will be signed out on all devices.'),label('Current password',current),label('New admin password',next),label('Confirm new password',again),save);
}
function login(){
 me=null;key='';sequence++;tab='pending';header('সাইন ইন · Tourflight');
 const user=input(),pw=input('','password');user.autocomplete='username';pw.autocomplete='current-password';
 const enter=button('প্রবেশ করুন',async()=>{
  const data=await review({action:'login',name:user.value,password:pw.value});
  pw.value='';key=data.token;me={name:data.name,role:data.role,rights:data.rights};await home()
 },'primary');
 pw.onkeydown=e=>{if(e.key==='Enter')enter.click()};
 const forgot=button(t('Forgot password?','পাসওয়ার্ড ভুলে গেছেন?'),async()=>{
  if(!user.value.trim()){user.focus();throw Error(t('Enter your user ID first.','আগে ইউজার আইডি লিখুন।'))}
  pw.value='';
  await review({action:'forgot',name:user.value.trim()});
  status.textContent=t('For an active employee ID, a request goes to the owner. Contact the owner privately.','সক্রিয় কর্মীর আইডি হলে অনুরোধটি অ্যাডমিনের কাছে যাবে। সরাসরি তাঁর সঙ্গে যোগাযোগ করুন।');
 });
 view.append(label('User ID',user),label('Password',pw),row(enter,forgot));
}
async function logout(){try{sessionStorage.removeItem('tfOTP')}catch{}try{await review({action:'logout'})}finally{login()}}
async function home(){
 const data=await review({action:'home'});sequence++;header('কন্ট্রোল প্যানেল');
 const hero=el('div','','dash');hero.append(el('small',me.name+'  /  '+me.role.toUpperCase()),el('h2',!can('write')&&!can('publish')?'Visitor edits':data.posts.length+' articles · '+data.posts.filter(p=>p.online).length+' published'));
 const tools=row();
 hero.append(el('small','Tourflight Admin 114'));
 if(can('users'))tools.append(button('Employee Manager',()=>team(),'primary'));
 if(ownerMode())tools.append(button('My password',myPassword));
 if(can('write')||can('guides'))tools.append(button('+ নতুন আর্টিকেল',startStory,'primary'));
 if(can('review')||can('approve'))tools.append(button('Review · '+data.pending,()=>{tab='pending';return load()}));
 if(can('guides'))tools.append(button('গাইড সম্পাদনা',guides));
 if(can('ads'))tools.append(button('বিজ্ঞাপন',showAds));
 if(ownerMode())tools.append(button(t('Password requests','পাসওয়ার্ডের অনুরোধ')+' ('+data.resetCount+')',()=>team('requests')));
 if(can('activity'))tools.append(button('Activity log',()=>team('activity')));
 const link=el('a','প্রকাশিত লেখা দেখুন ↗');link.href='/articles/';link.target='_blank';tools.append(link);
 view.append(hero,tools);
 if(!data.posts.length)return;
 const filter=input('','search'),list=el('div');
 view.append(label('লেখা খুঁজুন',filter),list);
 filter.oninput=()=>{
  list.replaceChildren();
  for(const p of data.posts.filter(x=>(x.title+' '+x.author).toLowerCase().includes(filter.value.toLowerCase()))){
   const card=el('article');card.append(el('small',p.author+' · #'+p.id+' · '+(p.online?p.liveRev===p.rev?'Published':'Published + draft':'Draft')+' · '+new Date(p.updated).toLocaleString()),Object.assign(el('h2'),{textContent:p.title}));
   const actions=row(button('Open',async()=>writePost(await review({action:'get',id:p.id}))));
   if(can('publish')){
    for(const action of ['publish','unpublish']){
     if(action==='unpublish'?!p.online:p.liveRev===p.rev)continue;
     actions.append(button(action==='publish'?'Publish':'Unpublish',async()=>{if(confirm(action+' — '+p.title+'?')){await review({action,id:p.id,rev:p.rev});await home()}}));
    }
   }
   if(p.online){const a=el('a','Live ↗');a.href='/articles/'+p.slug;a.target='_blank';actions.append(a)}
   card.append(actions);list.append(card)
  }
 };filter.oninput();
}
function writePost(p){
 if(p.id&&can('write')){
  const rows=[[0,'h1',p.title],...p.body.split(/\n+/).filter(Boolean).map(v=>{
   const h=v.match(/^(#{2,6}) /);return [1,h?'h'+h[1].length:'p',h?v.slice(h[0].length):v]
  })];
  return fullGuide({draft:p,page:'/articles/'+p.slug,document:{block:'new',base:0,text:JSON.stringify({fingerprint:'new',seo:JSON.parse(p.seo||'{}'),summary:p.summary,slug:p.slug,rows})}})
 }
 const seo=seoFields(JSON.parse(p.seo||'{}'));
 header(p.id?'Edit draft':'New article');
 const title=input(p.title),slug=input(p.slug),summary=input(p.summary),body=el('textarea'),file=input('','file'),preview=el('article');
 body.rows=14;body.value=p.body||'';slug.disabled=!!p.id;
 file.accept='.txt,.md';file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  if(f.size>400000||!/[.](txt|md)$/i.test(f.name)){status.textContent='Choose .txt or .md under 400 KB';return}
  if(body.value&&!confirm('Replace current draft text?'))return;
  const lines=(await f.text()).split(/\r?\n/);
  if(!title.value)title.value=lines[0].startsWith('# ')?lines.shift().slice(2):f.name.replace(/\.[^.]+$/,'');
  body.value=lines.join('\n')
 };
 const save=button('Save draft',async()=>{
  await review({action:'save',id:p.id,rev:p.rev,title:title.value,slug:slug.value,summary:summary.value,body:body.value,seo:seo.read()});await home()
 },'primary');
 if(!can('write')){save.disabled=true;file.disabled=true;title.disabled=summary.disabled=body.disabled=true}
 const insertText=v=>{body.setRangeText(v,body.selectionStart,body.selectionEnd,'end');body.focus()};
 if(can('write'))view.append(button('+ ছবি',()=>choosePhoto(v=>insertText('\n'+v+'\n'))),row(...[2,3,4].map(n=>button('+ H'+n,()=>insertText('\n'+'#'.repeat(n)+' '))),button('+ Paragraph',()=>insertText('\n\n')),button('🔗 Link',()=>{
  const text=prompt('Link text',body.value.slice(body.selectionStart,body.selectionEnd));if(!text)return;
  const url=webURL(prompt('Destination URL','https://')||'');if(!url)throw Error('Enter an HTTP or HTTPS URL.');
  insertText('['+text+']('+url+')')
 })));
 view.append(label('Upload text · TXT / MD',file),label('Title',title),seo.box,label('URL · /articles/  যেমন dubai-guide',slug),label('Article summary',summary),label('Article · সাবহেডিংয়ের আগে ## লিখুন',body),el('p','Save draft করার পর ড্যাশবোর্ডে মালিক Publish করতে পারবেন।'),row(save,button('Preview',()=>{
  preview.replaceChildren(reading([[0,'h1',title.value],...body.value.split(/\n+/).map(v=>{const h=v.match(/^(#{2,6}) /);return [1,h?'h'+h[1].length:'p',h?v.slice(h[0].length):v]})]));preview.scrollIntoView()
 })),preview)
}
async function guides(){
 const items=await review({action:'directory'});header('গাইড সম্পাদনা');
 const search=input('','search'),list=el('div');
 view.append(label('শহরের নাম লিখুন · '+items.length,search),list);
 view.insertBefore(attachBox(),list);search.oninput=()=>{list.replaceChildren();for(const [title,url] of items.filter(x=>x[0].toLowerCase().includes(search.value.toLowerCase())).slice(0,60)){
  list.append(button(title,async()=>fullGuide(await request(url))))
 }};search.oninput();
}
async function team(page='employees'){
 const data=await review({action:'team'});
 header(page==='activity'?'Activity log':page==='requests'?'Password requests':'Employee Manager');
 const nav=row();
 if(can('users'))nav.append(button('Employee Manager',()=>team(),page==='employees'?'primary':''));
 if(ownerMode())nav.append(button(t('Password requests','পাসওয়ার্ডের অনুরোধ')+' ('+data.requests.length+')',()=>team('requests'),page==='requests'?'primary':''));
 if(can('activity'))nav.append(button('Activity log',()=>team('activity'),page==='activity'?'primary':''));
 view.append(nav);
 if(page==='activity'){
  if(can('activity')){
   view.append(el('h2','সাম্প্রতিক ১০০টি কাজ'));
   for(const e of data.events)view.append(el('p',new Date(e.at).toLocaleString()+' · '+e.name+' · '+e.event+' '+e.target));
  }
  return;
 }
 const labels={write:'নিজের আর্টিকেল লিখুন',allPosts:'অন্যের খসড়া সম্পাদনা (Write সহ)',publish:'সব আর্টিকেল প্রকাশ ও প্রত্যাহার',guides:'গাইড সম্পাদনা ও জমা',review:'পর্যালোচনা ও সুপারিশ',approve:'পর্যালোচনা, অনুমোদন, বাতিল ও Undo',ads:'বিজ্ঞাপন পরিচালনা',users:'ইউজার পরিচালনা',activity:'কাজের ইতিহাস'};
 if(ownerMode()&&page==='requests'){
  view.append(el('h2',t('Password requests','পাসওয়ার্ডের অনুরোধ')+' ('+data.requests.length+')'));
  if(data.requests.length)view.append(el('p',t('Verify identity directly before approval. Share the new password privately.','আগে কর্মীর পরিচয় যাচাই করুন। নতুন পাসওয়ার্ড গোপনে দিন।')));
  for(const r of data.requests){
   const card=el('article'),pw=input('','password'),staff=data.users.find(u=>u.name===r.name);
   pw.autocomplete='new-password';pw.maxLength=128;
   const decide=async reject=>{
    if(!reject&&!pw.value)throw Error(t('Enter a new password.','নতুন পাসওয়ার্ড লিখুন।'));
    await review({action:'resolveReset',id:r.id,reject,password:reject?'':pw.value});
    pw.value='';await team('requests');
    status.textContent=reject?t('Request declined','অনুরোধ বাতিল হয়েছে'):t('Password updated','পাসওয়ার্ড পরিবর্তন হয়েছে');
   };
   card.append(el('h3',(staff?.display||'')+' @'+r.name),el('small',new Date(r.created).toLocaleString()),label(t('New password','নতুন পাসওয়ার্ড'),pw),el('small',t('8+ characters with a letter, digit and symbol.','কমপক্ষে ৮ অক্ষর, ইংরেজি বর্ণ, সংখ্যা ও চিহ্ন দিন।')),row(button(t('Approve and set password','অনুমোদন ও পাসওয়ার্ড সেট করুন'),()=>decide(false),'primary'),button(t('Decline','বাতিল'),()=>decide(true))));
   view.append(card);
  }
 }
 if(page==='requests')return;
 function form(u,parent){
  const user=input(u?.name||''),pw=input('','password'),role=el('select'),card=el('article'),grid=el('div','','adgrid'),boxes={};
  const display=input(u?.display||u?.name||''),email=input(u?.email||'','email');
  pw.minLength=8;pw.maxLength=128;
  user.disabled=email.disabled=!ownerMode();user.maxLength=32;pw.autocomplete='new-password';
  for(const r of ['editor','moderator'])role.append(new Option(translate(r),r));
  role.value=u?.role||'editor';
  const locked=!ownerMode()&&u&&(u.name===me.name||u.rights.some(k=>!can(k)||k==='users'));
  for(const [k,v] of Object.entries(labels)){
   const check=checks(v,false);boxes[k]=check.input;grid.append(check.row);
   check.input.disabled=!!locked||!can(k)||(k==='users'&&!ownerMode());
  }
  const preset=list=>{for(const [k,b] of Object.entries(boxes))b.checked=list.includes(k)&&(!b.disabled||!!locked)};
  role.onchange=()=>preset(role.value==='editor'?['write','guides']:['review']);
  if(u)preset(u.rights);else role.onchange();
  const save=async(enabled,toggle=false)=>{
   if(!u&&data.users.some(x=>x.name===user.value.trim().toLowerCase()))throw Error('Username taken');
   const rights=toggle?u.rights:Object.keys(boxes).filter(k=>boxes[k].checked);
   if(!toggle&&rights.includes('allPosts')&&!rights.includes('write'))throw Error('Select Write as well.');
   if(!toggle&&(!display.value.trim()||ownerMode()&&(!email.value.trim()||!email.checkValidity())))throw Error('নাম ও সঠিক ইমেইল দিন।');
   if(!toggle&&(!u||pw.value)&&(pw.value.length<8||!/[A-Za-z]/.test(pw.value)||!/[0-9]/.test(pw.value)||!/[!-/:-@[-`{-~]/.test(pw.value)))throw Error('কমপক্ষে ৮ অক্ষর, ইংরেজি বর্ণ, সংখ্যা ও চিহ্ন দিন।');
   await review({action:'staff',original:u?.name,name:toggle?u.name:user.value,display:toggle?u.display:display.value,email:toggle||!ownerMode()?u.email:email.value,role:toggle?u.role:role.value,enabled,password:toggle||!ownerMode()?'':pw.value,rights});pw.value='';await team();status.textContent=translate('Account saved.');status.scrollIntoView({block:'nearest'})
  };
  card.append(el('h2',u?u.name+' · '+(u.enabled?'Active':'Disabled'):'নতুন ইউজার'),label('পূর্ণ নাম',display),label('User ID',user),label('Email',email),label('Role · বদলালে ডিফল্ট টিক বসবে',role));
  if(ownerMode())card.append(label(u?'নতুন পাসওয়ার্ড · ঐচ্ছিক':'Password',pw),el('small','কমপক্ষে ৮ অক্ষর। অন্তত একটি ইংরেজি বর্ণ, একটি সংখ্যা ও একটি চিহ্ন (! @ # ইত্যাদি) আবশ্যক। নমুনা Tora#482 — নিজের আলাদা পাসওয়ার্ড দিন।'));
  card.append(el('h2','Permissions'),grid);
  if(locked){display.disabled=email.disabled=pw.disabled=role.disabled=true;card.append(el('small','Owner managed'))}
  else{
   const controls=row(button(u?'Save changes':'Create account',()=>save(u?!!u.enabled:true),'primary'));
   if(u)controls.append(button(u.enabled?'Disable':'Enable',()=>save(!u.enabled,true)));
   card.append(controls);
   if(u&&ownerMode()&&u.deleteKey){
    const panel=el('div','','box'),confirmID=input();
    panel.hidden=true;confirmID.autocomplete='off';confirmID.placeholder=u.name;
    const remove=button('Delete employee',()=>{
     panel.hidden=false;confirmID.value='';confirmID.focus();
    },'danger');
    const finish=button('Delete permanently',async()=>{
     if(confirmID.value!==u.name)throw Error('Confirm the exact user ID.');
     await review({action:'deleteStaff',name:u.name,confirm:confirmID.value,key:u.deleteKey});
     await team();status.textContent=translate('Employee deleted.');status.scrollIntoView({block:'nearest'});
    },'danger');
    panel.append(el('strong','@'+u.name),el('p','This deletes the account and signs the employee out. Articles and activity history will remain.'),label('Enter the user ID to confirm',confirmID),row(button('Cancel',()=>{panel.hidden=true;confirmID.value='';remove.focus()}),finish));
    controls.append(remove);card.append(panel);
   }
  }
  parent.append(card)
 }
 if(can('users')){
  const search=input('','search'),list=el('div'),count=el('strong'),newForm=el('details');
  newForm.append(el('summary','+ Create employee'));
  newForm.style.cssText='padding:14px;border:1px solid #a5ccc6;border-radius:12px;margin:18px 0;cursor:pointer';
  if(ownerMode())view.append(newForm);
  view.append(el('h2','Employee list'),count,label('Search by name, ID, email or role',search),list);
  function draw(){
   const q=search.value.trim().toLowerCase(),users=data.users.filter(u=>[u.display,u.name,u.email,u.role,u.role==='editor'?'সম্পাদক':'মডারেটর'].join(' ').toLowerCase().includes(q));
   count.textContent=users.length+' / '+data.users.length;
   list.replaceChildren();
   if(!users.length)list.append(el('p',data.users.length?'No matching employees':'No employees saved yet'));
   for(const u of users){
    const card=el('details'),top=el('summary');
    top.style.cssText='padding:14px 0;cursor:pointer;border-bottom:1px solid #dae5e8';
    top.append(Object.assign(el('strong'),{textContent:u.display||u.name}),document.createTextNode('  @'+u.name),el('br'),el('small',u.email||'—'),el('br'),el('b',u.role),' · ',el('span',u.enabled?'Active':'Disabled'),'  › ',el('small','Manage'));
    card.append(top);card.ontoggle=()=>{if(card.open&&card.children.length===1)form(u,card)};
    list.append(card)
   }
  }
  search.oninput=draw;draw();if(ownerMode())newForm.append(el('p','যে কাজের অনুমতি দিতে চান শুধু সেটিতে টিক দিন। পরিবর্তন সংরক্ষণ করলে সেই ইউজারকে আবার লগইন করতে হবে।'));if(ownerMode())form(null,newForm);
 }
}
async function saveRevision(item,source,proposed){
 await review({action:'revise',id:item.id,version:item.version,source,proposed});
 tab='pending';await load();status.textContent=t('Changes saved. Select Approve to publish.','সংশোধন সংরক্ষিত। প্রকাশ করতে Approve চাপুন।');
}
async function revise(item){
 if(item.block==='new')return fullGuide({page:item.page,document:{block:'new',text:item.original,base:0}},item);
 const now=await request(item.page);
 const source=[...now.blocks,now.document].find(b=>b&&b.block===item.block&&b.text===item.original&&b.base===item.base);
 if(!source)throw Error('Original changed. Refresh the page.');
 if(source.label==='document')return fullGuide(now,item);
 header('প্রস্তাব সম্পাদনা');
 const text=el('textarea');text.rows=12;text.value=item.proposed;
 view.append(el('p',item.original),label('প্রস্তাবিত লেখা',text),row(button('সংশোধন সংরক্ষণ করুন',()=>saveRevision(item,source,text.value),'primary'),button('Cancel',()=>load())));
 window.scrollTo(0,0);
}
async function load(before){
 const version=++sequence,data=await review({action:'list',tab,before});if(version!==sequence)return;
 header('Edit requests · '+data.pending+' pending',button('Sign out',login));
 const menu=el('div','','row');
 for(const [value,name] of [['pending','Pending'],['active','Published'],['history','History']])menu.append(button(name,async()=>{tab=value;await load()},tab===value?'primary':''));
 if(can('ads'))menu.append(button('Ads · বিজ্ঞাপন',showAds));view.append(menu);
 if(!data.items.length)view.append(el('p','No requests in this view.'));
 for(const item of data.items){
  let display=item.page;try{display=decodeURI(display)}catch{}
  const card=el('article'),link=el('a',display);link.href=item.page;link.target='_blank';link.rel='noopener noreferrer';
  card.append(el('small','#'+item.id+' · '+item.status+' · '+new Date(item.created).toLocaleString()),el('h2'));card.lastChild.append(link);
  const pair=el('div','','pair');
  for(const [title,text,cls] of [['Original · আগের লেখা',item.original,'box'],['Suggested · প্রস্তাব',item.proposed,'new']]){
   const box=el('div','',cls);box.append(el('h2',title));if(['new','document'].includes(item.block)){box.append(reading(JSON.parse(text).rows))}else box.append(document.createTextNode(text));pair.append(box);
  }
  card.append(pair);if(item.note)card.append(el('p','Private note · '+item.note));
  const actions=el('div','','row');
  let seo;
  if(['document','new'].includes(item.block)){
   const initial=JSON.parse(item.proposed).seo||{};
   if(ownerMode()&&tab==='pending'){
    seo=seoFields(initial);card.append(seo.box,el('small','Approve to publish these SEO settings with the article.'));
   }else card.append(el('p','SEO Title · '+(initial.title||'Default')),el('p','Meta Description · '+(initial.description||'Default')));
  }
  const decide=async action=>{
   if(action==='approve'&&item.block!=='new'){
    const now=await request(item.page);
    if(![...now.blocks,...(now.document?[now.document]:[])].some(b=>b.block===item.block&&b.base===item.base&&b.text===item.original))throw Error('The original has changed. Reject this suggestion and review the page.');
   }
   if(!confirm(({approve:'Publish this revision?',reject:'Reject this suggestion?',undo:'Restore the previous text?'})[action]))return;
   await review({action,id:item.id,version:item.version,...(seo&&action==='approve'?{seo:seo.read()}:{})});await load();
  };
  if(['document','new'].includes(item.block)){
   const proposal=JSON.parse(item.proposed);
   const preview=el('div');preview.hidden=true;
   const show=button('Preview · পুরো লেখা',()=>{
    preview.hidden=!preview.hidden;
    if(!preview.hidden){preview.replaceChildren(reading(proposal.rows),proposalInfo(proposal));preview.scrollIntoView({block:'start'})}
   });
   actions.append(show);card.append(preview);
   if(item.block==='new')card.prepend(el('b','নতুন আর্টিকেল · '+proposal.slug));
   if(proposal.backlinks?.length)card.append(proposalInfo(proposal));
  }
  if(item.submitted){
   const old=el('details');old.append(el('summary','প্রথমে জমা দেওয়া প্রস্তাব'));
   if(['new','document'].includes(item.block))old.append(reading(JSON.parse(item.submitted).rows));
   else old.append(el('p',item.submitted));card.append(old);
  }
  if(ownerMode()&&tab==='pending')actions.append(button('Edit suggestion · সম্পাদনা',()=>revise(seo?{...item,proposed:JSON.stringify({...JSON.parse(item.proposed),seo:seo.read()})}:item)));
  if(item.flag)card.append(el('p',item.reviewer+' · '+item.flag));
  if(!can('approve')&&tab==='pending')for(const flag of ['Recommend','Needs work'])actions.append(button(flag,async()=>{await review({action:'flag',id:item.id,flag});await load()}));
  if(can('approve')&&tab==='pending')actions.append(button('Approve · অনুমোদন',()=>decide('approve'),'primary'),button('Reject · বাতিল',()=>decide('reject'),'danger'));
  if(can('approve')&&tab==='active')actions.append(button('Undo · ফিরিয়ে নিন',()=>decide('undo'),'danger'));
  card.append(actions);view.append(card);
 }
 if(data.more)view.append(button('Older requests',()=>load(data.items.at(-1).id)));
 window.scrollTo(0,0);
}
login();
})();
