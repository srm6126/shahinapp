# SHAHIN APP — Supabase Database Setup নির্দেশনা

এই নির্দেশনাটি `supabase/shahin_cloud_sync.sql` ফাইলের উপর ভিত্তি করে লেখা। SQL ফাইলটি **একবার** Run করলেই Admin ও Dealer সব ডিভাইসে একই ডেটাবেস ব্যবহার করতে পারবে।

> ⚠️ গুরুত্বপূর্ণ: এই ফাইল চলমান Cloud ডেটা স্বয়ংক্রিয়ভাবে মুছে না। `shahin_cloud_bootstrap` ফাংশন Admin PIN ইতিমধ্যে সেট থাকলে `Cloud already initialized` এরর দিয়ে থেমে যায়, তাই ভুল করে পুরোনো ডেটা প্রতিস্থাপিত হবে না।

---

## ১. যা যা তৈরি হয়

| Object | ধরন | কাজ |
|---|---|---|
| `public.shahin_cloud_state` | টেবিল | পুরো অ্যাপের ডেটা এক JSONB payload-এ (পণ্য, DSR, Entry, খরচ, সেটিংস, ব্যানার, ইতিহাস) + `revision` |
| `public.shahin_cloud_admin` | টেবিল | Admin PIN-এর bcrypt hash (pgcrypto) |
| `public.shahin_cloud_sessions` | টেবিল | লগইন সেশন টোকেনের SHA-256 hash, role, মেয়াদ |
| `shahin_cloud_bootstrap(p_pin, p_payload)` | RPC | প্রথমবার Admin PIN সেট + প্রথম ডেটা আপলোড |
| `shahin_cloud_login_pin(p_pin)` | RPC | Admin/Dealer PIN যাচাই করে টোকেন দেয় |
| `shahin_cloud_read(p_token)` | RPC | টোকেন দিয়ে সর্বশেষ payload + revision পড়ে |
| `shahin_cloud_write(p_token, p_payload)` | RPC | টোকেন দিয়ে payload সংরক্ষণ করে revision বাড়ায় |

নিরাপত্তা: তিনটি টেবিলেই RLS চালু এবং `anon`/`authenticated`-এর সরাসরি অ্যাক্সেস বাতিল (`revoke`), তাই শুধু উপরের RPC দিয়েই ডেটা পড়া/লেখা সম্ভব। ফ্রন্টএন্ডে শুধু **publishable/anon key** থাকে — কোনো `service_role` বা secret key কোথাও নেই।

---

## ২. ধাপে ধাপে Setup

1. https://supabase.com এ আপনার প্রজেক্ট খুলুন (Dashboard)।
2. বাম মেনু থেকে **SQL Editor** → **New query**।
3. `supabase/shahin_cloud_sync.sql` ফাইলের **পুরো** কনটেন্ট কপি করে পেস্ট করুন।
4. **Run** চাপুন। সফল হলে কোনো এরর আসবে না (একাধিকবার Run করলেও নিরাপদ — সব `if not exists`)।
5. **Project Settings → API** থেকে নিন:
   - **Project URL** → `https://xxxx.supabase.co`
   - **Publishable key** (`sb_publishable_...`) অথবা **anon public key**
   - ⚠️ `service_role` key কোথাও বসাবেন না — সেটি frontend-এর জন্য নয়।

## ৩. অ্যাপে URL ও Key বসানো (বিদ্যমান Settings ব্যবহার করে)

1. অ্যাপ খুলুন → Admin PIN (`612600`) দিয়ে লগইন করুন।
2. **সেটিংস → ১১. অ্যাপ ও সিস্টেম** সেকশনে যান।
3. **Supabase Project URL** ও **Publishable / anon key** বসিয়ে **পরিবর্তন সংরক্ষণ** চাপুন।
   - এটি ব্রাউজারের `shahin_cloud_config`-এ সংরক্ষিত হয় এবং অন্য ডিভাইসেও একইভাবে বসাতে হবে (অথবা ডিফল্ট মান আগেই দেওয়া আছে)।
4. **Cloud Initialize / প্রথম ডেটা আপলোড** চাপুন — শুধুমাত্র **প্রথমবার**, যে ডিভাইসে সঠিক Admin ডেটা আছে সেখানে।
   - Cloud আগেই চালু থাকলে এই বাটন এরর দেবে, ডেটা মুছবে না।
5. এরপর অন্য ডিভাইসে শুধু **PIN দিয়ে লগইন** করলেই সব ডেটা চলে আসবে।

## ৪. Dealer PIN

- Dealer তৈরি/সম্পাদনা হয় **অ্যাকাউন্ট** পেজ থেকে; PIN থাকে Cloud payload-এর `dealers`-এ।
- Dealer PIN বদলাতে **সেটিংস → ১০. নিরাপত্তা ও ইতিহাস** ব্যবহার করুন; অন্য ডিভাইসে কার্যকর করতে আগে Admin Cloud Login থাকতে হবে।
- Dealer Settings-এ ঢুকতে পারে না (role guard), শুধু অনুমতি অনুযায়ী পেজ দেখে/সম্পাদনা করে।

