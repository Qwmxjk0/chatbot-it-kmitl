# ผู้ช่วยเรียน · AI4BA IT KMITL

แชทบอทหลายบทบาทสำหรับติวและถามความรู้ เลือกคุยกับอาจารย์สมมติได้ 4 คน แต่ละคนมี system prompt และโทนเป็นของตัวเอง

จัดทำโดย **Kittanai Kaptaphon** (68076005) · หลักสูตร AI4BA · คณะเทคโนโลยีสารสนเทศ สจล.

Repo: [github.com/Qwmxjk0/chatbot-it-kmitl](https://github.com/Qwmxjk0/chatbot-it-kmitl)

## คุยกับใครได้บ้าง

| คน | ศาสตร์ | บทบาท |
|---|---|---|
| ครูอร | อาจารย์ | อธิบายเป็นขั้น ๆ เหมือนติวตัวต่อตัว |
| ครูเมธี | คณิตศาสตร์ | ไล่โจทย์ทีละขั้น ตรวจคำตอบ |
| ครูศศิ | สังคมศาสตร์ | แยกข้อเท็จจริงกับความเห็น |
| หมอฝน | แพทยศาสตร์ | ความรู้สุขภาพเพื่อการศึกษา ไม่ใช่การวินิจฉัย |

สลับคนแล้วบทสนทนาเริ่มใหม่ และมีประโยคแนะนำตัวทุกครั้ง

โมเดลที่เลือกได้ (ลิสต์สั้นใน `.env`): GPT-4o mini, Gemini Flash, DeepSeek ผ่าน OpenRouter

## โครงสร้างโปรเจกต์

```
api/index.py              entrypoint ที่ Vercel เรียกใช้
main.py                   FastAPI app, หน้าเว็บ, /health
config.py                 อ่านค่าจาก environment
routers/chat.py           /api/v1/chat, /stream, /roles, /models
services/llm_client.py    คุยกับ OpenAI-compatible Chat Completions
services/roles.py         บทบาท + system prompt
static/                   CSS, JS, รูปโปรไฟล์, วอลเปเปอร์, โลโก้โมเดล
templates/index.html      หน้าแชท
```

## รันในเครื่อง

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env             # แล้วใส่ LLM_API_KEY
uvicorn main:app --reload
```

เปิด http://127.0.0.1:8000

จะสลับไปใช้ LM Studio ในเครื่องแทนก็ได้ ตั้ง `LLM_BASE_URL=http://127.0.0.1:1234/v1` ไม่ต้องแก้โค้ด

## ตัวแปรสภาพแวดล้อม

| ตัวแปร | ตัวอย่าง | หมายเหตุ |
|---|---|---|
| `LLM_BASE_URL` | `https://openrouter.ai/api/v1` | ต้องจบด้วย `/v1` |
| `LLM_API_KEY` | (จาก dashboard ผู้ให้บริการ) | อย่า commit ค่านี้ |
| `LLM_MODEL` | `openai/gpt-4o-mini` | โมเดลเริ่มต้น |
| `LLM_MODELS` | `openai/gpt-4o-mini,google/gemini-2.0-flash-001,deepseek/deepseek-chat` | รายการในปุ่มเลือกโมเดล คั่นด้วย comma |
| `SYSTEM_PROMPT` | (ข้อความสำรอง) | บทบาทจริงใช้ prompt ใน `services/roles.py` |

## Deploy ขึ้น Vercel

1. Push โค้ดขึ้น GitHub
2. เข้า [vercel.com](https://vercel.com) → New Project → เลือก repo นี้
3. Environment Variables ใส่ `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_MODELS`
4. Deploy — `vercel.json` แยก `/static/*` ไป CDN ที่เหลือเข้า FastAPI ที่ `api/index.py`

### ข้อจำกัดบน Vercel

ประวัติแชทเก็บในหน่วยความจำของโปรเซส (`conversation_store`) ใช้ได้ตอนรันเครื่องตัวเอง  
บน serverless แต่ละ request อาจไปคนละ instance ทำให้บอทลืมประวัติได้  
ถ้าจะจำได้จริงต้องย้ายไป Redis / KV / ฐานข้อมูล โดยยังใช้ `session_id` เป็น key

ไฟล์นิ่ง (`/static/...`) เสิร์ฟจาก CDN ไม่ผ่าน Python function
