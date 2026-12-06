// Owner: Cedeño
package com.cituccs.verisafe.dto.review;

import com.cituccs.verisafe.entity.review.AssignmentStatus;
import com.cituccs.verisafe.entity.review.Priority;

public record AssignmentDto(
        Long assignmentId,
        Long reportId,
        String category,
        double latitude,
        double longitude,
        Priority priority,
        AssignmentStatus status) {
}
