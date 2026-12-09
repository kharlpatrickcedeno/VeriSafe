// Owner: Luyao
package com.cituccs.verisafe.dto.alerts;

import com.cituccs.verisafe.entity.alerts.AlertSeverity;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateAlertRequest(
        @NotNull Long reportId,
        @NotBlank @Size(max = 150) String title,
        @NotBlank @Size(max = 1000) String message,
        @NotNull AlertSeverity severity,
        @Min(50) @Max(1000) int radiusMeters) {
}
