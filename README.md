### SF Express Waybill Tracking Service (sf-demo)

A lightweight Node.js + Express + TypeScript service with a web UI for querying SF Express shipment tracking milestones (EXP_RECE_SEARCH_ROUTES), supporting response language selection (zh-CN, en) and client-side ascending/descending time sorting.
Features

    SF Open API Integration: Retrieves access tokens and queries waybill route
    milestones (acceptTime, acceptAddress, remark, opCode) across sandbox and
    production environments.

    Bilingual / Multi-language Query: Supports zh-CN (default), and en response
    languages.

    Frontend Validation & Sorting: Validates SF waybill prefix and 4-digit phone
    suffix on the client, caches fetched results, and toggles chronological
    sorting (asc / desc) without extra API requests.

    Nginx Reverse Proxy Ready: Designed to run on a local loopback port
    (127.0.0.1:3000) behind Nginx.


### .env
```properties
# Environment mode: "sandbox" or "prod"
SF_ENV=sandbox

# SF Open API Partner Credentials
SF_PARTNER_ID=your_partner_id

# Sandbox Configuration
SF_SANDBOX_URL=https://sfapi-sbox.sf-express.com/std/service
SF_SANDBOX_ACCESS_TOKEN_URL=https://sfapi-sbox.sf-express.com/oauth2/accessToken
SF_SANDBOX_CHECK_WORD=your_sandbox_check_word

# Production Configuration
SF_PROD_URL=https://sfapi.sf-express.com/std/service
SF_PROD_ACCESS_TOKEN_URL=https://sfapi.sf-express.com/oauth2/accessToken
SF_PROD_CHECK_WORD=your_prod_check_word

# Optional Server Settings
HOST=127.0.0.1
PORT=3000
```

### Local Development & Build

1. Install dependencies
```bash
  npm install
```
2. Build TypeScript to dist/
```bash
  npm run build
```

  Ensure tsconfig.json has "rootDir": "./src", "outDir": "./dist", and
  package.json has "type": "module".

3. Run the service
```bash
  node dist/app.js
```

### API Usage
POST /api/sf/track

Request Body (application/json)
```json
{
  "trackingNo": "SF1234567890",
  "phoneLast4": "1234",
  "lang": "zh-CN"
}
```

|Field|	Type|	Required|	Description|
|---|---|---|---|
|trackingNo|	string|	Yes|	SF waybill number (e.g., SF...)|
|phoneLast4|	string|	Yes|	Last 4 digits of sender or recipient phone number|
|lang|	string|	Yes	|Response language: "zh-CN" or "en" (defaults to "zh-CN")|

### TODO
1. success response, and field-describe
2. failed response, and field-describe
3. RBAC
4. ...
