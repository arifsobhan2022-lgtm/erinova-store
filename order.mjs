import { getStore } from '@netlify/blobs';
const CHITTAGONG_DISTRICT_DELIVERY = 80, OUTSIDE_CHITTAGONG_DELIVERY = 120;
const W = ['100g','250g','500g','1kg'];
const P = [['হোমমেড গ্রানোলা',220,520,980,1950],['প্রিমিয়াম খেজুর বরফি',0,380,700,1400],['হোমমেড পিনাট বাটার',0,300,600,1200],['হোমমেড চকলেট স্প্রেড',0,400,700,1400],['হোমমেড ভেজিটেবল নুডলস',0,300,600,1200],['জাফরান মিক্সড নাট পাউডার',0,400,750,1450],['হোমমেড প্রোটিন পাউডার',0,380,700,1380]];
const reply = (status, body) => Response.json(body, { status });
const bad = (error, status = 400) => reply(status, { ok: false, error });

export default async (req) => {
  if (req.method !== 'POST') return bad('অনুরোধটি গ্রহণযোগ্য নয়।', 405);
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!token || !chat) return bad('অর্ডার ব্যবস্থা এখনো চালু হয়নি।', 500);
  let d; try { d = await req.json(); } catch { return bad('তথ্য সঠিক নয়।'); }
  const t = (k, n) => String(d?.[k] ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const [name, phone, district, upazila, area, address, note] = [['name',60],['phone',14],['district',30],['upazila',60],['area',80],['address',300],['note',200]].map(a => t(...a));
  const txn = t('txn', 20).toUpperCase(), id = t('requestId', 40);
  if (!name || !district || !upazila || !area || !address) return bad('সব প্রয়োজনীয় তথ্য দিন।');
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone)) return bad('সঠিক মোবাইল নম্বর দিন।');
  if (!/^[A-Z0-9]{8,12}$/.test(txn)) return bad('সঠিক ট্রানজেকশন আইডি দিন।');
  if (!['bKash','Nagad'].includes(d.method) || !['cod','full'].includes(d.plan) || !/^[0-9a-f-]{36}$/.test(id)) return bad('তথ্য সঠিক নয়।');
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 21) return bad('ঝুলির তথ্য সঠিক নয়।');
  let sub = 0; const lines = [];
  for (const x of d.items) {
    const price = P[x?.i]?.[x.w + 1];
    if (!Number.isInteger(x.w) || !price || !Number.isInteger(x.q) || x.q < 1 || x.q > 20) return bad('ঝুলির তথ্য সঠিক নয়।');
    sub += price * x.q;
    lines.push(`- ${P[x.i][0]} | ${W[x.w]} | ${x.q}টি | একক ৳${price} | মোট ৳${price * x.q}`);
  }
  const fee = district === 'চট্টগ্রাম' ? CHITTAGONG_DISTRICT_DELIVERY : OUTSIDE_CHITTAGONG_DELIVERY;
  const total = sub + fee, adv = d.plan === 'full' ? total : fee;
  if (d.expected !== total) return bad('দাম হালনাগাদ হয়েছে। পেজটি রিফ্রেশ করে আবার দেখুন।', 409);
  const orderId = 'ERN-' + id.replace(/-/g, '').slice(0, 10).toUpperCase();
  try {
    // one transaction ID = one order
    const store = getStore({ name: 'orders', consistency: 'strong' }), key = 'txn-' + txn;
    const lock = await store.setJSON(key, { orderId, sent: false, at: Date.now() }, { onlyIfNew: true });
    if (!lock.modified) {
      const old = await store.get(key, { type: 'json' });
      if (old?.orderId !== orderId) return bad('এই ট্রানজেকশন আইডি আগে ব্যবহার করা হয়েছে।', 409);
      if (old.sent) return reply(200, { ok: true, orderId });
      if (Date.now() - old.at < 30000) return bad('অর্ডারটি পাঠানো হচ্ছে, একটু পরে চেষ্টা করুন।', 409);
    }
    const text = ['ERINOVA – নতুন অর্ডার','',`অর্ডার নম্বর: ${orderId}`,`ক্রেতার নাম: ${name}`,`মোবাইল নম্বর: ${phone}`,`জেলা: ${district}`,`উপজেলা / থানা: ${upazila}`,`এলাকা: ${area}`,`সম্পূর্ণ ঠিকানা: ${address}`,`নির্দেশনা: ${note || '-'}`,'','অর্ডারকৃত পণ্য:',...lines,'',`পণ্যের মোট মূল্য: ৳${sub}`,`ডেলিভারি চার্জ: ৳${fee}`,`সর্বমোট: ৳${total}`,`অগ্রিম পরিশোধ: ৳${adv}`,`বাকি COD: ৳${total - adv}`,`পেমেন্ট মাধ্যম: ${d.method}`,`Transaction ID: ${txn}`,'পেমেন্ট স্ট্যাটাস: পেমেন্ট যাচাইয়ের অপেক্ষায়','অর্ডার স্ট্যাটাস: নতুন অর্ডার গৃহীত',`তারিখ ও সময়: ${new Date().toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' })}`].join('\n');
    let sent = false;
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text }), signal: AbortSignal.timeout(8000) });
      sent = r.ok;
    } catch {}
    if (!sent) { await store.delete(key); return bad('অর্ডারটি পাঠানো যায়নি। আবার চেষ্টা করুন।', 502); }
    await store.setJSON(key, { orderId, sent: true }).catch(() => {});
    return reply(200, { ok: true, orderId });
  } catch (e) { console.error(e.message); return bad('সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 500); }
};
export const config = { path: '/api/order' };
