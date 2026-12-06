// Owner: Cedeño
package com.cituccs.verisafe.dto.review;

import java.util.List;

import com.cituccs.verisafe.entity.review.Priority;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record ConfirmRequest(
        @NotNull Priority priority,
        @NotEmpty List<@NotNull Long> officerIds) {
}
