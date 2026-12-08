CREATE TABLE IF NOT EXISTS students (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    reg_number VARCHAR(20)  NOT NULL UNIQUE,
    full_name  VARCHAR(100) NOT NULL,
    email      VARCHAR(120) NOT NULL UNIQUE,
    department VARCHAR(80)  NOT NULL,
    year       TINYINT      NOT NULL
);

INSERT INTO students (reg_number, full_name, email, department, year) VALUES
('221000101', 'Alice Uwase',    'alice@example.com', 'Computer Engineering', 4),
('221000102', 'Eric Habimana',  'eric@example.com',  'Information Systems',  3),
('221000132', 'Patrick MBABAZI',  'mbabazi@example.com',  'Computer Engineering',  4),
('221000112', 'Patrick Hitimana',  'hitimana@example.com',  'Information Systems',  3);