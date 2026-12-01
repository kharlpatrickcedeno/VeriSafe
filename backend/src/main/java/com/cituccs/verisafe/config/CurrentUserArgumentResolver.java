// Owner: Common
package com.cituccs.verisafe.config;

import org.springframework.core.MethodParameter;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.exception.UnauthorizedException;
import com.cituccs.verisafe.service.common.UserService;

/**
 * Stand-in for login: trusts the X-User-Id header sent by the "Sign in as" picker.
 * Gavin's account feature replaces only this class; controllers keep using @CurrentUser.
 */
@Component
public class CurrentUserArgumentResolver implements HandlerMethodArgumentResolver {

    public static final String HEADER = "X-User-Id";

    private final UserService userService;

    public CurrentUserArgumentResolver(UserService userService) {
        this.userService = userService;
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.hasParameterAnnotation(CurrentUser.class)
                && User.class.isAssignableFrom(parameter.getParameterType());
    }

    @Override
    public User resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
            NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
        String header = webRequest.getHeader(HEADER);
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
