# ยังรอด (Yang Rod) — คู่มือสำหรับ Claude Code

> **ถ้าขัดกัน ให้ยึด `docs/V2-DECISIONS.md`** (การตัดสินใจ v2 วันที่ 2 ธ.ค. 2026: คำว่า "ตุย", หลายหมวด, บัตรตุยฟรี, ฟีดแก๊ง, Pro หัวหน้าแก๊ง)

## วิธีทำงานกับเจ้าของโปรเจกต์
- **ตอบเป็นภาษาไทยเสมอ** ศัพท์เทคนิคใช้ภาษาอังกฤษได้
- เจ้าของ (Tossapon) เขียนโค้ดไม่คล่อง: อธิบายสั้น ๆ ว่าทำอะไรไปและทำไม ก่อนแก้ไฟล์ใหญ่ให้บอกแผนก่อน 2–3 บรรทัด
- ทดสอบด้วย **iPhone ผ่าน Expo Go** (เครื่องพัฒนาเป็น Windows ARM — ไม่มี Android emulator / iOS simulator)
- ทำทีละฟีเจอร์เล็ก ๆ เสร็จแล้ว `git add . && git commit -m "..." && git push` ทุกครั้งที่ใช้งานได้
- ห้ามใส่ API key / secret ในโค้ด ใช้ไฟล์ `.env` (อยู่ใน `.gitignore` — ห้าม commit, ตัวอย่างชื่อตัวแปรอยู่ใน `.env.example`) และ `EXPO_PUBLIC_` เฉพาะค่าที่เปิดเผยได้
- **Supabase key (ชื่อใหม่ publishable/secret แทน anon/service_role):** แอปใช้ได้แค่ `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`) คู่กับ RLS · **ห้ามใช้ secret key (`sb_secret_...`) ในแอปเด็ดขาด** (ข้าม RLS ได้ทั้งหมด) — ใช้ได้เฉพาะใน Edge Function ผ่าน Supabase secrets
- ห้ามรัน `npm audit fix --force`
- **Expo รันได้ทีละ 1 ตัวเท่านั้น:** ถ้าต้องรีสตาร์ต (เช่น `npx expo start --clear`) ให้ปิด `expo start` ตัวเก่า**ทุกตัว**ก่อนเสมอ แล้วเช็กว่าพอร์ต 8081 ว่าง ก่อนเริ่มตัวใหม่ — ห้ามมี `expo start` รันซ้อนกันเกิน 1 ตัว (ตัวที่สองจะไปพอร์ตอื่น ทำให้ QR/iPhone ต่อผิดตัว)

## แอปนี้คืออะไร
แอป "แก๊ง" ที่คอยเช็กว่าเพื่อน **ยังรอดจาก ___ อยู่ไหม** (ยังรอด / วิ่ง / ตื่นเช้า ฯลฯ)
- **คำในแอป: เลิกใช้คำว่า "ตาย" ทั้งแอป ใช้ "ตุย" แทน** (สแลง อ่านเป็นมุก ปลอดภัยกว่าตอนรีวิว Store)
  - ปุ่มหลัก **"ยังรอด"** → หลังกด **"รอดแล้ว · N วันติด"** · หมวดหลักชื่อ **"ยังรอด"** (category id `alive` เดิม)
  - ตอบว่าไม่ได้ทำ = **"ตุย"** · หายเงียบ = **"หายไป N วัน"** · ข้อความสนุก ๆ ใช้ "ตุยเย่ส์" ได้
- กดปุ่ม "ยังรอด" วันละครั้ง + ตอบหมวดอื่น ("[ทำ]แล้ว" / "ตุย") ครั้งเดียวต่อหมวดต่อวัน นับให้**ทุกแก๊งในหมวดนั้น** → ได้ XP + การ์ดมีมไว้แชร์ IG Story / TikTok / LINE
- แก๊ง (ส่วนตัวเท่านั้นใน v1) เป็น **ฟีดมินิโซเชียล**: เห็นสถานะกัน, โพสต์อัตโนมัติจาก "ยังรอดบอท" (ทำแล้ว/ตุย/เลเวลอัป/หายไป N วัน + มุก), แชร์การ์ดเข้าแก๊ง, รีแอ็กชัน 3 แบบ (ไฟ / ตายแล้ว / ฮา) ยังไม่มีคอมเมนต์
- มี Streak (หลัก + รายหมวด) + บัตรตุยฟรีสัปดาห์ละใบ, Level/Rank แบบเกมออนไลน์, Badge, ตารางอันดับรายสัปดาห์
- กลุ่มเป้าหมาย: วัยรุ่น–วัยทำงานไทย โทนสนุก แต่หมวด "ยังรอด" ต้องสุภาพ/กึ่งจริงจังเสมอ

