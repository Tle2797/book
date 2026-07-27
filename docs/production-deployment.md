# Deploy ระบบ Library MS บน Railway

โปรเจกต์นี้เหมาะกับ Railway เพราะมี PostgreSQL และ Redis อยู่บน Railway แล้ว
และทั้ง `frontend` กับ `backend` มี Dockerfile พร้อมใช้งาน

โครงสร้างที่ใช้:

- PostgreSQL: ใช้ service เดิม
- Redis: ใช้ service เดิม
- Backend: Root Directory `/backend`
- Frontend: Root Directory `/frontend`
- Backend Volume: mount ที่ `/app/uploads`

## 1. นำโค้ดขึ้น GitHub

สร้าง repository แบบ Private แล้ว push โฟลเดอร์โปรเจกต์นี้ทั้งชุดขึ้นไป
ห้ามนำไฟล์ `backend/.env` หรือ `frontend/.env.local` ขึ้น GitHub

ตรวจสอบก่อน push:

```powershell
git status --short
git check-ignore -v backend/.env frontend/.env.local
```

## 2. สร้าง Backend service

ใน Railway project เดิม:

1. กด `+ New`
2. เลือก `GitHub Repo`
3. เลือก repository ของระบบนี้
4. ตั้งชื่อ service เป็น `backend`
5. ไปที่ `Settings`
6. ตั้ง `Root Directory` เป็น `/backend`
7. Railway จะอ่าน `backend/railway.json` และ `backend/Dockerfile` อัตโนมัติ

ตั้ง Variables ของ backend:

```env
NODE_ENV=production
DATABASE_URL=<เลือก Add Reference ไปยัง DATABASE_URL ของ PostgreSQL>
DB_SSL=false
REDIS_URL=<เลือก Add Reference ไปยัง REDIS_URL ของ Redis>
JWT_SECRET=<สุ่มข้อความลับอย่างน้อย 32 ตัวอักษร>
JWT_EXPIRES_IN=1d
FRONTEND_URL=https://<โดเมน-frontend>
BACKEND_URL=https://<โดเมน-backend>
BORROW_LIMIT=5
BORROW_DAYS=7
RESERVATION_READY_HOURS=24
PASSWORD_RESET_OTP_EXPIRES_SECONDS=60
PASSWORD_RESET_EXPIRES_SECONDS=900
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=tlewatcharaphon2004@gmail.com
MAIL_PASSWORD=<Google App Password ชุดใหม่>
MAIL_FROM=Library MS <tlewatcharaphon2004@gmail.com>
```

ไม่ต้องกำหนด `PORT` เอง เพราะ Railway สร้างให้ตอน runtime

## 3. เพิ่ม Volume สำหรับเก็บรูป

เพิ่ม Volume ให้ backend และตั้ง Mount Path:

```text
/app/uploads
```

Railway จะสร้าง `RAILWAY_VOLUME_MOUNT_PATH` ให้อัตโนมัติ ระบบจะสร้างโฟลเดอร์
`books` และ `profiles` ภายใน Volume ตอนเริ่มทำงาน

หากไม่เพิ่ม Volume รูปปกและรูปโปรไฟล์จะหายเมื่อมีการ redeploy

## 4. สร้าง Public Domain ของ backend

ไปที่:

`backend > Settings > Networking > Generate Domain`

คัดลอกโดเมนที่ได้ แล้วตั้ง `BACKEND_URL` ให้ตรงกับโดเมนนั้น จากนั้นตรวจ:

```text
https://<โดเมน-backend>/health
https://<โดเมน-backend>/api/docs
```

## 5. สร้าง Frontend service

1. กด `+ New`
2. เลือก GitHub repository เดิม
3. ตั้งชื่อ service เป็น `frontend`
4. ตั้ง `Root Directory` เป็น `/frontend`
5. ตั้ง Variable:

```env
NEXT_PUBLIC_API_URL=https://<โดเมน-backend>
```

6. Deploy frontend
7. ไปที่ `Settings > Networking > Generate Domain`

`NEXT_PUBLIC_API_URL` เป็นค่าที่ใช้ตอน build เมื่อเปลี่ยนค่าแล้วต้อง redeploy frontend

## 6. เชื่อม CORS ให้สมบูรณ์

นำโดเมน frontend ไปตั้งใน backend:

```env
FRONTEND_URL=https://<โดเมน-frontend>
```

จากนั้น redeploy backend หนึ่งครั้ง

## 7. ตรวจระบบหลัง Deploy

1. เปิดหน้า Login และเข้าสู่ระบบ
2. เปิดหน้าค้นหาหนังสือ
3. ทดสอบยืม อนุมัติ รับคืน และจอง
4. อัปโหลดรูป แล้ว redeploy backend เพื่อตรวจว่ารูปยังอยู่
5. ทดสอบลืมรหัสผ่านและ OTP
6. ตรวจ log ของ backend ว่า PostgreSQL และ Redis เชื่อมต่อสำเร็จ

## ความปลอดภัยก่อนเปิดใช้งานจริง

- เปลี่ยน PostgreSQL password, Redis password และ Google App Password ที่เคยส่งผ่านแชต
- ใช้ Railway Reference Variables แทนการคัดลอก URL ฐานข้อมูลลง repository
- อย่าใส่ `SEED_ADMIN_PASSWORD` และ `SEED_USER_PASSWORD` ใน Production
- เก็บ repository เป็น Private

