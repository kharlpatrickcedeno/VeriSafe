// Owner: Luyao
package com.cituccs.verisafe.dto.account;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank @Size(min = 32, max = 128) String token,
        @NotBlank @Size(min = 8, max = 128) String password) {
}
