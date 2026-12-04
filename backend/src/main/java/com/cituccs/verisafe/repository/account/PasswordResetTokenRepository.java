// Owner: Luyao
package com.cituccs.verisafe.repository.account;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.account.PasswordResetToken;
import com.cituccs.verisafe.entity.common.User;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    List<PasswordResetToken> findByUser(User user);
}
