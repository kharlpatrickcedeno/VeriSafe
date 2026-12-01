// Owner: Common
package com.cituccs.verisafe.dto.common;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;

public record UserDto(
        Long userId,
        String name,
        String email,
        Role role,
        Double latitude,
        Double longitude,
        LocalDateTime createdAt) {

    public static UserDto from(User user) {
        return new UserDto(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getLatitude(),
                user.getLongitude(),
                user.getCreatedAt());
    }
}
