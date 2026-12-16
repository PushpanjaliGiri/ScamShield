package scamshield;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "scan_history", indexes = @Index(name = "user_scans", columnList = "user_id, scanned_at"))
public class ScanRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    Account user;
    @Column(nullable = false, length = 16)
    String category;
    @Column(nullable = false)
    @org.hibernate.annotations.Check(constraints = "score between 0 and 100")
    int score;
    @Column(nullable = false, length = 8)
    String riskLevel;
    @Column(name = "scanned_at", nullable = false)
    Instant scannedAt;

    protected ScanRecord() {}

    ScanRecord(Account user, String category, ScanController.Result result) {
        this.user = user;
        this.category = category;
        score = result.score();
        riskLevel = result.level();
        scannedAt = Instant.now();
    }
}
