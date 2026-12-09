// Owner: Luyao
package com.cituccs.verisafe.controller.alerts;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.cituccs.verisafe.config.CurrentUserArgumentResolver;
import com.cituccs.verisafe.entity.alerts.Alert;
import com.cituccs.verisafe.entity.alerts.AlertRecipient;
import com.cituccs.verisafe.entity.alerts.DeliveryStatus;
import com.cituccs.verisafe.entity.alerts.Notification;
import com.cituccs.verisafe.entity.alerts.NotificationType;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.IncidentCategory;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.entity.review.Priority;
import com.cituccs.verisafe.entity.review.ReportReview;
import com.cituccs.verisafe.entity.review.ReviewDecision;
import com.cituccs.verisafe.repository.alerts.AlertRecipientRepository;
import com.cituccs.verisafe.repository.alerts.AlertRepository;
import com.cituccs.verisafe.repository.alerts.NotificationRepository;
import com.cituccs.verisafe.repository.common.UserRepository;
import com.cituccs.verisafe.repository.reporting.IncidentCategoryRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.review.ReportReviewRepository;
import com.cituccs.verisafe.seed.common.UserSeeder;
import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@EnabledIf(expression = "${verisafe.features.alerts:true}", loadContext = true)
class AlertApiTests {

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
    private ReportReviewRepository reviewRepository;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private AlertRecipientRepository alertRecipientRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    private MockMvc mockMvc;
    private User campusUser;
    private User officer;
    private final List<Alert> createdAlerts = new ArrayList<>();
    private final List<Notification> createdNotifications = new ArrayList<>();
    private final List<ReportReview> createdReviews = new ArrayList<>();
    private final List<IncidentReport> createdReports = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        campusUser = userRepository.findByEmail(UserSeeder.DEMO_USER_EMAIL).orElseThrow();
        officer = userRepository.findByEmail(UserSeeder.OFFICER_1_EMAIL).orElseThrow();
    }

    @AfterEach
    void cleanUp() {
        for (Alert alert : createdAlerts) {
            alertRecipientRepository.deleteAll(alertRecipientRepository.findByAlert(alert));
            alertRepository.deleteById(alert.getAlertId());
        }
        createdNotifications.forEach(n -> notificationRepository.deleteById(n.getNotificationId()));
        createdReviews.forEach(r -> reviewRepository.deleteById(r.getReviewId()));
        createdReports.forEach(r -> reportRepository.deleteById(r.getReportId()));
    }

    @Test
    void overviewRequiresSecurityAndListsUnalertedConfirmedReports() throws Exception {
        IncidentReport confirmed = createReport("Medical Emergency", 5, ReportStatus.CONFIRMED);
        IncidentReport pending = createReport("Facility Hazard", 2, ReportStatus.PENDING_REVIEW);

        mockMvc.perform(asUser(get("/api/alerts"), campusUser))
                .andExpect(status().isBadRequest());

        mockMvc.perform(asUser(get("/api/alerts"), officer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unalertedReports[*].reportId").value(hasItem(confirmed.getReportId().intValue())))
                .andExpect(jsonPath("$.unalertedReports[*].reportId")
                        .value(not(hasItem(pending.getReportId().intValue()))));
    }

    @Test
    void draftSuggestsTitleAndSeverityAndPreviewsRecipients() throws Exception {
        IncidentReport confirmed = createReport("Theft", 3, ReportStatus.CONFIRMED);
        ReportReview review = reviewRepository.save(
                new ReportReview(confirmed, officer, ReviewDecision.CONFIRMED, Priority.HIGH, null, LocalDateTime.now()));
        createdReviews.add(review);

        mockMvc.perform(asUser(get("/api/alerts/draft").param("reportId", confirmed.getReportId().toString()), officer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedTitle").value("Theft reported on campus"))
                .andExpect(jsonPath("$.suggestedSeverity").value("WARNING"))
                .andExpect(jsonPath("$.defaultRadiusMeters").value(200))
                .andExpect(jsonPath("$.alreadyHasAlert").value(false));

        mockMvc.perform(asUser(get("/api/alerts/recipients/preview")
                        .param("reportId", confirmed.getReportId().toString())
                        .param("radiusMeters", "300"), officer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientCount").value(11))
                .andExpect(jsonPath("$.deliverableCount").value(10))
                .andExpect(jsonPath("$.failedCount").value(1));
    }

    @Test
    void dispatchCreatesRecipientsAppearsInMapAndInboxAndMarksRead() throws Exception {
        IncidentReport confirmed = createReport("Medical Emergency", 5, ReportStatus.CONFIRMED);
        Notification notification = notificationRepository.save(new Notification(
                campusUser,
                confirmed,
                NotificationType.REPORT_CONFIRMED,
                "Your Medical Emergency report has been confirmed by campus security.",
                false,
                LocalDateTime.now().minusMinutes(5)));
        createdNotifications.add(notification);

        String body = """
                {
                  "reportId": %d,
                  "title": "Medical emergency at main building",
                  "message": "Clear the main hallway for responders.",
                  "severity": "CRITICAL",
                  "radiusMeters": 300
                }
                """.formatted(confirmed.getReportId());

        String dispatchResponse = mockMvc.perform(asUser(post("/api/alerts"), officer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Medical emergency at main building"))
                .andExpect(jsonPath("$.severity").value("CRITICAL"))
                .andExpect(jsonPath("$.recipientCount").value(11))
                .andExpect(jsonPath("$.deliveredCount").value(10))
                .andExpect(jsonPath("$.failedCount").value(1))
                .andExpect(jsonPath("$.failedUsers[0].name").value("Joshua Tan"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long alertId = ((Number) JsonPath.read(dispatchResponse, "$.alertId")).longValue();
        Alert savedAlert = alertRepository.findById(alertId).orElseThrow();
        createdAlerts.add(savedAlert);

        mockMvc.perform(asUser(get("/api/alerts/map"), campusUser))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.confirmedReports[*].reportId")
                        .value(hasItem(confirmed.getReportId().intValue())))
                .andExpect(jsonPath("$.activeAlerts[*].alertId").value(hasItem(alertId.intValue())));

        mockMvc.perform(asUser(get("/api/alerts/incoming"), campusUser))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].alertId").value(hasItem(alertId.intValue())));

        mockMvc.perform(asUser(post("/api/alerts/{alertId}/read", alertId), campusUser))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryStatus").value("READ"));

        AlertRecipient campusRecipient = alertRecipientRepository.findByAlert(savedAlert).stream()
                .filter(r -> r.getUser().getUserId().equals(campusUser.getUserId()))
                .findFirst()
                .orElseThrow();
        assertThat(campusRecipient.getDeliveryStatus()).isEqualTo(DeliveryStatus.READ);

        // Other seeded notifications may be in the demo user's inbox, so check only this test's items.
        String inbox = mockMvc.perform(asUser(get("/api/notifications"), campusUser))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.kind == 'ALERT' && @.id == %d)].read", alertId)
                        .value(contains(true)))
                .andExpect(jsonPath("$.items[?(@.kind == 'NOTIFICATION' && @.id == %d)].read",
                        notification.getNotificationId())
                        .value(contains(false)))
                .andReturn()
                .getResponse()
                .getContentAsString();
        int unreadBefore = JsonPath.read(inbox, "$.unreadCount");

        mockMvc.perform(asUser(post("/api/notifications/{id}/read", notification.getNotificationId()), campusUser))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));

        assertThat(notificationRepository.findById(notification.getNotificationId()).orElseThrow().isRead()).isTrue();
        mockMvc.perform(asUser(get("/api/notifications"), campusUser))
                .andExpect(jsonPath("$.unreadCount").value(unreadBefore - 1));
    }

    @Test
    void dispatchRejectsUnconfirmedReportAndInvalidRadius() throws Exception {
        IncidentReport unverified = createReport("Other", 1, ReportStatus.UNVERIFIED);

        String unconfirmedBody = """
                {
                  "reportId": %d,
                  "title": "Test alert",
                  "message": "Stay safe.",
                  "severity": "ADVISORY",
                  "radiusMeters": 200
                }
                """.formatted(unverified.getReportId());

        mockMvc.perform(asUser(post("/api/alerts"), officer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(unconfirmedBody))
                .andExpect(status().isBadRequest());

        IncidentReport confirmed = createReport("Other", 1, ReportStatus.CONFIRMED);
        String badRadiusBody = """
                {
                  "reportId": %d,
                  "title": "Test alert",
                  "message": "Stay safe.",
                  "severity": "ADVISORY",
                  "radiusMeters": 25
                }
                """.formatted(confirmed.getReportId());

        mockMvc.perform(asUser(post("/api/alerts"), officer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badRadiusBody))
                .andExpect(status().isBadRequest());
    }

    private MockHttpServletRequestBuilder asUser(MockHttpServletRequestBuilder request, User user) {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CurrentUserArgumentResolver.SESSION_USER_ID_ATTRIBUTE, user.getUserId());
        return request
                .session(session)
                .header(CurrentUserArgumentResolver.HEADER, user.getUserId());
    }

    private IncidentReport createReport(String categoryName, int severityWeight, ReportStatus status) {
        IncidentCategory category = categoryRepository.findByName(categoryName)
                .orElseGet(() -> categoryRepository.save(new IncidentCategory(categoryName, severityWeight)));
        LocalDateTime createdAt = LocalDateTime.now().minusMinutes(5);
        IncidentReport report = new IncidentReport();
        report.setUser(campusUser);
        report.setCategory(category);
        report.setDescription("Report created by AlertApiTests.");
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
