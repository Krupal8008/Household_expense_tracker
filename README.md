
# Household Expense Tracker

A full-stack household expense management application built
using Django REST Framework and React.

The application allows users to create or join households,
manage monthly budgets, record expenses, and monitor
household spending through a dashboard.

## Features

### Authentication
- User registration and login
- JWT authentication
- Automatic access token refresh
- Protected frontend routes

### Household Management
- Create a household
- Join an existing household using an invite code
- Owner and member roles
- Household-specific data isolation

### Expense Management
- Add, edit and delete expenses
- Assign expenses to categories
- Filter expenses by month and year
- Record the user who created an expense

### Budget Management
- Create expense categories
- Set monthly budgets for each category
- Edit budget amounts
- View spending against budgets

### Dashboard
- Total monthly budget
- Total monthly spending
- Remaining budget
- Category-wise spending progress
- Recent expenses
- Month and year selection

### Security
- JWT authentication
- Household-filtered querysets
- Role-based permissions
- Object-level expense permissions
- Environment-based Django configuration

## Technologies Used

### Backend
- Python
- Django
- Django REST Framework
- SimpleJWT
- SQLite

### Frontend
- React
- Vite
- React Router
- Axios
- CSS

## Project Structure

expense-tracker/
|
|-- backend/
|   |-- config/
|   |-- tracker/
|   |-- manage.py
|   |-- requirements.txt
|   |-- .env.example
|
|-- frontend/
|   |-- src/
|   |-- package.json
|   |-- .env.example
|
|-- README.md
|-- .gitignore

## Installation

### 1. Clone the repository

git clone https://github.com/Krupal8008/Household_expense_tracker.git

cd Household_expense_tracker

### 2. Backend Setup

cd backend

Create a virtual environment:

python -m venv venv

Activate it on Windows:

venv\Scripts\activate

Install dependencies:

pip install -r requirements.txt

Create a `.env` file using `.env.example`.

Generate a Django secret key and configure
the environment variables.

Run database migrations:

python manage.py migrate

Create an admin user:

python manage.py createsuperuser

Start Django:

python manage.py runserver

Backend runs at:

http://127.0.0.1:8000/

### 3. Frontend Setup

Open another terminal.

Navigate to the frontend:

cd frontend

Install dependencies:

npm install

Create `.env.local` using `.env.example`.

Start React:

npm run dev

Frontend runs at:

http://localhost:5173/

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register/ | Register |
| POST | /api/auth/login/ | Login |
| POST | /api/auth/refresh/ | Refresh token |
| GET | /api/me/ | Current user |
| POST | /api/household/ | Create household |
| POST | /api/household/join/ | Join household |
| GET, POST | /api/categories/ | List/create categories |
| GET, POST | /api/budgets/ | List/create budgets |
| GET, POST | /api/expenses/ | List/create expenses |
| GET | /api/summary/ | Monthly dashboard summary |

Detail endpoints also support the appropriate
retrieve, update and delete operations.

Protected endpoints require:

Authorization: Bearer <access_token>

## Database Models

- User: Authentication and account information
- Household: Household information and invite code
- Profile: Household membership and role
- Category: Household expense categories
- Budget: Monthly category budgets
- Expense: Individual household expenses

## Testing

Run backend tests:

cd backend

python manage.py test tracker

Tests cover authentication requirements, household
data isolation, role-based permissions, expense
management and dashboard calculations.

## Security

- Private environment variables are not committed.
- Django DEBUG should be disabled in production.
- Access to household records is restricted.
- Backend permissions enforce owner/member rules.

## Future Improvements

- Spending analytics and charts
- CSV expense export
- Budget notifications
- Recurring expenses
- Multiple household support per user
