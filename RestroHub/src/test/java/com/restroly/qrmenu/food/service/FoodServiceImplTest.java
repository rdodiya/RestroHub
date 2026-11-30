package com.restroly.qrmenu.food.service;

import com.restroly.qrmenu.category.entity.Category;
import com.restroly.qrmenu.category.repository.CategoryRepository;
import com.restroly.qrmenu.config.CloudinaryService;
import com.restroly.qrmenu.exception.ResourceAlreadyExistsException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.food.dto.FoodMapper;
import com.restroly.qrmenu.food.dto.FoodRequestDTO;
import com.restroly.qrmenu.food.dto.FoodResponseDTO;
import com.restroly.qrmenu.food.dto.FoodUpdateDTO;
import com.restroly.qrmenu.food.entity.Food;
import com.restroly.qrmenu.food.repository.FoodRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FoodServiceImplTest {

    @Mock
    private FoodRepository foodRepository;

    @Mock
    private FoodMapper foodMapper;

    @Mock
    private CloudinaryService cloudinaryService;

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private FoodServiceImpl foodService;

    private Food food;
    private FoodResponseDTO foodResponseDTO;
    private Category category;

    @BeforeEach
    void setUp() {
        category = new Category();
        category.setCategoryId(5L);
        category.setName("Starters");

        food = new Food();
        food.setFoodId(100L);
        food.setName("Paneer Tikka");
        food.setPrice(new BigDecimal("240.00"));
        food.setIsAvailable(true);
        food.setIsVeg(true);
        food.setCategory(category);

        foodResponseDTO = new FoodResponseDTO();
        foodResponseDTO.setFoodId(100L);
        foodResponseDTO.setName("Paneer Tikka");
        foodResponseDTO.setPrice(new BigDecimal("240.00"));
        foodResponseDTO.setIsAvailable(true);
    }

    @Test
    @DisplayName("createFood successfully creates food with category")
    void createFood_Success() {
        FoodRequestDTO requestDTO = new FoodRequestDTO();
        requestDTO.setName("Paneer Tikka");
        requestDTO.setCategoryId(5L);
        requestDTO.setPrice(new BigDecimal("240.00"));

        when(foodRepository.existsByNameIgnoreCaseAndCategory_CategoryId("Paneer Tikka", 5L)).thenReturn(false);
        when(foodMapper.toEntity(requestDTO)).thenReturn(food);
        when(categoryRepository.findById(5L)).thenReturn(Optional.of(category));
        when(foodRepository.save(food)).thenReturn(food);
        when(foodMapper.toResponseDTO(food)).thenReturn(foodResponseDTO);

        FoodResponseDTO response = foodService.createFood(requestDTO, null);

        assertNotNull(response);
        assertEquals(100L, response.getFoodId());
        assertEquals("Paneer Tikka", response.getName());
    }

    @Test
    @DisplayName("createFood throws ResourceAlreadyExistsException for duplicate food in category")
    void createFood_DuplicateInCategory() {
        FoodRequestDTO requestDTO = new FoodRequestDTO();
        requestDTO.setName("Paneer Tikka");
        requestDTO.setCategoryId(5L);

        when(foodRepository.existsByNameIgnoreCaseAndCategory_CategoryId("Paneer Tikka", 5L)).thenReturn(true);

        assertThrows(ResourceAlreadyExistsException.class, () -> foodService.createFood(requestDTO, null));
        verify(foodRepository, never()).save(any());
    }

    @Test
    @DisplayName("getFoodById returns food when found")
    void getFoodById_Success() {
        when(foodRepository.findById(100L)).thenReturn(Optional.of(food));
        when(foodMapper.toResponseDTO(food)).thenReturn(foodResponseDTO);

        FoodResponseDTO response = foodService.getFoodById(100L);

        assertNotNull(response);
        assertEquals(100L, response.getFoodId());
    }

    @Test
    @DisplayName("getFoodById throws ResourceNotFoundException when food not found")
    void getFoodById_NotFound() {
        when(foodRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> foodService.getFoodById(999L));
    }

    @Test
    @DisplayName("updateAvailability updates availability state")
    void updateAvailability_Success() {
        when(foodRepository.findById(100L)).thenReturn(Optional.of(food));
        when(foodRepository.save(food)).thenReturn(food);
        when(foodMapper.toResponseDTO(food)).thenReturn(foodResponseDTO);

        FoodResponseDTO response = foodService.updateAvailability(100L, false);

        assertNotNull(response);
        verify(foodRepository).save(food);
    }

    @Test
    @DisplayName("deleteFood removes food when existing")
    void deleteFood_Success() {
        when(foodRepository.existsById(100L)).thenReturn(true);

        foodService.deleteFood(100L);

        verify(foodRepository).deleteById(100L);
    }
}
