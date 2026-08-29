from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """ค่าตั้งค่าทั้งหมดของแอปอ่านจากไฟล์ .env (ผ่าน pydantic-settings)
    ตัวแปรฝั่ง LLM ตั้งชื่อแบบกลางๆ ไม่ผูกกับผู้ให้บริการรายใดรายหนึ่ง เพราะโค้ดฝั่ง
    services/llm_client.py คุยด้วยฟอร์แมต OpenAI-compatible Chat Completions ซึ่งทั้ง
    LM Studio (รันในเครื่อง) และ OpenRouter (ออนไลน์) รองรับเหมือนกัน — ตอนจะย้ายจาก
    LM Studio ไป OpenRouter จึงแค่แก้ค่า 3 ตัวนี้ใน .env โดยไม่ต้องแตะโค้ดเลย
    """

    # ต้องรวม path เวอร์ชันไว้ในค่านี้ด้วย (เช่น http://127.0.0.1:1234/v1 หรือ
    # https://openrouter.ai/api/v1) เพราะโค้ดจะต่อ "/chat/completions" และ
    # "/models" เข้าไปเองตรงๆ ไม่มีการเดา path ให้
    LLM_BASE_URL: str
    LLM_API_KEY: str
    LLM_MODEL: str

    # รายชื่อโมเดลใน dropdown คั่นด้วย comma — เก็บสั้น ๆ ไม่ดึงแคตตาล็อกทั้งก้อน
    # LLM_MODEL จะถูกใส่เป็นตัวเลือกแรกเสมอ แม้ไม่ได้อยู่ในรายการนี้
    LLM_MODELS: str = "openai/gpt-4o-mini,google/gemini-2.0-flash-001,deepseek/deepseek-chat"

    # ข้อความระบบที่ส่งเป็น role "system" ทุกครั้งที่เริ่มคุยกับโมเดล กำหนดโทนการตอบ
    SYSTEM_PROMPT: str = "ตอบเป็นภาษาไทย ชัดเจน และสุภาพ"

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    @property
    def model_choices(self) -> list[str]:
        choices: list[str] = []
        for raw in (self.LLM_MODEL, *self.LLM_MODELS.split(",")):
            item = raw.strip()
            if item and item not in choices:
                choices.append(item)
        return choices


settings = Settings()
