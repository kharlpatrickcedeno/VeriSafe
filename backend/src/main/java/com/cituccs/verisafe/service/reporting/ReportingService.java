// Owner: Hermosada
package com.cituccs.verisafe.service.reporting;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import com.cituccs.verisafe.config.AppSettings;
import com.cituccs.verisafe.config.ReportingFeature;
import com.cituccs.verisafe.dto.reporting.CategoryDto;
import com.cituccs.verisafe.dto.reporting.CreateReportRequest;
import com.cituccs.verisafe.dto.reporting.ReportDto;
import com.cituccs.verisafe.dto.reporting.ReportMediaDto;
import com.cituccs.verisafe.entity.common.User;
import com.cituccs.verisafe.entity.reporting.Corroboration;
import com.cituccs.verisafe.entity.reporting.IncidentCategory;
import com.cituccs.verisafe.entity.reporting.IncidentReport;
import com.cituccs.verisafe.entity.reporting.ReportMedia;
import com.cituccs.verisafe.entity.reporting.ReportStatus;
import com.cituccs.verisafe.exception.BadRequestException;
import com.cituccs.verisafe.exception.NotFoundException;
import com.cituccs.verisafe.repository.reporting.CorroborationRepository;
import com.cituccs.verisafe.repository.reporting.IncidentCategoryRepository;
import com.cituccs.verisafe.repository.reporting.IncidentReportRepository;
import com.cituccs.verisafe.repository.reporting.ReportMediaRepository;
import com.cituccs.verisafe.service.common.CorroborationMatcher;
import com.cituccs.verisafe.util.GeoUtils;

@ReportingFeature
@Service
public class ReportingService {

    private static final Logger log = LoggerFactory.getLogger(ReportingService.class);
    private static final int MAX_MEDIA_PER_REPORT = 3;
    private static final int MAX_IMAGE_DIMENSION = 4096;
    private static final long MAX_IMAGE_PIXELS = 16_000_000;
    private static final long MAX_MEDIA_BYTES = 1024 * 1024;
    private static final Map<String, String> IMAGE_EXTENSIONS = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png");

    private final IncidentCategoryRepository categoryRepository;
    private final IncidentReportRepository reportRepository;
    private final ReportMediaRepository mediaRepository;
    private final CorroborationRepository corroborationRepository;
    private final CorroborationMatcher corroborationMatcher;
    private final AppSettings settings;
    private final Path mediaDirectory;

    public ReportingService(
            IncidentCategoryRepository categoryRepository,
            IncidentReportRepository reportRepository,
            ReportMediaRepository mediaRepository,
            CorroborationRepository corroborationRepository,
            CorroborationMatcher corroborationMatcher,
            AppSettings settings,
            @Value("${verisafe.reporting.media-directory:}") String configuredMediaDirectory) {
        this.categoryRepository = categoryRepository;
        this.reportRepository = reportRepository;
        this.mediaRepository = mediaRepository;
        this.corroborationRepository = corroborationRepository;
        this.corroborationMatcher = corroborationMatcher;
        this.settings = settings;
        this.mediaDirectory = (configuredMediaDirectory.isBlank()
                ? Path.of(System.getProperty("java.io.tmpdir"), "verisafe-report-media")
                : Path.of(configuredMediaDirectory)).toAbsolutePath().normalize();
    }

    /** Activity 1, category selection: return the categories and severity weights used by reporting. */
    @Transactional(readOnly = true)
    public List<CategoryDto> listCategories() {
        return categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
                .map(CategoryDto::from)
                .toList();
    }

    /** Activity 1, submit report: validate, persist media, detect matches, and promote qualifying reports. */
    @Transactional
    public ReportDto submit(User user, CreateReportRequest request, List<MultipartFile> photos) {
        if (request.description() == null || request.description().isBlank()
                || request.description().trim().length() < 10) {
            throw new BadRequestException("Description must contain at least 10 non-whitespace characters.");
        }
        validateLocation(request.latitude(), request.longitude());
        validatePhotos(photos);

        IncidentCategory category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new NotFoundException("No incident category with id " + request.categoryId() + "."));

        IncidentReport report = new IncidentReport();
        report.setUser(user);
        report.setCategory(category);
        report.setDescription(request.description().trim());
        report.setLatitude(request.latitude());
        report.setLongitude(request.longitude());
        report.setAnonymousFlag(request.anonymousFlag());
        report.setOccurredAt(request.occurredAt());
        report.setStatus(ReportStatus.UNVERIFIED);
        IncidentReport savedReport = reportRepository.save(report);

