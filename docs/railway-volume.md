# การเก็บรูปด้วย Railway Persistent Volume

ระบบเลือกตำแหน่งเก็บไฟล์ตามลำดับนี้:

1. `UPLOADS_DIR` เมื่อกำหนดเอง
2. `RAILWAY_VOLUME_MOUNT_PATH` ที่ Railway สร้างให้อัตโนมัติ
3. โฟลเดอร์ `backend/uploads` เมื่อรันในเครื่อง

## ตั้งค่าใน Railway

1. เปิด Railway project
2. เลือก service `backend`
3. เพิ่ม Volume ให้ service
4. ตั้ง Mount Path เป็น `/app/uploads`
5. ไม่ต้องสร้าง `RAILWAY_VOLUME_MOUNT_PATH` เอง
6. Redeploy backend
7. อัปโหลดรูปหนึ่งรูป แล้ว redeploy อีกครั้งเพื่อตรวจว่ารูปเดิมยังเปิดได้

หากกำหนด `UPLOADS_DIR` เอง ค่าต้องเป็น `/app/uploads` เช่นเดียวกับ Mount Path
ห้ามตั้งไปยังตำแหน่งอื่นนอก Volume เพราะไฟล์จะไม่คงอยู่หลัง deploy

