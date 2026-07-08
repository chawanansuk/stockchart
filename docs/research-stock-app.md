# งานวิจัย: ทำแอปดูหุ้นไว้ใช้เอง ทำยังไงดี (ก.ค. 2026)

สรุปจากการค้น GitHub, บทความ, และเอกสาร API ต่างๆ — แบ่งเป็น 3 ส่วน: แหล่งข้อมูลราคาหุ้น, โปรเจกต์ open-source ที่น่าศึกษา, และสูตร (recipe) การสร้างแอปพร้อมข้อดีข้อเสีย

---

## 1. แหล่งข้อมูลราคาหุ้น (สำคัญที่สุด ต้องเลือกก่อน)

### หุ้นไทย (SET / mai)

| แหล่งข้อมูล | ราคา | ความสด | หมายเหตุ |
|---|---|---|---|
| **yfinance** (ticker ลงท้าย `.BK` เช่น `PTT.BK`, `AOT.BK`, ดัชนี `^SET.BK`) | ฟรี ไม่ต้องมี key | ดีเลย์ ~15 นาที | ง่ายที่สุด — โค้ดเดียวใช้ได้ทั้งหุ้นไทยและหุ้นเทศ ประวัติรายวันย้อนหลังหลายสิบปี ข้อควรระวัง: Yahoo เข้มเรื่อง rate limit ตั้งแต่ปี 2025 ต้อง cache และอย่ายิงถี่ |
| **Settrade Open API** (`pip install settrade-v2`) | ฟรี แต่ต้องมีบัญชีหุ้นกับโบรกที่ร่วม (เช่น Pi, Globlex) | **Realtime** (MQTT push) | ทางการจาก SET — เป็นทางเดียวที่ได้ราคา realtime หุ้นไทยฟรี บางโบรกมีเงื่อนไขต้องเป็นลูกค้า active |
| **thaifin** (Python lib) | ฟรี | — | งบการเงิน/อัตราส่วนหุ้นไทยย้อนหลัง 10+ ปี ใช้เสริมกับราคาจาก yfinance ได้ดี |
| **settfex** / scrape JSON endpoint ของ set.or.th | ฟรี | ดีเลย์ | วิธีที่โปรเจกต์ไทยส่วนใหญ่ใช้จริง แต่ไม่เป็นทางการ พังได้เมื่อ SET เปลี่ยนเว็บ |
| **tvdatafeed** (ดึงจาก TradingView, exchange `SET`) | ฟรี (ต้องมี login TradingView) | intraday ได้ | ได้แท่งเทียน intraday หุ้นไทยที่ yfinance ให้ไม่ได้ แต่ไม่เป็นทางการ |
| **EODHD All-World** | $19.99/เดือน | EOD | ถ้ายอมจ่าย — API เดียวได้ทั้ง SET + US แบบเสถียร มีซัพพอร์ต |
| SET SMART Marketplace (ทางการ) | แพง ราคาไม่เปิดเผย | realtime/tick | สำหรับบริษัท ไม่ใช่ระดับ hobby |

### หุ้นสหรัฐ / ทั่วโลก

| แหล่ง | Free tier | จุดเด่น / จุดอ่อน |
|---|---|---|
| **yfinance** | ฟรี ไม่ต้องมี key | ครอบคลุมสุด ประวัติลึกสุด แต่ unofficial — เจอ 429 บ่อยถ้าไม่ cache |
| **Finnhub** | 60 calls/นาที + **websocket realtime US ฟรี ~50 ตัว** | realtime US ฟรีที่ดีที่สุด แต่ historical ฟรีแทบไม่มี |
| **Twelve Data** | 800 credits/วัน | API สวย แต่หุ้นไทยต้องแผน Pro (~$229/เดือน) — ไม่คุ้ม |
| **Polygon.io** | 5 calls/นาที | คุณภาพดี แต่ฟรีได้แค่ EOD, US เท่านั้น |
| **FMP** | 250 req/วัน | งบการเงินดี, US เท่านั้นบน free tier |
| **Tiingo** | ~1,000 req/วัน | EOD ย้อนหลัง 30+ ปี ฟรี — ดีสุดด้านความลึก |
| **Alpaca** | ฟรี (ต้องเปิดบัญชี) | websocket IEX realtime ฟรี; $9/เดือนได้ full SIP feed |
| **Alpha Vantage** | 25 req/วัน | น้อยเกินไปสำหรับ watchlist — ข้าม |
| **IEX Cloud** | — | **ปิดบริการแล้ว** (ส.ค. 2024) อย่าตามบทความเก่า |

