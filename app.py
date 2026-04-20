# ════════════════════════════════════════════════
#  AGILE SPRINT DASHBOARD — app.py
#  This is the Python Flask backend (the server)
#  It handles all data: saving, loading, updating
#  Author: [Your Name]
# ════════════════════════════════════════════════

from flask import Flask, jsonify, request, render_template
import json
import os
from datetime import datetime

# Create the Flask app
# Flask is a lightweight Python web framework
app = Flask(__name__)

# Path to our data file (where everything is saved)
DATA_FILE = 'data.json'


# ── HELPER FUNCTIONS ────────────────────────────

def load_data():
    """Load all data from the JSON file"""
    if not os.path.exists(DATA_FILE):
        return get_default_data()
    with open(DATA_FILE, 'r') as f:
        return json.load(f)

def save_data(data):
    """Save all data to the JSON file"""
    with open(DATA_FILE, 'w') as f:
        json.dump(data, f, indent=2)

def get_default_data():
    """Returns starter data if no file exists yet"""
    return {
        "sprint": {
            "name": "Sprint 1",
            "goal": "Build the core login and dashboard features",
            "start_date": "2025-01-01",
            "end_date": "2025-01-14",
            "health": "green"
        },
        "tasks": [
            {"id": 1, "title": "Design login page UI", "points": 3, "status": "done", "assignee": "Alex"},
            {"id": 2, "title": "Build authentication API", "points": 5, "status": "in-progress", "assignee": "Sam"},
            {"id": 3, "title": "Write unit tests for auth", "points": 3, "status": "todo", "assignee": "Jordan"},
            {"id": 4, "title": "Set up CI/CD pipeline", "points": 5, "status": "todo", "assignee": "Alex"},
            {"id": 5, "title": "Database schema design", "points": 2, "status": "done", "assignee": "Sam"}
        ],
        "retro": [
            {"id": 1, "type": "good", "text": "Great team communication this sprint!"},
            {"id": 2, "type": "improve", "text": "Need better estimation on backend tasks"},
            {"id": 3, "type": "action", "text": "Add 30min buffer to all story point estimates"}
        ],
        "velocity": [
            {"sprint": "Sprint 1", "planned": 18, "completed": 16},
            {"sprint": "Sprint 2", "planned": 20, "completed": 20},
            {"sprint": "Sprint 3", "planned": 22, "completed": 18},
            {"sprint": "Sprint 4", "planned": 20, "completed": 21},
            {"sprint": "Sprint 5", "planned": 24, "completed": 22}
        ]
    }


# ── ROUTES ──────────────────────────────────────
# Routes are URLs the browser can visit

@app.route('/')
def index():
    """Serve the main HTML page"""
    return render_template('index.html')


@app.route('/api/data', methods=['GET'])
def get_data():
    """Return all dashboard data as JSON"""
    return jsonify(load_data())


@app.route('/api/sprint', methods=['PUT'])
def update_sprint():
    """Update sprint information"""
    data = load_data()
    updates = request.get_json()
    data['sprint'].update(updates)
    save_data(data)
    return jsonify({"success": True, "sprint": data['sprint']})


@app.route('/api/task', methods=['POST'])
def add_task():
    """Add a new task to the board"""
    data = load_data()
    new_task = request.get_json()

    # Generate a unique ID (max existing ID + 1)
    max_id = max((t['id'] for t in data['tasks']), default=0)
    new_task['id'] = max_id + 1

    # Default status is todo if not provided
    if 'status' not in new_task:
        new_task['status'] = 'todo'

    data['tasks'].append(new_task)
    save_data(data)
    return jsonify({"success": True, "task": new_task})


@app.route('/api/task/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    """Update a task (e.g. move it to a new column)"""
    data = load_data()
    updates = request.get_json()

    for task in data['tasks']:
        if task['id'] == task_id:
            task.update(updates)
            save_data(data)
            return jsonify({"success": True, "task": task})

    return jsonify({"success": False, "error": "Task not found"}), 404


@app.route('/api/task/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    """Delete a task from the board"""
    data = load_data()
    data['tasks'] = [t for t in data['tasks'] if t['id'] != task_id]
    save_data(data)
    return jsonify({"success": True})


@app.route('/api/retro', methods=['POST'])
def add_retro():
    """Add a new retrospective item"""
    data = load_data()
    new_item = request.get_json()

    max_id = max((r['id'] for r in data['retro']), default=0)
    new_item['id'] = max_id + 1

    data['retro'].append(new_item)
    save_data(data)
    return jsonify({"success": True, "item": new_item})


@app.route('/api/retro/<int:item_id>', methods=['DELETE'])
def delete_retro(item_id):
    """Delete a retrospective item"""
    data = load_data()
    data['retro'] = [r for r in data['retro'] if r['id'] != item_id]
    save_data(data)
    return jsonify({"success": True})


@app.route('/api/velocity', methods=['POST'])
def add_velocity():
    """Add a new sprint's velocity data"""
    data = load_data()
    new_entry = request.get_json()
    data['velocity'].append(new_entry)
    save_data(data)
    return jsonify({"success": True})


@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Calculate and return sprint statistics"""
    data = load_data()
    tasks = data['tasks']

    total   = len(tasks)
    done    = len([t for t in tasks if t['status'] == 'done'])
    in_prog = len([t for t in tasks if t['status'] == 'in-progress'])
    todo    = len([t for t in tasks if t['status'] == 'todo'])

    total_points    = sum(t.get('points', 0) for t in tasks)
    done_points     = sum(t.get('points', 0) for t in tasks if t['status'] == 'done')
    percent_done    = round((done / total * 100) if total > 0 else 0)

    return jsonify({
        "total": total,
        "done": done,
        "in_progress": in_prog,
        "todo": todo,
        "total_points": total_points,
        "done_points": done_points,
        "percent_done": percent_done
    })


# ── START THE SERVER ─────────────────────────────
if __name__ == '__main__':
    # debug=True means the server auto-restarts when you edit code
    print("🚀 Agile Dashboard running at http://localhost:5000")
    app.run(debug=True, port=5000)