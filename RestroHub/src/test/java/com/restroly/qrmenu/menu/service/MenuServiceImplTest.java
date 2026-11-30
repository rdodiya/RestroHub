package com.restroly.qrmenu.menu.service;

import com.restroly.qrmenu.branch.entity.Branch;
import com.restroly.qrmenu.branch.repository.BranchRepository;
import com.restroly.qrmenu.category.repository.CategoryRepository;
import com.restroly.qrmenu.exception.DuplicateResourceException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.menu.dto.MenuRequestDTO;
import com.restroly.qrmenu.menu.dto.MenuResponseDTO;
import com.restroly.qrmenu.menu.entity.Menu;
import com.restroly.qrmenu.menu.mapper.MenuMapper;
import com.restroly.qrmenu.menu.repository.MenuRepository;
import com.restroly.qrmenu.security.AccessGuard;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MenuServiceImplTest {

    @Mock
    private MenuRepository menuRepository;

    @Mock
    private BranchRepository branchRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private MenuMapper menuMapper;

    @Mock
    private AccessGuard access;

    @InjectMocks
    private MenuServiceImpl menuService;

    private Menu menu;
    private MenuResponseDTO menuResponseDTO;
    private Branch branch;

    @BeforeEach
    void setUp() {
        branch = new Branch();
        branch.setBranchId(1L);

        menu = new Menu();
        menu.setMenuId(10L);
        menu.setMenuName("Dinner Menu");
        menu.setBranch(branch);

        menuResponseDTO = new MenuResponseDTO();
        menuResponseDTO.setMenuId(10L);
        menuResponseDTO.setMenuName("Dinner Menu");
    }

    @Test
    @DisplayName("createMenu creates menu bound to branch successfully")
    void createMenu_Success() {
        MenuRequestDTO requestDTO = new MenuRequestDTO();
        requestDTO.setMenuName("Dinner Menu");
        requestDTO.setBranchId(1L);

        when(branchRepository.findById(1L)).thenReturn(Optional.of(branch));
        when(menuRepository.existsByMenuNameAndBranch_BranchId("Dinner Menu", 1L)).thenReturn(false);
        when(menuMapper.toEntity(eq(requestDTO), eq(branch), any())).thenReturn(menu);
        when(menuRepository.save(menu)).thenReturn(menu);
        when(menuMapper.toResponseDTO(menu)).thenReturn(menuResponseDTO);

        MenuResponseDTO response = menuService.createMenu(requestDTO);

        assertNotNull(response);
        assertEquals(10L, response.getMenuId());
        assertEquals("Dinner Menu", response.getMenuName());
    }

    @Test
    @DisplayName("createMenu throws DuplicateResourceException for duplicate menu in branch")
    void createMenu_DuplicateInBranch() {
        MenuRequestDTO requestDTO = new MenuRequestDTO();
        requestDTO.setMenuName("Dinner Menu");
        requestDTO.setBranchId(1L);

        when(branchRepository.findById(1L)).thenReturn(Optional.of(branch));
        when(menuRepository.existsByMenuNameAndBranch_BranchId("Dinner Menu", 1L)).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> menuService.createMenu(requestDTO));
        verify(menuRepository, never()).save(any());
    }

    @Test
    @DisplayName("getMenuById returns menu when found")
    void getMenuById_Success() {
        when(menuRepository.findByMenuIdAndIsDeletedFalse(10L)).thenReturn(Optional.of(menu));
        when(menuMapper.toResponseDTO(menu)).thenReturn(menuResponseDTO);

        MenuResponseDTO response = menuService.getMenuById(10L);

        assertNotNull(response);
        assertEquals(10L, response.getMenuId());
    }

    @Test
    @DisplayName("getMenuById throws ResourceNotFoundException when not found")
    void getMenuById_NotFound() {
        when(menuRepository.findByMenuIdAndIsDeletedFalse(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> menuService.getMenuById(999L));
    }
}
