package com.carbonbridge.chat.dto;

import java.math.BigDecimal;

public record ChatRoomResponse(
                Long id,
                Long listingId,
                String listingTitle,
                String counterpartyCompanyName,
                boolean counterpartyVerified,
                Long myCompanyId,
                String myCompanyName,
                String sellerCompanyName,
                String buyerCompanyName,
                boolean sellerIsMe,
                Short vintageYear,
                Long listingQuantity,
                BigDecimal listingUnitPrice,
                String status) {
}
