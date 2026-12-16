# ScamShield

ScamShield checks suspicious messages, links, job offers and payment requests for common fraud patterns. It explains which rules matched and suggests what to verify before taking action.

## Features

- Scan as a guest or sign in to keep a personal history.
- Review a score from 0 to 100, warning signs and category-specific recommendations.
- See risk totals, category counts and recent scans on the dashboard.
- Search saved scans by category, date or score and filter by category or risk.
- Register, sign in and sign out using Spring Security sessions and BCrypt password hashing.

Each matching rule contributes points once, even when a phrase repeats. The score is capped at 100. Low covers 0-32, medium covers 33-66 and high covers 67-100. The score is a rule-based indicator, not a probability. A low score cannot establish that a request is safe.

## Architecture

```text
Browser (HTML5, CSS3, vanilla JavaScript)
    | same-origin fetch, session cookie and CSRF token
Spring Boot 3.5.14 / Spring Security
    |-- ScanController      -> text rules and recommendations
    |-- AccountService      -> account registration and authentication
    |-- HistoryService      -> signed-in user's scan records
    |-- HealthController    -> database and table availability
    |
Spring Data JPA / Hibernate -> MySQL 8
```

Maven packages [frontend](frontend/) into the executable Spring Boot JAR. The [Java backend](backend/src/main/java/scamshield/) serves the pages and API together. The dashboard calculates its statistics from the signed-in user's history.

**Data handling.** The backend treats URLs as text and never opens them. It processes up to 5,000 characters per scan. Remove private details before submitting. Guest scans are temporary. For signed-in users, MySQL stores the account ID, category, timestamp, score and risk level. The submitted text stays out of the history table.

## Local setup

Use JDK 17 or newer, Maven 3.9+, and a running MySQL 8 server with TLS enabled. Node.js 20+ is optional for the scanner checks. Run commands from the project root.

### 1. Prepare MySQL

Run this statement in MySQL Workbench or the MySQL client.

```sql
CREATE DATABASE IF NOT EXISTS scamshield_db CHARACTER SET utf8mb4;
```

Use a dedicated MySQL account with access to this database. Hibernate needs permission to create and update tables, indexes and foreign keys. It creates `users` and `scan_history` on startup using the entity mappings. No sample data or manual SQL import is required.

### 2. Build

```sh
mvn -f backend/pom.xml package
```

Rebuild after frontend or backend changes. Stop the previous server before replacing a running JAR on Windows.

### 3. Configure credentials and start

Supply these variables through your local shell or IDE. Keep their values outside version control.

| Variable | Purpose |
| --- | --- |
| `SCAMSHIELD_DB_USER` | MySQL username |
| `SCAMSHIELD_DB_PASSWORD` | MySQL password |
| `SCAMSHIELD_DB_PORT` | Optional port, defaults to 3306 |

The direct Java launch works across platforms with these variables set.

```sh
java -jar backend/target/scamshield-1.1.jar
```

For a Bash session, you can set the credentials interactively before running Java.

```bash
read -rp "MySQL user: " SCAMSHIELD_DB_USER
read -rsp "MySQL password: " SCAMSHIELD_DB_PASSWORD
echo
export SCAMSHIELD_DB_USER SCAMSHIELD_DB_PASSWORD
```

**Windows PowerShell alternative.** The included helpers target MySQL80 on port 3306 and expect the MySQL client at `C:\SQLPROGRAM\bin\mysql.exe`. If installed elsewhere, use the direct Java launch or adjust the client path in the configuration and verification scripts.

```powershell
.\backend\configure-mysql80.ps1
.\backend\start.ps1
```

The configuration script tests the connection and saves a Windows-encrypted credential under `%LOCALAPPDATA%\ScamShield\mysql80.xml`. The launcher prefers explicit environment variables. Configure once per Windows account, then use only the start script.

### 4. Verify

Open [ScamShield](http://127.0.0.1:8091/) and check [API health](http://127.0.0.1:8091/api/health). A healthy instance returns HTTP 200 and `{"status":"UP"}`. If port 8091 is occupied, check for an existing instance before starting another. The server binds to localhost.

In a second terminal, run the guest scanner checks against the running server.

```sh
node backend/scan-test.mjs
```

Expect 16 checks covering risk levels, the four categories and invalid inputs. To test persistence, register a local account, sign in, scan a fictional example and compare Dashboard with History after signing in again. The optional [verification queries](backend/verify.sql) display account and scan data. Keep their output private.

## API reference

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check MySQL and both tables |
| GET | `/api/session` | Get sign-in state and CSRF token |
| POST | `/api/register` | Create an account with name, email and password |
| POST | `/api/login` | Submit form-encoded email and password |
| POST | `/api/logout` | End the session |
| POST | `/api/scan` | Analyze JSON with category and content |
| GET | `/api/history` | Return the authenticated user's scans, newest first |

For POST requests, retain the session cookie and send the current session token in the `X-CSRF-TOKEN` header. See [the browser API client](frontend/js/api.js) for the request flow. Accepted scan categories are `message`, `url`, `job` and `payment`.

```json
{
  "category": "job",
  "content": "No interview. Pay a registration fee."
}
```

## Repository hygiene

Keep credentials, database exports, session cookies and logs out of Git. The tracked [application configuration](backend/src/main/resources/application.properties) reads credentials from environment variables. Review staged changes before publishing, especially edits to tracked configuration or SQL files.
