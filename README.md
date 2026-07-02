# Project Management

Hệ thống quản lý dự án nội bộ cho công ty làm web/app, gồm frontend React Vite + Tailwind CSS 3 và backend NextJS API routes dùng MongoDB/Mongoose.

## Cấu trúc

```txt
project-management/
  frontend/
    src/
      api/
      components/
      constants/
      hooks/
      pages/
      routes/
      styles/
      utils/
    tailwind.config.js
    postcss.config.js
  backend/
    src/
      app/api/
      constants/
      lib/
      middleware/
      models/
      services/
```

## Chạy local

Backend:

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Frontend:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Khi chạy local, đặt `VITE_API_BASE_URL=http://localhost:10000/api`.

Đăng nhập local:

- Tài khoản nằm trong collection `users`.
- Tài khoản nhân viên liên kết hồ sơ nhân viên qua `employeeId`; nếu không truyền `employeeId`, backend tự dùng `username` làm mã nhân viên.
- Import tài khoản mẫu qua `POST /api/users/import`.
- Đăng nhập qua `POST /api/auth/login` với `{ "username": "...", "password": "..." }`.

## MongoDB Atlas

1. Tạo project và cluster trên MongoDB Atlas.
2. Tạo database user có quyền read/write.
3. Thêm IP deploy Render hoặc dùng `0.0.0.0/0` nếu cần mở nhanh.
4. Copy connection string vào `MONGODB_URI`.
5. Đặt `DATABASE_NAME=project_management`.

## Deploy backend Render bằng Docker

1. Tạo Web Service mới trên Render từ repo.
2. Root directory: `project-management/backend`.
3. Environment: Docker.
4. Thêm env:
   - `MONGODB_URI`
   - `DATABASE_NAME=project_management`
   - `CORS_ORIGIN=https://your-frontend.vercel.app`
   - `NODE_ENV=production`
   - `PORT=10000`
   - Cloudinary env nếu dùng upload phía server.
5. Render sẽ dùng `Dockerfile`, expose port `10000`, chạy `npm start`.

## Deploy frontend Vercel

1. Import repo vào Vercel.
2. Root directory: `project-management/frontend`.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Thêm env:
   - `VITE_API_BASE_URL=https://your-backend-url.onrender.com/api`
   - `VITE_CLOUDINARY_CLOUD_NAME=dzltwrydv`
   - `VITE_CLOUDINARY_UPLOAD_PRESET=quanlynhansu`

## API chính

Project:

```txt
GET    /api/projects
GET    /api/projects/:id
POST   /api/projects
PUT    /api/projects/:id
DELETE /api/projects/:id
GET    /api/projects/:id/tasks
GET    /api/projects/:id/members
POST   /api/projects/:id/members
PUT    /api/projects/:id/members/:employeeId
DELETE /api/projects/:id/members/:employeeId
```

Task:

```txt
GET    /api/tasks
GET    /api/tasks/:id
POST   /api/tasks
PUT    /api/tasks/:id
DELETE /api/tasks/:id
PATCH  /api/tasks/:id/status
```

Employee:

```txt
GET    /api/employees
GET    /api/employees/:id
POST   /api/employees
PUT    /api/employees/:id
DELETE /api/employees/:id
POST   /api/employees/import
GET    /api/employees/by-task-type?taskType=BA
```

User/Auth:

```txt
POST   /api/auth/login
GET    /api/users
POST   /api/users
PUT    /api/users/:username
DELETE /api/users/:username
POST   /api/users/import
```

Tất cả API trả về:

```js
{ success: true, message: "Thành công", data: {} }
```

Khi lỗi:

```js
{ success: false, message: "Nội dung lỗi", errors: [] }
```