## Stack
- Expo (SDK 58) + React Native + **TypeScript** + Expo Router (หน้าจออยู่ใน `src/app/`)
- Animation: `react-native-reanimated` · Haptics: `expo-haptics`
  - **โปรเจกต์เปิด React Compiler ไว้** (`app.json` → `experiments.reactCompiler`): ทุกที่ที่ใช้ Reanimated shared value ต้องใช้ `.get()` / `.set()` เท่านั้น **ห้ามใช้ `.value`** (ทั้งอ่านและเขียน ทั้งใน component, `useEffect` และใน `useAnimatedStyle`/worklet) — ใช้ `.value` แล้ว animation จะไม่ทำงานแบบเงียบ ๆ ไม่มี error
- การ์ด: `expo-image-picker`, `react-native-view-shot`, `expo-sharing`
- Backend (เริ่ม Milestone 3): **Supabase** (Auth, Postgres + RLS, Edge Functions, Cron) · client: `src/lib/supabase.ts` (`getSupabase()`)
  - Migration อยู่ใน `supabase/migrations/*.sql` (เรียงตามชื่อ) · **ทดสอบ SQL + RLS ในเครื่องด้วย `npm run test:db`** (PGlite — `supabase/tests/check-rls.mjs`) ก่อนส่งให้เจ้าของรันทุกครั้ง และเพิ่มกรณีทดสอบเมื่อเพิ่มตาราง/นโยบาย
  - **Supabase CLI ใช้บน Surface (เครื่องพัฒนา Windows ARM) ไม่ได้** — Smart App Control บล็อก `supabase.exe` → **ใช้ Supabase Dashboard → SQL Editor** รัน migration แทน (ห้ามพยายามปิด/เลี่ยงการบล็อก)
  - **migration ที่รันแล้วห้ามแก้ไฟล์เดิม** — สร้างไฟล์ใหม่เสมอ และบันทึกใน `supabase/APPLIED.md` ทุกครั้งที่เจ้าของรันเสร็จ (ไฟล์ไหน วันไหน ผลอะไร)
- Push: `expo-notifications`
- ซื้อในแอป (Milestone 6): **RevenueCat** (`react-native-purchases`) — ต้องใช้ development build ผ่าน EAS ไม่ใช่ Expo Go
- Build/ส่ง Store: EAS Build + EAS Submit

## Design (ต้องทำให้ตรง)
ไฟล์ดีไซน์อยู่ใน `design/*.dc.html` (HTML mockup จาก Claude Design) — **อ่านไฟล์ของหน้านั้นก่อนสร้างหน้าจอทุกครั้ง** ใช้เป็นแบบเรื่อง layout, ข้อความ, สี, ขนาด (ไม่ต้อง copy โค้ด HTML)

| ดีไซน์ | หน้าในแอป | Route |
|---|---|---|
| Signup.dc.html | เลือกช่องทางสมัคร | `/(auth)/signup` |
| SignupProfile.dc.html | ยืนยันรูป/ชื่อ + PDPA consent | `/(auth)/profile-setup` |
| HomeV2.dc.html | **วันนี้ (v2, ใช้แทน Main)**: ปุ่มใหญ่ "ยังรอด" + การ์ด "หมวดอื่นวันนี้" (ปุ่ม [ทำ]แล้ว / ตุย ต่อหมวด แตะเพื่อเปลี่ยนใจได้ภายในวัน) + การ์ดเพื่อนหาย "แซวเลย" · กดสำเร็จ = ปุ่มยุบ-เด้ง + วงแหวน + ประกาย ~650ms แล้วไปหน้าสะสมโหมดฉลอง · กดซ้ำ = ส่าย + สั่นเตือน | `/(tabs)/index` |
| Main.dc.html | หน้าวันนี้ v1 (อ้างอิงเท่านั้น) | – |
| Card.dc.html | แต่งการ์ด + แชร์ (modal, ไม่มี tab bar) | `/card` |
| GangFeed.dc.html | **แก๊ง (v2, ใช้แทน Gang)**: ฟีดมินิโซเชียล — หัว (ชื่อแก๊ง กดสลับ, "ส่วนตัว · X/10 คน · หมวด · มุก", ปุ่มชวน), แถวสมาชิกแบบ story (lime ทำแล้ว / เทา ยังไม่ตอบ / coral กระพริบ หาย / ส้มจาง ตุย / ทอง หัวหน้า Pro), แชร์การ์ดเข้าแก๊ง, โพสต์บอท + รีแอ็กชัน 3 แบบ, เมนู รายงาน/ซ่อน/บล็อก (M4-2) | `/(tabs)/gang` |
| Gang.dc.html | หน้าแก๊ง v1 (ใช้อยู่จนถึง M4-2) | `/(tabs)/gang` |
| CreateGang.dc.html | สร้างแก๊ง (modal) | `/gang/create` |
| Rank.dc.html | แรงก์ + อันดับ | `/(tabs)/rank` |
| Profile.dc.html | โปรไฟล์ (grid การ์ด / Badge) | `/(tabs)/profile/index` |
| BossProfile.dc.html | กรอบโปรไฟล์: ปกติ / เงิน (Lv.20) / ไฟ (Lv.50) / **ทอง + สร้อย + ประกาย + ป้าย BOSS + ชื่อทอง** (Pro หัวหน้าแก๊ง) · เลือกกรอบในหน้าแก้ไขโปรไฟล์ (M5-2, ทองใน M6) | `/(tabs)/profile/index` |
| Streak.dc.html | Streak + Badge (push ใน Stack ของแท็บโปรไฟล์) · `?celebrate=1&...` = โหมดฉลองหลังกดรอด (animation จาก Survived.dc.html, ย้อนกลับ = หน้าวันนี้, ขึ้นเลเวล → LevelUp) | `/(tabs)/profile/streak` |
| Settings.dc.html | ตั้งค่า (push ใน Stack ของแท็บโปรไฟล์) | `/(tabs)/profile/settings` |
| Survived.dc.html | อ้างอิง animation ฉลองเท่านั้น (ไม่มี route แยกแล้ว — ใช้ในหน้าสะสมโหมดฉลอง) | – |
| LevelUp.dc.html | เอฟเฟกต์เลเวลอัป (full-screen modal) | `/level-up` |
| TabBar.dc.html | แถบเมนูล่าง 5 ปุ่ม icon-only (ปุ่ม/ไอคอนตามไฟล์นี้ แต่หน้าตาแถบเป็นแคปซูลลอย — ดูด้านล่าง) | custom tabBar ของ Expo Router (`src/components/tab-bar.tsx`) |

