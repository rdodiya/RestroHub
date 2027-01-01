package com.restroly.qrmenu.food.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.restroly.qrmenu.branch.repository.BranchRepository;
import com.restroly.qrmenu.category.controller.CategoryController;
import com.restroly.qrmenu.category.service.CategoryService;
import com.restroly.qrmenu.config.SecurityConfig;
import com.restroly.qrmenu.food.dto.FoodResponseDTO;
import com.restroly.qrmenu.food.service.FoodService;
import com.restroly.qrmenu.restaurant.entity.Restaurant;
import com.restroly.qrmenu.security.AccessGuard;
import com.restroly.qrmenu.security.JwtTokenProvider;
import com.restroly.qrmenu.security.spam.TurnstileVerifier;
import com.restroly.qrmenu.user.entity.Role;
import com.restroly.qrmenu.user.entity.User;
import com.restroly.qrmenu.user.entity.UserRoleRestaurant;
import com.restroly.qrmenu.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Category and food routes are tenant-scoped: an admin of restaurant 1 can manage category 50 and
 * food 5 (restaurant 1) but not category 60 or food 6 (restaurant 2).
 */
@WebMvcTest(controllers = {FoodController.class, CategoryController.class})
@Import({SecurityConfig.class, AccessGuard.class})
class MenuItemTenantIsolationTest {

  @Autowired private MockMvc mvc;

  @MockBean private FoodService foodService;
  @MockBean private CategoryService categoryService;
  @MockBean private JwtTokenProvider jwtTokenProvider;
  @MockBean private UserDetailsService userDetailsService;
  @MockBean private UserRepository userRepository;
  @MockBean private BranchRepository branchRepository;
  @MockBean private EntityManager entityManager;
  @MockBean private TurnstileVerifier turnstileVerifier;

  @BeforeEach
  void tenants() {
    // food -> category, category -> restaurant
    stubLookup("from Food", Map.of(5L, 50L, 6L, 60L));
    stubLookup("from Category", Map.of(50L, 1L, 60L, 2L));

    User user =
        User.builder().email("admin@rest-a.com").userRoleRestaurants(new HashSet<>()).build();
    user.getUserRoleRestaurants()
        .add(
            UserRoleRestaurant.builder()
                .user(user)
                .role(Role.builder().name("ROLE_ADMIN").build())
                .restaurant(Restaurant.builder().restId(1L).build())
                .build());
    when(userRepository.findByEmailWithUserRoleRestaurants("admin@rest-a.com"))
        .thenReturn(Optional.of(user));
    when(foodService.updateAvailability(anyLong(), any())).thenReturn(new FoodResponseDTO());
  }

  @Test
  @WithMockUser(username = "admin@rest-a.com", roles = "ADMIN")
  void adminTogglesOwnFood() throws Exception {
    mvc.perform(patch("/secure/api/v1/foods/5/false")).andExpect(status().isOk());
  }

  @Test
  @WithMockUser(username = "admin@rest-a.com", roles = "ADMIN")
  void adminCannotTouchAnotherRestaurantsFood() throws Exception {
    mvc.perform(patch("/secure/api/v1/foods/6/false")).andExpect(status().isForbidden());
    mvc.perform(delete("/secure/api/v1/foods/6")).andExpect(status().isForbidden());
    mvc.perform(get("/secure/api/v1/foods/6")).andExpect(status().isForbidden());
    verify(foodService, never()).updateAvailability(anyLong(), any());
    verify(foodService, never()).deleteFood(anyLong());
  }

  @Test
  @WithMockUser(username = "admin@rest-a.com", roles = "ADMIN")
  void adminCannotMoveOwnFoodIntoAnotherRestaurantsCategory() throws Exception {
    mvc.perform(
            multipart(HttpMethod.PUT, "/secure/api/v1/foods/5")
                .param("name", "Paneer Tikka")
                .param("price", "250.00")
                .param("categoryId", "60"))
        .andExpect(status().isForbidden());
    verify(foodService, never()).updateFood(anyLong(), any(), any());
  }

  @Test
  @WithMockUser(username = "admin@rest-a.com", roles = "ADMIN")
  void categoryRoutesFollowTheOwner() throws Exception {
    mvc.perform(delete("/secure/api/v1/categories/delete/50")).andExpect(status().isOk());
    mvc.perform(delete("/secure/api/v1/categories/delete/60")).andExpect(status().isForbidden());
    mvc.perform(get("/secure/api/v1/categories/60")).andExpect(status().isForbidden());
    verify(categoryService, never()).deleteCategory(60L);
  }

  /** Answers "select ... from <entity> ... where ... = :id" with the mapped owner id. */
  @SuppressWarnings("unchecked")
  private void stubLookup(String fromClause, Map<Long, Long> owners) {
    TypedQuery<Long> query = mock(TypedQuery.class);
    AtomicReference<Long> id = new AtomicReference<>();
    when(entityManager.createQuery(contains(fromClause), eq(Long.class))).thenReturn(query);
    when(query.setParameter(eq("id"), any()))
        .thenAnswer(
            inv -> {
              id.set(inv.getArgument(1));
              return query;
            });
    when(query.getResultList())
        .thenAnswer(
            inv -> owners.containsKey(id.get()) ? List.of(owners.get(id.get())) : List.of());
    when(query.getResultStream())
        .thenAnswer(
            inv -> owners.containsKey(id.get()) ? Stream.of(owners.get(id.get())) : Stream.empty());
  }
}
