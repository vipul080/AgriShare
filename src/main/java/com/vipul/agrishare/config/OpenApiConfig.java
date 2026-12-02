package com.vipul.agrishare.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Title, description and the JWT "Authorize" button for the Swagger UI at /swagger-ui.html. */
@Configuration
public class OpenApiConfig {

    private static final String BEARER = "bearer-jwt";

    @Bean
    OpenAPI kisanShareOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("KisanShare API")
                        .version("1.0")
                        .description("""
                                Farmer-to-farmer farm machine rental: search nearby machines, book by the day,
                                pay cash or online, notifications and two-way reviews.

                                To call protected endpoints: POST /api/auth/login (demo accounts use phone
                                numbers 5000000001 to 5000000006 with password demo1234), copy the token
                                from the response, press Authorize and paste it.""")
                        .license(new License().name("Source on GitHub").url("https://github.com/vipul080/AgriShare")))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
