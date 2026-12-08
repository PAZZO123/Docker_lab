# Student Records Manager — Docker Lab

An interactive CRUD web application (Create, Read, Update, Delete student records)
built with **PHP**, served by **Apache**, storing data in **MySQL**, and deployed with
**Docker** and **Docker Compose**.

Docker Hub image: [`mrpatrick1/student-records-manager`](https://hub.docker.com/r/mrpatrick1/student-records-manager)

## Features
- Dashboard with animated statistics cards
- Doughnut chart of students per department (click a slice to filter)
- Instant search, department and year filters, sortable columns
- Add / edit students in a pop-up form with validation
- Delete with a confirmation dialog
- Toast notifications, dark mode, export to CSV
- Data persists in a Docker volume

## Architecture

```
Browser ──► localhost:8080 ──► [ student-web: Apache + PHP 8.3 ] ──PDO──► [ student-db: MySQL 8.4 ] ◄── volume db_data
Browser ──► localhost:8081 ──► [ student-phpmyadmin ] ─────────────────────────┘
```

| Container | Image | Port |
|-----------|-------|------|
| student-web | `mrpatrick1/student-records-manager` (built from `Dockerfile`, based on `php:8.3-apache`) | 8080 |
| student-db | `mysql:8.4` | internal |
| student-phpmyadmin | `phpmyadmin:5` | 8081 |

The browser page (`index.html` + `app.js`) talks to `api.php` with `fetch` and JSON:

| CRUD | HTTP method | Request |
|------|-------------|---------|
| Create | POST | `api.php` + JSON body |
| Read | GET | `api.php` |
| Update | PUT | `api.php?id=3` + JSON body |
| Delete | DELETE | `api.php?id=3` |

## Project structure

```
├── Dockerfile            # builds the Apache + PHP image
├── docker-compose.yml    # runs web + db + phpmyadmin together
├── .env.example          # settings template (copy to .env)
├── db/init.sql           # creates the students table + sample data
└── src/
    ├── db.php            # MySQL connection (PDO)
    ├── api.php           # CRUD API (JSON)
    ├── index.html        # page layout
    ├── app.js            # interactivity
    └── style.css         # design, dark mode, animations
```

## How to run

Requires Docker Desktop (or Docker Engine with the Compose plugin).

```bash
git clone https://github.com/PAZZO123/Docker_lab.git
cd Docker_lab
cp .env.example .env          # Windows: copy .env.example .env
docker compose up -d
```

- App: http://localhost:8080
- phpMyAdmin: http://localhost:8081 (user `app`, password from `.env`)

`docker compose up -d` pulls the published image from Docker Hub.
To build the image from the source code instead, run `docker compose up -d --build`.

## Useful commands

```bash
docker compose ps            # container status
docker compose logs web      # Apache / PHP logs
docker compose down          # stop (data is kept)
docker compose down -v       # stop and delete the data
```
