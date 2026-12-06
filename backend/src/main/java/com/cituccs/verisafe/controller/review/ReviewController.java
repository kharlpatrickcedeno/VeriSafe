// Owner: Cedeño
package com.cituccs.verisafe.controller.review;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.cituccs.verisafe.config.CurrentUser;
import com.cituccs.verisafe.config.ReviewFeature;
import com.cituccs.verisafe.dto.review.AssignmentDto;
import com.cituccs.verisafe.dto.review.ConfirmRequest;
import com.cituccs.verisafe.dto.review.DismissRequest;
import com.cituccs.verisafe.dto.review.QueueItemDto;
import com.cituccs.verisafe.dto.review.ReportDetailDto;
import com.cituccs.verisafe.dto.review.UpdateAssignmentRequest;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.service.review.ReviewService;

import jakarta.validation.Valid;

@ReviewFeature
@RestController
@RequestMapping("/api/review")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/queue")
    public List<QueueItemDto> queue() {
        return reviewService.getQueue();
    }

    @GetMapping("/reports/{reportId}")
    public ReportDetailDto report(@PathVariable Long reportId) {
        return reviewService.getReport(reportId);
    }

    @PostMapping("/reports/{reportId}/confirm")
    public ReportDetailDto confirm(@CurrentUser User reviewer, @PathVariable Long reportId,
            @Valid @RequestBody ConfirmRequest body) {
        return reviewService.confirm(reviewer, reportId, body);
    }

    @PostMapping("/reports/{reportId}/dismiss")
    public ReportDetailDto dismiss(@CurrentUser User reviewer, @PathVariable Long reportId,
            @Valid @RequestBody DismissRequest body) {
        return reviewService.dismiss(reviewer, reportId, body);
    }

    @GetMapping("/assignments")
    public List<AssignmentDto> myAssignments(@CurrentUser User officer) {
        return reviewService.getMyAssignments(officer);
    }

    @PatchMapping("/assignments/{assignmentId}")
    public AssignmentDto updateAssignment(@CurrentUser User officer, @PathVariable Long assignmentId,
            @Valid @RequestBody UpdateAssignmentRequest body) {
        return reviewService.updateAssignment(officer, assignmentId, body);
    }
}
