FROM mcr.microsoft.com/devcontainers/java:1-17-bookworm
USER root
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv python3-pip zip unzip curl ca-certificates git && rm -rf /var/lib/apt/lists/*
ENV ANDROID_HOME=/opt/android-sdk
ENV PATH="/opt/android-sdk/cmdline-tools/latest/bin:/opt/android-sdk/platform-tools:/opt/android-sdk/build-tools/36.0.0:/opt/gradle/gradle-8.13/bin:${PATH}"
COPY scripts/sdk.sh /tmp/setup-guida-sdk
RUN bash /tmp/setup-guida-sdk && chown -R vscode:vscode /opt/android-sdk
USER vscode
