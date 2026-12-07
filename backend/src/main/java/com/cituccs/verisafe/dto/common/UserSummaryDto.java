// Owner: Common
package com.cituccs.verisafe.dto.common;

import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;

public record UserSummaryDto(Long userId, String name, Role role) {

    public static UserSummaryDto from(User user) {
        return new UserSummaryDto(user.getUserId(), user.getName(), user.getRole());
    }
}
