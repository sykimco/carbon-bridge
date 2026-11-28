// user/repository/UserRepository.java
package com.carbonbridge.user.repository;

import com.carbonbridge.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByLoginId(String loginId);

    //계정 조회
    Optional<User> findByLoginId(String loginId);
}