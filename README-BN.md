# SHAHIN APP — Final UI / Logic Update (v6)

## ZIP-এ যা আছে
- `index.html` — অ্যাপের মূল পেজ ও লগইন
- `app.js` — Dashboard, DSR Statement, Stock, Product, Accounts, Expenses, Settings, Reports ও কার্যক্রম
- `style.css` — মোবাইল-ফ্রেন্ডলি UI এবং প্রিন্ট রিপোর্ট স্টাইল
- `sw.js` — Static app shell cache
- `manifest.webmanifest` — PWA manifest
- `QA-REPORT-BN.md` — পরীক্ষার ফল ও সীমাবদ্ধতা

## Vercel-এ প্রকাশ
1. ZIP Extract করুন। সব ফাইল একই root folder-এ রাখুন।
2. Vercel-এ New Project → Deploy → Framework `Other` নির্বাচন করুন।
3. Build Command ফাঁকা রাখুন; Output Directory `.` দিন।
4. Deploy-এর পর সাইট খুলে Admin PIN `612600` দিয়ে প্রবেশ করুন। পুরোনো cache থাকলে সাইটের browser data / service-worker cache clear করে পুনরায় খুলুন।

## লগইন ও অনুমতি
- Admin PIN: `612600`।
- Dealer Account Admin তৈরি করবেন; Dealer নিজের PIN দিয়ে লগইন করবে।
- DSR আলাদা লগইন নয়; DSR একটি হিসাব ও স্টক প্রোফাইল।
- Settings → ব্যবহারকারী ও অনুমতি থেকে Dealer-এর সাধারণ হিসাব দেখা/সম্পাদনা, DSR Statement দেখা/সম্পাদনা, পণ্য, স্টক, খরচ, রিপোর্ট ও অ্যাকাউন্টের অনুমতি নিয়ন্ত্রণ করা যায়।
- Admin সব পেজ ও নিয়ন্ত্রণ ব্যবহার করতে পারবেন। মাল গ্রহণ এবং DSR-কে মাল প্রদান Admin-only।

## DSR Statement-এর চূড়ান্ত হিসাব
কলাম: ক্রম, পণ্যের নাম, পূর্বের স্টক, আজকের প্রদান, সর্বমোট প্রাপ্ত স্টক, ফেরত, বিক্রি, রেট, মোট দাম।

- সর্বমোট প্রাপ্ত স্টক = পূর্বের স্টক + আজকের প্রদান
- বিক্রি = সর্বমোট প্রাপ্ত স্টক − ফেরত
- পণ্যের তালিকায় Damage Quantity / Damage কলাম নেই।
- নিচে Damage Amount শুধু টাকার ইনপুট; এটি সর্বমোট বিক্রয় থেকে বাদ হয়ে নিট বিক্রয় দেখায়।
- নগদ জমা, আজকের বকেয়া, পূর্বের বকেয়া ও সর্বমোট বকেয়া আলাদা দেখানো হয়।
- ফেরত পরিমাণ সর্বমোট প্রাপ্ত স্টকের বেশি হলে সংরক্ষণ আটকে দেওয়া হয়। অবিক্রীত ফেরত সংশ্লিষ্ট DSR Stock-এ থাকে; General Stock-এ ফেরত যায় না।

## রিপোর্ট
- Other → Reports থেকে DSR Daily Statement, দৈনিক/সাপ্তাহিক/মাসিক বিক্রয়, পণ্যভিত্তিক বিক্রয়, জমা, বকেয়া, স্টক, খরচ, লাভ-ক্ষতি ও বেতন রিপোর্ট নির্বাচন করা যায়।
- তারিখের সীমা ও DSR নির্বাচন করে রিপোর্ট তৈরি করা যায়।
- PDF / Print ব্রাউজারের Print dialog ব্যবহার করে; সেখানে Save as PDF নির্বাচন করা যাবে।
- PNG ছবি ডাউনলোড এবং সমর্থিত মোবাইল ব্রাউজারে WhatsApp share করা যায়। Share API সমর্থিত না হলে PNG ডাউনলোড করে WhatsApp-এ সংযুক্ত করতে হবে।
- DSR Daily Statement রিপোর্টে পণ্যভিত্তিক পরিমাণ, পূর্বের স্টক, আজকের প্রদান, সর্বমোট প্রাপ্ত, ফেরত, বিক্রি, রেট ও মোট টাকা থাকে।
- Settings → রিপোর্ট নকশা ও স্বাক্ষর থেকে রিপোর্ট লোগো ও Manager Signature ছবি আপলোড করা যায়। লোগো রিপোর্টে header এবং হালকা watermark হিসেবে ব্যবহৃত হয়।
- Settings → নকশা ও প্রচার ব্যানার থেকে সরাসরি ছবি আপলোড, লেখা, লিংক, ক্রম ও প্রদর্শনের সময় নিয়ন্ত্রণ করা যায়।

