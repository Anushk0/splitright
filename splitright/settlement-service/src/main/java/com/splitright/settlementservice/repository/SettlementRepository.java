package com.splitright.settlementservice.repository;

import com.splitright.settlementservice.model.Settlement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface SettlementRepository extends JpaRepository<Settlement, Long> {

    List<Settlement> findByGroupId(Long groupId);

    List<Settlement> findByGroupIdAndStatus(Long groupId, String status);

    List<Settlement> findByGroupIdOrderByIdAsc(Long groupId);

    List<Settlement> findByGroupIdAndStatusOrderByIdAsc(Long groupId, String status);

    @Query("SELECT s FROM Settlement s WHERE s.fromUser = :userId OR s.toUser = :userId")
    List<Settlement> findByUserInvolved(@Param("userId") Long userId);

    @Modifying(clearAutomatically = true)
    @Transactional
    @Query("DELETE FROM Settlement s WHERE s.groupId = :groupId AND s.status = :status")
    void deleteByGroupIdAndStatus(@Param("groupId") Long groupId, @Param("status") String status);
}
