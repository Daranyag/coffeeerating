# Coffee Rating Application

A responsive **Coffee Rating and Voting Web Application** built with **Python Flask**, **SQLite**, **HTML5**, **CSS3**, and **JavaScript (Fetch API)**. Users can vote for their favourite coffee and watch the live leaderboard update and re-rank automatically without page reloads.

## Features

- **Real-time Voting:** Click any coffee's Vote button to immediately increment its vote count in SQLite via `POST /items/<id>/vote`.
- **Atomic SQL Updates:** Uses `BEGIN IMMEDIATE` transactions and `UPDATE items SET votes = votes + 1 WHERE id = ?` with SQLite WAL mode to handle concurrent votes safely.
- **Persistent Storage:** Automatically generates `coffee.db` on startup and preserves existing vote counts across restarts.
- **Live Leaderboard & Tie Handling:** Automatically sorts coffees by highest votes and highlights all coffees tied for first place with a `🏆` badge.
- **Error Handling & Double-Click Guard:** Prevents accidental duplicate submissions while a request is in flight and displays clear error alerts if a request fails or a coffee ID is not found (`404`).
- **Responsive Coffee-Themed UI:** Warm brown, cream, and beige design that adapts cleanly to mobile and desktop screens.

## Tech Stack

- **Backend:** Python, Flask
- **Database:** SQLite (`coffee.db`)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (Fetch API)

## Project Structure

```text
coffee_rating/
├── app.py                # Flask app, SQLite setup, and REST API routes
├── requirements.txt      # Python dependencies
├── .env.example          # Example environment configuration
├── .gitignore            # Git ignore rules (.env, *.db, __pycache__, etc.)
├── templates/
│   └── index.html        # Main HTML5 interface
└── static/
    ├── style.css         # Coffee-themed responsive stylesheet
    └── script.js         # Fetch API voting and dynamic leaderboard logic
```

## Database Schema

`coffee.db` is created automatically on first run with an `items` table:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` |
| `name` | `TEXT` | `NOT NULL` |
| `votes` | `INTEGER` | `DEFAULT 0` |

Seeded items: **Espresso**, **Cappuccino**, **Latte**, **Americano**, **Mocha**.

## Installation & Running Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Daranyag/coffeeerating.git
   cd coffeeerating
   ```

2. **(Optional) Create and activate a virtual environment:**
   ```bash
   python -m venv .venv
   # Windows (PowerShell)
   .venv\Scripts\Activate.ps1
   # macOS / Linux
   source .venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **(Optional) Configure environment variables:**
   ```bash
   cp .env.example .env
   ```

5. **Start the application:**
   ```bash
   python app.py
   ```

6. Open your browser at **http://127.0.0.1:5000**.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Serves the Coffee Rating web interface |
| `GET` | `/items` | Returns all coffee items sorted by `votes` descending as JSON |
| `POST` | `/items/<id>/vote` | Atomically increments `votes` by `1` and returns the updated item (`404` if ID not found) |