## ডেটা ও নিরাপত্তা — প্রকাশের আগে অবশ্যই পড়ুন
এটি LocalStorage-ভিত্তিক static web app। ডেটা একই browser/device-এ থাকে। স্বয়ংক্রিয় multi-device sync, server-side database, secure offline transaction queue, server-side permission enforcement বা server-side authentication নেই। Admin PIN `612600` JavaScript-এ দেখা যায়; তাই এটি production-grade নিরাপত্তা নয়। বাস্তব গ্রাহক/আর্থিক ডেটা নিয়ে একাধিক ডিভাইসে ব্যবহারের আগে backend ও নিরাপদ authentication যোগ করা আবশ্যক।

ব্যানার, লোগো ও স্বাক্ষরের ছবি browser storage-এ compressed data হিসেবে রাখা হয়। Storage limit আছে; ছোট ছবি ব্যবহার করুন এবং নিয়মিত JSON backup নিন।

## গুরুত্বপূর্ণ রিপোর্ট সীমা
কিছু পুরোনো এন্ট্রিতে পণ্যভিত্তিক বিক্রয়ের সময়কার রেট আলাদা করে সংরক্ষিত নেই। সেসব পুরোনো রিপোর্ট বর্তমান পণ্যের বিক্রয়মূল্য দিয়ে পুনর্গণনা হতে পারে। কাস্টম রিপোর্টে বর্তমানে বিদ্যমান report base-গুলোর মধ্যে একটি নির্বাচন করা হয়; নতুন ডেটা সোর্স/ফিল্ড নিজে থেকে তৈরি হয় না। Customer/Shop Ledger-এর জন্য আলাদা customer transaction module এখনো নেই।


## v7 — নির্দিষ্ট ৫টি সংশোধন
- Android/browser Back: আগের অ্যাপ পেজে ফেরে; Home-এ Back চাপলে লগআউট বা অ্যাপের পেজ থেকে বের হয় না। Logout কেবল বিদ্যমান Logout action থেকে।
- Session: শেষ ব্যবহার/ইন্টারঅ্যাকশনের ৩০ মিনিট পর লগআউট; অ্যাপ background থেকে ফিরে এলে এবং reload হলে সময় যাচাই হয়।
- PNG: রিপোর্টের সম্পূর্ণ scroll height ধরে PNG তৈরি ও download attribute দিয়ে সেভের অনুরোধ করা হয়। Android Chrome সাধারণত ফাইলটি Downloads-এ রাখে; ব্রাউজারের download policy প্রযোজ্য।
- WhatsApp: সমর্থিত Android Share Sheet-এ PNG file share; অসমর্থিত হলে PNG download করে WhatsApp খোলার fallback।
- PWA: 192×192 ও 512×512 PNG icon, Manifest id/start_url/scope/display, Service Worker shell cache ও পুরোনো cache cleanup।
- HTTPS hosting আবশ্যক। Vercel deployment-এ HTTPS URL ব্যবহার করুন; HTTP বা localhost ছাড়া insecure origin-এ Service Worker/PWA install কাজ নাও করতে পারে।


## v8 — ব্যবহারকারীর অনুরোধ অনুযায়ী সংযোজন
- মাল গ্রহণের সময় মোট গ্রহণমূল্য ও কোম্পানিকে পরিশোধ আলাদাভাবে সংরক্ষণ হয়; বর্তমান মাসের কোম্পানি হিসাব দেখায়।
- Support Assistant-এ চ্যাট UI এবং Settings থেকে এজেন্টের নাম নির্ধারণের ব্যবস্থা। API না থাকলে স্থানীয় হিসাবভিত্তিক উত্তর দেয়; এটি প্রকৃত জেনারেটিভ AI নয়।
- রিপোর্টে General Stock, DSR Stock এবং সর্বমোট Stock আলাদা রিপোর্ট নির্বাচন।
- PNG তৈরিতে html2canvas CDN ব্যবহার; CDN অনুপলব্ধ হলে পুরোনো SVG fallback। WhatsApp Web Share API-তে ফাইল পাঠানোর চেষ্টা, অসমর্থিত হলে PNG ডাউনলোড।
- Dashboard ব্যানারের উচ্চতা বাড়ানো এবং নতুন SHAHIN APP আইকন। রিপোর্টে আপলোড করা লোগো না থাকলে অ্যাপ আইকন হালকা watermark হিসেবে ব্যবহৃত হয়।

## গুরুত্বপূর্ণ হিসাব নোট
কোম্পানির মাল গ্রহণমূল্যটি ইনপুটে দেওয়া প্রকৃত চালান/ক্রয়মূল্য; ডিফল্ট হিসেবে পণ্যের ক্রয়মূল্য × গৃহীত পরিমাণ বসে, প্রয়োজন হলে সম্পাদনা করুন। কোম্পানিকে পরিশোধের টাকা আলাদা ইনপুট। নতুন `companyLedger` ডেটা যোগ হয়েছে; পূর্বের ডেটা/হিসাব কী বা formula পরিবর্তন করা হয়নি।
