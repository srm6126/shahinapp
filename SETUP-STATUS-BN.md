# SHAHIN APP — Cloud Sync Implementation Status

এই build-এ Supabase RPC-ভিত্তিক shared JSON state, hashed Admin PIN, dealer PIN verification, session token, এবং ২.৫ সেকেন্ড polling sync যোগ করা হয়েছে। Cloud setup-এর জন্য একবার SQL migration চালাতে হবে এবং প্রথম Admin device থেকে Cloud Initialize করতে হবে।

বাস্তব Supabase project-এ SQL run বা live credentials দিয়ে end-to-end test করা হয়নি। তাই deploy করার পর প্রথমে backup নিয়ে test data দিয়ে Admin ও Dealer দুই ডিভাইসে পরীক্ষা করুন।
