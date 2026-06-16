from flask import Flask, request, jsonify
from database import get_db_connection

app = Flask(__name__)

VALID_STATUSES = ('Open', 'In Progress', 'Resolved')


@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    return response


def row_to_dict(row):
    return dict(row)


@app.route('/api/requests', methods=['GET'])
def list_requests():
    status = request.args.get('status')
    conn = get_db_connection()
    if status and status in VALID_STATUSES:
        rows = conn.execute(
            'SELECT * FROM service_requests WHERE status = ? ORDER BY created_at DESC',
            (status,)
        ).fetchall()
    else:
        rows = conn.execute(
            'SELECT * FROM service_requests ORDER BY created_at DESC'
        ).fetchall()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])


@app.route('/api/requests', methods=['POST'])
def create_request():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({'error': 'Request body is required'}), 400

    title = (data.get('title') or '').strip()
    description = (data.get('description') or '').strip()
    category = (data.get('category') or '').strip()

    if not title or not description or not category:
        return jsonify({'error': 'title, description, and category are required'}), 400

    conn = get_db_connection()
    cursor = conn.execute(
        'INSERT INTO service_requests (title, description, category) VALUES (?, ?, ?)',
        (title, description, category)
    )
    conn.commit()
    row = conn.execute(
        'SELECT * FROM service_requests WHERE id = ?', (cursor.lastrowid,)
    ).fetchone()
    conn.close()
    return jsonify(row_to_dict(row)), 201


@app.route('/api/requests/<int:request_id>', methods=['GET'])
def get_request(request_id):
    conn = get_db_connection()
    row = conn.execute(
        'SELECT * FROM service_requests WHERE id = ?', (request_id,)
    ).fetchone()
    conn.close()
    if row is None:
        return jsonify({'error': 'Request not found'}), 404
    return jsonify(row_to_dict(row))


@app.route('/api/requests/<int:request_id>', methods=['PUT'])
def update_request(request_id):
    data = request.get_json(silent=True)
    if not data or 'status' not in data:
        return jsonify({'error': 'status field is required'}), 400

    new_status = data['status']
    if new_status not in VALID_STATUSES:
        return jsonify({'error': f'status must be one of: {", ".join(VALID_STATUSES)}'}), 400

    conn = get_db_connection()
    cursor = conn.execute(
        'UPDATE service_requests SET status = ? WHERE id = ?',
        (new_status, request_id)
    )
    conn.commit()
    if cursor.rowcount == 0:
        conn.close()
        return jsonify({'error': 'Request not found'}), 404

    row = conn.execute(
        'SELECT * FROM service_requests WHERE id = ?', (request_id,)
    ).fetchone()
    conn.close()
    return jsonify(row_to_dict(row))


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
