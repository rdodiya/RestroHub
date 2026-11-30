package com.restroly.qrmenu.category.service;

import com.restroly.qrmenu.category.dto.CategoryRequestDTO;
import com.restroly.qrmenu.category.dto.CategoryResponseDTO;
import com.restroly.qrmenu.category.entity.Category;
import com.restroly.qrmenu.category.repository.CategoryRepository;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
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
class CategoryServiceImplTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryServiceImpl categoryService;

    private Category category;

    @BeforeEach
    void setUp() {
        category = new Category();
        category.setCategoryId(1L);
        category.setName("Beverages");
        category.setDescription("Cold and Hot Drinks");
        category.setIsDelete(false);
    }

    @Test
    @DisplayName("createCategory successfully persists new category")
    void createCategory_Success() {
        CategoryRequestDTO requestDTO = new CategoryRequestDTO();
        requestDTO.setName("Beverages");
        requestDTO.setDescription("Cold and Hot Drinks");

        when(categoryRepository.save(any(Category.class))).thenReturn(category);

        CategoryResponseDTO response = categoryService.createCategory(requestDTO);

        assertNotNull(response);
        assertEquals(1L, response.getCategoryId());
        assertEquals("Beverages", response.getName());
    }

    @Test
    @DisplayName("getCategoryById returns category response when found")
    void getCategoryById_Success() {
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));

        CategoryResponseDTO response = categoryService.getCategoryById(1L);

        assertNotNull(response);
        assertEquals(1L, response.getCategoryId());
    }

    @Test
    @DisplayName("getCategoryById throws ResourceNotFoundException when not found")
    void getCategoryById_NotFound() {
        when(categoryRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> categoryService.getCategoryById(999L));
    }

    @Test
    @DisplayName("deleteCategory soft deletes category")
    void deleteCategory_Success() {
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));

        categoryService.deleteCategory(1L);

        assertTrue(category.getIsDelete());
        verify(categoryRepository).save(category);
    }
}
