package scamshield;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScanRepository extends JpaRepository<ScanRecord, Long> {
    List<ScanRecord> findByUserEmailOrderByScannedAtDescIdDesc(String email);
}
