// Owner: Hermosada
package com.cituccs.verisafe.seed.reporting;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.cituccs.verisafe.config.ReportingFeature;
import com.cituccs.verisafe.entity.reporting.IncidentCategory;
import com.cituccs.verisafe.repository.reporting.IncidentCategoryRepository;

@ReportingFeature
@Component
@Order(2)
public class ReportingSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ReportingSeeder.class);

    private static final List<IncidentCategory> CATEGORIES = List.of(
            new IncidentCategory("Theft", 3),
            new IncidentCategory("Suspicious Person", 4),
            new IncidentCategory("Harassment", 4),
            new IncidentCategory("Fire/Smoke", 5),
            new IncidentCategory("Medical Emergency", 5),
            new IncidentCategory("Facility Hazard", 2),
            new IncidentCategory("Other", 1));

    private final IncidentCategoryRepository categoryRepository;

    public ReportingSeeder(IncidentCategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categoryRepository.count() > 0) {
            log.info("ReportingSeeder: categories already present, skipping.");
            return;
        }
        categoryRepository.saveAll(CATEGORIES);
        log.info("ReportingSeeder: inserted {} incident categories.", CATEGORIES.size());
    }
}
