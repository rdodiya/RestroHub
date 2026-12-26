package com.restroly.qrmenu.menu.service;

import com.restroly.qrmenu.branch.entity.Branch;
import com.restroly.qrmenu.branch.repository.BranchRepository;
import com.restroly.qrmenu.category.entity.Category;
import com.restroly.qrmenu.category.repository.CategoryRepository;
import com.restroly.qrmenu.common.generic.PageResponseDTO;
import com.restroly.qrmenu.exception.DuplicateResourceException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.menu.dto.MenuRequestDTO;
import com.restroly.qrmenu.menu.dto.MenuResponseDTO;
import com.restroly.qrmenu.menu.entity.Menu;
import com.restroly.qrmenu.menu.mapper.MenuMapper;
import com.restroly.qrmenu.menu.repository.MenuRepository;
import com.restroly.qrmenu.security.AccessGuard;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class MenuServiceImpl implements MenuService {

  private final MenuRepository menuRepository;
  private final BranchRepository branchRepository;
  private final CategoryRepository categoryRepository;
  private final MenuMapper menuMapper;
  private final AccessGuard access;

  // ========== CREATE ==========
  @Override
  public MenuResponseDTO createMenu(MenuRequestDTO requestDTO) {
    log.info("Creating new menu: {}", requestDTO.getMenuName());

    // Validate branch if provided
    Branch branch = null;
    if (requestDTO.getBranchId() != null) {
      branch =
          branchRepository
              .findById(requestDTO.getBranchId())
              .orElseThrow(
                  () ->
                      new ResourceNotFoundException(
                          "Branch not found with ID: " + requestDTO.getBranchId()));

      // Check duplicate name within same branch
      if (menuRepository.existsByMenuNameAndBranch_BranchIdAndIsDeletedFalse(
          requestDTO.getMenuName(), requestDTO.getBranchId())) {
        log.warn("Attempt to create duplicate menu: {}", requestDTO.getMenuName());
        throw new DuplicateResourceException(
            "Menu with name '" + requestDTO.getMenuName() + "' already exists for this branch");
      }
    }

    // Resolve categories
    List<Category> categories = resolveCategories(requestDTO.getCategoryIds(), branch, null);

    // Build entity
    Menu menu = menuMapper.toEntity(requestDTO, branch, categories);

    // Save
    Menu savedMenu = menuRepository.save(menu);
    log.info("Menu created successfully with ID: {}", savedMenu.getMenuId());

    return menuMapper.toResponseDTO(savedMenu);
  }

  // ========== GET BY ID ==========
  @Override
  @Transactional(readOnly = true)
  public MenuResponseDTO getMenuById(Long menuId) {
    log.debug("Fetching menu with ID: {}", menuId);

    Menu menu =
        menuRepository
            .findByMenuIdAndIsDeletedFalse(menuId)
            .orElseThrow(() -> new ResourceNotFoundException("Menu not found with ID: " + menuId));

    return menuMapper.toResponseDTO(menu);
  }

  // ========== GET ALL (Paginated) ==========
  @Override
  @Transactional(readOnly = true)
  public PageResponseDTO<MenuResponseDTO> getAllMenus(Pageable pageable) {
    log.debug("Fetching all menus with pagination");

    // Tenant scope: only super admins see every restaurant's menus.
    Page<Menu> menuPage =
        access.isSuperAdmin()
            ? menuRepository.findByIsDeletedFalse(pageable)
            : menuRepository.findByBranch_Restaurant_RestIdInAndIsDeletedFalse(
                access.restaurantIds(), pageable);

    List<MenuResponseDTO> content = menuMapper.toSummaryDTOList(menuPage.getContent());

    return PageResponseDTO.<MenuResponseDTO>builder()
        .content(content)
        .pageNumber(menuPage.getNumber())
        .pageSize(menuPage.getSize())
        .totalElements(menuPage.getTotalElements())
        .totalPages(menuPage.getTotalPages())
        .first(menuPage.isFirst())
        .last(menuPage.isLast())
        .build();
  }

  // ========== GET BY BRANCH ==========
  @Override
  @Transactional(readOnly = true)
  public List<MenuResponseDTO> getMenusByBranchId(Long branchId) {
    log.debug("Fetching menus for branch ID: {}", branchId);

    if (!branchRepository.existsById(branchId)) {
      throw new ResourceNotFoundException("Branch not found with ID: " + branchId);
    }

    List<Menu> menus = menuRepository.findByBranch_BranchIdAndIsDeletedFalse(branchId);

    return menuMapper.toResponseDTOList(menus);
  }

  // ========== GET BY DATE & BRANCH ==========
  @Override
  @Transactional(readOnly = true)
  public List<MenuResponseDTO> getMenusByDate(java.time.LocalDate date, Long branchId) {
    log.debug("Fetching menus for date: {}, branch ID: {}", date, branchId);

    java.time.LocalDate queryDate = date != null ? date : java.time.LocalDate.now();
    List<Menu> candidateMenus = menuRepository.findActiveMenusByDateAndBranch(queryDate, branchId);

    // Filter by day of week if menu specifies recurring day(s)
    String dayOfWeekName = queryDate.getDayOfWeek().name(); // e.g. MONDAY
    List<Menu> filteredMenus =
        candidateMenus.stream()
            .filter(
                menu -> {
                  if (menu.getDayOfWeek() == null || menu.getDayOfWeek().trim().isEmpty()) {
                    return true;
                  }
                  String[] days = menu.getDayOfWeek().toUpperCase().split(",");
                  for (String d : days) {
                    if (d.trim().equals(dayOfWeekName)) {
                      return true;
                    }
                  }
                  return false;
                })
            .toList();

    return menuMapper.toResponseDTOList(filteredMenus);
  }

  // ========== UPDATE ==========
  @Override
  public MenuResponseDTO updateMenu(Long menuId, MenuRequestDTO requestDTO) {
    log.info("Updating menu with ID: {}", menuId);

    // Find existing menu
    Menu existingMenu =
        menuRepository
            .findByMenuIdAndIsDeletedFalse(menuId)
            .orElseThrow(() -> new ResourceNotFoundException("Menu not found with ID: " + menuId));

    // Validate branch if provided
    Branch branch = null;
    if (requestDTO.getBranchId() != null) {
      branch =
          branchRepository
              .findById(requestDTO.getBranchId())
              .orElseThrow(
                  () ->
                      new ResourceNotFoundException(
                          "Branch not found with ID: " + requestDTO.getBranchId()));

      // Check duplicate name (excluding current menu)
      if (menuRepository.existsByMenuNameAndBranch_BranchIdAndMenuIdNotAndIsDeletedFalse(
          requestDTO.getMenuName(), requestDTO.getBranchId(), menuId)) {
        log.warn("Attempt to update menu to duplicate name: {}", requestDTO.getMenuName());
        throw new DuplicateResourceException(
            "Menu with name '" + requestDTO.getMenuName() + "' already exists for this branch");
      }
    }

    // Resolve categories
    List<Category> categories =
        resolveCategories(
            requestDTO.getCategoryIds(),
            branch != null ? branch : existingMenu.getBranch(),
            existingMenu);

    // Update entity
    menuMapper.updateEntityFromDTO(existingMenu, requestDTO, branch, categories);

    // Save
    Menu updatedMenu = menuRepository.save(existingMenu);
    log.info("Menu updated successfully with ID: {}", updatedMenu.getMenuId());

    return menuMapper.toResponseDTO(updatedMenu);
  }

  // ========== SOFT DELETE ==========
  @Override
  public void deleteMenu(Long menuId) {
    log.info("Soft deleting menu with ID: {}", menuId);

    Menu menu =
        menuRepository
            .findByMenuIdAndIsDeletedFalse(menuId)
            .orElseThrow(() -> new ResourceNotFoundException("Menu not found with ID: " + menuId));

    menu.setDeleted(true);
    menuRepository.save(menu);

    log.info("Menu soft deleted successfully with ID: {}", menuId);
  }

  // ========== HARD DELETE ==========
  @Override
  public void hardDeleteMenu(Long menuId) {
    log.info("Hard deleting menu with ID: {}", menuId);

    Menu menu =
        menuRepository
            .findById(menuId)
            .orElseThrow(() -> new ResourceNotFoundException("Menu not found with ID: " + menuId));

    menuRepository.delete(menu);

    log.info("Menu hard deleted successfully with ID: {}", menuId);
  }

  // ========== RESTORE ==========
  @Override
  public MenuResponseDTO restoreMenu(Long menuId) {
    log.info("Restoring menu with ID: {}", menuId);

    Menu menu =
        menuRepository
            .findById(menuId)
            .orElseThrow(() -> new ResourceNotFoundException("Menu not found with ID: " + menuId));

    if (!menu.isDeleted()) {
      log.warn("Menu with ID: {} is already active", menuId);
      return menuMapper.toResponseDTO(menu);
    }

    if (menu.getBranch() != null
        && menuRepository.existsByMenuNameAndBranch_BranchIdAndIsDeletedFalse(
            menu.getMenuName(), menu.getBranch().getBranchId())) {
      throw new DuplicateResourceException(
          "Menu with name '" + menu.getMenuName() + "' already exists for this branch");
    }

    menu.setDeleted(false);
    Menu restoredMenu = menuRepository.save(menu);

    log.info("Menu restored successfully with ID: {}", menuId);

    return menuMapper.toResponseDTO(restoredMenu);
  }

  // ========== SEARCH ==========
  @Override
  @Transactional(readOnly = true)
  public PageResponseDTO<MenuResponseDTO> searchMenus(
      String keyword, Long branchId, Pageable pageable) {
    log.debug("Searching menus - keyword: {}, branchId: {}", keyword, branchId);

    Page<Menu> menuPage;

    if (branchId != null) {
      menuPage = menuRepository.searchByKeywordAndBranch(keyword, branchId, pageable);
    } else {
      menuPage = menuRepository.searchByKeyword(keyword, pageable);
    }

    List<MenuResponseDTO> content = menuMapper.toSummaryDTOList(menuPage.getContent());

    return PageResponseDTO.<MenuResponseDTO>builder()
        .content(content)
        .pageNumber(menuPage.getNumber())
        .pageSize(menuPage.getSize())
        .totalElements(menuPage.getTotalElements())
        .totalPages(menuPage.getTotalPages())
        .first(menuPage.isFirst())
        .last(menuPage.isLast())
        .build();
  }

  // ========== COUNT ==========
  @Override
  @Transactional(readOnly = true)
  public long countMenus() {
    return menuRepository.countByIsDeletedFalse();
  }

  @Override
  @Transactional(readOnly = true)
  public long countMenusByBranch(Long branchId) {
    return menuRepository.countByBranch_BranchIdAndIsDeletedFalse(branchId);
  }

  // ========== EXISTS ==========
  @Override
  @Transactional(readOnly = true)
  public boolean existsByName(String menuName, Long branchId) {
    log.debug("Checking existence of menu - name: {}, branchId: {}", menuName, branchId);
    return menuRepository.existsByMenuNameAndBranch_BranchIdAndIsDeletedFalse(menuName, branchId);
  }

  // ========== PRIVATE HELPERS ==========

  /**
   * Loads the categories and checks they belong to the menu's restaurant (or, with no branch, to a
   * restaurant the caller can manage). Categories already on the menu stay allowed so legacy shared
   * links can still be saved.
   */
  private List<Category> resolveCategories(
      List<Long> categoryIds, Branch branch, Menu existingMenu) {
    log.debug("Resolving categories for IDs: {}", categoryIds);
    if (categoryIds == null || categoryIds.isEmpty()) {
      return new ArrayList<>();
    }

    List<Category> categories = categoryRepository.findAllById(categoryIds);

    // Validate all IDs were found
    if (categories.size() != categoryIds.size()) {
      List<Long> foundIds = categories.stream().map(Category::getCategoryId).toList();
      List<Long> missingIds = categoryIds.stream().filter(id -> !foundIds.contains(id)).toList();
      throw new ResourceNotFoundException("Categories not found with IDs: " + missingIds);
    }

    Long owner =
        branch != null && branch.getRestaurant() != null
            ? branch.getRestaurant().getRestId()
            : null;
    Set<Long> alreadyLinked =
        existingMenu == null || existingMenu.getCategories() == null
            ? Set.of()
            : existingMenu.getCategories().stream()
                .map(Category::getCategoryId)
                .collect(Collectors.toSet());
    for (Category c : categories) {
      boolean allowed =
          alreadyLinked.contains(c.getCategoryId())
              || (owner != null ? owner.equals(c.getRestId()) : access.category(c.getCategoryId()));
      if (!allowed) {
        throw new AccessDeniedException(
            "Category " + c.getCategoryId() + " belongs to another restaurant");
      }
    }

    return categories;
  }
}
