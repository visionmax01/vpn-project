# VPN stack (Expo + Node.js + MongoDB + WireGuard on AWS)

Production-oriented monorepo: **mobile app** (Expo), **API** (Node.js / Express), **infrastructure** (Terraform + cloud-init) for an **EC2 WireGuard** endpoint (default region **ap-south-1** Mumbai), with **MongoDB Atlas** and deploy targets such as **Railway**.

## Architecture

```mermaid
flowchart LR
  App[Expo_App] --> API[Node_API]
  API --> Atlas[(MongoDB_Atlas)]
  API --> EC2[EC2_WireGuard]
  EC2 --> WG[WireGuard_wg0]
```

- WireGuard CLI (`wg set`, `wg show wg0 transfer`) runs **on EC2**.
- The API controls peers **over SSH** to the EC2 instance (`ubuntu` + sudo wrapper scripts installed by cloud-init).
- Usage is synced about **every minute** from `wg show wg0 transfer` (in-process cron; optional `POST /internal/usage-sync` with `CRON_SECRET`).

## Repository layout

| Path | Purpose |
|------|---------|
| [`infra/`](infra/) | Terraform: EC2, EIP, security group, IAM (SSM), WireGuard bootstrap (`templates/cloud-init.sh`) |
| [`server/`](server/) | Node API (Clean Architecture), Dockerfile, Railway config |
| [`app/`](app/) | Expo client (Google sign-in → JWT, servers, connect MVP via **QR / share config**) |
| [`.github/workflows/`](.github/workflows/) | CI: API verify/deploy, optional Terraform plan, optional EAS build |

## API (summary)

| Method | Path | Auth |
|--------|------|------|
| `POST` | `/api/auth/google` | Body: `{ idToken }` (Firebase) |
| `GET` | `/api/auth/me` | Bearer JWT |
| `GET` | `/api/servers` | Bearer JWT |
| `POST` | `/api/vpn/connect` | Bearer JWT → `{ config, sessionId }` |
| `POST` | `/api/vpn/disconnect` | Bearer JWT |
| `GET` | `/api/vpn/usage` | Bearer JWT |
| `GET` | `/health` | None |
| `POST` | `/internal/usage-sync` | Header `x-cron-secret` if `CRON_SECRET` is set |

Core logic: [`server/src/services/vpnService.js`](server/src/services/vpnService.js), remote exec: [`server/src/services/wireguardSsh.js`](server/src/services/wireguardSsh.js).

## Prerequisites (one-time)

- **AWS** account and credentials for Terraform
- **MongoDB Atlas** cluster + connection string
- **Firebase** project: Google sign-in enabled, **Web client ID** for the app, **service account JSON** for the API
- **SSH key pair** for EC2: public key → Terraform variable; private key → API env (`WG_EC2_PRIVATE_KEY`)
- Optional: **Railway** (or any host that can run the Docker image and reach EC2 on **TCP 22** if you open SSH to the world or your PaaS egress)

## 1) Deploy WireGuard on EC2 (Terraform)

From [`infra/`](infra/):

```bash
cd infra
terraform init
terraform plan
terraform apply
```

**Important variables** (see [`infra/variables.tf`](infra/variables.tf)):

- `aws_region` — use `ap-south-1` for Mumbai (default).
- `ssh_public_key` — **required** for the API to manage peers (API uses SSH). Without it, Terraform does not attach an EC2 key pair and typically does not open SSH as configured.
- `ssh_allowed_cidr_blocks` — who may reach **TCP 22** (tighten in production; Railway has no single stable egress IP unless you add a fixed egress solution).

**After apply:**

- Output **`wireguard_public_ip`** (Elastic IP).
- Wait **2–5 minutes** for cloud-init to finish.

**Read SSM Parameter Store** (same region, paths written by cloud-init):

- `/vpn/server_public_key`
- `/vpn/endpoint` (e.g. `x.x.x.x:51820`)
- `/vpn/server_private_subnet`, `/vpn/listen_port` (reference)

Example (AWS CLI):

```bash
aws ssm get-parameter --name /vpn/server_public_key --query Parameter.Value --output text --region ap-south-1
aws ssm get-parameter --name /vpn/endpoint --query Parameter.Value --output text --region ap-south-1
```

