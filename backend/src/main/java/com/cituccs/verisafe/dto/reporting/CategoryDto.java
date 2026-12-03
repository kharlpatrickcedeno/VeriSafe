// Owner: Hermosada
package com.cituccs.verisafe.dto.reporting;

import com.cituccs.verisafe.entity.reporting.IncidentCategory;

public record CategoryDto(Long categoryId, String name, int severityWeight) {

    public static CategoryDto from(IncidentCategory category) {
        return new CategoryDto(category.getCategoryId(), category.getName(), category.getSeverityWeight());
    }
}
