SHAHIN APP — Admin Data Multi-device Migration

এই সংস্করণে Admin-এর পণ্য তালিকা, DSR/Dealer অ্যাকাউন্ট, বাতিল/নিষ্ক্রিয় রেকর্ড, হিসাব, খরচ, কোম্পানি লেজার, প্রচার ব্যানার, রিপোর্ট সেটিংস, স্বাক্ষর/লোগো এবং অন্যান্য db.settings ডেটা একই Supabase Cloud payload-এ রাখা হয়। Cloud session সক্রিয় থাকলে প্রতিটি save কেন্দ্রীয় Cloud-এ পাঠানো হয়; অন্য ডিভাইস প্রায় 2.5 সেকেন্ড পর revision দেখে আপডেট নামায়।

গুরুত্বপূর্ণ: ব্রাউজারের localStorage এক ডিভাইস থেকে অন্য ডিভাইসে নিজে নিজে যায় না। পুরোনো Admin ডিভাইসের Local Data একবার Cloud-এ তুলতে হবে।

যদি Cloud এখনো Initialize না করা থাকে:
1. পুরোনো Admin ডিভাইসে Settings > অ্যাপ ও সিস্টেম > Supabase Multi-device Cloud Sync খুলুন।
2. Project URL ও publishable/anon key যাচাই করে পরিবর্তন সংরক্ষণ করুন।
3. SQL migration আগে Supabase SQL Editor-এ একবার Run করা থাকতে হবে।
4. Cloud Initialize চাপুন। এটি এই ডিভাইসের বর্তমান ডেটা দিয়ে Cloud-এর প্রথম payload তৈরি করে।
5. অন্য ডিভাইসে একই সাইট খুলে Admin PIN দিয়ে Cloud login করুন।

যদি Cloud আগে থেকেই Initialize করা থাকে, কিন্তু অন্য ডিভাইসে পুরোনো Admin-এর পণ্য/ব্যানার/সেটিংস না দেখা যায়:
1. এই নতুন সংস্করণ প্রথমে সেই পুরোনো Admin ডিভাইসে Deploy করে খুলুন।
2. ওই ডিভাইসের পুরোনো Local Data-র Snapshot স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে।
3. Admin PIN দিয়ে Cloud login করুন; Cloud payload সাধারণত ওই ডিভাইসের বর্তমান db-কে প্রতিস্থাপন করবে, কিন্তু Local Snapshot থাকবে।
4. Settings > অ্যাপ ও সিস্টেম > Cloud Sync-এ Snapshot-এর পণ্য, DSR, Entry ও Banner সংখ্যা যাচাই করুন।
5. “এই ডিভাইসের পুরোনো Local Data Cloud-এ পাঠান” চাপুন। নিশ্চিত করলে বর্তমান Cloud payload-এর JSON backup ডাউনলোড হবে, তারপর পুরোনো Local Snapshot Cloud-এ আপলোড হবে।
6. অন্য ডিভাইসে আবার লগইন করুন। একই Cloud Project URL/key ব্যবহার করতে হবে।

সতর্কতা:
- Local-to-Cloud Migration হলো স্পষ্ট overwrite; এটি Cloud-এর বর্তমান payload প্রতিস্থাপন করে। সঠিক পুরোনো Admin ডিভাইস ছাড়া চালাবেন না।
- Cloud-এর আগে-থাকা payload-এর backup স্বয়ংক্রিয়ভাবে ডাউনলোড হয়; ডাউনলোড সম্পন্ন হয়েছে কিনা নিশ্চিত করুন।
- Gemini/OCR API key ও Supabase connection config ব্রাউজার-ভিত্তিক আলাদা configuration; প্রতিটি ডিভাইসে Cloud connection URL/key একইভাবে সেট করতে হতে পারে। ব্যবসার মূল তথ্য ও অ্যাপের db.settings Cloud payload-এ সিঙ্ক হয়।
- একসঙ্গে একাধিক ডিভাইসে একই ডেটা সম্পাদনা করলে সর্বশেষ সম্পূর্ণ payload write প্রাধান্য পেতে পারে। এক সময়ে একটি ডিভাইসে বড় ধরনের Admin setup/edit করা ভালো।
- Live Supabase project-এ বাস্তব দুই-ডিভাইস পরীক্ষা ছাড়া production sync শতভাগ যাচাইকৃত বলা যায় না।
