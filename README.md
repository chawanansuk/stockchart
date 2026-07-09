# StockChart

แอปดูหุ้นส่วนตัว — watchlist + กราฟแท่งเทียน สำหรับหุ้นไทย (SET) และหุ้นสหรัฐ

## ฟีเจอร์

- Watchlist ราคา + การเปลี่ยนแปลง รีเฟรชอัตโนมัติทุก 1 นาที (บันทึกใน localStorage)
- ค้นหา/เพิ่ม/ลบหุ้นได้ (หุ้นไทยใช้รูปแบบ `PTT.BK`, ดัชนี `^SET.BK`)
- กราฟแท่งเทียน + วอลุ่ม (TradingView Lightweight Charts) ช่วงเวลา 1D ถึง MAX, intraday ถึงระดับ 5 นาที
- เส้น SMA 20/50 เปิด-ปิดได้ (เฉพาะกราฟรายวันขึ้นไป)
- Mobile-first, dark theme

## สถาปัตยกรรม

- **Next.js (App Router)** — หน้าเว็บ + API routes
- **ชั้นข้อมูล** (`lib/`): Yahoo Finance เป็นหลัก (`lib/yahoo.ts`), set.or.th เป็น fallback หุ้นไทย (`lib/setth.ts`), in-memory TTL cache (`lib/cache.ts`)
- ราคาหุ้นไทยดีเลย์ ~15 นาที — ใช้เพื่อการติดตามส่วนตัวเท่านั้น

## รัน

```bash
npm install
npm run dev    # http://localhost:3000
```

## ตรวจสุขภาพแหล่งข้อมูลหลัง deploy

เปิด `/api/probe` — จะทดสอบดึง PTT.BK + AAPL จาก Yahoo และ fallback set.or.th จาก IP ของเซิร์ฟเวอร์จริง
(ที่มา: Yahoo เข้มกับ datacenter IP บางเจ้า — ดูผลการทดสอบใน `docs/phase0-results.md`)

## เอกสาร

- `docs/research-stock-app.md` — งานวิจัยเปรียบเทียบแนวทาง/แหล่งข้อมูล/โปรเจกต์ตัวอย่าง
- `docs/phase0-results.md` — ผลพิสูจน์แหล่งข้อมูลจริงบน GitHub Actions
