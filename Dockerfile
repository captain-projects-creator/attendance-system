FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY target/*.jar /app/app.jar
ENV SERVER_PORT=${APP_PORT:-8087}
EXPOSE 8087
ENTRYPOINT ["sh","-c","java -Dserver.port=${SERVER_PORT} -jar /app/app.jar"]
