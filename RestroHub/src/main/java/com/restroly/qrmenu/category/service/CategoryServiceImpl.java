package com.restroly.qrmenu.category.service;

import com.restroly.qrmenu.category.dto.CategoryDTO;
import com.restroly.qrmenu.category.dto.CategoryRequestDTO;
import com.restroly.qrmenu.category.dto.CategoryResponseDTO;
import com.restroly.qrmenu.category.entity.Category;
import com.restroly.qrmenu.category.repository.CategoryRepository;
import com.restroly.qrmenu.exception.BusinessException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.security.AccessGuard;
import java.time.LocalDateTime;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class CategoryServiceImpl implements CategoryService {

  private final CategoryRepository categoryRepository;
  private final AccessGuard access;

  /* =======================
    CREATE CATEGORY
  ======================= */
  @Transactional
  public CategoryResponseDTO createCategory(CategoryRequestDTO requestDTO) {
    log.debug("Creating category with name: {}", requestDTO.getName());

    // Check for duplicate category name within the same branch //add mapping before logic
    Category category =
        CategoryDTO.toEntity(
            CategoryDTO.builder()
                .name(requestDTO.getName())
                .description(requestDTO.getDescription())
                .isDelete(false) // default value
                .updatedDate(LocalDateTime.now())
                .build());
    category.setRestId(resolveOwner(requestDTO.getRestaurantId()));

    Category savedCategory = categoryRepository.save(category);
    log.info("Category created with ID: {}", savedCategory.getCategoryId());
    return CategoryResponseDTO.fromEntity(savedCategory);
  }

  /* =======================
    GET CATEGORY BY ID
  ======================= */
  @Override
  @Transactional(readOnly = true)
  public CategoryResponseDTO getCategoryById(Long id) {
    log.debug("Fetching category with ID: {}", id);
    Category category =
        categoryRepository
            .findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

    return CategoryResponseDTO.fromEntity(category);
  }

  /* =======================
    GET ALL CATEGORIES
  ======================= */
  @Override
  @Transactional(readOnly = true)
  public Page<CategoryResponseDTO> getAllCategories(Pageable pageable) {
    log.debug("Fetching all categories with pagination: {}", pageable);
    Set<Long> scope = access.restaurantScope();
    return (scope == null
            ? categoryRepository.findAll(pageable)
            : categoryRepository.findByRestIdIn(scope, pageable))
        .map(CategoryResponseDTO::fromEntity);
  }

  /* =======================
    UPDATE CATEGORY
  ======================= */
  @Transactional
  public CategoryResponseDTO updateCategory(Long id, CategoryRequestDTO requestDTO) {
    log.debug("Updating category with ID: {}", id);
    Category existingCategory =
        categoryRepository
            .findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

    // Update fields
    existingCategory.setName(requestDTO.getName());
    existingCategory.setDescription(requestDTO.getDescription());

    if (requestDTO.getIsDelete() != null) {
      existingCategory.setIsDelete(requestDTO.getIsDelete());
    }

    existingCategory.setUpdatedDate(LocalDateTime.now());

    Category updatedCategory = categoryRepository.save(existingCategory);
    log.info("Category updated with ID: {}", updatedCategory.getCategoryId());
    return CategoryResponseDTO.fromEntity(updatedCategory);
  }

  /* =======================
    SOFT DELETE CATEGORY
  ======================= */
  @Override
  @Transactional
  public void deleteCategory(Long id) {
    log.debug("Soft deleting category with ID: {}", id);
    Category existingCategory =
        categoryRepository
            .findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

    existingCategory.setIsDelete(true);
    existingCategory.setUpdatedDate(LocalDateTime.now());
    log.info("Category with ID: {} marked as deleted", id);
    categoryRepository.save(existingCategory);
  }

  /* =======================
    RESTORE SOFT-DELETED CATEGORY
  ======================= */
  @Override
  @Transactional
  public CategoryResponseDTO restoreCategory(Long id) {
    log.debug("Restoring category with ID: {}", id);
    Category existingCategory =
        categoryRepository
            .findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

    if (Boolean.FALSE.equals(existingCategory.getIsDelete())) {
      log.warn("Category with ID: {} is already active", id);
      return CategoryResponseDTO.fromEntity(existingCategory);
    }

    existingCategory.setIsDelete(false);
    existingCategory.setUpdatedDate(LocalDateTime.now());
    Category restored = categoryRepository.save(existingCategory);
    log.info("Category with ID: {} restored successfully", id);
    return CategoryResponseDTO.fromEntity(restored);
  }

  @Override
  @Transactional(readOnly = true)
  public Page<CategoryResponseDTO> getActiveCategories(Pageable pageable) {
    log.debug("Fetching active categories with pagination: {}", pageable);
    Set<Long> scope = access.restaurantScope();
    return (scope == null
            ? categoryRepository.findByIsDeleteFalse(pageable)
            : categoryRepository.findByRestIdInAndIsDeleteFalse(scope, pageable))
        .map(CategoryResponseDTO::fromEntity);
  }

  /**
   * Owner for a new category: the requested restaurant if the caller may manage it, otherwise the
   * caller's only restaurant. Ambiguous callers (super admin, several restaurants) must name it.
   */
  Long resolveOwner(Long requestedRestaurantId) {
    if (requestedRestaurantId != null) {
      if (!access.restaurant(requestedRestaurantId)) {
        throw new AccessDeniedException("No access to restaurant " + requestedRestaurantId);
      }
      return requestedRestaurantId;
    }
    Set<Long> ids = access.isSuperAdmin() ? Set.of() : access.restaurantIds();
    if (ids.size() != 1) {
      throw new BusinessException("restaurantId is required", HttpStatus.BAD_REQUEST);
    }
    return ids.iterator().next();
  }
}
