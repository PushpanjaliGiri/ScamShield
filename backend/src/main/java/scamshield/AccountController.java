package scamshield;

import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
public class AccountController {
    private final AccountService accounts;

    AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    record Registration(String name, String email, String password) {}
    record SessionInfo(boolean signedIn, String token) {}

    @GetMapping("/api/session")
    SessionInfo session(Principal principal, CsrfToken csrf) {
        return new SessionInfo(principal != null, csrf.getToken());
    }

    @PostMapping("/api/register")
    @ResponseStatus(HttpStatus.CREATED)
    void register(@RequestBody Registration input) {
        accounts.register(input.name(), input.email(), input.password());
    }
}
