package com.cituccs.verisafe.controller.reporting;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.junit.jupiter.EnabledIf;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.cituccs.verisafe.config.CurrentUserArgumentResolver;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentCategory;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportMedia;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.CorroborationRepository;
import com.cituccs.verisafe.repository.reporting.IncidentCategoryRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.reporting.ReportMediaRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;

@SpringBootTest(properties = "verisafe.features.account=true")
@EnabledIf(expression = "${verisafe.features.reporting:true}", loadContext = true)
class ReportingApiTests {

    // About 300 m south of campus center: still on campus, but more than 100 m from every seeded demo report.
    private static final double TEST_LAT = 10.29308;
    private static final double TEST_LNG = 123.88046;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private IncidentCategoryRepository categoryRepository;

    @Autowired
    private IncidentReportRepository reportRepository;

    @Autowired
    private CorroborationRepository corroborationRepository;

    @Autowired
    private ReportMediaRepository mediaRepository;

    private MockMvc mockMvc;
    private User demoUser;
    private IncidentCategory category;
    private Set<Long> existingReportIds;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        demoUser = userRepository.findByEmail(UserSeeder.DEMO_USER_EMAIL).orElseThrow();
        category = categoryRepository.findByName("Suspicious Person").orElseThrow();
        existingReportIds = reportRepository.findAll().stream()
                .map(IncidentReport::getReportId)
                .collect(Collectors.toSet());
    }

    // Deletes only the reports a test created, with their photos and matches, so the seeded reports stay.
    @AfterEach
    void deleteTestReports() throws IOException {
        for (IncidentReport report : reportRepository.findAll()) {
            if (existingReportIds.contains(report.getReportId())) {
                continue;
            }
            for (ReportMedia media : mediaRepository.findByReport(report)) {
                Files.deleteIfExists(Path.of(
                        System.getProperty("java.io.tmpdir"), "verisafe-report-media", media.getFilePath()));
                mediaRepository.delete(media);
            }
            corroborationRepository.deleteAll(corroborationRepository.findByPrimaryReportOrMatchingReport(report, report));
            reportRepository.delete(report);
        }
    }

    @Test
    void categoriesListsSeededCategories() throws Exception {
        mockMvc.perform(get("/api/reports/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7))
                .andExpect(jsonPath("$[?(@.name == 'Theft')].severityWeight").value(contains(3)));
    }

    @Test
    void submittingThirdNearbyReportPromotesTheWholeMatchingSet() throws Exception {
        int reportsBefore = reportRepository.findByUserOrderByCreatedAtDesc(demoUser).size();

        long firstReportId = submitReport(TEST_LAT, TEST_LNG);
        assertThat(reportRepository.findById(firstReportId).orElseThrow()
                .getStatus().name()).isEqualTo("UNVERIFIED");

        long secondReportId = submitReport(TEST_LAT, TEST_LNG + 0.00014);
        assertThat(reportRepository.findById(secondReportId).orElseThrow()
                .getStatus().name()).isEqualTo("UNVERIFIED");

        mockMvc.perform(post("/api/reports")
                        .session(sessionFor(demoUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(TEST_LAT, TEST_LNG - 0.00014)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayId").value(containsString("CSR-")))
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.corroborationCount").value(2));

        assertThat(reportRepository.findById(firstReportId).orElseThrow()
                .getStatus().name()).isEqualTo("PENDING_REVIEW");
        assertThat(reportRepository.findById(secondReportId).orElseThrow()
                .getStatus().name()).isEqualTo("PENDING_REVIEW");

        mockMvc.perform(get("/api/reports/{reportId}", firstReportId)
                        .session(sessionFor(demoUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingReviewAt").isString());

        mockMvc.perform(get("/api/reports").session(sessionFor(demoUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(reportsBefore + 3));
    }

    @Test
    void reportCannotBeSubmittedWithAnInvalidDescriptionOrOffCampusLocation() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .session(sessionFor(demoUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoryId\":" + category.getCategoryId()
                                + ",\"description\":\"          \",\"latitude\":" + TEST_LAT + ","
                                + "\"longitude\":" + TEST_LNG + ",\"anonymousFlag\":false,"
                                + "\"occurredAt\":\"" + LocalDateTime.now() + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("10 non-whitespace")));

        mockMvc.perform(post("/api/reports")
                        .session(sessionFor(demoUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(10.31, 123.88)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("within")));
    }

    @Test
    void reportDetailIsRestrictedToItsReporter() throws Exception {
        long reportId = submitReport(TEST_LAT, TEST_LNG);
        User otherUser = userRepository.findByEmail("maria.santos@cit.edu").orElseThrow();

        mockMvc.perform(get("/api/reports/{reportId}", reportId)
                        .session(sessionFor(otherUser)))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/reports/{reportId}", reportId)
                        .session(sessionFor(demoUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reportId").value(reportId))
                .andExpect(jsonPath("$.category.name").value("Suspicious Person"))
                .andExpect(jsonPath("$.media").isArray());
    }

    @Test
    void multipartSubmissionStoresAndServesAnImage() throws Exception {
        MockMultipartFile reportPart = new MockMultipartFile(
                "report", "", MediaType.APPLICATION_JSON_VALUE,
                requestBody(TEST_LAT, TEST_LNG).getBytes(StandardCharsets.UTF_8));
        MockMultipartFile photo = new MockMultipartFile(
                "photos", "report.jpg", MediaType.IMAGE_JPEG_VALUE, jpegImage());

        String response = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/reports")
                        .file(reportPart)
                        .file(photo)
                        .session(sessionFor(demoUser)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media.length()").value(1))
                .andExpect(jsonPath("$.media[0].mediaType").value(MediaType.IMAGE_JPEG_VALUE))
                .andReturn()
                .getResponse()
                .getContentAsString();

        IncidentReport report = reportRepository.findById(reportIdFrom(response)).orElseThrow();
        var storedMedia = mediaRepository.findByReport(report).get(0);
        mockMvc.perform(get("/api/reports/{reportId}/media/{mediaId}",
                        report.getReportId(), storedMedia.getMediaId())
                        .session(sessionFor(demoUser)))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().bytes(jpegImage()));
    }

    private long submitReport(double latitude, double longitude) throws Exception {
        String response = mockMvc.perform(post("/api/reports")
                        .session(sessionFor(demoUser))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(latitude, longitude)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return reportIdFrom(response);
    }

    private MockHttpSession sessionFor(User user) {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CurrentUserArgumentResolver.SESSION_USER_ID_ATTRIBUTE, user.getUserId());
        return session;
    }

    private long reportIdFrom(String response) {
        Matcher reportId = Pattern.compile("\"reportId\":(\\d+)").matcher(response);
        if (!reportId.find()) {
            throw new AssertionError("The report submission response did not contain a reportId.");
        }
        return Long.parseLong(reportId.group(1));
    }

    private String requestBody(double latitude, double longitude) {
        return "{\"categoryId\":" + category.getCategoryId()
                + ",\"description\":\"A person is acting suspiciously near the building.\","
                + "\"latitude\":" + latitude
                + ",\"longitude\":" + longitude
                + ",\"anonymousFlag\":true,"
                + "\"occurredAt\":\"" + LocalDateTime.now() + "\"}";
    }

    private byte[] jpegImage() throws IOException {
        BufferedImage image = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "jpeg", output);
        return output.toByteArray();
    }
}