### Design tokens
```ts
colors = {
  bg: '#0E0E10', surface: '#1C1C21', surface2: '#16161A', border: '#2A2A31', borderStrong: '#33333B',
  text: '#F4F4F0', textMuted: '#A1A1A6', textDim: '#8E8E96',
  lime: '#C6F432', limeDeep: '#1C2410',          // สีหลัก / ปุ่มหลัก / สถานะรอดแล้ว
  coral: '#FF7A59', coralDeep: '#2B1812',        // เตือน / เพื่อนหาย / มุกแซว
  line: '#06C755', facebook: '#1565D8',
}
radius = { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 }
font = 'Prompt' (400/500/600/800) ผ่าน @expo-google-fonts/prompt
```
- โหมดมืดอย่างเดียว · ปุ่มกดได้สูง ≥ 44pt · ห้ามใช้ emoji เป็นไอคอน (ใช้ SVG/ไอคอน set)
- Tab bar: วันนี้ · แก๊ง · [+ ปุ่มกลางสีเขียว → /card] · แรงก์ · โปรไฟล์ (รูปโปรไฟล์ + ป้าย "UP" เมื่อเลเวลอัป)
  - **แคปซูลลอยแบบ iOS 26** (แทนแถบเต็มความกว้างใน TabBar.dc.html): ห่างขอบซ้าย-ขวา 16, เหนือ home indicator 8 (เครื่องไม่มี home indicator: 16 จากขอบล่าง), สูง 64, มุมโค้งเต็ม
  - กระจกฝ้า: `expo-blur` (tint dark) ทับด้วย `#1C1C21` ทึบ 55% · ขอบ 1px `rgba(255,255,255,0.08)` · เงาด้านล่าง
  - แท็บที่เลือก: พื้นแคปซูล lime โปร่ง (`rgba(198,244,50,0.16)`) หลังไอคอน + ไอคอนสี lime ขยาย 1.12 · ไม่มีจุดใต้ไอคอนแล้ว
  - **ปัดซ้าย/ขวาเปลี่ยนแท็บได้**: กลุ่ม `(tabs)` ใช้ `TopTabs` จาก `expo-router/js-top-tabs` (Material Top Tabs + `react-native-tab-view`) `tabBarPosition="bottom"` + แถบลอยของเรา
    - **pager เป็นแบบ JS ทุกแพลตฟอร์ม**: `metro.config.js` บังคับให้ tab-view ใช้ `Pager.js` (PanResponderAdapter) แทน pager-view native — pager-view 9 บน iOS (SwiftUI) ทำหน้าเลื่อนเลยแล้วค้าง ~75pt และแก้ native ใน Expo Go ไม่ได้ ห้ามเอาออกถ้ายังไม่ได้ทดสอบบน iPhone
    - ข้อควรระวัง: pager แบบ JS ใช้ PanResponder — ถ้าวันหน้ามี ScrollView แนวนอนในหน้าแท็บ ต้องทดสอบว่าปัดในนั้นแล้วไม่เปลี่ยนแท็บแทน (ถ้าชน ให้ปิด `swipeEnabled` ของแท็บนั้นชั่วคราวตอนแตะแถวแนวนอน)
    - **ห้ามติดตั้ง `@react-navigation/*` แยก** — expo-router SDK 58 รวม react-navigation ไว้ข้างในแล้ว ถ้าลงแยกจะมี navigation context 2 ชุดชนกัน (ใช้ `expo-router/react-navigation` แทน เช่น `getFocusedRouteNameFromRoute`)
    - พื้นแคปซูลและขนาดไอคอน interpolate จาก prop `position` (RN Animated ไม่ใช่ reanimated) จึงเลื่อนตามนิ้ว · เปลี่ยนแท็บสำเร็จ → `Haptics.selectionAsync()` ครั้งเดียว
    - `lazy` + placeholder สีพื้น `#0E0E10` · Reduce Motion → แตะแล้วสลับทันที (ยังปัดได้)
    - แท็บที่มี Stack ซ้อน: ปิด `swipeEnabled` เมื่อไม่ได้อยู่หน้าแรกของ Stack (กันชนกับการปัดขอบซ้ายย้อนกลับของ iOS)
  - ไม่ใช้ Native Tabs (Liquid Glass จริง) เพราะทำปุ่ม + สีเขียวขนาดใหญ่, รูปโปรไฟล์มีวงขอบ และป้าย UP ตัวอักษรสีเข้มบน iOS ไม่ได้ (เช็กแล้วกับ SDK 58)
  - เนื้อหาเลื่อนผ่านใต้แถบได้ → **ทุกหน้าที่มีแถบต้องเว้นที่ด้านล่างด้วย `useTabBarSpace()`** (หรือใช้ `TabScreenScroll` ซึ่งเว้นให้แล้ว + 12) เลื่อนสุดแล้วของชิ้นสุดท้ายต้องไม่โดนบัง
