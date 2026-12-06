# SaiU CampusFind

## Campus Lost and Found System

This is my Web Technology project developed
for Sai University. The main purpose of this
project is to help students find their lost
belongings inside the university campus.

Students can report lost or found items,
view item details and submit claims.

## Project Details

- Name: Purini Tejeswar
- University: Sai University
- Semester: 3
- Subject: Web Technology
- Project: Campus Lost and Found System

## Features

- Student registration and login
- Report lost and found items
- Upload item images
- View reported items
- View item details
- Submit ownership claims
- Admin dashboard
- User authentication
- Database storage

## Technologies Used

Frontend:
- HTML
- CSS
- JavaScript

Backend:
- Node.js
- Express.js

Database:
- MongoDB
- Mongoose

Other Tools:
- Visual Studio Code
- Postman
- JWT Authentication
- Multer

## Project Structure

Campus-Lost_Found/
    public/
        index.html
        login.html
        register.html
        report.html
        admin.html
        style.css
        auth.css
        script.js
        college.webp
    uploads/
    postman/
    server.js
    seed.js
    package.json
    package-lock.json
    .gitignore
    README.md

## How the Project Works

First, the student creates an account using
the registration page.

After registration, the student can login
and access the website.

If a student loses or finds an item, they
can report it by entering the item name,
category, location and description.

The item details are stored in MongoDB
through the backend API.

Other students can view the reported items
and submit a claim if an item belongs to them.

The admin dashboard helps manage the
reported items and claims.

## Installation

1. Install Node.js and MongoDB.
2. Open the project folder in VS Code.
3. Open the terminal.
4. Install the required packages.

```bash
npm install
```

5. Configure the .env file with the required
   database connection and JWT secret.

6. Start the MongoDB service.

7. Run the backend server.

```bash
node server.js
```

8. Open the website in the browser.

```text
http://localhost:3001
```

## Database

MongoDB is used to store the application data.

The main collections are:

- Users
- Items
- Claims

The users collection stores account details.

The items collection stores lost and found
item information.

The claims collection stores ownership
claim information.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/register | Register user |
| POST | /api/login | Login user |
| GET | /api/items | View items |
| POST | /api/items | Report item |
| POST | /api/claims | Submit claim |

## API Testing

I used Postman to test the backend APIs.

The login API returned 200 OK and generated
a JWT token.

The GET items API returned 200 OK and
displayed the items stored in MongoDB.

The claim API requires further testing.

## Security

JWT authentication is used to identify
logged-in users.

Passwords are stored using hashing.

The environment file is used to store
private configuration details.

Sensitive information should not be
uploaded to GitHub.

## Challenges Faced

During the development of this project,
I faced some issues with MongoDB connection,
API authentication and frontend styling.

I used VS Code and Postman to identify
and debug these issues.

## Future Improvements

- Email notifications
- Advanced search options
- QR code identification
- Mobile application
- Online deployment
- Improved claim verification

## What I Learned

Through this project, I learned how to
connect the frontend and backend, create
REST APIs, store data in MongoDB and test
APIs using Postman.

I also learned about user authentication,
image uploading and debugging.

## Conclusion

SaiU CampusFind helps students report and
find lost belongings within the university.

This project helped me understand how a
full-stack web application works.

## Developer

Purini Tejeswar
Sai University
Web Technology - Semester 3