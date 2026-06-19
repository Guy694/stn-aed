# Database Notes

## Migration Order

1. รัน schema/seed ของข้อมูลหลักที่ต้องใช้ เช่น `aed.sql`, `aed_reports.sql`, `database/dental_units.sql`, `database/health_stations.sql`
2. รัน runtime migration:

```bash
npm run migrate
```

หรือรันทีละไฟล์:

```bash
mysql -u <user> -p <database> < database/migrations/001_runtime_tables.sql
mysql -u <user> -p <database> < database/migrations/002_registration_email_positions.sql
mysql -u <user> -p <database> < database/migrations/003_security_event_logs.sql
mysql -u <user> -p <database> < database/migrations/004_health_station_survey_columns.sql
```

ถ้า MySQL อยู่ใน Docker:

```bash
DB_MIGRATION_RUNNER=docker DB_DOCKER_CONTAINER=<mysql-container-name> npm run migrate
```

ถ้าใช้ Docker Compose:

```bash
DB_MIGRATION_RUNNER=compose DB_DOCKER_SERVICE=<mysql-service-name> npm run migrate
```

## Runtime Tables

- `user_module_permissions`: สิทธิ์ staff รายโมดูล
- `website_visit_logs`: visitor counter และ recent visit logs
- `admin_audit_logs`: audit trail ของ admin actions
- `security_event_logs`: security/audit anomaly events
- `staff_positions`: master data ตำแหน่งเจ้าหน้าที่
- `health_stations`: migration 004 เพิ่มข้อมูลสำรวจและสถานะอุปกรณ์

## Safety

- อย่ารัน SQL ที่มี `DROP TABLE` บน production โดยไม่ backup ก่อน
- `database/dental_units.sql` ควรจัดการเฉพาะ dental tables เท่านั้น
- scripts ที่เชื่อม DB ต้องอ่าน credential จาก environment variables
