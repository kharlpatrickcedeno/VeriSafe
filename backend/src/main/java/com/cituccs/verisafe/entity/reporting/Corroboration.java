// Owner: Cedeño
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
import jakarta.persistence.UniqueConstraint;

/**
 * One row means "this new report was found close in place and time to that earlier report".
 * Readers look up both directions with CorroborationRepository.findByPrimaryReportOrMatchingReport.
 */
@Entity
@Table(name = "corroboration",
        uniqueConstraints = @UniqueConstraint(columnNames = {"primary_report_id", "matching_report_id"}))
public class Corroboration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "corroboration_id")
    private Long corroborationId;

    @ManyToOne
    @JoinColumn(name = "primary_report_id", nullable = false)
    private IncidentReport primaryReport;

    @ManyToOne
    @JoinColumn(name = "matching_report_id", nullable = false)
    private IncidentReport matchingReport;

    @Column(name = "distance_meters", nullable = false)
    private double distanceMeters;

    @Column(name = "detected_at", nullable = false)
    private LocalDateTime detectedAt;

    public Corroboration() {
    }

    public Corroboration(IncidentReport primaryReport, IncidentReport matchingReport, double distanceMeters,
            LocalDateTime detectedAt) {
        this.primaryReport = primaryReport;
        this.matchingReport = matchingReport;
        this.distanceMeters = distanceMeters;
        this.detectedAt = detectedAt;
    }

    @PrePersist
    void onCreate() {
        if (detectedAt == null) {
            detectedAt = LocalDateTime.now();
        }
    }

    public Long getCorroborationId() {
        return corroborationId;
    }

    public void setCorroborationId(Long corroborationId) {
        this.corroborationId = corroborationId;
    }

    public IncidentReport getPrimaryReport() {
        return primaryReport;
    }

    public void setPrimaryReport(IncidentReport primaryReport) {
        this.primaryReport = primaryReport;
    }

    public IncidentReport getMatchingReport() {
        return matchingReport;
    }

    public void setMatchingReport(IncidentReport matchingReport) {
        this.matchingReport = matchingReport;
    }

    public double getDistanceMeters() {
        return distanceMeters;
    }

    public void setDistanceMeters(double distanceMeters) {
        this.distanceMeters = distanceMeters;
    }

    public LocalDateTime getDetectedAt() {
        return detectedAt;
    }

    public void setDetectedAt(LocalDateTime detectedAt) {
        this.detectedAt = detectedAt;
    }
}
