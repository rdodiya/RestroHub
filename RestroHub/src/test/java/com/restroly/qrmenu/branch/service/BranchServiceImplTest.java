package com.restroly.qrmenu.branch.service;

import com.restroly.qrmenu.branch.dto.BranchRequestDTO;
import com.restroly.qrmenu.branch.dto.BranchResponseDTO;
import com.restroly.qrmenu.branch.entity.Branch;
import com.restroly.qrmenu.branch.mapper.BranchMapper;
import com.restroly.qrmenu.branch.repository.BranchRepository;
import com.restroly.qrmenu.exception.DuplicateResourceException;
import com.restroly.qrmenu.exception.ResourceNotFoundException;
import com.restroly.qrmenu.menu.repository.MenuRepository;
import com.restroly.qrmenu.restaurant.entity.Restaurant;
import com.restroly.qrmenu.restaurant.repository.RestaurantRepository;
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
class BranchServiceImplTest {

    @Mock
    private BranchRepository branchRepository;

    @Mock
    private RestaurantRepository restaurantRepository;

    @Mock
    private MenuRepository menuRepository;

    @Mock
    private BranchMapper branchMapper;

    @Mock
    private AccessGuard access;

    @InjectMocks
    private BranchServiceImpl branchService;

    private Restaurant restaurant;
    private Branch branch;
    private BranchResponseDTO branchResponseDTO;

    @BeforeEach
    void setUp() {
        restaurant = new Restaurant();
        restaurant.setRestId(1L);
        restaurant.setName("Spice Route");

        branch = new Branch();
        branch.setBranchId(10L);
        branch.setName("Andheri");
        branch.setRestaurant(restaurant);
        branch.setIsDelete(false);

        branchResponseDTO = new BranchResponseDTO();
        branchResponseDTO.setBranchId(10L);
        branchResponseDTO.setName("Andheri");
    }

    @Test
    @DisplayName("createBranch succeeds when restaurant exists and branch name is unique")
    void createBranch_Success() {
        BranchRequestDTO requestDTO = new BranchRequestDTO();
        requestDTO.setName("Andheri");
        requestDTO.setRestaurantId(1L);

        when(restaurantRepository.findById(1L)).thenReturn(Optional.of(restaurant));
        when(branchRepository.existsByNameAndRestaurant_RestId("Andheri", 1L)).thenReturn(false);
        when(branchMapper.toEntity(requestDTO, restaurant, null)).thenReturn(branch);
        when(branchRepository.save(branch)).thenReturn(branch);
        when(branchMapper.toResponseDTO(branch)).thenReturn(branchResponseDTO);

        BranchResponseDTO response = branchService.createBranch(requestDTO);

        assertNotNull(response);
        assertEquals(10L, response.getBranchId());
        assertEquals("Andheri", response.getName());
    }

    @Test
    @DisplayName("createBranch throws DuplicateResourceException for duplicate branch name in same restaurant")
    void createBranch_DuplicateName() {
        BranchRequestDTO requestDTO = new BranchRequestDTO();
        requestDTO.setName("Andheri");
        requestDTO.setRestaurantId(1L);

        when(restaurantRepository.findById(1L)).thenReturn(Optional.of(restaurant));
        when(branchRepository.existsByNameAndRestaurant_RestId("Andheri", 1L)).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> branchService.createBranch(requestDTO));
        verify(branchRepository, never()).save(any());
    }

    @Test
    @DisplayName("getBranchById returns branch response when found and active")
    void getBranchById_Success() {
        when(branchRepository.findByBranchIdAndIsDeleteFalse(10L)).thenReturn(Optional.of(branch));
        when(branchMapper.toResponseDTO(branch)).thenReturn(branchResponseDTO);

        BranchResponseDTO response = branchService.getBranchById(10L);

        assertNotNull(response);
        assertEquals(10L, response.getBranchId());
    }

    @Test
    @DisplayName("getBranchById throws ResourceNotFoundException when branch not found")
    void getBranchById_NotFound() {
        when(branchRepository.findByBranchIdAndIsDeleteFalse(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> branchService.getBranchById(999L));
    }
}
