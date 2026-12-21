# KU-EPT Practice

เว็บเรียนพื้นฐานและฝึกทำข้อสอบ **KU-EPT** (Kasetsart University English Proficiency Test) พร้อมเฉลยและเหตุผลภาษาไทยทุกข้อ
Lessons from zero plus practice exams for the **KU-EPT**, with Thai explanations for every question.

**[ภาษาไทย](#ภาษาไทย)** · **[English](#english)**

| หน้าเริ่มสอบ · Start | ทำข้อสอบ · Exam | เฉลย · Review |
|---|---|---|
| ![Start page](docs/screenshots/start.png) | ![Exam page](docs/screenshots/exam.png) | ![Result page](docs/screenshots/result.png) |

---

## ภาษาไทย

### ความสามารถ

**บทเรียน** (หน้าแรก `/`)

- **เรียนจากศูนย์** — ภาค 0 "ปูพื้นจากศูนย์" 30 บท ตั้งแต่ชนิดของคำ โครงประโยค ไปจนถึง tense และการแยกประโยคยาว (โครงหลักสูตรใน [`docs/CURRICULUM.md`](docs/CURRICULUM.md))
- **ภาพประโยคระบายสี** ตามชนิดของคำหรือหน้าที่ในประโยค และคำถามเช็กความเข้าใจท้ายทุกหัวข้อ
- **แบบทดสอบท้ายบท** — คลังบทละ 30 ข้อ สุ่มรอบละ 8 ข้อ ได้ 80% ขึ้นไปถือว่าผ่าน ทำใหม่จะได้ข้อที่ยังไม่เคยเจอก่อน
- **บันทึกผลการเรียนรายบท** — สำรองเป็นไฟล์เดียวรวมกับผลสอบได้

**ข้อสอบจำลอง** (`/mock/`)

- **หน้าก่อนเข้าสอบ** — เลือกชุดข้อสอบ (ได้หลายชุด) กำหนดจำนวนข้อต่อพาร์ต ตั้งเวลา และสลับตัวเลือก
- **สลับข้อทุกครั้ง** — พาร์ตเรียงเหมือนข้อสอบจริงเสมอ (Structure → Cloze → Reading) แต่ข้อในพาร์ตสุ่มใหม่ ถ้าเลือกน้อยกว่าที่มีจะสุ่มข้อจากคลังให้
- **จับเวลา** — เทียบเวลาสอบจริง (2.25 นาที/ข้อ) กำหนดเอง หรือไม่จำกัด เมื่อหมดเวลามี popup ให้เลือก "ส่งเลย" หรือ "ทำต่อ" (บันทึกเวลาที่เกิน)
- **ทำค้างได้** — ปิดหน้าเว็บแล้วกลับมาทำต่อได้
- **เฉลยละเอียด** — คำตอบที่ถูก ข้อที่เลือก เหตุผลรายตัวเลือก คำอธิบายพร้อมศัพท์ไวยากรณ์ภาษาไทย และเทคนิคตัดตัวเลือก กรองดูเฉพาะข้อผิดได้
- **บันทึกคะแนน** — ประวัติคะแนนแยกพาร์ต สำรอง/นำเข้าเป็นไฟล์ JSON ได้
- รองรับมือถือ และโหมดมืดตามการตั้งค่าเครื่อง

> **คะแนนเก็บใน localStorage ของเบราว์เซอร์ในเครื่องผู้ใช้เท่านั้น** ไม่มีเซิร์ฟเวอร์ ประวัติอาจหายถ้าล้างข้อมูลเบราว์เซอร์ ใช้โหมดไม่ระบุตัวตน หรือเปลี่ยนเครื่อง ใช้ปุ่ม "สำรองข้อมูล" เก็บไฟล์ไว้ (มีทั้งผลเรียนและผลสอบ)

### เริ่มใช้งานในเครื่อง

ต้องมี Node.js 20.9 ขึ้นไป

```bash
./run.sh            # ติดตั้งแพ็กเกจ (ครั้งแรก) แล้วเปิด http://localhost:3000
./run.sh prod       # build เป็นเว็บ static (out/) แบบเดียวกับที่ขึ้น Cloudflare แล้วเปิดดู
PORT=4000 ./run.sh  # เปลี่ยนพอร์ต
```

หรือใช้ npm ตรง ๆ: `npm install` → `npm run dev` / `npm run build` → `npm run preview`

### เพิ่มข้อสอบ

ข้อสอบเก็บเป็น JSON ใน `data/chapters/` — **1 ไฟล์ = 1 พาร์ตของ 1 ชุด** สร้างไฟล์ใหม่แล้วรีเฟรชหน้าเว็บ (โหมด dev) ชุด/ข้อใหม่จะขึ้นเอง ถ้า JSON ผิด หน้าเว็บจะบอกชื่อไฟล์และจุดที่ผิด
ชุดใหม่ 1 ชุดมักมี 3 ไฟล์ (structure, cloze, reading) ที่ใช้ `set` เดียวกัน

**ข้อเดี่ยว (Structure)**

```json
{
  "id": "structure-set2",
  "set": "set2",
  "setName": "ชุดที่ 2",
  "part": "structure",
  "order": 1,
  "title": "Part I: Structure",
  "titleTh": "โครงสร้างประโยค",
  "directions": "Choose the most appropriate word or phrase for each blank.",
  "directionsTh": "เลือกคำหรือวลีที่เหมาะสมที่สุดเติมลงในช่องว่าง",
  "questions": [
    {
      "id": "q1",
      "prompt": "She _____ to school every day.",
      "choices": ["go", "goes", "going", "gone"],
      "answer": 2,
      "explanation": "ประธาน **She** เป็นเอกพจน์ ใช้ Present simple ต้องเติม -s\n\nบรรทัดว่างคือขึ้นย่อหน้าใหม่",
      "choiceNotes": ["ผิด — ...", "ถูก — ...", "ผิด — ...", "ผิด — ..."],
      "tip": "เทคนิคตัดตัวเลือก (ไม่ใส่ก็ได้)"
    }
  ]
}
```

**มีบทความ (Cloze / Reading)**

```json
{
  "id": "cloze-set2",
  "set": "set2",
  "setName": "ชุดที่ 2",
  "part": "cloze",
  "order": 2,
  "title": "Part II: Cloze Test",
  "passages": [
    {
      "id": "p1",
      "title": "ชื่อบทความ",
      "shuffleQuestions": false,
      "paragraphs": ["Last year, a Senate inquiry [[c1]] the status of ..."],
      "questions": [
        { "id": "c1", "choices": ["into", "with", "for", "at"], "answer": 1, "explanation": "..." }
      ]
    }
  ]
}
```

- Cloze: ใส่ `[[id ของข้อ]]` ตรงช่องว่างในบทความ ข้อนั้นไม่ต้องมี `prompt` และควรใส่ `"shuffleQuestions": false`
- Reading: ใส่ `"numberedParagraphs": true` เพื่อแสดงเลขย่อหน้า

| ช่อง | ต้องมี | ความหมาย |
|---|---|---|
| `id` (ไฟล์) | ✓ | ห้ามซ้ำกับไฟล์อื่น ใช้ผูกกับประวัติคะแนน อย่าเปลี่ยนภายหลัง |
| `set` | ✓ | รหัสชุด ไฟล์ที่ `set` เหมือนกันคือชุดเดียวกัน |
| `setName` | | ชื่อชุดที่แสดงบนเว็บ |
| `part` | ✓ | `structure` / `cloze` / `reading` |
| `order` | | ลำดับพาร์ต เลขน้อยมาก่อน |
| `title` | ✓ | ชื่อพาร์ต เช่น `Part I: Structure` |
| `id` (ข้อ) | ✓ | ห้ามซ้ำภายในไฟล์ |
| `choices` | ✓ | ตัวเลือก (อย่างน้อย 2) |
| `answer` | ✓ | เลขตัวเลือกที่ถูก **เริ่มนับจาก 1** |
| `explanation` | ✓ | เหตุผล ใช้ `**ตัวหนา**` และ `\n` ขึ้นบรรทัดใหม่ได้ |
| `choiceNotes` | | เหตุผลรายตัวเลือก จำนวนเท่ากับ `choices` |
| `tip` | | เทคนิค แสดงในกล่องสีเหลืองตอนดูเฉลย |

### Deploy ฟรีบน Cloudflare

เว็บนี้ build เป็นไฟล์ static ล้วน (`output: "export"` → โฟลเดอร์ `out/`) ไม่ต้องมีเซิร์ฟเวอร์

**แบบ Workers (แนะนำ)** — มี `wrangler.jsonc` ให้แล้ว
1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Import a repository** → เลือก repo นี้
2. ตั้งค่า
   - Project name: `ku-ept-practice` (ต้องตรงกับ `name` ใน `wrangler.jsonc` ถ้าเปลี่ยนให้แก้ทั้งสองที่)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. กด Deploy — ทุกครั้งที่ push ขึ้น GitHub จะ build และ deploy ใหม่ให้เอง

**แบบ Pages**
- Framework preset: `None` · Build command: `npm run build` · Build output directory: `out`

เพิ่มข้อสอบบนเว็บจริง: เพิ่มไฟล์ JSON → commit → push แล้ว Cloudflare จะ build ใหม่

### โครงสร้างโปรเจกต์

```
data/chapters/       ข้อสอบ (JSON)
data/lessons/        บทเรียน (JSON หนึ่งไฟล์ต่อบท) และ parts.json (รายการบททั้งหมด)
src/app/             หน้าเว็บ: / (บทเรียน), /learn/[id], /learn/[id]/quiz, /mock (เริ่มสอบ), /exam, /result
src/lib/lessons.ts   อ่านและตรวจไฟล์บทเรียนตอน build
src/lib/learn.ts     สุ่มข้อท้ายบท บันทึกผลเรียน และไฟล์สำรอง
src/components/ui/   คอมโพเนนต์ shadcn/ui
src/lib/exam.ts      สุ่มข้อ คิดคะแนน และ localStorage
src/lib/chapters.ts  อ่านและตรวจไฟล์ JSON ตอน build
```

---

## English

### Features

- **Lessons from zero** (`/`) — Part 0 has 30 beginner lessons (parts of speech → sentence structure → tenses → long sentences) with colour-coded sentence diagrams, in-lesson checks, and an end-of-lesson quiz (8 random questions from a 30-question pool, 80% to pass, unseen questions first). Progress is saved per lesson.

**Practice exams** (`/mock/`):

- **Pre-exam page** — pick one or more question sets, choose how many questions per part, set a time limit, optionally shuffle choices
- **Shuffled every attempt** — parts stay in exam order (Structure → Cloze → Reading); questions inside each part are re-shuffled and randomly sampled when you use fewer than available
- **Timer** — real-exam pace (2.25 min/question), custom, or untimed. When time is up a dialog lets you submit or keep going (overtime is recorded)
- **Resume** — close the tab and continue later
- **Detailed review** — correct answer, your choice, per-choice reasoning, Thai explanations with grammar terms, elimination tips; filter wrong answers only
- **Score history** — per-part scores, backup/restore as a JSON file
- Mobile-friendly, follows system dark mode

> **Scores live only in the browser's localStorage on the user's device.** There is no server. History is lost if browser data is cleared, in private mode, or on another device — use **"สำรองข้อมูล" (Back up)** to save one file with lesson progress and exam scores.

### Run locally

Requires Node.js 20.9+.

```bash
./run.sh            # installs deps on first run, opens http://localhost:3000
./run.sh prod       # builds the static site (out/) exactly as deployed, then serves it
PORT=4000 ./run.sh  # custom port
```

Or with npm: `npm install` → `npm run dev` / `npm run build` → `npm run preview`

### Adding questions

Questions are JSON files in `data/chapters/` — **one file = one part of one set**. Add a file and refresh (dev mode); invalid JSON shows the file name and the problem. A new set is usually three files (structure, cloze, reading) sharing the same `set`. See the Thai section above for full examples and the field table — field names are the same:

- `set` / `setName` — set id and display name
- `part` — `structure`, `cloze` or `reading`; `order` — part order
- `answer` is **1-based**; `explanation` supports `**bold**` and `\n`
- Cloze blanks: put `[[question-id]]` in the passage and set `"shuffleQuestions": false`

### Deploy to Cloudflare (free)

The site is fully static (`output: "export"` → `out/`).

**Workers (recommended)** — `wrangler.jsonc` is included.
1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Import a repository**
2. Project name `ku-ept-practice` (must match `name` in `wrangler.jsonc`), build command `npm run build`, deploy command `npx wrangler deploy`
3. Every push to GitHub redeploys automatically.

**Pages** — framework preset `None`, build command `npm run build`, output directory `out`.

### Tech stack

Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Radix) · lucide-react · Sarabun font

