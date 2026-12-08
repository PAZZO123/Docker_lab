<?php
header('Content-Type: application/json');

function respond($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function validate($in) {
    $s = [
        'reg_number' => trim($in['reg_number'] ?? ''),
        'full_name'  => trim($in['full_name'] ?? ''),
        'email'      => trim($in['email'] ?? ''),
        'department' => trim($in['department'] ?? ''),
        'year'       => (int) ($in['year'] ?? 0),
    ];
    if ($s['reg_number'] === '' || $s['full_name'] === '' || $s['department'] === '') {
        respond(['error' => 'All fields are required.'], 422);
    }
    if (!filter_var($s['email'], FILTER_VALIDATE_EMAIL)) {
        respond(['error' => 'Please enter a valid email.'], 422);
    }
    if ($s['year'] < 1 || $s['year'] > 6) {
        respond(['error' => 'Year must be between 1 and 6.'], 422);
    }
    return $s;
}

$method = $_SERVER['REQUEST_METHOD'];
$id     = (int) ($_GET['id'] ?? 0);
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

try {
    require 'db.php';

    switch ($method) {
        case 'GET':     // READ (with search)
            $q = '%' . ($_GET['q'] ?? '') . '%';
            $stmt = $pdo->prepare(
                'SELECT * FROM students
                 WHERE full_name LIKE ? OR reg_number LIKE ? OR department LIKE ?
                 ORDER BY id DESC'
            );
            $stmt->execute([$q, $q, $q]);
            respond($stmt->fetchAll());

        case 'POST':    // CREATE
            $s = validate($input);
            $stmt = $pdo->prepare(
                'INSERT INTO students (reg_number, full_name, email, department, year)
                 VALUES (?, ?, ?, ?, ?)'
            );
            $stmt->execute(array_values($s));
            respond(['message' => 'Student added.'], 201);

        case 'PUT':     // UPDATE
            $s = validate($input);
            $stmt = $pdo->prepare(
                'UPDATE students
                 SET reg_number = ?, full_name = ?, email = ?, department = ?, year = ?
                 WHERE id = ?'
            );
            $stmt->execute([...array_values($s), $id]);
            respond(['message' => 'Student updated.']);

        case 'DELETE':  // DELETE
            $stmt = $pdo->prepare('DELETE FROM students WHERE id = ?');
            $stmt->execute([$id]);
            respond(['message' => 'Student deleted.']);

        default:
            respond(['error' => 'Method not allowed.'], 405);
    }
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        respond(['error' => 'That registration number or email already exists.'], 409);
    }
    respond(['error' => 'Database error: ' . $e->getMessage()], 500);
}