// Owner: Hermosada
package com.cituccs.verisafe.controller.reporting;

import java.util.List;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.cituccs.verisafe.config.CurrentUser;
import com.cituccs.verisafe.config.ReportingFeature;
import com.cituccs.verisafe.dto.reporting.CategoryDto;
import com.cituccs.verisafe.dto.reporting.CreateReportRequest;
import com.cituccs.verisafe.dto.reporting.ReportDto;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.service.reporting.ReportingService;

import jakarta.validation.Valid;

@ReportingFeature
@RestController
@RequestMapping("/api/reports")
public class ReportingController {

    private final ReportingService reportingService;

    public ReportingController(ReportingService reportingService) {
        this.reportingService = reportingService;
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return reportingService.listCategories();
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ReportDto submit(@CurrentUser User user, @Valid @RequestBody CreateReportRequest request) {
        return reportingService.submit(user, request, List.of());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ReportDto submitWithMedia(
            @CurrentUser User user,
            @Valid @RequestPart("report") CreateReportRequest request,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos) {
        return reportingService.submit(user, request, photos == null ? List.of() : photos);
    }

    @GetMapping
    public List<ReportDto> myReports(@CurrentUser User user) {
        return reportingService.listMyReports(user);
    }

    @GetMapping("/{reportId}")
    public ReportDto report(@CurrentUser User user, @PathVariable Long reportId) {
        return reportingService.getMyReport(user, reportId);
    }

    @GetMapping("/{reportId}/media/{mediaId}")
    public ResponseEntity<ByteArrayResource> media(
            @CurrentUser User user, @PathVariable Long reportId, @PathVariable Long mediaId) {
        ReportingService.MediaContent content = reportingService.getMyReportMedia(user, reportId, mediaId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(content.mediaType()))
                .cacheControl(CacheControl.noStore())
                .body(new ByteArrayResource(content.bytes()));
    }
}