- ไม่มี tab bar ใน: สมัคร, การ์ด, สร้างแก๊ง, เลเวลอัป
- หน้าย่อยที่ต้องมี tab bar (เช่น Streak, ตั้งค่า) ให้ push ใน Stack ที่ซ้อนอยู่ในแท็บนั้น (`(tabs)/<แท็บ>/_layout.tsx`) — ได้ปัดขอบซ้ายย้อนกลับแบบ iOS และ tab bar ไฮไลต์แท็บแม่ · ห้ามใช้ `href: null` (SDK 58 จะ redirect ออกจากหน้า)
- Animation ทุกหน้า: เนื้อหาเลื่อนขึ้นทีละส่วน (stagger ~60ms), ปุ่มหลักเต้นช้า ๆ + วงแหวนกระจาย, ไฟ streak กระพริบ, XP bar วิ่ง
- ต้องเคารพ "Reduce Motion" ของเครื่อง (`useReducedMotion`)

## กติกาเกม
- **ตอบได้ครั้งเดียวต่อหมวดต่อวัน** (ตามเวลาไทย Asia/Bangkok) แล้วนับให้**ทุกแก๊งในหมวดนั้น** (ไม่ใช่กดทีละแก๊ง) · ไม่บังคับตอบทุกหมวด · ตอบแล้ว**แตะเพื่อเปลี่ยนใจได้ภายในวันเดียวกัน**
- สถานะต่อหมวดต่อวัน:

  | สถานะ | XP | streak หมวดนั้น | บอทแซว | ฟีดแก๊ง |
  |---|---|---|---|---|
  | ทำแล้ว (`done`) | ตามข้อถัดไป | ต่อ | – | "มิ้นท์วิ่งแล้ว" |
  | ตุย (`tui`, ยอมรับเอง) | 0 | ขาด (เว้นแต่ใช้บัตรตุยฟรี) | ไม่แซว | "ต้นตุยวันนี้" + รีแอ็กชันได้ |
  | ไม่ตอบ | 0 | ขาด (เว้นแต่ใช้บัตรตุยฟรี) | แซวเมื่อหายครบ N วัน | "ต้นหายไป N วัน" + มุก |