        List<IncidentReport> existingReports = reportRepository.findAll();
        Map<Long, IncidentReport> reportsById = new HashMap<>();
        List<CorroborationMatcher.Candidate> candidates = new ArrayList<>();
        for (IncidentReport existingReport : existingReports) {
            reportsById.put(existingReport.getReportId(), existingReport);
            candidates.add(toCandidate(existingReport));
        }
        CorroborationMatcher.Result matchResult =
                corroborationMatcher.findMatches(toCandidate(savedReport), candidates);
        List<CorroborationMatcher.Match> matches = matchResult.matches();
        LocalDateTime detectedAt = LocalDateTime.now();
        List<Corroboration> corroborations = matches.stream()
                .map(match -> new Corroboration(savedReport, reportsById.get(match.reportId()),
                        match.distanceMeters(), detectedAt))
                .toList();
        corroborationRepository.saveAll(corroborations);

        if (matchResult.promote()) {
            savedReport.setStatus(ReportStatus.PENDING_REVIEW);
            List<IncidentReport> promotedMatches = matches.stream()
                    .map(match -> reportsById.get(match.reportId()))
                    .filter(match -> match.getStatus() == ReportStatus.UNVERIFIED)
                    .toList();
            promotedMatches.forEach(match -> match.setStatus(ReportStatus.PENDING_REVIEW));
            reportRepository.saveAll(promotedMatches);
            reportRepository.save(savedReport);
        }

