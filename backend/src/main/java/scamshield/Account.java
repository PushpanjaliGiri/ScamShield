package scamshield;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class Account {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;
    @Column(nullable = false, length = 120)
    String fullName;
    @Column(nullable = false, length = 254, unique = true)
    String email;
    @Column(nullable = false, length = 60)
    String passwordHash;

    protected Account() {}

    Account(String fullName, String email, String passwordHash) {
        this.fullName = fullName;
        this.email = email;
        this.passwordHash = passwordHash;
    }
}
