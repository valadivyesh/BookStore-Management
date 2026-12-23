# Book Store Management System

Book Store REST API with a web dashboard, built with Node.js, Express, MongoDB and JWT using the MVC pattern.

**Developed by:** Divyesh

## Features
- JWT login, bcrypt password hashing, role-based access
- Categories, Authors, Books (with cover upload), Customers and Orders
- Search, sorting and pagination in every table
- Stock reduces on order and returns on cancel; no overselling
- Order flow: Pending → Shipped → Delivered (Pending or Shipped can be Cancelled)
- Linked records are protected from deletion
- Admin dashboard with totals, low stock and revenue

## Tech Stack
Node.js, Express 5, MongoDB, Mongoose, JWT, bcrypt, Multer, HTML/CSS/JavaScript

## Setup
Requires Node.js 20.19+ and a running MongoDB.

```bash
npm install
cp .env.example .env    # Windows: copy .env.example .env
npm start
```
Open http://localhost:9000

## Environment Variables
| Name | Example |
|---|---|
| PORT | 9000 |
| MONGO_URI | mongodb://127.0.0.1:27017/BookStore |
| JWT_SECRET | any long random text |
| JWT_EXPIRE | 7d |

## Roles
| Role | Access |
|---|---|
| Admin | Everything |
| Manager | View all; add and edit everything, change order status |
| Cashier | View all; manage customers and add or edit orders, change order status |
| Customer | No staff access |

The first registered account becomes **Admin**. Later public registrations are **Customer**. An Admin creates staff with `POST /api/register`, sending the Admin token and a `role`.

## API Endpoints
Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Use |
|---|---|---|
| POST | /api/register | Register |
| POST | /api/login | Login |
| PUT | /api/change-password | Change password |
| GET, POST | /api/{resource} | List, add |
| GET, PUT, DELETE | /api/{resource}/:id | View, edit, delete |
| PATCH | /api/orders/:id/status | Change status |
| GET | /api/dashboard | Totals (Admin) |

`{resource}` = categories, authors, books, customers, orders

## Folder Structure
```
config/  controllers/  middleware/  models/  routes/
utils/   public/ (web UI)  uploads/  screenshots/  app.js
```

## Screenshots

### Login
![login](screenshots/01-login.png)

### Dashboard
![dashboard](screenshots/02-dashboard.png)

### Categories
![categories](screenshots/03-categories.png)

### Authors
![authors](screenshots/04-authors.png)

### Books
![books](screenshots/05-books.png)

### Customers
![customers](screenshots/06-customers.png)

### Orders
![orders](screenshots/07-orders.png)

### Add Book
![add-book](screenshots/08-add-book.png)

## Author
Divyesh
