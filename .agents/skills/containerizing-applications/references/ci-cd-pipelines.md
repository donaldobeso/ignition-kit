# CI/CD Container Pipelines & Security Scanning Reference

Production guidelines and GitHub Actions workflows for multi-architecture builds, immutable action pinning, vulnerability scanning, and supply-chain provenance.

---

## 1. Supply Chain Security Principles

Automated container build pipelines must enforce defense-in-depth against software supply chain poisoning:

1. **Commit SHA Action Pinning:**
   - NEVER reference mutable tags (e.g., `uses: actions/checkout@v7`). Tag references can be redirected if a maintainer account or token is compromised.
   - ALWAYS pin GitHub Actions to full 40-character commit SHAs with a human-readable comment:
     `uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`.
2. **Least-Privilege `GITHUB_TOKEN` Permissions:**
   - Declare explicit top-level `permissions:` blocks in workflow YAMLs. Revoke default write access to code, pull requests, and repository settings.
3. **Automated Vulnerability Gates:**
   - Scan container images before pushing to production registries. Fail the build if unresolved `CRITICAL` or `HIGH` vulnerabilities exist.
4. **Reproducible Layer Caching:**
   - Use GitHub Actions cache (`type=gha`) to avoid redundant layer downloads without risking stale dependencies.

---

## 2. Hardened GitHub Actions Production Workflow

Save as `.github/workflows/container-build.yml`:

```yaml
name: Build, Scan & Publish Hardened Container

on:
  push:
    branches: [main]
    tags: ['v*.*.*']
  pull_request:
    branches: [main]

# Explicit least-privilege permissions
permissions:
  contents: read               # Read repository contents
  packages: write              # Publish to GitHub Container Registry (ghcr.io)
  security-events: write       # Upload SARIF scan results to GitHub Security tab
  id-token: write              # Request short-lived OIDC token for keyless Cosign signing

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build-and-scan:
    name: Build & Security Audit
    runs-on: ubuntu-latest

    steps:
      # 1. Checkout repository with commit SHA pinning
      - name: Checkout Code
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 1

      # 2. Setup QEMU for multi-architecture support
      - name: Set up QEMU
        uses: docker/setup-qemu-action@99012661954931238ded8c8b007157a8430204e1 # v4.4.0

      # 3. Setup Docker Buildx
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069 # v4.4.1

      # 4. Lint Dockerfile using Hadolint
      - name: Lint Dockerfile
        uses: hadolint/hadolint-action@06be81baf89a55ffd0e24b8f04a4185738dd3387 # v3.5.0
        with:
          dockerfile: Dockerfile
          failure-threshold: error

      # 5. Build local image for vulnerability scanning
      - name: Build Local Image
        uses: docker/build-push-action@c3c9e263c25d99ce0380d002d59b67737d91b0dc # v7.4.0
        with:
          context: .
          load: true
          tags: local-image:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      # 6. Run Trivy vulnerability scanner on local image
      - name: Run Trivy Vulnerability Scan
        uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0
        with:
          image-ref: local-image:${{ github.sha }}
          format: 'sarif'
          output: 'trivy-results.sarif'
          severity: 'CRITICAL,HIGH'
          exit-code: '1' # Fails the pipeline if CRITICAL/HIGH CVEs exist
          ignore-unfixed: true

      # 7. Upload scan results to GitHub Code Scanning
      - name: Upload Scan Results to Security Tab
        uses: github/codeql-action/upload-sarif@6f2ac81f5cd81fe351a197ba0b00d91d03cd2aee # v4.39.0
        if: always()
        with:
          sarif_file: 'trivy-results.sarif'

      # 8. Log in to Registry (only on push to main or release tag)
      - name: Log in to GHCR
        if: github.event_name != 'pull_request'
        uses: docker/login-action@dbcb813823bdd20940b903addbd779551569679f # v4.6.0
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      # 9. Build and push multi-arch image; buildx attaches SLSA provenance and SBOM attestations
      #    (explicit mode=max: Docker's default for private repositories is mode=min)
      - name: Build and Push Multi-Arch Image
        id: build-push
        if: github.event_name != 'pull_request'
        uses: docker/build-push-action@c3c9e263c25d99ce0380d002d59b67737d91b0dc # v7.4.0
        with:
          context: .
          platforms: linux/amd64,linux/arm64
          push: true
          tags: ghcr.io/${{ github.repository }}:${{ github.ref_name }}
          provenance: mode=max
          sbom: true
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

---

## 3. Cryptographic Image Signing (Cosign)

Cosign signs the pushed image digest with a short-lived keyless identity (requires `id-token: write`), so admission controllers can verify the image came from this workflow. The SLSA provenance and SBOM attestations are attached to the image by buildx in Step 9; this step does not sign them (use `cosign attest` if signed attestations are required):

```yaml
      # 10. Keyless OIDC Cosign signature of the pushed image digest
      - name: Install Cosign
        if: github.event_name != 'pull_request'
        uses: sigstore/cosign-installer@6f9f17788090df1f26f669e9d70d6ae9567deba6 # v4.1.2

      - name: Sign Container Image
        if: github.event_name != 'pull_request'
        run: |
          cosign sign --yes ghcr.io/${{ github.repository }}@${{ steps.build-push.outputs.digest }}
```

### Verification in Kubernetes / Admission Controller
Admission controllers (e.g., Kyverno, Sigstore Policy Controller) can enforce signature verification at cluster ingress:
```yaml
apiVersion: policy.sigstore.dev/v1beta1
kind: ClusterImagePolicy
metadata:
  name: verify-production-images
spec:
  authorities:
    - keyless:
        url: https://fulcio.sigstore.dev
        identities:
          - issuer: https://token.actions.githubusercontent.com
            subject: https://github.com/my-org/my-repo/.github/workflows/container-build.yml@refs/heads/main
```
