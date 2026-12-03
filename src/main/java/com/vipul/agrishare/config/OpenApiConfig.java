package com.vipul.agrishare.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import jakarta.servlet.http.HttpServletRequest;
import org.springdoc.core.properties.SwaggerUiConfigParameters;
import org.springdoc.core.properties.SwaggerUiConfigProperties;
import org.springdoc.core.properties.SwaggerUiOAuthProperties;
import org.springdoc.core.providers.ObjectMapperProvider;
import org.springdoc.webmvc.ui.SwaggerIndexPageTransformer;
import org.springdoc.webmvc.ui.SwaggerIndexTransformer;
import org.springdoc.webmvc.ui.SwaggerWelcomeCommon;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.resource.ResourceTransformerChain;
import org.springframework.web.servlet.resource.TransformedResource;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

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

    /** Light/dark theme for the Swagger UI page, same choice and colours as the web app. */
    private static final String THEME_HEAD = """
            <title>KisanShare API</title>
            <link rel="icon" href="/favicon.svg" type="image/svg+xml">
            <script src="/theme.js"></script>
            <link rel="stylesheet" type="text/css" href="/css/swagger-theme.css">
            </head>""";

    private static final String THEME_BUTTON = """
            <button type="button" class="ks-theme-btn" aria-label="Switch light or dark mode" title="Switch light or dark mode"></button>
            <script>
            (function () {
                var root = document.documentElement, btn = document.querySelector('.ks-theme-btn');
                var moon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
                var sun = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
                function paint() { btn.innerHTML = root.getAttribute('data-theme') === 'dark' ? sun : moon; }
                btn.addEventListener('click', function () {
                    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                    root.setAttribute('data-theme', next);
                    try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
                    paint();
                });
                paint();
            })();
            </script>
            </body>""";

    @Bean
    SwaggerIndexTransformer themedSwaggerIndex(SwaggerUiConfigProperties config, SwaggerUiOAuthProperties oauth,
                                               SwaggerUiConfigParameters parameters, SwaggerWelcomeCommon welcome,
                                               ObjectMapperProvider mapper) {
        return new SwaggerIndexPageTransformer(config, oauth, parameters, welcome, mapper) {
            @Override
            public Resource transform(HttpServletRequest request, Resource resource, ResourceTransformerChain chain)
                    throws IOException {
                Resource result = super.transform(request, resource, chain);
                if (!resource.getURL().toString().endsWith("/index.html")) {
                    return result;
                }
                String html = new String(result.getInputStream().readAllBytes(), StandardCharsets.UTF_8)
                        .replace("<title>Swagger UI</title>", "")
                        .replaceAll("<link rel=\"icon\"[^>]*>", "")
                        .replace("</head>", THEME_HEAD)
                        .replace("</body>", THEME_BUTTON);
                return new TransformedResource(resource, html.getBytes(StandardCharsets.UTF_8));
            }
        };
    }
}
