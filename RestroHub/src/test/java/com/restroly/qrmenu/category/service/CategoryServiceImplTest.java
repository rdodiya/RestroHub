package com.restroly.qrmenu.category.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.restroly.qrmenu.category.dto.CategoryRequestDTO;
import com.restroly.qrmenu.category.entity.Category;
import com.restroly.qrmenu.category.repository.CategoryRepository;
import com.restroly.qrmenu.exception.BusinessException;
import com.restroly.qrmenu.security.AccessGuard;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

@ExtendWith(MockitoExtension.class)
class CategoryServiceImplTest {

  @Mock private CategoryRepository categoryRepository;
  @Mock private AccessGuard access;
  @InjectMocks private CategoryServiceImpl service;

  private static CategoryRequestDTO request(Long restaurantId) {
    return CategoryRequestDTO.builder().name("Starters").restaurantId(restaurantId).build();
  }

  @Test
  void newCategoryBelongsToTheCallersOnlyRestaurant() {
    when(access.isSuperAdmin()).thenReturn(false);
    when(access.restaurantIds()).thenReturn(Set.of(1L));
    when(categoryRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

    service.createCategory(request(null));

    ArgumentCaptor<Category> saved = ArgumentCaptor.forClass(Category.class);
    verify(categoryRepository).save(saved.capture());
    assertEquals(1L, saved.getValue().getRestId());
  }

  @Test
  void ambiguousCallerMustNameTheRestaurant() {
    when(access.isSuperAdmin()).thenReturn(false);
    when(access.restaurantIds()).thenReturn(Set.of(1L, 2L));

    assertThrows(BusinessException.class, () -> service.createCategory(request(null)));
    verify(categoryRepository, never()).save(any());
  }

  @Test
  void cannotCreateACategoryForAnotherRestaurant() {
    when(access.restaurant(2L)).thenReturn(false);

    assertThrows(AccessDeniedException.class, () -> service.createCategory(request(2L)));
    verify(categoryRepository, never()).save(any());
  }
}
