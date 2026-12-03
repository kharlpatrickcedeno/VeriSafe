// Owner: Common (written by Cedeño, FR Objective 3-M1-T2)
package com.cituccs.verisafe.service.common;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;

import com.cituccs.verisafe.config.AppSettings;
import com.cituccs.verisafe.util.GeoUtils;

@Service
public class CorroborationMatcher {

    /** One report as the matcher sees it. Map your IncidentReport to this. */
    public record Candidate(Long reportId, double latitude, double longitude,
                            LocalDateTime createdAt, boolean dismissed) {}

    /** A report that corroborates the new one. distanceMeters is rounded to whole meters. */
    public record Match(Long reportId, double distanceMeters) {}

    /** matches: closest first. promote: true when matches.size() >= minMatchingReports. */
    public record Result(List<Match> matches, boolean promote) {}

    private static final Comparator<Match> CLOSEST_FIRST = Comparator
            .comparingDouble(Match::distanceMeters)
            .thenComparing(Match::reportId, Comparator.nullsLast(Comparator.naturalOrder()));

    private final AppSettings.Corroboration settings;

    public CorroborationMatcher(AppSettings settings) {
        this.settings = settings.corroboration();
    }

    /**
     * Activity 1, "Check for corroborating reports" / FR Obj 3-M1-T2: the non-dismissed reports
     * within radiusM meters and windowMin minutes of the new report, excluding the new report itself.
     * The caller saves one Corroboration row per match (primaryReport = the new report,
     * matchingReport = the match) and, if promote, sets the new report and every matched
     * UNVERIFIED report to PENDING_REVIEW.
     */
    public Result findMatches(Candidate newReport, Collection<Candidate> others) {
        if (newReport == null) {
            throw new IllegalArgumentException("newReport is required");
        }
        if (newReport.createdAt() == null) {
            throw new IllegalArgumentException("newReport.createdAt is null; save the report first");
        }
        if (others == null) {
            others = List.of();
        }

        Duration window = Duration.ofMinutes(settings.windowMin());
        List<Match> matches = new ArrayList<>();
        for (Candidate other : others) {
            if (other.dismissed() || isSameReport(newReport, other)) {
                continue;
            }
            if (Duration.between(other.createdAt(), newReport.createdAt()).abs().compareTo(window) > 0) {
                continue;
            }
            double distance = GeoUtils.haversineMeters(
                    newReport.latitude(), newReport.longitude(), other.latitude(), other.longitude());
            if (distance <= settings.radiusM()) {
                matches.add(new Match(other.reportId(), Math.round(distance)));
            }
        }
        matches.sort(CLOSEST_FIRST);
        return new Result(List.copyOf(matches), matches.size() >= settings.minMatchingReports());
    }

    /**
     * Activity 1, "Check for corroborating reports": the earliest createdAt that can still match
     * a report created at createdAt. Lets callers narrow their database query first.
     */
    public LocalDateTime windowStart(LocalDateTime createdAt) {
        return createdAt.minusMinutes(settings.windowMin());
    }

    private static boolean isSameReport(Candidate a, Candidate b) {
        return a.reportId() != null && a.reportId().equals(b.reportId());
    }
}
