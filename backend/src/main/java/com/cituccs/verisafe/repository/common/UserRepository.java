// Owner: Common
package com.cituccs.verisafe.repository.common;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    List<User> findByRole(Role role);

    List<User> findByRole(Role role, Sort sort);
}
