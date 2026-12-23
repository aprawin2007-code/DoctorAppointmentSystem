package com.medibook.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SettingsUpdateRequest {

    @NotBlank(message = "Currency code is required")
    @Size(min = 1, max = 10, message = "Currency code must be between 1 and 10 characters")
    private String currencyCode;

    @NotBlank(message = "Currency name is required")
    @Size(min = 1, max = 60, message = "Currency name must be between 1 and 60 characters")
    private String currencyName;

    @NotBlank(message = "Currency symbol is required")
    @Size(min = 1, max = 10, message = "Currency symbol must be between 1 and 10 characters")
    private String currencySymbol;

    @NotNull(message = "Exchange rate is required")
    @DecimalMin(value = "0.0001", inclusive = true, message = "Exchange rate must be greater than 0")
    private BigDecimal exchangeRate;
}