- XP: **"ยังรอด" +10 + โบนัส streak** · หมวดอื่นที่ "ทำแล้ว" +5/หมวด **รวมไม่เกิน +10/วัน** (Pro มีหมวดเยอะกว่าแต่ XP เพดานเท่ากัน — **ห้ามขาย XP**) · **ตุย = 0 XP** · ช่วยเพื่อนกลับมา (ทักแล้วเพื่อนกดภายใน 24 ชม.) +30 ทั้งคู่ · ชวนเพื่อนเข้าแอป +50
- **Streak หลัก** (ไฟบนหน้าแรก): นับวันติดกันที่ "ทำแล้ว" อย่างน้อย 1 หมวด (ตุยไม่นับ) · กดล่าสุดเมื่อวานแต่วันนี้ยังไม่กด = ยังแสดงเลขเดิม · เมื่อวานไม่ได้ทำ (และไม่มีบัตรตุยฟรีกัน) → แสดง 0 และเริ่ม 1 ใหม่ตอนทำครั้งถัดไป · สถิติสูงสุดเก็บไว้เสมอ
- **Streak รายหมวด**: แยกต่อหมวด กติกาเดียวกัน แสดงในแก๊งของหมวดนั้น
- **บัตรตุยฟรี**: ทุกคนได้ **1 ใบต่อสัปดาห์** (รีเซ็ตวันจันทร์ 00:00 เวลาไทย, สะสมไม่ได้) ใช้อัตโนมัติกับวันแรกของสัปดาห์ที่ streak จะขาด (หลักหรือรายหมวด) → streak ไม่ขาด แสดง "ใช้บัตรตุยฟรีแล้ว" · ไม่ได้ XP · **ไม่ขาย ไม่เป็นของ Pro**
- โบนัส streak ได้เฉพาะ "ยังรอด" (หรือการทำครั้งแรกของวัน) = `min(20, (streak - 1) × 2)` → วันแรก 0, วันที่ 2 +2, วันที่ 11 ขึ้นไป +20 · XP ทั้งหมด (`applyCheckIn` ใน `src/lib/checkin.ts`) มี unit test (`npm test`)
- xp_week รีเซ็ตทุกวันจันทร์ 00:00 เวลาไทย
- ข้อมูลในเครื่อง (zustand persist): ผู้ใช้ใหม่เริ่มว่างจริง ห้าม seed mock อัตโนมัติ · เปลี่ยนรูปแบบข้อมูลเมื่อไรต้องเพิ่ม `STORE_VERSION` + เขียน `migrate()` ใน `src/store/app-store.ts` · streak ไม่ได้เก็บ — คำนวณจาก `checkIns` ทุกครั้ง (`computeStreaks` ใน `src/lib/streaks.ts`) ส่วน XP ของวันคิดใหม่ทั้งวันแล้วบวก/ลบเฉพาะส่วนต่าง (`answerCategory` ใน `src/lib/checkin.ts`)
- Level: XP ที่ต้องใช้ขึ้นเลเวลถัดไป = `xpToNextLevel(level) = 100 + (level * 35)` เช่น Lv.1→2 ใช้ 135, Lv.23→24 ใช้ 905 (ปรับได้ภายหลัง)
- Rank: แต่ละขั้นแบ่ง III/II/I เท่า ๆ กัน (III ต่ำสุด) — `getRank(level)` ตาม `RANK_TIERS`:

  | แรงก์ | ช่วงเลเวล | III | II | I |
  |---|---|---|---|---|
  | มือใหม่หัดรอด | 1–9 | 1–3 | 4–6 | 7–9 |
  | ผู้รอดชีวิต | 10–19 | 10–13 | 14–16 | 17–19 |
  | นักเอาตัวรอด | 20–34 | 20–24 | 25–29 | 30–34 |
  | เซียนรอด | 35–49 | 35–39 | 40–44 | 45–49 |
  | ตำนานผู้ไม่ตุย | 50+ | 50–59 | 60–69 | 70+ |

  ตัวเลขทั้งหมดอยู่ใน `src/lib/game.ts` (`RANK_TIERS`, `xpToNextLevel`, `XP_RULES`) — แก้ที่นั่นแล้วอัปเดตตารางนี้ให้ตรงกัน
  (design บางหน้าเขียน Lv.23 = "II" / 900 XP — ให้ยึดตารางนี้และสูตรนี้)
- อันดับแก๊ง: XP รายสัปดาห์ รีเซ็ตวันจันทร์ 00:00
- หายไป N วัน (default 2) → "ยังรอดบอท" โพสต์มุกแซวในฟีดแก๊งตามหมวด + ระดับ (สุภาพ/ฮา/แรง) · **ไม่แซวคนที่ตอบ "ตุย"** · ผู้ใช้ปิด "ยอมให้เพื่อนแซว" ได้
- หมวด "ยังรอด": ถ้าเปิด SOS และหายไป 3 วัน → แจ้งผู้ติดต่อฉุกเฉิน (ข้อความสุภาพเท่านั้น)
- แก๊ง: **ส่วนตัวเท่านั้นใน v1** (เข้าด้วยลิงก์/โค้ดชวน — Public รอ v1.2) · สมาชิกสูงสุด **10 คน** หรือ **50 คนถ้าหัวหน้าแก๊งเป็น Pro** (คนที่ถูกชวนใช้ฟรีเสมอ) ตรวจที่ฐานข้อมูล
- ฟีดแก๊ง: รีแอ็กชัน 3 แบบ (ไฟ / ตายแล้ว(หัวกะโหลก) / ฮา) · **ยังไม่มีคอมเมนต์ใน v1** · โพสต์ของผู้ใช้ = แชร์การ์ด (รูป + ข้อความการ์ด) เท่านั้น · ทุกโพสต์ของผู้ใช้มีเมนู รายงาน / ซ่อน และบล็อกเจ้าของโพสต์ได้

