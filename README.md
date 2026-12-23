# ERINOVA সেটআপ গাইড

## ১. Telegram Bot
1. Telegram-এ @BotFather খুলে `/newbot` দিন, টোকেনটি রাখুন।
2. নতুন বটে গিয়ে Start চেপে একটি মেসেজ পাঠান।
3. ব্রাউজারে `https://api.telegram.org/bot<TOKEN>/getUpdates` খুলুন; `chat.id`-ই আপনার Chat ID।

## ২. Netlify Deploy
Drag-and-drop করলে অর্ডার ফাংশন ঠিকমতো চলবে না। কম্পিউটার থেকে, Node.js ইনস্টল করে, এই ফোল্ডারে:

    npm install
    npx netlify-cli login
    npx netlify-cli deploy --prod

(অথবা ফোল্ডারটি GitHub-এ তুলে Netlify-তে Import করুন।)

## ৩. Environment Variables
Netlify → Project configuration → Environment variables-এ `TELEGRAM_BOT_TOKEN` ও `TELEGRAM_CHAT_ID` যোগ করে আবার deploy করুন। টোকেন কখনো index.html-এ লিখবেন না।

## ৪. পরিবর্তন করা
- **ছবি:** `images/p1.jpg`–`p7.jpg` (পণ্যের ক্রমানুসারে), 4:5 অনুপাত, একই নামে বদলান। লোগো: `images/logo.png`।
- **দাম:** `index.html` ও `netlify/functions/order.mjs` দুই জায়গার `P` তালিকায় একই দাম দিন।
- **ডেলিভারি চার্জ:** দুই ফাইলের `CHITTAGONG_DISTRICT_DELIVERY` ও `OUTSIDE_CHITTAGONG_DELIVERY` বদলান। `index.html`-এর ফুটারের লেখাও বদলান।
- **বিকাশ/নগদ ও যোগাযোগ:** `index.html`-এর `CFG` অংশে।

## ৫. চালুর আগে পরীক্ষা
মোবাইলে একটি আসল অর্ডার দিন; Telegram মেসেজ, দুই ধরনের ডেলিভারি চার্জ, COD/Full Advance ও রিফ্রেশের পর কার্ট দেখে নিন। প্রতিটি Transaction ID bKash/Nagad অ্যাপে মিলিয়ে তবেই অর্ডার নিশ্চিত করুন।
