package com.restroly.qrmenu.category.repository;

import com.restroly.qrmenu.category.entity.Category;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

  List<Category> findByMenu_MenuId(long menuId);

  Page<Category> findByIsDeleteFalse(Pageable pageable);

  Page<Category> findByRestIdIn(Collection<Long> restIds, Pageable pageable);

  Page<Category> findByRestIdInAndIsDeleteFalse(Collection<Long> restIds, Pageable pageable);

  List<Category> findByRestIdAndNameInAndIsDeleteFalse(Long restId, Set<String> names);
}