## ฟรี vs Pro
- ฟรี: หมวด ยังรอด / วิ่ง-ออกกำลัง / ตื่นเช้า · 2 แก๊ง · แก๊งละ 10 คน · ชวนเพื่อนไม่จำกัด · การ์ดมีลายน้ำ · กรอบโปรไฟล์จากแรงก์: ปกติ (ทุกคน) / **เงิน** (ถึงนักเอาตัวรอด Lv.20) / **ไฟ** (ถึงตำนานผู้ไม่ตุย Lv.50)
- **Pro "หัวหน้าแก๊ง" ฿99 ซื้อครั้งเดียว** (non-consumable): ทุกหมวด + ตั้งหมวดเอง · แก๊งไม่จำกัด · **แก๊งละ 50 คน** · เขียนมุกเอง · เอาลายน้ำออก · **กรอบทองเลี่ยม + สร้อยทอง + ประกาย** · **ป้าย BOSS + ชื่อสีทอง** ในแก๊ง/ฟีด · **การ์ดขอบทอง ลายน้ำ BOSS**
- ชุดมุก / ธีมการ์ด ฿29 ต่อชุด
- **ห้ามขาย XP เลเวล หรือบัตรตุยฟรี** ขายได้เฉพาะของแต่งและความจุ
- **โฆษณา:** ห้ามใส่โฆษณาจนกว่าจะถึงขั้นในหัวข้อ 8 และห้ามวางในจุดที่หัวข้อ 8 ห้าม (`docs/V2-DECISIONS.md` ข้อ 8 — v1 ไม่มีโฆษณา · ห้ามแบนเนอร์/เต็มจอ/ในฟีด/ตอนกดยังรอด-หน้าฉลอง-LevelUp-สมัคร · รางวัลโฆษณาห้ามเป็น XP/เลเวล/บัตรตุยฟรี · non-personalized เท่านั้น)

## Data model (Supabase, ร่าง)
```
profiles(id uuid pk = auth.uid, display_name, avatar_url, avatar_source, level, xp, xp_week,
         remind_time, allow_roast bool, consent_at, created_at,
         frame text default 'basic',          -- basic | silver | fire | gold
         is_pro bool default false,           -- อัปเดตจาก RevenueCat webhook (M6) เท่านั้น
         freeze_week date)                    -- วันจันทร์ของสัปดาห์ที่ใช้บัตรตุยฟรีไปแล้ว
gangs(id, name, category, roast_level smallint, missing_days smallint default 2, invite_code, owner_id, created_at,
      visibility text default 'private' check (visibility in ('private')),
      max_members smallint)                   -- generated/trigger: 50 ถ้า owner.is_pro ไม่งั้น 10
gang_members(gang_id, user_id, joined_at, role)            -- pk (gang_id, user_id)
checkins(id, user_id, category, local_date date, status text check in ('done','tui'),
         freeze_used bool default false, created_at)       -- ต่อหมวด (ไม่ใช่ต่อแก๊ง) unique(user_id, category, local_date)
                                                           -- สถานะในแก๊ง = join gang_members + gangs.category
posts(id, gang_id, author_id null = บอท, kind text check in ('done','card','tui','levelup','missing','roast'),
      card_id null, body text, created_at)
reactions(post_id, user_id, kind text check in ('fire','skull','laugh'), created_at)  -- pk(post_id, user_id, kind)
cards(id, user_id, day_number, text, theme, image_url, created_at)
xp_events(id, user_id, kind, amount, ref_id, created_at)
badges(user_id, badge_key, earned_at)
reports(id, reporter_id, target_user_id, target_post_id null, reason, created_at)
hidden_posts(user_id, post_id)
blocks(user_id, blocked_user_id)
```
- เปิด RLS ทุกตาราง: เห็นเฉพาะข้อมูลตัวเอง + สมาชิกแก๊งเดียวกัน · posts/reactions เห็นเฉพาะสมาชิกแก๊งนั้น และไม่เห็นของคนที่บล็อก
- เพิ่มสมาชิกเกิน max_members ต้องถูกปฏิเสธที่ฐานข้อมูล (trigger) ไม่ใช่แค่ในแอป
- เปลี่ยน checkins ได้เฉพาะ local_date = วันนี้ (เวลาไทย)
- งานรายวัน (Edge Function + Cron): หาใครหายไป → โพสต์มุก/Push, คำนวณ streak (+ บัตรตุยฟรี), รีเซ็ต xp_week วันจันทร์

