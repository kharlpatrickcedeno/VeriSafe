// Owner: Hermosada
package com.cituccs.verisafe.seed.reporting;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.AppSettings;
import com.cituccs.verisafe.config.ReportingFeature;
import com.cituccs.verisafe.entity.reporting.Corroboration;
import com.cituccs.verisafe.entity.reporting.IncidentCategory;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.CorroborationRepository;
import com.cituccs.verisafe.repository.reporting.IncidentCategoryRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;
import com.cituccs.verisafe.util.GeoUtils;

@ReportingFeature
@Component
@Order(2)
public class ReportingSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ReportingSeeder.class);

    private record SeedCategory(String name, int severityWeight) {
    }

    private static final List<SeedCategory> CATEGORIES = List.of(
            new SeedCategory("Theft", 3),
            new SeedCategory("Suspicious Person", 4),
            new SeedCategory("Harassment", 4),
            new SeedCategory("Fire/Smoke", 5),
            new SeedCategory("Medical Emergency", 5),
            new SeedCategory("Facility Hazard", 2),
            new SeedCategory("Other", 1));

    private record SeedReport(String email, String category, ReportStatus status, boolean anonymous,
            int northM, int eastM, int createdMinutesAgo, int occurredMinutesBefore, String description) {
    }

    // From the prototype's seed.ts: offsets in meters from campus center, times in minutes before startup.
    private static final List<SeedReport> REPORTS = List.of(
            new SeedReport(UserSeeder.DEMO_USER_EMAIL, "Theft", ReportStatus.CONFIRMED, false,
                    100, -50, 1560, 20,
                    "Laptop taken from a table on the 2nd floor of the library while I was away for 5 minutes."),
            new SeedReport(UserSeeder.DEMO_USER_EMAIL, "Facility Hazard", ReportStatus.DISMISSED, false,
                    -90, 30, 1200, 5,
                    "Broken floor tiles near the canteen entrance, someone could trip."),
            new SeedReport(UserSeeder.DEMO_USER_EMAIL, "Other", ReportStatus.UNVERIFIED, true,
                    -110, -50, 70, 5,
                    "Water leaking from the ceiling in the 3rd floor hallway of the engineering building."),
            new SeedReport("angela.mendoza@cit.edu", "Fire/Smoke", ReportStatus.CONFIRMED, false,
                    -40, 70, 300, 5,
                    "Smoke coming out of the electrical room beside the gym. Smells like burning wires."),
            new SeedReport("maria.santos@cit.edu", "Harassment", ReportStatus.PENDING_REVIEW, false,
                    110, 50, 180, 5,
                    "A man is following students and making comments near the covered walk."),
            new SeedReport("bea.castillo@cit.edu", "Harassment", ReportStatus.PENDING_REVIEW, true,
                    125, 65, 174, 5,
                    "Same man near the covered walk shouting at female students."),
            new SeedReport("kristine.bautista@cit.edu", "Harassment", ReportStatus.PENDING_REVIEW, false,
                    95, 75, 168, 5,
                    "Group of students being harassed by an adult near the parking entrance."),
            new SeedReport("paolo.reyes@cit.edu", "Suspicious Person", ReportStatus.UNVERIFIED, false,
                    25, 0, 15, 5,
                    "Person without an ID trying doors of classrooms along the main corridor."),
            new SeedReport("mark.villareal@cit.edu", "Suspicious Person", ReportStatus.UNVERIFIED, true,
                    -25, 0, 10, 5,
                    "Someone in a dark hoodie checking bags left on benches near the main building."));

    private final IncidentCategoryRepository categoryRepository;
    private final IncidentReportRepository reportRepository;
    private final CorroborationRepository corroborationRepository;
    private final UserRepository userRepository;
    private final AppSettings settings;

    public ReportingSeeder(IncidentCategoryRepository categoryRepository, IncidentReportRepository reportRepository,
            CorroborationRepository corroborationRepository, UserRepository userRepository, AppSettings settings) {
        this.categoryRepository = categoryRepository;
        this.reportRepository = reportRepository;
        this.corroborationRepository = corroborationRepository;
        this.userRepository = userRepository;
        this.settings = settings;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categoryRepository.count() > 0) {
            log.info("ReportingSeeder: categories already present, skipping.");
        } else {
            List<IncidentCategory> categories = CATEGORIES.stream()
                    .map(category -> new IncidentCategory(category.name(), category.severityWeight()))
                    .toList();
            categoryRepository.saveAll(categories);
            log.info("ReportingSeeder: inserted {} incident categories.", CATEGORIES.size());
        }

        if (reportRepository.count() > 0) {
            log.info("ReportingSeeder: reports already present, skipping.");
            return;
        }
        List<IncidentReport> reports = seedReports();
        List<Corroboration> corroborations = seedHarassmentCorroborations(reports);
        log.info("ReportingSeeder: inserted {} reports and {} corroborations.", reports.size(), corroborations.size());
    }

    private List<IncidentReport> seedReports() {
        LocalDateTime now = LocalDateTime.now();
        List<IncidentReport> reports = new ArrayList<>();
        for (SeedReport seed : REPORTS) {
            double[] point = GeoUtils.offsetMeters(
                    settings.campus().centerLat(), settings.campus().centerLng(), seed.northM(), seed.eastM());
            LocalDateTime createdAt = now.minusMinutes(seed.createdMinutesAgo());
            IncidentReport report = new IncidentReport();
            report.setUser(userRepository.findByEmail(seed.email()).orElseThrow());
            report.setCategory(categoryRepository.findByName(seed.category()).orElseThrow());
            report.setDescription(seed.description());
            report.setLatitude(point[0]);
            report.setLongitude(point[1]);
            report.setAnonymousFlag(seed.anonymous());
            report.setStatus(seed.status());
            report.setOccurredAt(createdAt.minusMinutes(seed.occurredMinutesBefore()));
            report.setCreatedAt(createdAt);
            reports.add(report);
        }
        return reportRepository.saveAll(reports);
    }

    // Each Harassment report matched the earlier ones when it was submitted, so rows from one submit share its createdAt.
    private List<Corroboration> seedHarassmentCorroborations(List<IncidentReport> reports) {
        List<IncidentReport> harassment = reports.stream()
                .filter(report -> report.getCategory().getName().equals("Harassment"))
                .sorted(Comparator.comparing(IncidentReport::getCreatedAt))
                .toList();
        List<Corroboration> corroborations = new ArrayList<>();
        for (int i = 1; i < harassment.size(); i++) {
            IncidentReport primary = harassment.get(i);
            for (IncidentReport matching : harassment.subList(0, i)) {
                double distance = GeoUtils.haversineMeters(primary.getLatitude(), primary.getLongitude(),
                        matching.getLatitude(), matching.getLongitude());
                corroborations.add(new Corroboration(primary, matching, Math.round(distance), primary.getCreatedAt()));
            }
        }
        return corroborationRepository.saveAll(corroborations);
    }
}
