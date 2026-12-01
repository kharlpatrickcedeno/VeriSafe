// Owner: Common
package com.cituccs.verisafe.exception;

import java.time.LocalDateTime;
import java.util.Map;

/** Body of every error response. fieldErrors is empty unless request validation failed. */
public record ApiError(int status, String message, Map<String, String> fieldErrors, LocalDateTime timestamp) {

    public static ApiError of(int status, String message) {
        return new ApiError(status, message, Map.of(), LocalDateTime.now());
    }

    public static ApiError of(int status, String message, Map<String, String> fieldErrors) {
        return new ApiError(status, message, fieldErrors, LocalDateTime.now());
    }
}