## ৫. পুরোনো Local ডেটা Cloud-এ নেওয়া (ঐচ্ছিক, সতর্কতার সাথে)

1. যে ডিভাইসে পুরোনো সঠিক ডেটা আছে সেখানে Admin লগইন করুন।
2. **সেটিংস → ১১** সেকশনে "এই ডিভাইসের পুরোনো Local Data Cloud-এ পাঠান" চাপুন।
3. এটি **বর্তমান Cloud ডেটা প্রতিস্থাপন করবে** — তাই বাটনটি চাপার আগে বর্তমান Cloud ডেটার JSON Backup স্বয়ংক্রিয়ভাবে ডাউনলোড হবে। ব্যাকআপ ফাইলটি সংরক্ষণ করুন।
4. অন্য কোনো ডিভাইসে এই বাটন চাপবেন না।

## ৬. কাজ করছে কি না যাচাই

- **ডিভাইস A**: Admin লগইন → একটি খরচ বা এন্ট্রি যোগ করুন।
- **ডিভাইস B** (আলাদা ফোন/ব্রাউজার): একই Admin PIN দিয়ে লগইন → ~২.৫ সেকেন্ডের মধ্যে পরিবর্তন দেখা যাবে (polling)।
- **ডিভাইস C**: Dealer PIN দিয়ে লগইন → একই ডেটা দেখা যাবে।
- সেটিংস → ১১-এ `Cloud session active · revision N` দেখালে সিঙ্ক চালু আছে।

## ৭. সমস্যা হলে

| লক্ষণ | কারণ / সমাধান |
|---|---|
| `Cloud Login প্রস্তুত নয়` | URL/key ভুল বা SQL Run হয়নি → ধাপ ২ ও ৩ আবার করুন |
| `Session expired; login again` | ৩০ দিনের মেয়াদ শেষ বা টোকেন মুছে গেছে → আবার PIN লগইন |
| `Cloud already initialized` | Cloud আগেই সেটআপ করা; ডেটা মুছবেন না, শুধু লগইন করুন |
| পরিবর্তন অন্য ডিভাইসে আসছে না | দুই ডিভাইসেই একই URL/key আছে কি না দেখুন; ট্যাব foreground-এ রাখুন |
| একই সময়ে দুই ডিভাইসে সম্পাদনা | সর্বশেষ Save কার্যকর হয় (last-write-wins) — গুরুত্বপূর্ণ কাজের আগে রিফ্রেশ করুন |

## ৮. সীমাবদ্ধতা (জেনে রাখুন)

- PIN ভুল হলে সার্ভার-সাইড rate limit নেই; PIN ৬–১২ সংখ্যার এবং গোপন রাখা জরুরি।
- Cloud payload-এ Dealer PIN প্লেইন টেক্সটে থাকে, তাই লগইন করা যেকোনো ব্যবহারকারী প্রযুক্তিগতভাবে তা দেখতে পারে। ভিন্ন ভিন্ন শক্ত PIN ব্যবহার করুন।
- এই সেটআপ Supabase-এর Free প্ল্যানে 충분; প্রজেক্ট pause হয়ে গেলে Dashboard থেকে Resume করতে হবে।

---

## 🔄 v10 আপডেট — একবারই চালাতে হবে (ডেটা মুছবে না)

Cloud Sync ও নতুন ডিভাইসে মোবাইল+PIN লগইন ঠিক করতে `supabase/shahin_cloud_sync.sql` ফাইলটি
আবার Supabase → **SQL Editor** এ পেস্ট করে **Run** করুন।

এই স্ক্রিপ্ট শুধু নতুন/উন্নত Function যোগ করে (`create or replace`), কোনো টেবিল ড্রপ করে না,
কোনো পুরোনো ডেটা মুছে না। এতে যোগ হয়:

1. `shahin_cloud_login_account(p_mobile, p_pin)` — নতুন ডিভাইসে মোবাইল+PIN দিয়ে Admin/Dealer লগইন।
   Cloud-এর অ্যাকাউন্ট দিয়েই যাচাই হয়, তাই Local ডেটা খালি থাকলেও সব দেখা যায়।
2. `shahin_cloud_register(p_name, p_mobile, p_pin)` — নতুন Dealer আবেদন সরাসরি Cloud-এ Pending হিসেবে জমা হয়,
   ফলে Admin অন্য ডিভাইসে লগইন করেও আবেদনটি দেখতে পান।
3. Admin Settings থেকে PIN বদলালে Cloud-এর PIN hash নিজে থেকেই আপডেট হয়।

চালানোর পর যাচাই: Supabase → **Database → Functions** এ তিনটি নাম দেখা যাবে —
`shahin_cloud_login_account`, `shahin_cloud_register`, `shahin_cloud_login_pin`।

> নতুন ফাংশন চালু না হওয়া পর্যন্ত অ্যাপ আগের `shahin_cloud_login_pin` দিয়েই কাজ করবে (Admin লগইন ঠিক থাকবে),
> কিন্তু নতুন ডিভাইসে Dealer লগইন ও Dealer Registration Cloud-এ যাওয়ার জন্য অবশ্যই স্ক্রিপ্টটি একবার চালাতে হবে।
