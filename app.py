import os
import sqlite3
from flask import Flask, g, jsonify, render_template

# Create the Flask application instance
app = Flask(__name__)

# Store coffee.db inside the same folder as app.py
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, "coffee.db")

# Default coffee items to insert on first run
INITIAL_COFFEES = [
    "Espresso",
    "Cappuccino",
    "Latte",
    "Americano",
    "Mocha",
]


def get_db() -> sqlite3.Connection:
    """
    Open a SQLite connection for the current request if one does not exist yet.
    Configures Row factory so query results can be accessed by column name.
    """
    if "db" not in g:
        conn = sqlite3.connect(DATABASE_PATH, timeout=10.0)
        conn.row_factory = sqlite3.Row
        g.db = conn
    return g.db


@app.teardown_appcontext
def close_db(exception: BaseException | None = None) -> None:
    """Ensure the database connection is closed when the request ends."""
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db() -> None:
    """
    Create the items table if it does not exist and seed the five default
    coffees only when the table is empty (preserving existing votes on restart).
    """
    conn = sqlite3.connect(DATABASE_PATH, timeout=10.0)
    try:
        # Enable Write-Ahead Logging for safer concurrent reads and writes
        conn.execute("PRAGMA journal_mode=WAL")
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    votes INTEGER DEFAULT 0
                )
                """
            )
            # Only insert initial coffees if the table has no rows yet
            existing_count = conn.execute("SELECT COUNT(*) FROM items").fetchone()[0]
            if existing_count == 0:
                conn.executemany(
                    "INSERT INTO items (name, votes) VALUES (?, 0)",
                    [(name,) for name in INITIAL_COFFEES],
                )
    finally:
        conn.close()


@app.route("/")
def index():
    """Serve the main Coffee Rating web page."""
    return render_template("index.html")


@app.route("/items", methods=["GET"])
def get_items():
    """
    Retrieve all coffee items sorted by votes in descending order.
    Ties are ordered consistently by item ID ascending.
    """
    db = get_db()
    rows = db.execute(
        "SELECT id, name, votes FROM items ORDER BY votes DESC, id ASC"
    ).fetchall()

    items = [
        {"id": row["id"], "name": row["name"], "votes": row["votes"]}
        for row in rows
    ]
    return jsonify(items), 200


@app.route("/items/<int:item_id>/vote", methods=["POST"])
def vote_item(item_id: int):
    """
    Atomically increment the vote count for a given coffee ID by 1
    and return the updated coffee item as JSON. Returns 404 if not found.
    """
    db = get_db()
    try:
        # BEGIN IMMEDIATE acquires a write lock right away so concurrent
        # requests queue safely instead of overwriting each other.
        db.execute("BEGIN IMMEDIATE")
        cursor = db.execute(
            "UPDATE items SET votes = votes + 1 WHERE id = ?",
            (item_id,),
        )

        if cursor.rowcount == 0:
            db.rollback()
            return jsonify({"error": f"Coffee item with id {item_id} not found."}), 404

        updated_row = db.execute(
            "SELECT id, name, votes FROM items WHERE id = ?",
            (item_id,),
        ).fetchone()
        db.commit()
    except sqlite3.Error:
        db.rollback()
        return jsonify({"error": "Database error while recording vote."}), 500

    return jsonify(
        {
            "id": updated_row["id"],
            "name": updated_row["name"],
            "votes": updated_row["votes"],
        }
    ), 200


# Initialize the database when the application module is loaded
init_db()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