## การทดสอบ
- **โค้ด:** `npx tsc --noEmit` + `npm run lint` + `npm test` (jest, `src/lib/__tests__`) ทุกครั้งก่อน commit · ฐานข้อมูล: `npm run test:db` (PGlite)
- **บนเครื่องจริง:** เจ้าของทดสอบบน iPhone ผ่าน Expo Go (`npx expo start` ทีละตัว) · Claude เช็กบนเว็บได้ผ่านเบราว์เซอร์ในแอป (`web.output: "single"`) แต่ animation ไม่เดินถ้าแผงเบราว์เซอร์ถูกซ่อน
- **Expo Simulators (iOS/Android บนคลาวด์ของ Expo — ให้ Claude ทดสอบเองได้)** สถานะเมื่อ 2 ธ.ค. 2026:
  - Expo plugin (`expo` จาก Anthropic Directory) มี skill `eas-simulator` — ติดตั้งผ่านการ์ดปลั๊กอินในแอปเดสก์ท็อป (เครื่องนี้ไม่มีคำสั่ง `claude` ใน PATH) · เจ้าของกดติดตั้งแล้ว แต่ skill จะโหลดใน session ใหม่
  - EAS ล็อกอินเป็น `quigon99` แล้ว · แพ็กเกจ **Free**: build 15 iOS + 15 Android ต่อรอบบิล (รอบ 1 ธ.ค.–1 ม.ค. ใช้ไป 0) · ดูได้ด้วย `npx eas-cli@latest account:usage quigon99 --json --non-interactive`
  - **Expo Simulators ยังใช้กับแพ็กเกจ Free ไม่ได้** (ราคา: Free = "Coming soon") — ต้อง Starter ($19/เดือน) ขึ้นไป: รวม 60 นาที/เดือน (ถึงปี 2027) เกินคิด iOS/Android $0.10/นาที (คิดเป็นวินาที) · session ยาวสุด 115 นาที · ไม่มี waitlist/beta ให้ขอ (เป็นตามแพ็กเกจ) — https://expo.dev/pricing
  - EAS project: `@quigon99/yangrod` (projectId `6befd750-a8ca-4035-8f0b-ed468feb8d16`, `eas init` เมื่อ 2 ธ.ค. 2026) · `npx eas-cli@latest simulator:availability --json` → `"available": false` (แพ็กเกจ Free)
  - ⚠️ `eas init` เขียนค่าที่ resolve จาก plugin ลง app.json ด้วย (android.permissions ของ media-library, extra.router) — เก็บไว้แค่ `extra.eas.projectId` + `owner` ทุกครั้งที่รันคำสั่ง eas ที่แก้ app.json
  - **แผน: ยังไม่อัปเกรด — พิจารณา EAS Starter ตอนเริ่ม M4** และเมื่อถึงตอนนั้น **ลองวิธี `--expo-go` + `npx expo start --tunnel` ก่อน** (ไม่ต้องใช้โควต้า build) ค่อยใช้ simulator build ถ้าจำเป็น
  - ต้องมีก่อนเปิด simulator ได้จริง: (1) EAS project ✅ (2) `eas.json` ที่มี profile สำหรับ simulator เช่น `"remote-device": { "ios": { "simulator": true }, "android": { "buildType": "apk" } }` (ยังไม่มี eas.json) (3) simulator build (`eas build --platform ios --profile remote-device` — ใช้โควต้า build) หรือเปิดด้วย `--expo-go` (ไม่ต้อง build แต่ต้องให้ simulator เข้าถึง Metro เช่น `expo start --tunnel`) (4) แพ็กเกจที่รองรับ Simulators
  - build แบบ release โหลด JS ตอน build (ไม่ live reload) — ถ้าจะแก้แล้วเห็นทันทีต้องเป็น development build + Metro
- **กติกา (ห้ามฝ่าฝืน):**
  - **ห้ามรัน `eas build` หรือ `eas simulator:start` โดยไม่ถามเจ้าของก่อนทุกครั้ง** (ใช้โควต้า/เสียเงิน) · `eas init` ก็ต้องถามก่อน (สร้าง project บนบัญชีและแก้ app.json)
  - เปิด session ต้องใส่ `--max-duration-minutes` ทุกครั้ง (+ `--max-idle-time-minutes` ถ้าได้) และสั่ง `eas simulator:stop` ทันทีเมื่อเสร็จ แล้วเช็ก `eas simulator:list` ว่าไม่มี session ค้าง (`--non-interactive` ไม่ได้หยุด session ให้)
  - ห้ามขอรหัสผ่านเจ้าของ — ถ้าต้องล็อกอิน ให้เจ้าของรัน `npx eas-cli login` เอง

## ข้อกำหนด Store ที่ต้องมี
- Sign in with Apple (เพราะมี Google/LINE/Facebook login)
- ปุ่ม **ลบบัญชี** ในแอป · ปุ่ม **กู้คืนการซื้อ** · ลิงก์ Privacy Policy
- เนื้อหาจากผู้ใช้ (รูป/ข้อความที่คนอื่นเห็น) → ต้องมี **รายงาน** และ **บล็อก**
- PDPA: ขอความยินยอมก่อนแสดงชื่อ/รูปให้คนอื่นเห็น
- มุกห้ามเกี่ยวกับการทำร้ายตัวเอง ความรุนแรง เชื้อชาติ รูปร่างหน้าตา