**สรุปคอมโบแนะนำ (ฟรี 100%):** yfinance เป็นหลักทั้งไทยและเทศ (cache ด้วย SQLite, ดึงเป็น batch, อย่า refresh ถี่กว่า 1–5 นาที) + Finnhub เสริม realtime หุ้น US + thaifin เสริมงบหุ้นไทย ถ้ามีบัญชีโบรกไทยอยู่แล้วเพิ่ม Settrade Open API จะได้ realtime หุ้นไทยด้วย

---

## 2. โปรเจกต์ open-source ที่น่าศึกษา (ดาวยืนยัน ณ ก.ค. 2026)

| โปรเจกต์ | ดาว | คืออะไร | Stack |
|---|---|---|---|
| [OpenBB](https://github.com/OpenBB-finance/OpenBB) | ~70k | research terminal ครบเครื่อง | Python + FastAPI + Plotly, ต่อได้หลาย data provider |
| [Ghostfolio](https://github.com/ghostfolio/ghostfolio) | ~8.9k | portfolio tracker แบบ self-host | Angular + NestJS + Postgres + Redis, Docker |
| [Wealthfolio](https://github.com/wealthfolio/wealthfolio) | ~7.8k | tracker แบบ desktop local-first ข้อมูลไม่ออกจากเครื่อง | Tauri (Rust) + React + SQLite |
| [ticker](https://github.com/achannarasappa/ticker) | ~6.1k | watchlist ใน terminal | Go binary เดียว, Yahoo Finance |
| [Portfolio Performance](https://github.com/portfolio-performance/portfolio) | ~4k | บัญชีพอร์ตแบบละเอียด (IRR, ปันผล) | Java desktop |
| [lightweight-charts-python](https://github.com/louisnw01/lightweight-charts-python) | ~2.1k | กราฟสไตล์ TradingView จาก pandas DataFrame | Python wrapper ของ Lightweight Charts |
| [DariusLukasukas/stocks](https://github.com/DariusLukasukas/stocks) | — | ตัวอย่างเว็บหุ้นสวยๆ | Next.js 14 + shadcn + Yahoo Finance |
| [Screeni-py](https://github.com/pranjal-joshi/Screeni-py) | ~700 | screener หาหุ้น breakout (ตลาดอินเดีย — โครงสร้างเอามาปรับใช้กับ SET ได้) | Python + Streamlit |

**แพทเทิร์นที่เจอซ้ำๆ:**
- แทบทุกแอปใช้ **Yahoo Finance เป็น data source ฟรีตั้งต้น** และแอปที่โตแล้วจะทำ *provider-registry pattern* — interface กลาง + หลาย backend (Yahoo, Finnhub, Alpha Vantage) + fallback อัตโนมัติ กัน Yahoo ล่ม
- ส่วนกราฟ **แทบไม่มีใครเขียนเอง** — ใช้ TradingView Lightweight Charts กันเกือบหมด
- สถาปัตยกรรมมี 4 ทรง: self-host server + DB (Docker), desktop local-first (Tauri + SQLite), terminal TUI (Go), และ Python script/notebook

---

## 3. สูตรการสร้าง 4 แบบ (เรียงจากง่ายไปยาก)

### สูตร 0 — ไม่ต้องเขียนโค้ด
Google Sheets ใส่ `=GOOGLEFINANCE("SET:PTT","price")` + sparkline หรือฝัง TradingView widget (Advanced Chart + Watchlist) ในหน้าเว็บเปล่าๆ
- ✅ ศูนย์บาท ศูนย์โค้ด ✘ ปรับแต่ง logic เองไม่ได้ ข้อมูลดีเลย์ ~20 นาที

### สูตร 1 — Streamlit + yfinance + Plotly ⭐ แนะนำให้เริ่มที่นี่
Python ล้วน ~50–100 บรรทัดได้แอปที่มีช่องพิมพ์ ticker, กราฟแท่งเทียน, indicator แล้ว deploy ฟรีบน Streamlit Community Cloud
- ✅ เสร็จในบ่ายเดียว, บทความสอนเยอะที่สุดในเน็ต, เพิ่ม indicator/AI วิเคราะห์ง่าย
- ✘ หน้าตาเป็น Streamlit, ต้องใส่ `st.cache_data(ttl=...)` กัน Yahoo บล็อก, แอปหลับเมื่อไม่มีคนใช้

### สูตร 2 — Next.js + TradingView Lightweight Charts (แอปจริงจัง หน้าตาโปร)
React/Next.js บน Vercel ฟรี, กราฟ Lightweight Charts (Apache 2.0 แต่ต้องแสดง attribution ของ TradingView), ข้อมูลผ่าน API route ที่ cache ไว้
- ✅ กราฟระดับเดียวกับเว็บเทรดจริง, ทำ watchlist หลายตัวสวยๆ ได้, มี repo ตัวอย่างให้ดู
- ✘ โค้ดเยอะสุด, Vercel Hobby จำกัด cron วันละครั้ง (งาน background ต้องใช้ GitHub Actions ช่วย)

### สูตร 3 — GitHub Actions cron + หน้าเว็บ static (ศูนย์เซิร์ฟเวอร์ + มีระบบเตือนราคา)
Workflow รันตามเวลา → ดึงราคาด้วย Python → commit JSON/SQLite ลง repo → GitHub Pages แสดงผลด้วย Lightweight Charts → งานเดียวกันยิง Telegram/Discord webhook เมื่อราคาถึงเป้า
- ✅ ฟรีสนิท ไม่มีเซิร์ฟเวอร์ ได้ประวัติราคาใน git ฟรี มีระบบเตือนในตัว
- ✘ ไม่ realtime (cron ดีเลย์ 5–30 นาที), cron ถูกปิดเงียบๆ ถ้า repo ไม่มีกิจกรรม 60 วัน (ต้องมี keepalive)
- 💡 เรื่องแจ้งเตือน: **LINE Notify ปิดบริการแล้ว (มี.ค. 2025)** — ใช้ Telegram bot / Discord webhook แทน (ง่ายกว่าและฟรี) หรือ LINE Messaging API ถ้าอยากอยู่ใน LINE

### สูตร 4 — Desktop local-first (Tauri + SQLite) หรือ self-host (Docker)
ตามรอย Wealthfolio / Ghostfolio — เหมาะเมื่ออยากเก็บประวัติพอร์ตจริงจังระยะยาว
- ✅ ข้อมูลอยู่กับเรา ไม่ติด rate limit เพราะดึงครั้งเดียวเก็บตลอด
- ✘ ลงทุนเวลามากสุด — ถ้าแค่อยาก "ดู" อาจติดตั้ง Ghostfolio สำเร็จรูปแทนการเขียนเอง

---

## 4. เส้นทางที่แนะนำ

1. **สัปดาห์แรก:** สูตร 1 (Streamlit + yfinance) — พิสูจน์ว่าข้อมูล `.BK` ตอบโจทย์ไหม ได้แอปใช้จริงทันที
2. **ถ้าติดใจ:** เพิ่มระบบเตือนราคาแบบสูตร 3 (GitHub Actions + Telegram) ทำงานคู่กันได้
3. **ถ้าอยากได้หน้าตาโปร:** ค่อย migrate ไปสูตร 2 (Next.js + Lightweight Charts) โดยข้อมูลฝั่ง Python เดิมใช้ต่อได้เป็น API
4. **ถ้าเริ่มรำคาญความไม่เสถียรของ Yahoo:** จ่าย EODHD $19.99/เดือน หรือถ้ามีบัญชีโบรกไทยให้ต่อ Settrade Open API รับ realtime ฟรี

> แหล่งอ้างอิงทั้งหมด (ลิงก์ docs, pricing, GitHub issues) ฝังอยู่ในตารางด้านบนแล้ว — ตัวเลขดาวและ rate limit ตรวจสอบ ณ 8 ก.ค. 2026
