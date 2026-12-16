USE scamshield_db;
SELECT id, full_name, email, CHAR_LENGTH(password_hash) AS hash_length FROM users;
SELECT user_id, category, score, risk_level, scanned_at
FROM scan_history ORDER BY scanned_at DESC;
SELECT user_id, COUNT(*) AS total, SUM(risk_level='High') AS high_count,
       SUM(risk_level='Medium') AS medium_count, SUM(risk_level='Low') AS low_count
FROM scan_history GROUP BY user_id;
