package com.carbonbridge.support.repository;

import com.carbonbridge.support.entity.InquiryReply;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InquiryReplyRepository extends JpaRepository<InquiryReply, Long> {
    List<InquiryReply> findByInquiry_IdOrderByCreatedAtAscIdAsc(Long inquiryId);
}