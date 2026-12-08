// Owner: Common
package com.cituccs.verisafe.config;

import org.springframework.core.MethodParameter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.exception.UnauthorizedException;
import com.cituccs.verisafe.service.common.UserService;

/**
 * Resolves users from the account session, retaining the header stand-in only when account auth is disabled.
 */
@Component
public class CurrentUserArgumentResolver implements HandlerMethodArgumentResolver {

    public static final String HEADER = "X-User-Id";
    public static final String SESSION_USER_ID_ATTRIBUTE = "verisafe.account.userId";

    private final UserService userService;
    private final boolean accountFeatureEnabled;

    public CurrentUserArgumentResolver(
            UserService userService,
            @Value("${verisafe.features.account:true}") boolean accountFeatureEnabled) {
        this.userService = userService;
        this.accountFeatureEnabled = accountFeatureEnabled;
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.hasParameterAnnotation(CurrentUser.class)
                && User.class.isAssignableFrom(parameter.getParameterType());
    }

    @Override
    public User resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
            NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
        try {
            return resolve(webRequest);
        } catch (UnauthorizedException e) {
            if (parameter.getParameterAnnotation(CurrentUser.class).required()) {
                throw e;
            }
            return null;
        }
    }

    private User resolve(NativeWebRequest webRequest) {
        if (accountFeatureEnabled) {
            HttpServletRequest request = webRequest.getNativeRequest(HttpServletRequest.class);
            HttpSession session = request == null ? null : request.getSession(false);
            Object sessionUserId = session == null ? null : session.getAttribute(SESSION_USER_ID_ATTRIBUTE);
            if (!(sessionUserId instanceof Long userId)) {
                throw new UnauthorizedException("Not signed in.");
            }
            return userService.findById(userId)
                    .orElseThrow(() -> new UnauthorizedException("The account session is invalid."));
        }

        return resolveFromHeader(webRequest.getHeader(HEADER));
    }

    private User resolveFromHeader(String header) {
        if (header == null || header.isBlank()) {
            throw new UnauthorizedException("Not signed in: missing " + HEADER + " header.");
        }

        long userId;
        try {
            userId = Long.parseLong(header.trim());
        } catch (NumberFormatException e) {
            throw new UnauthorizedException(HEADER + " must be a number, but was \"" + header + "\".");
        }

        return userService.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("No user with id " + userId + "."));
    }
}
