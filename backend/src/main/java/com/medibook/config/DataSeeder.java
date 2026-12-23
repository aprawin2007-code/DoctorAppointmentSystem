package com.medibook.config;

import com.medibook.service.SettingsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final SettingsService settingsService;

    @Override
    public void run(String... args) {
        settingsService.getOrCreateSettings();
        log.info("Application settings initialized (no demo accounts or demo data seeded).");
    }
}
