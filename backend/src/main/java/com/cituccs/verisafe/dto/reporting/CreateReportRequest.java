// Owner: Hermosada
package com.cituccs.verisafe.dto.reporting;

import java.time.LocalDateTime;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReportRequest(
        @NotNull Long categoryId,
        @Size(min = 10, max = 1000) String description,
        @DecimalMin("-90.0") @DecimalMax("90.0") double latitude,
        @DecimalMin("-180.0") @DecimalMax("180.0") double longitude,
        boolean anonymousFlag,
        @NotNull LocalDateTime occurredAt) {
}
