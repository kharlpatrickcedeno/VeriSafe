// Owner: Hermosada
package com.cituccs.verisafe.dto.reporting;

import java.time.LocalDateTime;

import com.cituccs.verisafe.entity.reporting.ReportMedia;

public record ReportMediaDto(Long mediaId, String mediaType, LocalDateTime uploadedAt, String url) {

    public static ReportMediaDto from(ReportMedia media) {
        return new ReportMediaDto(
                media.getMediaId(),
                media.getMediaType(),
                media.getUploadedAt(),
                "/api/reports/" + media.getReport().getReportId() + "/media/" + media.getMediaId());
    }
}