        storeMedia(savedReport, photos);
        return toDto(savedReport);
    }

    /** Activity 1, My Reports: list only the signed-in user's reports, newest first. */
    @Transactional(readOnly = true)
    public List<ReportDto> listMyReports(User user) {
        return reportRepository.findByUserOrderByCreatedAtDesc(user).stream()
                .map(this::toDto)
                .toList();
    }

    /** Activity 1, report detail: return a report only to its reporter. */
    @Transactional(readOnly = true)
    public ReportDto getMyReport(User user, Long reportId) {
        return toDto(requireOwnedReport(user, reportId));
    }

    /** Activity 1, report detail: serve an attachment only to its reporter. */
    @Transactional(readOnly = true)
    public MediaContent getMyReportMedia(User user, Long reportId, Long mediaId) {
        IncidentReport report = requireOwnedReport(user, reportId);
        ReportMedia media = mediaRepository.findById(mediaId)
                .filter(item -> item.getReport().getReportId().equals(report.getReportId()))
                .orElseThrow(() -> new NotFoundException("No report media with id " + mediaId + "."));
        Path path = mediaDirectory.resolve(media.getFilePath()).normalize();
        if (!path.startsWith(mediaDirectory.normalize())) {
            throw new BadRequestException("Invalid media path.");
        }
        try {
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new NotFoundException("The requested report media is no longer available.");
            }
            return new MediaContent(media.getMediaType(), resource.getContentAsByteArray());
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read report media.", e);
        }
    }

    private IncidentReport requireOwnedReport(User user, Long reportId) {
        IncidentReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new NotFoundException("No incident report with id " + reportId + "."));
        if (!report.getUser().getUserId().equals(user.getUserId())) {
            throw new NotFoundException("No incident report with id " + reportId + ".");
        }
        return report;
    }

    private void validateLocation(double latitude, double longitude) {
        double distance = GeoUtils.haversineMeters(
                settings.campus().centerLat(), settings.campus().centerLng(), latitude, longitude);
        if (distance > settings.campus().onCampusRadiusM()) {
            throw new BadRequestException("Report location must be within "
                    + settings.campus().onCampusRadiusM() + " m of campus.");
        }
    }

    private CorroborationMatcher.Candidate toCandidate(IncidentReport report) {
        return new CorroborationMatcher.Candidate(report.getReportId(), report.getLatitude(),
                report.getLongitude(), report.getCreatedAt(), report.getStatus() == ReportStatus.DISMISSED);
    }

    private void validatePhotos(List<MultipartFile> photos) {
        if (photos.size() > MAX_MEDIA_PER_REPORT) {
            throw new BadRequestException("A report can include at most " + MAX_MEDIA_PER_REPORT + " photos.");
        }
        for (MultipartFile photo : photos) {
            String contentType = photo.getContentType();
            if (photo.isEmpty() || photo.getSize() > MAX_MEDIA_BYTES
                    || contentType == null || !IMAGE_EXTENSIONS.containsKey(contentType)) {
                throw new BadRequestException("Each photo must be a non-empty JPEG or PNG no larger than 1 MB.");
            }
            byte[] bytes;
            try {
                bytes = photo.getBytes();
            } catch (IOException e) {
                throw new UncheckedIOException("Could not read an uploaded photo.", e);
            }
            try {
                if (!hasValidImageSignature(contentType, bytes) || !hasSafeImageDimensions(bytes)) {
                    throw new BadRequestException("Each photo must contain a valid JPEG or PNG image.");
                }
            } catch (IOException e) {
                throw new BadRequestException("Each photo must contain a valid JPEG or PNG image.");
            }
        }
    }

    private boolean hasValidImageSignature(String contentType, byte[] bytes) {
        if ("image/jpeg".equals(contentType)) {
            return bytes.length >= 3 && (bytes[0] & 0xff) == 0xff
                    && (bytes[1] & 0xff) == 0xd8 && (bytes[2] & 0xff) == 0xff;
        }
        return bytes.length >= 8
                && (bytes[0] & 0xff) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                && bytes[4] == 0x0d && bytes[5] == 0x0a && bytes[6] == 0x1a && bytes[7] == 0x0a;
    }

    private boolean hasSafeImageDimensions(byte[] bytes) throws IOException {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            if (input == null) {
                return false;
            }
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                return false;
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                return width > 0 && height > 0
                        && width <= MAX_IMAGE_DIMENSION && height <= MAX_IMAGE_DIMENSION
                        && (long) width * height <= MAX_IMAGE_PIXELS;
            } finally {
                reader.dispose();
            }
        }
    }

    private void storeMedia(IncidentReport report, List<MultipartFile> photos) {
        if (photos.isEmpty()) {
            return;
        }
        List<Path> storedPaths = new ArrayList<>();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    deleteStoredFiles(storedPaths);
                }
            }
        });
        try {
            Files.createDirectories(mediaDirectory);
            List<ReportMedia> media = new ArrayList<>();
            for (MultipartFile photo : photos) {
                String mediaType = photo.getContentType();
                String fileName = UUID.randomUUID() + IMAGE_EXTENSIONS.get(mediaType);
                Path target = mediaDirectory.resolve(fileName);
                Files.write(target, photo.getBytes(), StandardOpenOption.CREATE_NEW);
                storedPaths.add(target);
                media.add(new ReportMedia(report, fileName, mediaType));
            }
            mediaRepository.saveAll(media);
        } catch (IOException e) {
            deleteStoredFiles(storedPaths);
            throw new UncheckedIOException("Could not store uploaded report media.", e);
        }
    }

    private void deleteStoredFiles(List<Path> paths) {
        for (Path path : paths) {
            try {
                Files.deleteIfExists(path);
            } catch (IOException e) {
                log.warn("Could not clean up report media file {}.", path, e);
            }
        }
    }

    private ReportDto toDto(IncidentReport report) {
        List<Corroboration> links = corroborationRepository.findByPrimaryReportOrMatchingReport(report, report);
        List<ReportMediaDto> media = mediaRepository.findByReport(report).stream()
                .map(ReportMediaDto::from)
                .toList();
        LocalDateTime pendingReviewAt = findPendingReviewAt(report, links);
        return ReportDto.from(report, links.size(), pendingReviewAt, media);
    }

    private LocalDateTime findPendingReviewAt(IncidentReport report, List<Corroboration> links) {
        int threshold = settings.corroboration().minMatchingReports();
        List<Corroboration> reportMatches = links.stream()
                .filter(link -> link.getPrimaryReport().getReportId().equals(report.getReportId()))
                .toList();
        LocalDateTime ownPromotionTime = thresholdReachedAt(reportMatches, report.getReportId(), threshold);
        if (ownPromotionTime != null) {
            return ownPromotionTime;
        }

        Map<Long, LocalDateTime> possiblePromotionTimes = new HashMap<>();
        for (Corroboration link : links) {
            IncidentReport primary = link.getPrimaryReport();
            List<Corroboration> primaryLinks =
                    corroborationRepository.findByPrimaryReportOrMatchingReport(primary, primary);
            LocalDateTime promotionTime = thresholdReachedAt(primaryLinks, primary.getReportId(), threshold);
            if (promotionTime != null && promotionTime.equals(link.getDetectedAt())) {
                possiblePromotionTimes.merge(primary.getReportId(), promotionTime,
                        (first, second) -> first.isBefore(second) ? first : second);
            }
        }
        return possiblePromotionTimes.values().stream().min(Comparator.naturalOrder()).orElse(null);
    }

    private LocalDateTime thresholdReachedAt(List<Corroboration> links, Long primaryReportId, int threshold) {
        Map<LocalDateTime, Long> linksByDetectionTime = new HashMap<>();
        links.stream()
                .filter(link -> link.getPrimaryReport().getReportId().equals(primaryReportId))
                .forEach(link -> linksByDetectionTime.merge(link.getDetectedAt(), 1L, Long::sum));
        return linksByDetectionTime.entrySet().stream()
                .filter(entry -> entry.getValue() >= threshold)
                .map(Map.Entry::getKey)
                .min(Comparator.naturalOrder())
                .orElse(null);
    }

    public record MediaContent(String mediaType, byte[] bytes) {
    }
}