---

## License

**All rights reserved / สงวนลิขสิทธิ์** — ห้ามใช้ คัดลอก ดัดแปลง เผยแพร่ หรือนำไปพัฒนาต่อโดยไม่ได้รับอนุญาต
No use, copying, modification, distribution or derivative works without written permission. See [LICENSE](LICENSE).

## Disclaimer

โปรเจกต์นี้ทำขึ้นเพื่อการศึกษา ไม่แสวงหากำไร และไม่มีส่วนเกี่ยวข้องกับศูนย์ทดสอบทางภาษา มหาวิทยาลัยเกษตรศาสตร์
ข้อสอบใน `data/chapters/*-sample.json` นำมาจาก **ข้อสอบตัวอย่าง KU-EPT ที่ศูนย์ฯ เผยแพร่ให้ผู้สมัครสอบดาวน์โหลดได้ทั่วไป** ลิขสิทธิ์เป็นของศูนย์ฯ ส่วนคำอธิบายเฉลยเขียนขึ้นใหม่ทั้งหมด
repo นี้ไม่มีข้อสอบจริงจากการสอบ หากเจ้าของลิขสิทธิ์ต้องการให้นำเนื้อหาออก กรุณาเปิด issue แล้วจะลบให้ทันที

This is a non-commercial, unofficial study tool, not affiliated with the Kasetsart University Language Testing Center.
Questions in `data/chapters/*-sample.json` come from the **publicly distributed KU-EPT sample paper** and remain the property of the Center; all explanations are original.
No real exam content is included. If the copyright holder would like any content removed, please open an issue and it will be taken down promptly.
