{
  description = "jodi";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    utils.url = "github:numtide/flake-utils";
  };

  outputs =
    {
      nixpkgs,
      utils,
      ...
    }:
    utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs {
          inherit system;
          config = {
            allowUnfree = true;
            android_sdk.accept_license = true;
          };
        };

        androidBuildToolsVersion = "35.0.0";

        androidSdk =
          (pkgs.androidenv.composeAndroidPackages {
            toolsVersion = null;
            platformVersions = [ "36" ];
            buildToolsVersions = [ androidBuildToolsVersion ];
            includeSources = true;
            includeEmulator = true;
            includeSystemImages = true;
            systemImageTypes = [ "google_apis" ];
            abiVersions = [
              (if pkgs.stdenv.hostPlatform.isAarch64 then "arm64-v8a" else "x86_64")
            ];
            includeCmake = false;
          }).androidsdk;
      in
      {
        devShells.default = pkgs.mkShell {
          buildInputs = with pkgs; [
            nodejs_26
            php84
            php84Packages.composer
            just
            frankenphp
            commitizen
            jdk21
            androidSdk
          ];

          shellHook = ''
            export COREPACK_SHIMS="$PWD/.corepack/bin"
            export ANDROID_BUILD_TOOLS="$ANDROID_HOME/build-tools/${androidBuildToolsVersion}"

            mkdir -p "$COREPACK_SHIMS"
            corepack enable npm --install-directory "$COREPACK_SHIMS"

            export PATH="$COREPACK_SHIMS:$ANDROID_BUILD_TOOLS:$PATH"
          '';

          JAVA_HOME = pkgs.jdk21.home;
          ANDROID_HOME = "${androidSdk}/libexec/android-sdk";
          ANDROID_SDK_ROOT = "${androidSdk}/libexec/android-sdk";
        };
      }
    );
}
