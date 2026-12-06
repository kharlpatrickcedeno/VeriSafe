// Owner: Cedeño
package com.cituccs.verisafe.dto.review;

import com.cituccs.verisafe.entity.review.AssignmentStatus;

import jakarta.validation.constraints.NotNull;

public record UpdateAssignmentRequest(@NotNull AssignmentStatus status) {
}