## Roadmap
- [x] **M1 UI ทั้งหมด (ข้อมูลจำลอง)**: theme, ฟอนต์ Prompt, tab bar 5 ปุ่ม, ทุกหน้าตาม design, navigation ครบ (ตรวจรวม M1-9 แล้ว)
- [x] **M2-1…M2-6 ลอจิกในเครื่อง** (tag `m2-done`): กดรอด, streak, XP/level/rank, การ์ด (เลือกรูป, พิมพ์ข้อความ, สุ่มมุก, แปลงเป็นรูป, แชร์ IG/TikTok/LINE, เซฟ), animation + haptics, เลเวลอัป, แจ้งเตือนในเครื่อง
- [x] **M2-7 v2 ในเครื่อง** (ทำก่อน M3): คำ "ตุย", หน้าแรกหลายหมวด (ทำแล้ว/ตุย), checkin ต่อหมวด + status, streak หลัก + รายหมวด, บัตรตุยฟรี
- [ ] **M3 Supabase**: Data model v2 (checkins ต่อหมวด, posts, reactions, hidden_posts, frame, is_pro, freeze_week, visibility, trigger จำกัดสมาชิก), auth (Apple + Google ก่อน, LINE ทีหลัง), profiles, PDPA consent, ลบบัญชี
- [ ] **M4 แก๊ง**: แก๊งส่วนตัว + ชวนด้วยลิงก์-โค้ด (จำกัด 10/50 คน), ฟีดแก๊ง (โพสต์บอท, แชร์การ์ด, รีแอ็กชัน, Realtime), มุกแซวเป็นโพสต์บอท, push notification, รายงาน/ซ่อน/บล็อก
- [ ] **M5 เกม**: อันดับรายสัปดาห์, badge, กรอบโปรไฟล์จากแรงก์ (เงิน/ไฟ), เลเวลอัปของเพื่อน
- [ ] **M6 ทำเงิน**: RevenueCat (Pro "หัวหน้าแก๊ง" ฿99: กรอบทอง+สร้อย, ป้าย BOSS, ชื่อทอง, การ์ดขอบทอง, แก๊งละ 50 คน, ทุกหมวด · ชุดธีม ฿29), กู้คืนการซื้อ, ลายน้ำ · is_pro ผ่าน webhook ฝั่ง server เท่านั้น
- [ ] **M7 ปล่อย**: EAS Build → TestFlight → ส่งรีวิว App Store · Google Play closed test 12 คน 14 วัน

## ค้างไว้ทำทีหลัง
- [ ] **(ทำตอน M3 deep link)** โหมดฉลองหน้าสะสมตอนนี้รับผลกดรอดผ่าน URL params (`/profile/streak?celebrate=1&...` — `lib/celebration.ts`) → เปลี่ยนเป็น `pendingCelebration` ใน store ที่ `checkIn` เป็นคนตั้ง แล้วหน้าสะสมอ่านแล้วล้างทิ้ง (ใช้ได้ครั้งเดียว) **ไม่รับค่าจาก URL** (กันลิงก์ปลอมเปิดหน้าฉลอง/LevelUp)
- [ ] **v1.1: TikTok Share Kit** — ตอนนี้แชร์ TikTok ผ่าน share sheet ของระบบ (`expo-sharing`) + ปุ่มเซฟลงอัลบั้ม; Share Kit ต้องรอแอปขึ้น App Store/Play แล้ว + มี Privacy Policy/ToS บนเว็บ · ใช้ภาพจาก `renderShareImage(format)` ใน `components/share-canvas.tsx` ได้เลย
- [ ] **ภายหลัง: Login with TikTok** — Supabase ไม่รองรับ ต้องทำ custom OAuth ผ่าน Edge Function + Universal Link · **ต้องมี Sign in with Apple คู่เสมอ**
- [ ] **(ทำตอน M4)** จำกัดจำนวนครั้งเรียก `join_gang_by_code` ต่อผู้ใช้ (กันเดาโค้ดชวน)
- [ ] **(ทำตอน M6) เตรียมรองรับโฆษณา/สปอนเซอร์** ตาม `docs/V2-DECISIONS.md` ข้อ 8 "เตรียมไว้ตั้งแต่ตอนนี้": การ์ดและ `renderShareImage` เผื่อช่องโลโก้สปอนเซอร์ (ซ่อนเมื่อไม่มี) · ธีมการ์ดเพิ่มจากข้อมูลได้โดยไม่ต้องแก้หน้าจอ · Pro ไม่มีสิทธิ์ "ปิดโฆษณา" (ไม่มีโฆษณาบังคับดู — Pro ได้ธีมพิเศษโดยไม่ต้องดูโฆษณาแทน) · ยังไม่ต้องเขียนโค้ดโฆษณา
- [ ] **(ทำตอน M7 ก่อนส่ง Play Store)** expo-media-library ใส่สิทธิ์ Android ที่ไม่ใช้ (`READ_MEDIA_VIDEO`, `READ_MEDIA_AUDIO`, `READ/WRITE_EXTERNAL_STORAGE`) ตอน build — เพิ่ม `android.blockedPermissions` ใน app.json ให้เหลือแค่ที่ใช้เซฟรูป แล้วเช็กด้วย `npx expo config --type public`
- [ ] **(ก่อนปล่อยแอป)** Supabase → Apple provider → Client IDs: เปลี่ยนจาก `host.exp.Exponent` (Expo Go ใช้ทดสอบเท่านั้น) เป็น bundle ID จริงของแอป
- [ ] **(เมื่อมีผู้ใช้จริง)** เลิกใช้ Supabase MCP กับฐานข้อมูลจริง — ใช้เฉพาะตอนพัฒนา: ลบ `supabase` ออกจาก `.mcp.json` และถอนสิทธิ์ที่เคยอนุญาตใน Supabase
