// Owner: Luyao
package com.cituccs.verisafe.controller.account;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.cituccs.verisafe.config.AccountFeature;
import com.cituccs.verisafe.config.CurrentUser;
import com.cituccs.verisafe.config.CurrentUserArgumentResolver;
import com.cituccs.verisafe.dto.account.AccountMessageDto;
import com.cituccs.verisafe.dto.account.ChangePasswordRequest;
import com.cituccs.verisafe.dto.account.ForgotPasswordRequest;
import com.cituccs.verisafe.dto.account.LoginRequest;
import com.cituccs.verisafe.dto.account.RegisterRequest;
import com.cituccs.verisafe.dto.account.ResetPasswordRequest;
import com.cituccs.verisafe.dto.account.UpdateProfileRequest;
import com.cituccs.verisafe.dto.common.UserDto;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.service.account.AccountService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@AccountFeature
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto register(@Valid @RequestBody RegisterRequest request, HttpServletRequest servletRequest) {
        User user = accountService.register(request);
        startSession(servletRequest, user);
        return UserDto.from(user);
    }

    @PostMapping("/login")
    public UserDto login(@Valid @RequestBody LoginRequest request, HttpServletRequest servletRequest) {
        User user = accountService.authenticate(request);
        startSession(servletRequest, user);
        return UserDto.from(user);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    @PatchMapping("/me")
    public UserDto updateProfile(@CurrentUser User user, @Valid @RequestBody UpdateProfileRequest request) {
        return UserDto.from(accountService.updateProfile(user, request));
    }

    @PatchMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@CurrentUser User user, @Valid @RequestBody ChangePasswordRequest request) {
        accountService.changePassword(user, request);
    }

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public AccountMessageDto requestPasswordReset(@Valid @RequestBody ForgotPasswordRequest request) {
        return accountService.requestPasswordReset(request);
    }

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        accountService.resetPassword(request);
    }

    private static void startSession(HttpServletRequest request, User user) {
        HttpSession previousSession = request.getSession(false);
        if (previousSession != null) {
            previousSession.invalidate();
        }

        HttpSession session = request.getSession(true);
        session.setAttribute(CurrentUserArgumentResolver.SESSION_USER_ID_ATTRIBUTE, user.getUserId());
    }
}
