// src/main/java/com/restroly/qrmenu/food/service/impl/FoodServiceImpl.java
package com.restroly.qrmenu.food.service;

import com.restroly.qrmenu.category.entity.Category;
import com.restroly.qrmenu.category.repository.CategoryRepository;
import com.restroly.qrmenu.common.generic.PageResponseDTO;
import com.restroly.qrmenu.config.CloudinaryService;
import com.restroly.qrmenu.exception.ResourceAlreadyExistsException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.food.dto.FoodMapper;
import com.restroly.qrmenu.food.dto.FoodRequestDTO;
import com.restroly.qrmenu.food.dto.FoodResponseDTO;
import com.restroly.qrmenu.food.dto.FoodUpdateDTO;
import com.restroly.qrmenu.food.entity.Food;
import com.restroly.qrmenu.food.repository.FoodRepository;
import com.restroly.qrmenu.security.AccessGuard;
import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class FoodServiceImpl implements FoodService {

  private final FoodRepository foodRepository;
  private final FoodMapper foodMapper;
  private final CloudinaryService cloudinaryService;
  private final CategoryRepository categoryRepository;
  private final AccessGuard access;

  private static final String FOOD_NOT_FOUND_MSG = "Food not found with id: %s";
  private static final String FOOD_EXISTS_MSG = "Food already exists with name: %s";

  @Override
  @Transactional
  @CacheEvict(value = "foods", allEntries = true)
  public FoodResponseDTO createFood(FoodRequestDTO requestDTO, MultipartFile image) {
    log.debug("Creating new food with name: {}", requestDTO.getName());

    // duplicate name check scoped by category
    if (foodRepository.existsByNameIgnoreCaseAndCategory_CategoryId(
        requestDTO.getName(), requestDTO.getCategoryId())) {
      log.warn(
          "Attempt to create duplicate food with name: {} in category: {}",
          requestDTO.getName(),
          requestDTO.getCategoryId());
      throw new ResourceAlreadyExistsException(
          "Food already exists with name: "
              + requestDTO.getName()
              + " in category id: "
              + requestDTO.getCategoryId());
    }

    String imageUrl = null;
    if (image != null && !image.isEmpty()) {
      imageUrl = cloudinaryService.uploadImage(image, "qrmenu/foods");
    }

    // Use manual mapper
    Food food = foodMapper.toEntity(requestDTO);

    if (imageUrl != null) {
      food.setImageUrl(imageUrl);
    }

    // Set Category - This is the most important part
    if (requestDTO.getCategoryId() != null) {
      Category category =
          categoryRepository
              .findById(requestDTO.getCategoryId())
              .orElseThrow(
                  () ->
                      new ResourceNotFoundException(
                          "Category not found with id: " + requestDTO.getCategoryId()));

      food.setCategory(category);
    }

    Food saved = foodRepository.save(food);
    return foodMapper.toResponseDTO(saved);
  }

  @Override
  @Cacheable(value = "food", key = "#id")
  public FoodResponseDTO getFoodById(Long id) {
    log.debug("Fetching food by id: {}", id);

    Food food = findFoodByIdOrThrow(id);
    return foodMapper.toResponseDTO(food);
  }

  @Override
  public FoodResponseDTO getFoodByName(String name) {
    log.debug("Fetching food by name: {}", name);

    Food food =
        foodRepository
            .findByNameIgnoreCase(name)
            .orElseThrow(
                () -> {
                  log.warn("Food not found with name: {}", name);
                  return new ResourceNotFoundException("Food not found with name: " + name);
                });

    return foodMapper.toResponseDTO(food);
  }

  // Not cached: the result depends on the caller's restaurants.
  @Override
  public PageResponseDTO<FoodResponseDTO> getAllFoods(Pageable pageable) {
    log.debug(
        "Fetching all foods, page: {}, size: {}", pageable.getPageNumber(), pageable.getPageSize());

    Set<Long> scope = access.restaurantScope();
    Page<Food> foodPage = foodRepository.findAllScoped(scope == null, idsOf(scope), pageable);
    return foodMapper.toPageResponseDTO(foodPage);
  }

  @Override
  public PageResponseDTO<FoodResponseDTO> getAvailableFoods(Pageable pageable) {
    log.debug(
        "Fetching available foods, page: {}, size: {}",
        pageable.getPageNumber(),
        pageable.getPageSize());

    Set<Long> scope = access.restaurantScope();
    Page<Food> foodPage = foodRepository.findAllAvailable(scope == null, idsOf(scope), pageable);
    return foodMapper.toPageResponseDTO(foodPage);
  }

  @Override
  public PageResponseDTO<FoodResponseDTO> getFoodsByCategory(Long categoryId, Pageable pageable) {
    log.debug("Fetching foods by category: {}, page: {}", categoryId, pageable.getPageNumber());

    Page<Food> foodPage = foodRepository.findByCategoryId(categoryId, pageable);
    return foodMapper.toPageResponseDTO(foodPage);
  }

  @Override
  public PageResponseDTO<FoodResponseDTO> searchFoods(
      String name,
      String category,
      Boolean isAvailable,
      Boolean isVegetarian,
      BigDecimal minPrice,
      BigDecimal maxPrice,
      Pageable pageable) {

    log.debug(
        "Searching foods with filters - name: {}, category: {}, "
            + "available: {}, vegetarian: {}, priceRange: {}-{}",
        name,
        category,
        isAvailable,
        isVegetarian,
        minPrice,
        maxPrice);

    Set<Long> scope = access.restaurantScope();
    Page<Food> foodPage =
        foodRepository.searchFoods(
            scope == null,
            idsOf(scope),
            name,
            category,
            isAvailable,
            isVegetarian,
            minPrice,
            maxPrice,
            pageable);

    return foodMapper.toPageResponseDTO(foodPage);
  }

  @Override
  @Transactional
  @CacheEvict(
      value = {"food", "foods"},
      allEntries = true)
  public FoodResponseDTO updateFood(Long id, FoodUpdateDTO updateDTO, MultipartFile image) {
    log.info("Updating food with id: {}", id);

    Food existingFood = findFoodByIdOrThrow(id);

    // Check for duplicate name if name is being updated
    if (updateDTO.getName() != null
        && !updateDTO.getName().equalsIgnoreCase(existingFood.getName())) {
      // Determine the category ID to check
      Long categoryIdToCheck =
          updateDTO.getCategoryId() != null
              ? updateDTO.getCategoryId()
              : existingFood.getCategory().getCategoryId();

      // check for duplicate name in the target category, excluding the current food item
      if (foodRepository.existsByNameIgnoreCaseAndCategory_CategoryIdAndFoodIdNot(
          updateDTO.getName(), categoryIdToCheck, id)) {
        log.warn(
            "Attempt to update food to duplicate name: {} in category id: {}",
            updateDTO.getName(),
            categoryIdToCheck);
        throw new ResourceAlreadyExistsException(
            "Food already exists with name: "
                + updateDTO.getName()
                + " in category id: "
                + categoryIdToCheck);
      }
    }

    // Safe null check for imageUrl
    if (!Objects.equals(updateDTO.getImageUrl(), existingFood.getImageUrl())) {
      String imageUrl = null;
      if (image != null && !image.isEmpty()) {
        imageUrl = cloudinaryService.uploadImage(image, "qrmenu/foods");
      }
      if (imageUrl != null) {
        updateDTO.setImageUrl(imageUrl);
      }
    }

    // Safe null check for categoryId
    if (!Objects.equals(existingFood.getCategory().getCategoryId(), updateDTO.getCategoryId())) {
      if (updateDTO.getCategoryId() != null) {
        Category category =
            categoryRepository
                .findById(updateDTO.getCategoryId())
                .orElseThrow(
                    () ->
                        new ResourceNotFoundException(
                            "Category not found with id: " + updateDTO.getCategoryId()));
        existingFood.setCategory(category);
      }
    }

    foodMapper.updateEntityFromDTO(updateDTO, existingFood);
    Food updatedFood = foodRepository.save(existingFood);

    log.info("Successfully updated food with id: {}", id);
    return foodMapper.toResponseDTO(updatedFood);
  }

  @Override
  @Transactional
  @CacheEvict(
      value = {"food", "foods"},
      allEntries = true)
  public FoodResponseDTO updateAvailability(Long id, Boolean available) {
    log.info("Updating availability for food id: {} to: {}", id, available);

    Food food = findFoodByIdOrThrow(id);
    food.setIsAvailable(available);
    Food updatedFood = foodRepository.save(food);

    log.info("Successfully updated availability for food id: {}", id);
    return foodMapper.toResponseDTO(updatedFood);
  }

  @Override
  @Transactional
  @CacheEvict(
      value = {"food", "foods"},
      allEntries = true)
  public void deleteFood(Long id) {
    log.info("Deleting food with id: {}", id);

    if (!foodRepository.existsById(id)) {
      log.warn("Attempt to delete non-existent food with id: {}", id);
      throw new ResourceNotFoundException(String.format(FOOD_NOT_FOUND_MSG, id));
    }

    foodRepository.deleteById(id);
    log.info("Successfully deleted food with id: {}", id);
  }

  @Override
  public List<String> getAllCategories() {
    log.debug("Fetching all food categories");
    Set<Long> scope = access.restaurantScope();
    return foodRepository.findAllCategories(scope == null, idsOf(scope));
  }

  /** Placeholder id list for the unused IN clause when a super admin sees every tenant. */
  private static Set<Long> idsOf(Set<Long> scope) {
    return scope == null ? Set.of(-1L) : scope;
  }

  @Override
  public boolean existsById(Long id) {
    log.debug("Checking existence of food by id: {}", id);
    return foodRepository.existsById(id);
  }

  @Override
  public boolean existsByName(String name) {
    log.debug("Checking existence of food by name: {}", name);
    return foodRepository.existsByNameIgnoreCase(name);
  }

  private Food findFoodByIdOrThrow(Long id) {
    log.debug("Finding food by id: {}", id);
    return foodRepository
        .findById(id)
        .orElseThrow(
            () -> {
              log.warn("Food not found with id: {}", id);
              return new ResourceNotFoundException(String.format(FOOD_NOT_FOUND_MSG, id));
            });
  }
}
