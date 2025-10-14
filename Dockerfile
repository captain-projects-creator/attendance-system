# Build stage
FROM maven:3.9.4-eclipse-temurin-17 AS build
WORKDIR /build

# copy maven files, download deps & build
COPY pom.xml .
COPY src ./src
RUN mvn -B clean package -DskipTests

# Runtime stage
FROM eclipse-temurin:17-jre
ARG JAR_FILE=/*.jar

WORKDIR /app

# copy jar produced in build stage
COPY --from=build /build/target/*.jar app.jar

# create a non-root system user (Debian/Ubuntu style)
RUN groupadd -r appgroup \
 && useradd -r -g appgroup -s /usr/sbin/nologin -M appuser \
 && chown -R appuser:appgroup /app

USER appuser

# allow port override at runtime; defaults to 8086
ENV SERVER_PORT=8084
EXPOSE 8084

# JVM options can be overridden by passing JAVA_OPTS env var
ENV JAVA_OPTS="-Xms128m -Xmx256m"

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:${SERVER_PORT}/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dserver.port=${SERVER_PORT} -jar /app/app.jar"]
