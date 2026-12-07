// Owner: Common
package com.cituccs.verisafe.service.common;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.dto.common.UserSummaryDto;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.repository.common.UserRepository;

@Service
public class UserService {

    private static final Sort BY_ID = Sort.by("userId");

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /** Returns the minimal user details needed for authenticated security workflows. */
    @Transactional(readOnly = true)
    public List<UserSummaryDto> listUsers(Role role) {
        List<User> users = role == null
                ? userRepository.findAll(BY_ID)
                : userRepository.findByRole(role, BY_ID);
        return users.stream().map(UserSummaryDto::from).toList();
    }

    @Transactional(readOnly = true)
    public Optional<User> findById(Long userId) {
        return userRepository.findById(userId);
    }
}
