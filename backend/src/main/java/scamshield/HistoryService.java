package scamshield;

import java.security.Principal;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class HistoryService {
    private final ScanRepository scans;
    private final AccountRepository accounts;

    HistoryService(ScanRepository scans, AccountRepository accounts) {
        this.scans = scans;
        this.accounts = accounts;
    }

    record Entry(String category, int score, String level, Instant date) {}

    void save(Principal principal, String category, ScanController.Result result) {
        Account owner = accounts.findByEmail(principal.getName()).orElseThrow();
        scans.save(new ScanRecord(owner, category, result));
    }

    List<Entry> history(Principal principal) {
        return scans.findByUserEmailOrderByScannedAtDescIdDesc(principal.getName()).stream()
                .map(s -> new Entry(s.category, s.score, s.riskLevel, s.scannedAt))
                .toList();
    }
}
