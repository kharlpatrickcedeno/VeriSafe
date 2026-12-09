// Owner: Cedeño
package com.cituccs.verisafe.controller.review;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.junit.jupiter.EnabledIf;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.cituccs.verisafe.config.CurrentUserArgumentResolver;
import com.cituccs.verisafe.entity.alerts.Notification;
import com.cituccs.verisafe.entity.alerts.NotificationType;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.Corroboration;
import com.cituccs.verisafe.entity.reporting.IncidentCategory;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.entity.review.AssignmentStatus;
import com.cituccs.verisafe.entity.review.FieldAssignment;
import com.cituccs.verisafe.repository.alerts.NotificationRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.CorroborationRepository;
import com.cituccs.verisafe.repository.reporting.IncidentCategoryRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.review.FieldAssignmentRepository;
import com.cituccs.verisafe.repository.review.ReportReviewRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest(properties = "verisafe.features.account=true")
@EnabledIf(expression = "${verisafe.features.review:true}", loadContext = true)
class ReviewApiTests {

    private static final double LAT = 10.29578;
    private static final double LNG = 123.88046;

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
    private ReportReviewRepository reviewRepository;

    @Autowired
    private FieldAssignmentRepository assignmentRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    private MockMvc mockMvc;
    private User reporter;
    private User villanueva;
    private User ocampo;
    private final List<IncidentReport> createdReports = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        reporter = userRepository.findByEmail(UserSeeder.DEMO_USER_EMAIL).orElseThrow();
        villanueva = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();
        ocampo = userRepository.findByEmail(UserSeeder.OFFICER_2_EMAIL).orElseThrow();
    }

    @AfterEach
    void deleteTestReports() {
        for (IncidentReport report : createdReports) {
            notificationRepository.deleteAll(notificationsFor(report));
            assignmentRepository.deleteAll(assignmentRepository.findByReport(report));
            reviewRepository.deleteAll(reviewRepository.findAll().stream()
                    .filter(review -> review.getReport().getReportId().equals(report.getReportId()))
                    .toList());
            corroborationRepository.deleteAll(corroborationRepository.findByPrimaryReportOrMatchingReport(report, report));
            reportRepository.deleteById(report.getReportId());
        }
    }

    @Test
    void queueIsSortedBySeverityThenCorroborationsThenNewest() throws Exception {
        IncidentReport older = createReport("Theft", 3, 50, ReportStatus.UNVERIFIED);
        IncidentReport newer = createReport("Theft", 3, 5, ReportStatus.UNVERIFIED);
        IncidentReport corroborated = createReport("Theft", 3, 40, ReportStatus.PENDING_REVIEW);
        IncidentReport severe = createReport("Fire/Smoke", 5, 30, ReportStatus.UNVERIFIED);
        IncidentReport dismissed = createReport("Theft", 3, 45, ReportStatus.DISMISSED);
        corroborationRepository.save(new Corroboration(corroborated, dismissed, 20, null));
        severe.setAnonymousFlag(true);
        reportRepository.save(severe);

        String response = mockMvc.perform(get("/api/review/queue"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.reportId == " + severe.getReportId() + ")].reporterName")
                        .value(contains("Anonymous reporter")))
                .andExpect(jsonPath("$[?(@.reportId == " + older.getReportId() + ")].reporterName")
                        .value(contains("Juan Dela Cruz")))
                .andReturn()
                .getResponse()
                .getContentAsString();

        List<Long> testIds = createdReports.stream().map(IncidentReport::getReportId).toList();
        List<Number> queueIds = JsonPath.read(response, "$[*].reportId");
        List<Long> testIdsInQueueOrder = queueIds.stream()
                .map(Number::longValue)
                .filter(testIds::contains)
                .toList();
        assertThat(testIdsInQueueOrder).containsExactly(
                severe.getReportId(), corroborated.getReportId(), newer.getReportId(), older.getReportId());
    }

    @Test
    void confirmWithoutOfficersGives400() throws Exception {
        IncidentReport report = createReport("Theft", 3, 10, ReportStatus.UNVERIFIED);

        sendJson(post("/api/review/reports/{reportId}/confirm", report.getReportId()), villanueva,
                "{\"priority\":\"HIGH\",\"officerIds\":[]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.officerIds").exists());

        assertThat(reportRepository.findById(report.getReportId()).orElseThrow().getStatus())
                .isEqualTo(ReportStatus.UNVERIFIED);
    }

    @Test
    void confirmingTwiceGives400() throws Exception {
        IncidentReport report = createReport("Theft", 3, 10, ReportStatus.PENDING_REVIEW);
        String body = "{\"priority\":\"HIGH\",\"officerIds\":["
                + villanueva.getUserId() + "," + ocampo.getUserId() + "]}";

        sendJson(post("/api/review/reports/{reportId}/confirm", report.getReportId()), villanueva, body)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        assertThat(assignmentRepository.findByReport(report)).hasSize(2);

        sendJson(post("/api/review/reports/{reportId}/confirm", report.getReportId()), villanueva, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("already CONFIRMED")));
        assertThat(assignmentRepository.findByReport(report)).hasSize(2);
        assertThat(notificationsFor(report)).hasSize(1);
    }

    @Test
    void confirmAndDismissNotifyTheReporter() throws Exception {
        IncidentReport confirmed = createReport("Theft", 3, 10, ReportStatus.PENDING_REVIEW);
        IncidentReport dismissed = createReport("Theft", 3, 10, ReportStatus.UNVERIFIED);

        sendJson(post("/api/review/reports/{reportId}/confirm", confirmed.getReportId()), villanueva,
                "{\"priority\":\"HIGH\",\"officerIds\":[" + villanueva.getUserId() + "]}")
                .andExpect(status().isOk());
        sendJson(post("/api/review/reports/{reportId}/dismiss", dismissed.getReportId()), villanueva,
                "{\"reason\":\"Duplicate\"}")
                .andExpect(status().isOk());

        assertThat(notificationsFor(confirmed)).singleElement().satisfies(notification -> {
            assertThat(notification.getUser().getUserId()).isEqualTo(reporter.getUserId());
            assertThat(notification.getType()).isEqualTo(NotificationType.REPORT_CONFIRMED);
            assertThat(notification.getMessage()).isEqualTo(
                    "Your report " + displayId(confirmed) + " was confirmed. Security is responding.");
            assertThat(notification.isRead()).isFalse();
        });
        assertThat(notificationsFor(dismissed)).singleElement().satisfies(notification -> {
            assertThat(notification.getUser().getUserId()).isEqualTo(reporter.getUserId());
            assertThat(notification.getType()).isEqualTo(NotificationType.REPORT_DISMISSED);
            assertThat(notification.getMessage()).isEqualTo(
                    "Your report " + displayId(dismissed) + " was dismissed. Reason: Duplicate.");
            assertThat(notification.isRead()).isFalse();
        });
    }

    @Test
    void dismissingAsOtherWithoutANoteGives400() throws Exception {
        IncidentReport report = createReport("Theft", 3, 10, ReportStatus.UNVERIFIED);

        sendJson(post("/api/review/reports/{reportId}/dismiss", report.getReportId()), villanueva,
                "{\"reason\":\"Other\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("note")));

        sendJson(post("/api/review/reports/{reportId}/dismiss", report.getReportId()), villanueva,
                "{\"reason\":\"Other\",\"note\":\"Students testing the app.\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DISMISSED"));
        assertThat(reviewRepository.findFirstByReportOrderByReviewedAtDesc(report).orElseThrow().getReason())
                .isEqualTo("Other: Students testing the app.");
    }

    @Test
    void officerCannotUpdateSomeoneElsesAssignment() throws Exception {
        IncidentReport report = createReport("Theft", 3, 10, ReportStatus.UNVERIFIED);
        sendJson(post("/api/review/reports/{reportId}/confirm", report.getReportId()), villanueva,
                "{\"priority\":\"MEDIUM\",\"officerIds\":[" + villanueva.getUserId() + "]}")
                .andExpect(status().isOk());
        FieldAssignment assignment = assignmentRepository.findByReport(report).get(0);

        sendJson(patch("/api/review/assignments/{assignmentId}", assignment.getAssignmentId()), ocampo,
                "{\"status\":\"EN_ROUTE\"}")
                .andExpect(status().isNotFound());
        assertThat(assignmentRepository.findById(assignment.getAssignmentId()).orElseThrow().getStatus())
                .isEqualTo(AssignmentStatus.ASSIGNED);

        sendJson(patch("/api/review/assignments/{assignmentId}", assignment.getAssignmentId()), villanueva,
                "{\"status\":\"EN_ROUTE\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EN_ROUTE"))
                .andExpect(jsonPath("$.priority").value("MEDIUM"));
    }

    private ResultActions sendJson(MockHttpServletRequestBuilder request, User user, String body) throws Exception {
        return mockMvc.perform(request
                .session(sessionFor(user))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private List<Notification> notificationsFor(IncidentReport report) {
        return notificationRepository.findAll().stream()
                .filter(notification -> notification.getReport().getReportId().equals(report.getReportId()))
                .toList();
    }

    private String displayId(IncidentReport report) {
        return String.format("CSR-%04d", report.getReportId());
    }

    private MockHttpSession sessionFor(User user) {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CurrentUserArgumentResolver.SESSION_USER_ID_ATTRIBUTE, user.getUserId());
        return session;
    }

    // Categories are found by name, or created when the reporting feature is off and didn't seed them.
    private IncidentReport createReport(String categoryName, int severityWeight, int minutesAgo, ReportStatus status) {
        IncidentCategory category = categoryRepository.findByName(categoryName)
                .orElseGet(() -> categoryRepository.save(new IncidentCategory(categoryName, severityWeight)));
        LocalDateTime createdAt = LocalDateTime.now().minusMinutes(minutesAgo);
        IncidentReport report = new IncidentReport();
        report.setUser(reporter);
        report.setCategory(category);
        report.setDescription("Report created by ReviewApiTests.");
        report.setLatitude(LAT);
        report.setLongitude(LNG);
        report.setAnonymousFlag(false);
        report.setStatus(status);
        report.setOccurredAt(createdAt);
        report.setCreatedAt(createdAt);
        IncidentReport saved = reportRepository.save(report);
        createdReports.add(saved);
        return saved;
    }
}
