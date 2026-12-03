package com.cituccs.verisafe.service.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.cituccs.verisafe.config.AppSettings;
import com.cituccs.verisafe.service.common.CorroborationMatcher.Candidate;
import com.cituccs.verisafe.service.common.CorroborationMatcher.Match;
import com.cituccs.verisafe.service.common.CorroborationMatcher.Result;
import com.cituccs.verisafe.util.GeoUtils;

class CorroborationMatcherTest {

    private static final double LAT = 10.29578;
    private static final double LNG = 123.88046;
    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 3, 9, 0);

    private final CorroborationMatcher matcher = matcher(100, 30, 2);
    private final Candidate newReport = new Candidate(100L, LAT, LNG, NOW, false);

    private static CorroborationMatcher matcher(int radiusM, int windowMin, int minMatchingReports) {
        return new CorroborationMatcher(new AppSettings(
                new AppSettings.Features(true, true, true, true),
                new AppSettings.Corroboration(radiusM, windowMin, minMatchingReports),
                new AppSettings.Campus(LAT, LNG, 800),
                new AppSettings.Alerts(24)));
    }

    // Negative minutesAgo means created after NOW.
    private static Candidate report(long id, double northM, long minutesAgo) {
        double[] point = GeoUtils.offsetMeters(LAT, LNG, northM, 0);
        return new Candidate(id, point[0], point[1], NOW.minusMinutes(minutesAgo), false);
    }

    @Test
    void demoClusterMatchesBothAndPromotes() {
        Result result = matcher.findMatches(newReport, List.of(report(1L, 25, 15), report(2L, -25, 10)));

        assertThat(result.matches()).containsExactly(new Match(1L, 25), new Match(2L, 25));
        assertThat(result.promote()).isTrue();
    }

    @Test
    void oneMatchDoesNotPromote() {
        Result result = matcher.findMatches(newReport, List.of(report(1L, 25, 15)));

        assertThat(result.matches()).hasSize(1);
        assertThat(result.promote()).isFalse();
    }

    @Test
    void radiusEdgeMatchesButJustPastItDoesNot() {
        // offsetMeters' 100 m measures 99.9 m with haversineMeters, so it rounds to 100.
        Result result = matcher.findMatches(newReport, List.of(report(1L, 100, 5), report(2L, 101, 5)));

        assertThat(result.matches()).containsExactly(new Match(1L, 100));
    }

    @Test
    void windowEdgeMatchesButJustPastItDoesNot() {
        Result result = matcher.findMatches(newReport, List.of(report(1L, 0, 30), report(2L, 0, 31)));

        assertThat(result.matches()).extracting(Match::reportId).containsExactly(1L);
    }

    @Test
    void reportCreatedAfterTheNewOneUsesTheAbsoluteDifference() {
        Result result = matcher.findMatches(newReport, List.of(report(1L, 0, -30), report(2L, 0, -31)));

        assertThat(result.matches()).extracting(Match::reportId).containsExactly(1L);
    }

    @Test
    void dismissedReportsAndTheNewReportItselfAreSkipped() {
        Candidate dismissed = new Candidate(1L, LAT, LNG, NOW.minusMinutes(5), true);

        Result result = matcher.findMatches(newReport, List.of(newReport, dismissed, report(2L, 10, 5)));

        assertThat(result.matches()).extracting(Match::reportId).containsExactly(2L);
    }

    @Test
    void matchesComeBackClosestFirst() {
        Result result = matcher.findMatches(newReport,
                List.of(report(1L, 80, 5), report(2L, 10, 5), report(3L, -50, 5)));

        assertThat(result.matches()).extracting(Match::reportId).containsExactly(2L, 3L, 1L);
    }

    @Test
    void equalDistancesAreOrderedByReportId() {
        Result result = matcher.findMatches(newReport, List.of(report(2L, -25, 5), report(1L, 25, 5)));

        assertThat(result.matches()).extracting(Match::reportId).containsExactly(1L, 2L);
    }

    @Test
    void radiusComesFromSettings() {
        Result result = matcher(50, 30, 2).findMatches(newReport,
                List.of(report(1L, 25, 15), report(2L, -25, 10), report(3L, 75, 5)));

        assertThat(result.matches()).extracting(Match::reportId).containsExactly(1L, 2L);
    }

    @Test
    void windowComesFromSettings() {
        Result result = matcher(100, 10, 2).findMatches(newReport,
                List.of(report(1L, 25, 15), report(2L, -25, 10)));

        assertThat(result.matches()).extracting(Match::reportId).containsExactly(2L);
    }

    @Test
    void minimumComesFromSettings() {
        Result result = matcher(100, 30, 3).findMatches(newReport,
                List.of(report(1L, 25, 15), report(2L, -25, 10)));

        assertThat(result.matches()).hasSize(2);
        assertThat(result.promote()).isFalse();
    }

    @Test
    void windowStartIsWindowMinutesEarlier() {
        assertThat(matcher.windowStart(NOW)).isEqualTo(LocalDateTime.of(2026, 12, 3, 8, 30));
    }

    @Test
    void emptyOrNullOthersMeansNoMatches() {
        Result none = new Result(List.of(), false);

        assertThat(matcher.findMatches(newReport, List.of())).isEqualTo(none);
        assertThat(matcher.findMatches(newReport, null)).isEqualTo(none);
    }

    @Test
    void newReportAndItsCreatedAtAreRequired() {
        assertThatThrownBy(() -> matcher.findMatches(null, List.of()))
                .isInstanceOf(IllegalArgumentException.class);

        Candidate unsaved = new Candidate(null, LAT, LNG, null, false);
        assertThatThrownBy(() -> matcher.findMatches(unsaved, List.of()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("save the report first");
    }
}
