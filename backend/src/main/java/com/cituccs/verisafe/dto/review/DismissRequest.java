// Owner: Cedeño
package com.cituccs.verisafe.dto.review;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DismissRequest(
        @NotBlank String reason,
        @Size(max = 400) String note) {
}