## 2) Configure the API (environment)

Copy [`server/.env.example`](server/.env.example) to `server/.env` for local use. For production (e.g. **Railway**), set the same variables in the hosting dashboard.

| Variable | Notes |
|----------|--------|
| `MONGODB_URI` | Atlas connection string |
| `JWT_SECRET` | Long random string |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Single-line JSON string |
| `WG_ENDPOINT` | From SSM `/vpn/endpoint` |
| `WG_SERVER_PUBLIC_KEY` | From SSM `/vpn/server_public_key` |
| `VPN_SUBNET_CIDR` | Default `10.0.0.0/24` (must match infra; allocator expects `/24`) |
| `WG_LISTEN_PORT` | Usually `51820` |
| `WG_EC2_HOST` | Elastic IP (same host as endpoint) |
| `WG_EC2_USER` | `ubuntu` |
| `WG_EC2_PRIVATE_KEY` | PEM for the key whose **public** half is in Terraform |
| `WG_EC2_SKIP_HOST_VERIFY` | Set `1` if host key verification blocks SSH from your host (prefer proper known_hosts long-term) |
| `CRON_SECRET` | Optional; secures `POST /internal/usage-sync` |
| `USAGE_CRON_ENABLED` | Default on |

**Run locally:**

```bash
cd server
cp .env.example .env   # edit values
npm install
npm start
```

**Docker** (matches production):

```bash
cd server
docker build -t vpn-api .
docker run --env-file .env -p 3000:3000 vpn-api
```

Railway: connect the **GitHub repo** or deploy the **`server/`** service with [`server/Dockerfile`](server/Dockerfile); see [`server/railway.toml`](server/railway.toml).

## 3) Configure the Expo app

- [`app/app.json`](app/app.json) → `extra.apiUrl` (your public API base URL, no trailing slash).
- `extra.googleWebClientId` → Firebase **Web** client ID.
- Google Sign-In plugin: set real **`iosUrlScheme`** (reversed iOS client ID form from Firebase).
- Optional: [`app/.env.example`](app/.env.example) — `EXPO_PUBLIC_API_URL` overrides at build time if you use it.

```bash
cd app
npm install
npx expo start
```

**MVP VPN:** Connect screen shows a **QR code** and allows **sharing** the WireGuard config into the official **WireGuard** app. Native in-tunnel integration is a later step (`expo prebuild` / EAS — see [`app/eas.json`](app/eas.json)).

## 4) MongoDB Atlas

- Create a database user and use the SRV URI in `MONGODB_URI`.
- Network access: allow your API host (often `0.0.0.0/0` with a strong password for PaaS; tighten with peering/VPC if you graduate to that model).

## 5) Smoke tests

1. `GET /health` → `{"ok":true}`
2. App: Google sign-in → creates/loads user; `GET /api/auth/me` works with stored JWT
3. `GET /api/servers` returns the seeded India server (when DB is empty, seed uses env + `WG_*` values)
4. `POST /api/vpn/connect` returns `config` + `sessionId`; peer appears on EC2 (`sudo wg show wg0`)
5. After ~1 minute, `GET /api/vpn/usage` reflects updated bytes (if SSH + transfer dump succeed)

## CI/CD (optional)

- [`deploy-api.yml`](.github/workflows/deploy-api.yml) — verify server, optionally `railway up` when `RAILWAY_TOKEN` and `RAILWAY_SERVICE` are set
- [`deploy-infra.yml`](.github/workflows/deploy-infra.yml) — manual Terraform plan (needs AWS secrets)
- [`eas-build.yml`](.github/workflows/eas-build.yml) — optional EAS build when `EXPO_TOKEN` is set

## Operational notes

- If you **replace** the EC2 instance or **Elastic IP**, update SSM-backed values in the API env and ensure the **`Server`** document in MongoDB matches the new **host** and **publicKey** (or reset that collection so the default seed runs again on empty DB — see [`server/src/services/seedService.js`](server/src/services/seedService.js)).
- **UDP 51820** must be open to clients globally for WireGuard; **SSH** should be as restricted as your operational model allows.

## License

Private / proprietary — set as needed for your organization.
