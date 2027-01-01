package com.restroly.qrmenu.template.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.restroly.qrmenu.exception.BusinessException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class SiteConfigUrlValidationTest {

  @Test
  void acceptsNormalSectionContent() {
    Map<String, Object> content =
        Map.of(
            "title", "Open: 9am to 11pm",
            "ctaPrimary", Map.of("label", "Menu", "href", "#menu"),
            "location", Map.of("mapUrl", "https://maps.google.com/?q=Panjim"),
            "links",
                List.of(
                    Map.of("label", "Privacy", "href", "/privacy"),
                    Map.of("label", "Call", "href", "tel:+911234567890"),
                    Map.of("label", "Mail", "href", "mailto:hello@example.com")));

    assertDoesNotThrow(() -> SiteConfigServiceImpl.rejectUnsafeUrls(null, content));
  }

  @Test
  void rejectsScriptLinksInHeroFooterAndContact() {
    assertRejected(Map.of("ctaPrimary", Map.of("href", "javascript:alert(1)")));
    assertRejected(Map.of("links", List.of(Map.of("href", " JavaScript:alert(1)"))));
    assertRejected(Map.of("location", Map.of("mapUrl", "java\tscript:alert(1)")));
    assertRejected(Map.of("mapEmbedUrl", "data:text/html,<script>alert(1)</script>"));
  }

  @Test
  void rejectsScriptUrlsUnderAnyKey() {
    assertRejected(Map.of("note", "vbscript:msgbox(1)"));
  }

  private static void assertRejected(Map<String, Object> content) {
    assertThrows(
        BusinessException.class, () -> SiteConfigServiceImpl.rejectUnsafeUrls(null, content));
  }
}
