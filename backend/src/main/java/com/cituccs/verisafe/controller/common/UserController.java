// Owner: Common
package com.cituccs.verisafe.controller.common;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.cituccs.verisafe.config.CurrentUser;
import com.cituccs.verisafe.dto.common.UserDto;
import com.cituccs.verisafe.dto.common.UserSummaryDto;
import com.cituccs.verisafe.entity.common.Role;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.service.common.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserSummaryDto> list(@CurrentUser User currentUser, @RequestParam(required = false) Role role) {
        if (currentUser.getRole() != Role.SECURITY) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only security personnel can view user summaries.");
        }
        return userService.listUsers(role);
    }

    @GetMapping("/me")
    public UserDto me(@CurrentUser User user) {
        return UserDto.from(user);
    }
}
