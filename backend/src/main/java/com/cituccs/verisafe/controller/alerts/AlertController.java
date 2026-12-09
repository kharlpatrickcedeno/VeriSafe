// Owner: Luyao
package com.cituccs.verisafe.controller.alerts;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cituccs.verisafe.config.AlertsFeature;
import com.cituccs.verisafe.config.CurrentUser;
import com.cituccs.verisafe.dto.alerts.AlertDetailDto;
import com.cituccs.verisafe.dto.alerts.AlertDraftDto;
import com.cituccs.verisafe.dto.alerts.AlertOverviewDto;
import com.cituccs.verisafe.dto.alerts.CreateAlertRequest;
import com.cituccs.verisafe.dto.alerts.DispatchResultDto;
import com.cituccs.verisafe.dto.alerts.IncidentMapDto;
import com.cituccs.verisafe.dto.alerts.RecipientPreviewDto;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.service.alerts.AlertService;

import jakarta.validation.Valid;

@AlertsFeature
@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final AlertService alertService;

    public AlertController(AlertService alertService) {
        this.alertService = alertService;
    }

    @GetMapping
    public AlertOverviewDto overview(@CurrentUser User officer) {
        return alertService.getOverview(officer);
    }

    @GetMapping("/draft")
    public AlertDraftDto draft(@CurrentUser User officer, @RequestParam Long reportId) {
        return alertService.getDraft(officer, reportId);
    }

    @GetMapping("/recipients/preview")
    public RecipientPreviewDto previewRecipients(
            @CurrentUser User officer,
            @RequestParam Long reportId,
            @RequestParam int radiusMeters) {
        return alertService.previewRecipients(officer, reportId, radiusMeters);
    }

    @PostMapping
    public DispatchResultDto dispatch(@CurrentUser User officer, @Valid @RequestBody CreateAlertRequest body) {
        return alertService.dispatch(officer, body);
    }

    @GetMapping("/map")
    public IncidentMapDto map(@CurrentUser User user) {
        return alertService.getIncidentMap();
    }

    @GetMapping("/incoming")
    public List<AlertDetailDto> incoming(@CurrentUser User user) {
        return alertService.getIncomingAlerts(user);
    }

    @GetMapping("/{alertId}")
    public AlertDetailDto detail(@CurrentUser User user, @PathVariable Long alertId) {
        return alertService.getAlertDetail(user, alertId);
    }

    @PostMapping("/{alertId}/read")
    public AlertDetailDto markRead(@CurrentUser User user, @PathVariable Long alertId) {
        return alertService.markAlertRead(user, alertId);
    }
}
