package com.restroly.qrmenu.restaurant.service;

import com.restroly.qrmenu.exception.ResourceAlreadyExistsException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.restaurant.dto.RestaurantRequestDTO;
import com.restroly.qrmenu.restaurant.dto.RestaurantResponseDTO;
import com.restroly.qrmenu.restaurant.dto.RestaurantUpdateDTO;
import com.restroly.qrmenu.restaurant.entity.Restaurant;
import com.restroly.qrmenu.restaurant.mapper.RestaurantMapper;
import com.restroly.qrmenu.restaurant.repository.RestaurantRepository;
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
class RestaurantServiceImplTest {

    @Mock
    private RestaurantRepository restaurantRepository;

    @Mock
    private RestaurantMapper restaurantMapper;

    @InjectMocks
    private RestaurantServiceImpl restaurantService;

    private Restaurant testRestaurant;
    private RestaurantResponseDTO responseDTO;

    @BeforeEach
    void setUp() {
        testRestaurant = new Restaurant();
        testRestaurant.setRestId(1L);
        testRestaurant.setName("Spice Route");
        testRestaurant.setDescription("Authentic Indian Cuisine");

        responseDTO = new RestaurantResponseDTO();
        responseDTO.setRestId(1L);
        responseDTO.setName("Spice Route");
    }

    @Test
    @DisplayName("createRestaurant creates restaurant successfully when name is unique")
    void createRestaurant_Success() {
        RestaurantRequestDTO requestDTO = new RestaurantRequestDTO();
        requestDTO.setName("Spice Route");

        when(restaurantRepository.existsByNameIgnoreCase("Spice Route")).thenReturn(false);
        when(restaurantMapper.toEntity(requestDTO)).thenReturn(testRestaurant);
        when(restaurantRepository.save(testRestaurant)).thenReturn(testRestaurant);
        when(restaurantMapper.toResponseDTO(testRestaurant)).thenReturn(responseDTO);

        RestaurantResponseDTO result = restaurantService.createRestaurant(requestDTO);

        assertNotNull(result);
        assertEquals(1L, result.getRestId());
        assertEquals("Spice Route", result.getName());
    }

    @Test
    @DisplayName("createRestaurant throws ResourceAlreadyExistsException when name exists")
    void createRestaurant_DuplicateName() {
        RestaurantRequestDTO requestDTO = new RestaurantRequestDTO();
        requestDTO.setName("Spice Route");

        when(restaurantRepository.existsByNameIgnoreCase("Spice Route")).thenReturn(true);

        assertThrows(ResourceAlreadyExistsException.class, () -> restaurantService.createRestaurant(requestDTO));
        verify(restaurantRepository, never()).save(any());
    }

    @Test
    @DisplayName("getRestaurantById returns restaurant when found")
    void getRestaurantById_Success() {
        when(restaurantRepository.findById(1L)).thenReturn(Optional.of(testRestaurant));
        when(restaurantMapper.toResponseDTO(testRestaurant)).thenReturn(responseDTO);

        RestaurantResponseDTO result = restaurantService.getRestaurantById(1L);

        assertNotNull(result);
        assertEquals(1L, result.getRestId());
    }

    @Test
    @DisplayName("getRestaurantById throws ResourceNotFoundException when id is invalid")
    void getRestaurantById_NotFound() {
        when(restaurantRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> restaurantService.getRestaurantById(999L));
    }

    @Test
    @DisplayName("updateRestaurant updates restaurant fields")
    void updateRestaurant_Success() {
        RestaurantUpdateDTO updateDTO = new RestaurantUpdateDTO();
        updateDTO.setName("Spice Route Express");

        when(restaurantRepository.findById(1L)).thenReturn(Optional.of(testRestaurant));
        when(restaurantRepository.existsByNameIgnoreCase("Spice Route Express")).thenReturn(false);
        when(restaurantRepository.save(testRestaurant)).thenReturn(testRestaurant);
        when(restaurantMapper.toResponseDTO(testRestaurant)).thenReturn(responseDTO);

        RestaurantResponseDTO result = restaurantService.updateRestaurant(1L, updateDTO);

        assertNotNull(result);
        verify(restaurantMapper).updateEntityFromDTO(updateDTO, testRestaurant);
        verify(restaurantRepository).save(testRestaurant);
    }

    @Test
    @DisplayName("deleteRestaurant removes restaurant when exists")
    void deleteRestaurant_Success() {
        when(restaurantRepository.existsById(1L)).thenReturn(true);

        restaurantService.deleteRestaurant(1L);

        verify(restaurantRepository).deleteById(1L);
    }
}
