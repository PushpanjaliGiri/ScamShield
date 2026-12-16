package scamshield;

import java.security.Principal;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class ScanController {
    record Input(String category, String content) {}
    record Result(int score, String level, List<String> signs, Set<String> recommendations) {}

    private static final Map<String, String> ADVICE = Map.of(
        "message", "Confirm the sender through a contact you already trust.",
        "url", "Open the official website independently and compare its domain.",
        "job", "Check the vacancy on the employer's own careers page.",
        "payment", "Confirm the payee and amount independently before paying."
    );

    // Each signal contributes at most once, regardless of repetition.
    private record Rule(Pattern pattern, int points, String sign, String advice) {
        Rule(String regex, int points, String sign, String advice) {
            this(Pattern.compile(regex), points, sign, advice);
        }
    }

    private static final List<Rule> RULES = List.of(
        new Rule("\\b(urgent(ly)?|immediately|act now|right now|last chance|expires? (today|soon)|within \\d+ minutes?|final warning|asap)\\b",
            20, "Pressure to act quickly", "Pause and verify the deadline independently."),
        new Rule("\\b(you('ve| have)? (just )?(won|been selected as a winner)|winner|lottery|free (gift|money)|claim (your |a )?(reward|prize|cashback|gift)|guaranteed returns)\\b",
            40, "Unexpected prize or guaranteed reward", "Do not pay or provide personal details to claim a prize."),
        new Rule("(?<!never )(?<!not )(?<!don't )\\b(share|send|enter|provide|give|forward|tell|reply|confirm|submit|reveal)\\b.{0,55}\\b(otp|one[ -]time (password|code|passcode)|verification code|pin|password|cvv)\\b",
            75, "Request for a private code or password", "Keep OTPs, PINs and passwords private."),
        new Rule("\\b(bit\\.ly|tinyurl\\.com|t\\.co|shorturl\\.at|is\\.gd|rb\\.gy)/|https?://[^\\s/]*@|https?://(\\d{1,3}\\.){3}\\d{1,3}\\b|xn--",
            45, "Shortened, encoded or unusual link destination", "Avoid opening the link. Find the organization through its official app."),
        new Rule("\\bhttp://",
            20, "Unencrypted HTTP link", "Avoid submitting information over HTTP."),
        new Rule("\\b(account|card|banking)\\b.{0,25}\\b(blocked|suspended|locked|disabled)|\\b(verify|update|confirm)[ -](your[ -])?(account|kyc|identity|bank)|\\b(secure[.-]login|login[.-]verify|verify[.-]login)",
            35, "Account threat or verification prompt", "Check account alerts directly in the official app."),
        new Rule("\\b(up[ -]?front|advance (payment|fee)|security deposit|pay (a |the |an )?(fee|deposit|first|in advance)|((processing|registration|training|joining|application|delivery|refundable|release|interview|equipment) (fee|charge|deposit)s?))\\b",
            55, "Upfront fee or deposit", "Do not send money to unlock a job, reward or transfer."),
        new Rule("\\b(no interview|without (an )?interview|guaranteed (job|income)|instant hiring|job offer.{0,40}(pay|deposit|fee)|earn .{0,18}(daily|per day)|hired immediately)\\b",
            40, "Unusual hiring or earnings promise", "Verify the recruiter with the company directly."),
        new Rule("\\b(gift cards?|wire transfer|crypto(currency)?|pay now|send money|transfer (money|funds)|scan (the |this |a )?qr( code)?|upi collect)\\b",
            35, "Payment method or transfer request", "Check whether the request would debit your account."),
        new Rule("\\b(qr|upi|pay|send|transfer)\\b.{0,55}\\b(to receive|to get (a |your )?refund|to unlock)\\b",
            50, "Payment requested to receive funds", "Check incoming payments in your own bank app.")
    );

    private final HistoryService history;

    ScanController(HistoryService history) {
        this.history = history;
    }

    @GetMapping("/api/history")
    List<HistoryService.Entry> history(Principal principal) {
        return history.history(principal);
    }

    @PostMapping("/api/scan")
    public Result scan(@RequestBody Input input, Principal principal) {
        if (input.category == null || !ADVICE.containsKey(input.category)
                || input.content == null || input.content.length() > 5000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        String text = Normalizer.normalize(input.content, Normalizer.Form.NFKC)
                .toLowerCase(Locale.ROOT).replaceAll("\\p{Cf}", "").replaceAll("(?U)\\s+", " ").trim();
        if (text.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);

        // Treat links as plain text. No DNS lookups or network requests.
        var signs = new ArrayList<String>();
        var tips = new LinkedHashSet<String>();
        int score = 0;
        for (Rule rule : RULES) {
            if (rule.pattern.matcher(text).find()) {
                score += rule.points;
                signs.add(rule.sign);
                tips.add(rule.advice);
            }
        }
        tips.add(ADVICE.get(input.category));
        score = Math.min(score, 100);
        Result result = new Result(score, score >= 67 ? "High" : score >= 33 ? "Medium" : "Low", signs, tips);
        if (principal != null) history.save(principal, input.category, result);
        return result;
    }
}
