# Phase 0: ผลตรวจสอบแหล่งข้อมูล (9 ก.ค. 2026)

รันจริงบน GitHub Actions (ubuntu-latest, cloud IP) — [run #1](https://github.com/chawanansuk/stockchart/actions/runs/29022603136)
เวลาที่รัน: 20:46 น. เวลาไทย (ตลาดไทยปิดแล้ว, ตลาดสหรัฐเพิ่งเปิด)

## คำตัดสิน: ✅ ผ่านทุกข้อ — เดินหน้า Phase 1 ได้

| ด่านทดสอบ | ผล | หลักฐาน |
|---|---|---|
| A. Yahoo chart API จาก cloud IP (ดิบ ไม่ผ่าน lib) | ✅ 200 ทุก request | PTT.BK รายวัน 246 แท่ง/ปี, intraday 15 นาที 131 แท่ง/5วัน, **1 นาที 391 แท่ง/วัน** |
| B. ไลบรารี yfinance (v1.5.1) | ✅ ทำงานครบ | ประวัติ 1 ปี + ปันผล + intraday + fast_info (THB, SET) |
| C. ดึงชุด 15 ตัว (ไทย 10 + US 5) พร้อมกัน | ✅ 15/15 ใน 1.3 วิ | ไม่เจอ rate limit เลย |
| D. Fallback: set.or.th public JSON API | ✅ 200 + ข้อมูลจริง | `/api/set/stock/PTT/info` ให้ last/prior/floor/ceiling, `/api/set/index/SET/info` ให้ดัชนี |

## ข้อสังเกตสำคัญ

1. **ราคาตรงกันสองแหล่ง** — PTT ปิด 37.00 บาท เท่ากันทั้ง Yahoo และ set.or.th, ดัชนี SET 1,608.30 ตรงกัน → เชื่อถือได้
2. **หุ้น US แทบ realtime** — `regularMarketTime` ของ AAPL ตรงกับเวลาที่รันเป๊ะ (ตลาดเปิดอยู่)
3. **ราคาหุ้นไทยอัปเดตถึงราคาปิด ATC** (16:36 น.) ครบถ้วน — วัดดีเลย์ระหว่างวันยังไม่ได้เพราะรันหลังตลาดปิด
4. **โบนัสที่ไม่คาดคิด:** set.or.th ใช้งานได้จาก cloud IP ตรงๆ (แค่ต้องแวะ landing page เอา cookie ก่อน) → มี fallback หุ้นไทยที่เป็นข้อมูลจากตลาดโดยตรง

## ข้อจำกัดของผลทดสอบ (พูดตรงๆ)

- ทดสอบครั้งเดียว จาก IP ของ GitHub Actions (Azure) — **ยังไม่พิสูจน์ IP ของ Vercel (AWS)** ถ้า Phase 1 deploy บน Vercel ต้องยิงทดสอบซ้ำจากที่นั่นหนึ่งครั้ง
- การบล็อกของ Yahoo มักเกิดจาก**ปริมาณสะสม** ไม่ใช่ครั้งแรก → สถาปัตยกรรมยังต้องมี cache + fallback ตามแผนเดิม
- ดีเลย์ระหว่างชั่วโมงตลาดไทยยังไม่ได้วัดจริง (คาดว่า ~15 นาทีตามสเปก Yahoo) — วัดได้ตอนตลาดเปิดครั้งหน้า

## ผลต่อการออกแบบ Phase 1

- ✅ ใช้ Yahoo เป็นแหล่งหลัก (ไทย `.BK` + US) ผ่านชั้น data provider ที่มี cache
- ✅ ใส่ set.or.th เป็น fallback provider ตัวที่สองสำหรับหุ้นไทยตั้งแต่แรก (โครงสร้างรองรับแล้วค่อยเปิดใช้)
- ✅ กราฟ intraday ทำได้จริงถึงระดับ 1 นาที — ไม่ต้องจำกัดตัวเองที่กราฟรายวัน
- ⚠️ deploy ครั้งแรกบน Vercel ให้รัน probe ซ้ำจาก API route หนึ่งครั้งก่อนถือว่าเสถียร

ข้อมูลดิบฉบับเต็ม: [`phase0-results.json` artifact ของ run](https://github.com/chawanansuk/stockchart/actions/runs/29022603136/artifacts/8200028263)
