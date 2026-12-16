package scamshield;

import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
    private final JdbcTemplate database;

    HealthController(JdbcTemplate database) {
        this.database = database;
    }

    @GetMapping("/api/health")
    public ResponseEntity<Map<String, String>> health() {
        try {
            Integer tables = database.queryForObject("""
                SELECT COUNT(*) FROM information_schema.tables
                WHERE table_schema = DATABASE() AND table_name IN ('users', 'scan_history')
                  AND table_type = 'BASE TABLE'
                """, Integer.class);
            if (Integer.valueOf(2).equals(tables)) {
                return ResponseEntity.ok(Map.of("status", "UP"));
            }
        } catch (DataAccessException unavailable) {
            // Keep connection details out of the public response.
        }
        return ResponseEntity.status(503).body(Map.of("status", "DOWN"));
    }
}
