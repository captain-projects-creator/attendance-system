# app/Dockerfile - builds a tiny image that runs your Spring Boot jar
FROM eclipse-temurin:17-jdk-jammy as build
WORKDIR /workspace

# If you want Docker to build the maven project, copy sources and run mvn package
# Uncomment the following lines if building inside Docker (requires Maven present)
# COPY pom.xml mvnw ./
# COPY .mvn .mvn
# RUN ./mvnw -q -DskipTests dependency:go-offline
# COPY src src
# RUN ./mvnw -q -DskipTests package

# If you already have the built JAR locally, use a small runtime image and copy jar
# Copy the built jar from outside (build pipeline should place it at app/build/app.jar)
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# copy jar - ensure you have built it and placed at app/app.jar
COPY target/app.jar /app/app.jar

ENV SERVER_PORT=${APP_PORT:-8087}
EXPOSE ${SERVER_PORT}

ENTRYPOINT ["sh","-c","java -Xmx256m -jar /app/app.jar --server.port=${SERVER_PORT}"]
