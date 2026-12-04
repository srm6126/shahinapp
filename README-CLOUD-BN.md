# SHAHIN APP — Cloud Sync চালু করার নিয়ম

এই ZIP-এ PIN-only login এবং Supabase multi-device sync-এর কোড আছে। Admin PIN: **612600**। Login screen-এ আর Admin/Dealer dropdown নেই; PIN দেখে Cloud স্বয়ংক্রিয়ভাবে ভূমিকা শনাক্ত করবে।

## প্রথমবার Cloud চালু
1. Supabase Dashboard → SQL Editor → New query খুলুন।
2. ZIP-এর `supabase/shahin_cloud_sync.sql` ফাইলের সম্পূর্ণ SQL একবার পেস্ট করে Run করুন। পুরোনো migration আগে চালানো থাকলেও এই ফাইল আবার Run করা যাবে; নতুন `shahin_cloud_login_pin(p_pin)` RPC যোগ হবে।
3. Vercel-এ এই ZIP-এর ফাইলগুলো deploy করুন.
4. ওয়েবসাইট খুলে Admin PIN `612600` দিন।
5. Settings → অ্যাপ ও সিস্টেম → Supabase Multi-device Cloud Sync-এ যান। Project URL ও Publishable/anon key ঠিক আছে দেখে `পরিবর্তন সংরক্ষণ` চাপুন।
6. `Cloud Initialize / প্রথম ডেটা আপলোড` একবার চাপুন। এটি বর্তমান ডিভাইসের ডেটা Cloud-এ প্রথমবার পাঠাবে। আগে JSON Backup নিন। Cloud-এ আগে থেকে ডেটা থাকলে Initialize সেটি প্রতিস্থাপন করতে পারে।

## অন্য ডিভাইসে ব্যবহার
- একই Vercel URL খুলুন এবং শুধু PIN লিখুন। Admin PIN `612600`; Dealer-এর জন্য Accounts পেজে তৈরি করা Dealer PIN ব্যবহার করুন।
- সব ডিভাইসে একই Supabase Project URL/key থাকতে হবে। ZIP-এ বর্তমান Project URL/key pre-configured আছে; Settings থেকে পরিবর্তন করা যাবে।
- Save করার পর অন্য ডিভাইসে প্রায় ২.৫ সেকেন্ডের মধ্যে নতুন revision দেখা উচিত।
- Settings → অ্যাপ ও সিস্টেম থেকে `এখনই Cloud-এ আপলোড` অথবা `Cloud থেকে ডেটা আনুন` ম্যানুয়ালি ব্যবহার করা যাবে।

## গুরুত্বপূর্ণ
- SQL migration না চালালে নতুন PIN-only RPC পাওয়া যাবে না; তখন `schema cache`/function not found ধরনের error আসতে পারে।
- Cloud Initialize কেবল প্রথমবার করুন; নিয়মিত আপডেটের জন্য সাধারণ Save বা `এখনই Cloud-এ আপলোড` ব্যবহার করুন।
- একসঙ্গে দুই ডিভাইসে একই হিসাব সম্পাদনা করলে সর্বশেষ সম্পূর্ণ ডেটা আপলোড আগের পরিবর্তনকে প্রতিস্থাপন করতে পারে (last-write-wins)। তাই একই রেকর্ড একসঙ্গে সম্পাদনা করবেন না এবং নিয়মিত JSON Backup রাখুন।
- বাস্তব Supabase project-এ SQL Run বা live two-device test এই পরিবেশ থেকে করা সম্ভব হয়নি। Deploy করার পর Admin ও Dealer PIN দিয়ে আলাদা দুই ডিভাইসে পরীক্ষা করুন।
- Supabase-এ কেবল Publishable/anon key ব্যবহার করুন। `service_role` key বা database password ওয়েব অ্যাপে দেবেন না।


## Google Gemini AI Support চালু
1. Settings → অ্যাপ ও সিস্টেম → Support AI — Google Gemini খুলুন।
2. Gemini API URL ঘরে ডিফল্ট URL রাখুন: `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`
3. Gemini API Key ঘরে Google AI Studio থেকে তৈরি করা নতুন Key দিন। আগে চ্যাটে প্রকাশিত Key বাতিল করে নতুনটি ব্যবহার করুন।
4. Model ঘরে `gemini-flash-latest` রাখুন।
5. `পরিবর্তন সংরক্ষণ` চাপুন। Settings আবার খুলে `Gemini সংযোগ পরীক্ষা` চাপুন।
6. সংযোগ সফল হলে AI Support পেজে প্রশ্ন করুন।

এই build-এ Gemini `generateContent` REST format ব্যবহার করা হয়েছে: `x-goog-api-key` header, `contents[].parts[].text` request এবং `candidates[].content.parts[].text` response parsing। API Key ব্রাউজারের লোকাল ডেটায় সংরক্ষিত হয়; এটি production secret storage নয়। Scanner/OCR আলাদা API, তাই OCR URL/Key ফাঁকা থাকলে শুধু Scanner চালু হবে না—AI Support চলবে।
