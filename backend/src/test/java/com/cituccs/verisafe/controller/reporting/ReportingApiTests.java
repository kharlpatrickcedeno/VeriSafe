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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.junit.jupiter.EnabledIf;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentCategory;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.CorroborationRepository;
import com.cituccs.verisafe.repository.reporting.IncidentCategoryRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.reporting.ReportMediaRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;

@SpringBootTest
@EnabledIf(expression = "${verisafe.features.reporting:true}", loadContext = true)
class ReportingApiTests {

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

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        mediaRepository.deleteAll();
        corroborationRepository.deleteAll();
        reportRepository.deleteAll();
        demoUser = userRepository.findByEmail(UserSeeder.DEMO_USER_EMAIL).orElseThrow();
        category = categoryRepository.findByName("Suspicious Person").orElseThrow();
    }

    @AfterEach
    void cleanUpMediaFiles() throws IOException {
        for (IncidentReport report : reportRepository.findAll()) {
            for (var media : mediaRepository.findByReport(report)) {
                Files.deleteIfExists(Path.of(
                        System.getProperty("java.io.tmpdir"), "verisafe-report-media", media.getFilePath()));
            }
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
        long firstReportId = submitReport(10.29578, 123.88046);
        assertThat(reportRepository.findById(firstReportId).orElseThrow()
                .getStatus().name()).isEqualTo("UNVERIFIED");

        long secondReportId = submitReport(10.29578, 123.88060);
        assertThat(reportRepository.findById(secondReportId).orElseThrow()
                .getStatus().name()).isEqualTo("UNVERIFIED");

        mockMvc.perform(post("/api/reports")
                        .header("X-User-Id", demoUser.getUserId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(10.29578, 123.88032)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayId").value(containsString("CSR-")))
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.corroborationCount").value(2));

        assertThat(reportRepository.findById(firstReportId).orElseThrow()
                .getStatus().name()).isEqualTo("PENDING_REVIEW");
        assertThat(reportRepository.findById(secondReportId).orElseThrow()
                .getStatus().name()).isEqualTo("PENDING_REVIEW");

        mockMvc.perform(get("/api/reports/{reportId}", firstReportId)
                        .header("X-User-Id", demoUser.getUserId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingReviewAt").isString());

        mockMvc.perform(get("/api/reports").header("X-User-Id", demoUser.getUserId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void reportCannotBeSubmittedWithAnInvalidDescriptionOrOffCampusLocation() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .header("X-User-Id", demoUser.getUserId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoryId\":" + category.getCategoryId()
                                + ",\"description\":\"          \",\"latitude\":10.29578,"
                                + "\"longitude\":123.88046,\"anonymousFlag\":false,"
                                + "\"occurredAt\":\"" + LocalDateTime.now() + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("10 non-whitespace")));

        mockMvc.perform(post("/api/reports")
                        .header("X-User-Id", demoUser.getUserId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(10.31, 123.88)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("within")));
    }

    @Test
    void reportDetailIsRestrictedToItsReporter() throws Exception {
        long reportId = submitReport(10.29578, 123.88046);
        User otherUser = userRepository.findByEmail("maria.santos@cit.edu").orElseThrow();

        mockMvc.perform(get("/api/reports/{reportId}", reportId)
                        .header("X-User-Id", otherUser.getUserId()))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/reports/{reportId}", reportId)
                        .header("X-User-Id", demoUser.getUserId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reportId").value(reportId))
                .andExpect(jsonPath("$.category.name").value("Suspicious Person"))
                .andExpect(jsonPath("$.media").isArray());
    }

    @Test
    void multipartSubmissionStoresAndServesAnImage() throws Exception {
        MockMultipartFile reportPart = new MockMultipartFile(
                "report", "", MediaType.APPLICATION_JSON_VALUE,
                requestBody(10.29578, 123.88046).getBytes(StandardCharsets.UTF_8));
        MockMultipartFile photo = new MockMultipartFile(
                "photos", "report.jpg", MediaType.IMAGE_JPEG_VALUE, jpegImage());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/reports")
                        .file(reportPart)
                        .file(photo)
                        .header("X-User-Id", demoUser.getUserId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media.length()").value(1))
                .andExpect(jsonPath("$.media[0].mediaType").value(MediaType.IMAGE_JPEG_VALUE));

        IncidentReport report = reportRepository.findAll().get(0);
        var storedMedia = mediaRepository.findByReport(report).get(0);
        mockMvc.perform(get("/api/reports/{reportId}/media/{mediaId}",
                        report.getReportId(), storedMedia.getMediaId())
                        .header("X-User-Id", demoUser.getUserId()))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().bytes(jpegImage()));
    }

    private long submitReport(double latitude, double longitude) throws Exception {
        String response = mockMvc.perform(post("/api/reports")
                        .header("X-User-Id", demoUser.getUserId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(latitude, longitude)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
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
