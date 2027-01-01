package com.restroly.qrmenu.template.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.restroly.qrmenu.config.CloudinaryService;
import com.restroly.qrmenu.exception.BusinessException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.template.dto.*;
import com.restroly.qrmenu.template.entity.Section;
import com.restroly.qrmenu.template.entity.SectionType;
import com.restroly.qrmenu.template.entity.SiteConfig;
import com.restroly.qrmenu.template.entity.Theme;
import com.restroly.qrmenu.template.mapper.SiteConfigMapper;
import com.restroly.qrmenu.template.repository.SiteConfigRepository;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class SiteConfigServiceImpl implements SiteConfigService {

  private final SiteConfigRepository siteConfigRepository;
  private final SiteConfigMapper siteConfigMapper;
  private final ObjectMapper objectMapper;
  private final CloudinaryService cloudinaryService;
  private final com.restroly.qrmenu.subscription.service.SubscriptionService subscriptionService;

  /** Templates every plan (incl. Free) may use. */
  static final java.util.Set<String> DEFAULT_TEMPLATES = java.util.Set.of("modern_v2", "luxury_v1");

  @Override
  @Transactional(readOnly = true)
  @Cacheable(value = "siteConfigs", key = "#siteId")
  public SiteConfigDTO getPublicSiteConfig(String siteId) {
    log.debug("Fetching public site config for siteId: {}", siteId);

    SiteConfig siteConfig =
        siteConfigRepository
            .findPublishedBySiteIdWithMenuAndThemeAndSections(siteId)
            .orElseThrow(
                () ->
                    new ResourceNotFoundException(
                        "Published site config not found for siteId: " + siteId));

    return siteConfigMapper.mapToDTO(siteConfig);
  }

  @Override
  public SiteConfigDTO updateSiteConfig(String siteId, UpdateSiteConfigRequest request) {

    SiteConfig siteConfig =
        siteConfigRepository
            .findBySiteIdWithThemeAndSections(siteId)
            .orElseThrow(() -> new ResourceNotFoundException("Site not found : " + siteId));

    applyTemplateKey(siteConfig, request.getTemplateKey());

    updateTheme(siteConfig.getTheme(), request.getTheme());

    if (request.getSections() != null) {
      for (SectionDTO section : request.getSections()) {
        rejectUnsafeUrls(null, section.getContent());
        rejectUnsafeUrls(null, section.getStyles());
      }
    }
    processBase64Images(request.getSections());
    updateSections(siteConfig, request.getSections());

    SiteConfig saved = siteConfigRepository.save(siteConfig);

    return siteConfigMapper.mapToDTO(saved);
  }

  /**
   * Free-plan restaurants may only pick the default templates; a CUSTOM_WEBSITE_TEMPLATES plan
   * value of "ALL" unlocks the rest.
   */
  void applyTemplateKey(SiteConfig siteConfig, String templateKey) {
    if (templateKey == null
        || templateKey.isBlank()
        || templateKey.equals(siteConfig.getTemplateKey())) {
      return;
    }
    boolean allowed =
        DEFAULT_TEMPLATES.contains(templateKey)
            || subscriptionService
                .getFeatureValue(siteConfig.getRestaurantId(), "CUSTOM_WEBSITE_TEMPLATES")
                .filter("ALL"::equalsIgnoreCase)
                .isPresent();
    if (!allowed) {
      throw new com.restroly.qrmenu.exception.BusinessException(
          "Upgrade required: your plan only includes the default templates",
          org.springframework.http.HttpStatus.FORBIDDEN,
          "UPGRADE_REQUIRED");
    }
    siteConfig.setTemplateKey(templateKey);
  }

  /** Update Theme */
  private void updateTheme(Theme theme, ThemeDTO dto) {

    if (theme == null || dto == null) {
      return;
    }

    theme.setName(dto.getName());
    theme.setThemeKey(dto.getThemeKey());
    theme.setDescription(dto.getDescription());

    theme.setPrimaryColor(dto.getPrimaryColor());
    theme.setColorPrimaryHover(dto.getColorPrimaryHover());
    theme.setColorPrimaryDark(dto.getColorPrimaryDark());

    theme.setSecondaryColor(dto.getSecondaryColor());
    theme.setColorAccent(dto.getColorAccent());

    theme.setBgPrimary(dto.getBgPrimary());
    theme.setBgSecondary(dto.getBgSecondary());
    theme.setBgTertiary(dto.getBgTertiary());

    theme.setPrimaryTextColor(dto.getPrimaryTextColor());
    theme.setSecondaryTextColor(dto.getSecondaryTextColor());
    theme.setTextMuted(dto.getTextMuted());

    theme.setHeaderBackground(dto.getHeaderBackground());
    theme.setFooterBackground(dto.getFooterBackground());

    theme.setButtonBackground(dto.getButtonBackground());
    theme.setButtonText(dto.getButtonText());

    theme.setBorderColor(dto.getBorderColor());

    theme.setFontPrimary(dto.getFontPrimary());
    theme.setFontHeading(dto.getFontHeading());
    theme.setFontSizeBase(dto.getFontSizeBase());

    theme.setCustomStylesJson(dto.getCustomStylesJson());

    theme.setIsActive(dto.getIsActive());
    theme.setIsDefault(dto.getIsDefault());
    theme.setIsDarkMode(dto.getIsDarkMode());
  }

  /** Update Sections */
  private void updateSections(SiteConfig siteConfig, List<SectionDTO> sectionDTOs) {

    if (sectionDTOs == null || sectionDTOs.isEmpty()) {
      return;
    }

    Map<SectionType, Section> existingSections =
        siteConfig.getSections().stream()
            .collect(Collectors.toMap(Section::getSectionKey, Function.identity()));
    int counter = 0;
    for (SectionDTO dto : sectionDTOs) {

      Section section = existingSections.get(dto.getSectionKey());

      if (section == null) {
        continue;
      }

      section.setContent(dto.getContent());
      section.setStyles(dto.getStyles());
      section.setDisplayOrder(counter++);
      section.setIsVisible(dto.getIsVisible());
    }
  }

  /** Keys whose values the public site renders as link or embed targets (href, mapUrl, src...). */
  private static final Pattern URL_KEY = Pattern.compile("(?i).*(href|url|link|src)");

  private static final Pattern SCHEME = Pattern.compile("^([a-z][a-z0-9+.-]*):");
  private static final Set<String> SAFE_SCHEMES = Set.of("http", "https", "mailto", "tel");

  /**
   * Walks section content and rejects script URLs anywhere, and any non-http(s)/mailto/tel scheme
   * in link fields. The public site renders these values on the same origin as the admin app.
   */
  static void rejectUnsafeUrls(String key, Object value) {
    if (value instanceof Map<?, ?> map) {
      map.forEach((k, v) -> rejectUnsafeUrls(String.valueOf(k), v));
    } else if (value instanceof List<?> list) {
      list.forEach(v -> rejectUnsafeUrls(key, v));
    } else if (value instanceof String s && !isSafeUrlValue(key, s)) {
      throw new BusinessException(
          "Unsupported link in field '" + key + "': use an http(s), mailto, tel or relative link",
          HttpStatus.BAD_REQUEST,
          "UNSAFE_URL");
    }
  }

  static boolean isSafeUrlValue(String key, String value) {
    // Browsers drop whitespace and control characters inside a scheme, so compare without them.
    String compact = value.replaceAll("[\\x00-\\x20\\x7F]", "").toLowerCase(Locale.ROOT);
    if (compact.startsWith("javascript:") || compact.startsWith("vbscript:")) {
      return false;
    }
    if (key == null || !URL_KEY.matcher(key).matches()) {
      return true;
    }
    Matcher scheme = SCHEME.matcher(compact);
    return !scheme.find()
        || SAFE_SCHEMES.contains(scheme.group(1))
        || compact.startsWith("data:image/");
  }

  private void processBase64Images(List<SectionDTO> sections) {

    if (sections == null) {
      return;
    }
    for (SectionDTO section : sections) {
      if (section.getContent() == null) {
        continue;
      }
      replaceImages(section.getContent());
    }
  }

  @SuppressWarnings("unchecked")
  private void replaceImages(Map<String, Object> map) {

    for (Map.Entry<String, Object> entry : map.entrySet()) {

      Object value = entry.getValue();

      if (value instanceof Map<?, ?> nestedMap) {

        Map<String, Object> imageMap = (Map<String, Object>) nestedMap;
        // Image object
        if (imageMap.containsKey("base64")) {

          ImageUploadDTO dto = objectMapper.convertValue(imageMap, ImageUploadDTO.class);
          String imageUrl = cloudinaryService.uploadBase64(dto, "preview");
          entry.setValue(imageUrl);
        }
        // Nested object
        else {
          replaceImages((Map<String, Object>) nestedMap);
        }
      } else if (value instanceof List<?> list) {

        for (Object obj : list) {
          if (obj instanceof Map<?, ?> child) {
            replaceImages((Map<String, Object>) child);
          }
        }
      }
    }
  }
}
