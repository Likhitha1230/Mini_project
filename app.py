import os
import sqlite3
from pathlib import Path
from collections import defaultdict
from flask import Flask, Response, jsonify, request, send_from_directory
from datetime import datetime

APP_DIR = Path(__file__).resolve().parent
DB_FILE = APP_DIR / "traffic_data.db"

app = Flask(__name__, static_folder=str(APP_DIR), static_url_path="")

# Demo credentials
DEMO_USERNAME = "admin"
DEMO_PASSWORD = "traffic123"

def get_db():
    """Get database connection"""
    conn = sqlite3.connect(str(DB_FILE))
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize database tables"""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS traffic_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            location TEXT NOT NULL,
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            cars INTEGER NOT NULL,
            bikes INTEGER NOT NULL,
            buses INTEGER NOT NULL,
            trucks INTEGER NOT NULL,
            density REAL NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

# Initialize database
init_db()

def record_to_dict(record):
    """Convert database record to dictionary"""
    return {
        'id': record['id'],
        'location': record['location'],
        'date': record['date'],
        'time': record['time'],
        'cars': record['cars'],
        'bikes': record['bikes'],
        'buses': record['buses'],
        'trucks': record['trucks'],
        'density': record['density'],
        'total_vehicles': record['cars'] + record['bikes'] + record['buses'] + record['trucks']
    }

def calculate_analytics(records):
    """Calculate analytics from traffic records"""
    if not records:
        return {}
    
    hourly_totals = defaultdict(int)
    daily_totals = defaultdict(int)
    location_totals = defaultdict(int)
    vehicle_type_totals = {'cars': 0, 'bikes': 0, 'buses': 0, 'trucks': 0}
    density_values = []
    
    for record in records:
        hour = record['time'][:2] + ":00"
        total_vehicles = record['cars'] + record['bikes'] + record['buses'] + record['trucks']
        
        hourly_totals[hour] += total_vehicles
        daily_totals[record['date']] += total_vehicles
        location_totals[record['location']] += total_vehicles
        
        vehicle_type_totals['cars'] += record['cars']
        vehicle_type_totals['bikes'] += record['bikes']
        vehicle_type_totals['buses'] += record['buses']
        vehicle_type_totals['trucks'] += record['trucks']
        
        density_values.append(record['density'])
    
    # Sort data for charts
    hourly_items = sorted(hourly_totals.items(), key=lambda x: x[0])
    daily_items = sorted(daily_totals.items(), key=lambda x: x[0])
    location_items = sorted(location_totals.items(), key=lambda x: x[1], reverse=True)
    
    # Calculate statistics
    total_vehicles = sum(r['cars'] + r['bikes'] + r['buses'] + r['trucks'] for r in records)
    average_flow = round(total_vehicles / len(records), 2) if records else 0
    
    peak_hour = max(hourly_items, key=lambda x: x[1]) if hourly_items else ('N/A', 0)
    low_hour = min(hourly_items, key=lambda x: x[1]) if hourly_items else ('N/A', 0)
    busiest_day = max(daily_items, key=lambda x: x[1]) if daily_items else ('N/A', 0)
    busiest_location = max(location_items, key=lambda x: x[1]) if location_items else ('N/A', 0)
    
    return {
        'total_records': len(records),
        'total_vehicles': total_vehicles,
        'average_flow': average_flow,
        'peak_hour': peak_hour[0],
        'peak_hour_value': peak_hour[1],
        'low_hour': low_hour[0],
        'low_hour_value': low_hour[1],
        'busiest_day': busiest_day[0],
        'busiest_day_value': busiest_day[1],
        'busiest_location': busiest_location[0],
        'busiest_location_value': busiest_location[1],
        'average_density': round(sum(density_values) / len(density_values), 2) if density_values else 0,
        'hourly_labels': [item[0] for item in hourly_items],
        'hourly_values': [item[1] for item in hourly_items],
        'daily_labels': [item[0] for item in daily_items],
        'daily_values': [item[1] for item in daily_items],
        'location_labels': [item[0] for item in location_items],
        'location_values': [item[1] for item in location_items],
        'vehicle_types': ['Cars', 'Bikes', 'Buses', 'Trucks'],
        'vehicle_values': [vehicle_type_totals['cars'], vehicle_type_totals['bikes'], 
                          vehicle_type_totals['buses'], vehicle_type_totals['trucks']]
    }

# Routes
@app.route("/")
def home():
    return send_from_directory(APP_DIR, "index.html")

@app.route("/favicon.ico")
def favicon():
    return Response(status=204)

@app.route("/api/login", methods=["POST"])
def login():
    payload = request.get_json(force=True, silent=True) or {}
    username = payload.get("username", "")
    password = payload.get("password", "")

    if username == DEMO_USERNAME and password == DEMO_PASSWORD:
        return jsonify({"success": True, "message": "Login successful"})

    return jsonify({"success": False, "message": "Invalid login ID or password"}), 401

@app.route("/api/traffic-records", methods=["GET"])
def get_traffic_records():
    """Get all traffic records"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM traffic_records ORDER BY created_at DESC')
        records = [record_to_dict(dict(record)) for record in cursor.fetchall()]
        conn.close()
        return jsonify(records)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/traffic-records", methods=["POST"])
def add_traffic_record():
    """Add a new traffic record"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['location', 'date', 'time', 'cars', 'bikes', 'buses', 'trucks', 'density']
        if not all(field in data for field in required_fields):
            return jsonify({"error": "Missing required fields"}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO traffic_records (location, date, time, cars, bikes, buses, trucks, density)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data['location'],
            data['date'],
            data['time'],
            int(data['cars']),
            int(data['bikes']),
            int(data['buses']),
            int(data['trucks']),
            float(data['density'])
        ))
        conn.commit()
        record_id = cursor.lastrowid
        
        # Fetch the newly created record
        cursor.execute('SELECT * FROM traffic_records WHERE id = ?', (record_id,))
        record = record_to_dict(dict(cursor.fetchone()))
        conn.close()
        
        return jsonify({"success": True, "record": record}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/traffic-records/<int:record_id>", methods=["DELETE"])
def delete_traffic_record(record_id):
    """Delete a traffic record"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM traffic_records WHERE id = ?', (record_id,))
        conn.commit()
        affected_rows = cursor.rowcount
        conn.close()
        
        if affected_rows == 0:
            return jsonify({"error": "Record not found"}), 404
        
        return jsonify({"success": True, "message": "Record deleted"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/analytics", methods=["GET"])
def get_analytics():
    """Get analytics and summary data"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM traffic_records')
        records = [dict(record) for record in cursor.fetchall()]
        conn.close()
        
        analytics = calculate_analytics(records)
        return jsonify(analytics)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)
