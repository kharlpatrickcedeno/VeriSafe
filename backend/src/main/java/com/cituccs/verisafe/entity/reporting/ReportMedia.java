// Owner: Hermosada
package com.cituccs.verisafe.entity.reporting;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "report_media")
public class ReportMedia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "media_id")
    private Long mediaId;

    @ManyToOne
    @JoinColumn(name = "report_id", nullable = false)
    private IncidentReport report;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "media_type", nullable = false, length = 50)
    private String mediaType;

    @Column(name = "uploaded_at", nullable = false)
    private LocalDateTime uploadedAt;

    public ReportMedia() {
    }

    public ReportMedia(IncidentReport report, String filePath, String mediaType) {
        this.report = report;
        this.filePath = filePath;
        this.mediaType = mediaType;
    }

    @PrePersist
    void onCreate() {
        if (uploadedAt == null) {
            uploadedAt = LocalDateTime.now();
        }
    }

    public Long getMediaId() {
        return mediaId;
    }

    public void setMediaId(Long mediaId) {
        this.mediaId = mediaId;
    }

    public IncidentReport getReport() {
        return report;
    }

    public void setReport(IncidentReport report) {
        this.report = report;
    }

    public String getFilePath() {
        return filePath;
    }

    public void setFilePath(String filePath) {
        this.filePath = filePath;
    }

    public String getMediaType() {
        return mediaType;
    }

    public void setMediaType(String mediaType) {
        this.mediaType = mediaType;
    }

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }

    public void setUploadedAt(LocalDateTime uploadedAt) {
        this.uploadedAt = uploadedAt;
    }
}
