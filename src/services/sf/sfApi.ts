/**
 * @file SF Express route tracking client for querying via SF Open API.
 * @author Leon
 */

import { createHash, randomUUID } from 'node:crypto';
import 'dotenv/config';

/**
 * Runtime configuration for SF Express API endpoints and credentials.
 */
interface SfConfig {
  apiUrl: string;
  tokenUrl: string;
  partnerId: string;
  checkWord: string;
}

/**
 * Single shipment tracking milestone returned by SF Express.
 */
export interface RouteItem {
  acceptTime: string;
  acceptAddress: string;
  remark: string;
  opCode: string;
}

/**
 * Supported response language codes for SF Express route queries.
 */
export type ResLang = 'zh-CN' | 'zh-TW' | 'zh-MO' | 'zh-HK' | 'en';

/**
 * Response payload structure for the SF Express access token endpoint.
 */
interface SfTokenResponse {
  apiResultCode: string;
  apiErrorMsg?: string;
  accessToken?: string;
  expiresIn?: number;
}

/**
 * Outer response envelope returned by SF Express standard service endpoint.
 */
interface SfServiceResponse {
  apiResultCode: string;
  apiErrorMsg?: string;
  apiResultData?: string;
}

/**
 * Inner route response payload parsed from `apiResultData`.
 */
interface SfRouteResultData {
  success?: boolean;
  errorMsg?: string;
  msgData?: {
    routeResps?: Array<{
      reasonCode?: string;
      reasonRemark?: string;
      routes?: RouteItem[];
    }>;
  };
}

const isProd = process.env.SF_ENV === 'prod';

// Resolve environment-specific endpoints and credentials from environment variables
const config: SfConfig = isProd
  ? {
      apiUrl: process.env.SF_PROD_URL ?? '',
      tokenUrl: process.env.SF_PROD_ACCESS_TOKEN_URL ?? '',
      partnerId: process.env.SF_PARTNER_ID ?? '',
      checkWord: process.env.SF_PROD_CHECK_WORD ?? '',
    }
  : {
      apiUrl: process.env.SF_SANDBOX_URL ?? '',
      tokenUrl: process.env.SF_SANDBOX_ACCESS_TOKEN_URL ?? '',
      partnerId: process.env.SF_PARTNER_ID ?? '',
      checkWord: process.env.SF_SANDBOX_CHECK_WORD ?? '',
    };

/**
 * Generates the Base64-encoded MD5 signature for SF Express standard requests.
 *
 * Replaces `%20` with `+` to match Java's `URLEncoder.encode(raw, "UTF-8")` behavior
 * expected by SF Express signature verification.
 */
export function signSfMessage(msgData: string, timestamp: string, checkWord: string): string {
  const raw = `${msgData}${timestamp}${checkWord}`;
  // Convert encoded spaces (%20) to '+' to match Java URLEncoder behavior
  const encoded = encodeURIComponent(raw).replace(/%20/g, '+');

  return createHash('md5').update(encoded, 'utf8').digest('base64');
}

/**
 * Requests an access token from SF Express authentication endpoint.
 *
 * TODO: Add in-memory or distributed token caching with expiration buffer (typically ~2 hours).
 */
async function getAccessToken(): Promise<SfTokenResponse> {
  if (!config.tokenUrl) {
    throw new Error('SF access token URL is not configured');
  }

  if (!config.partnerId || !config.checkWord) {
    throw new Error('SF partner credentials are not configured');
  }

  const body = new URLSearchParams({
    partnerID: config.partnerId,
    secret: config.checkWord,
    grantType: 'password',
  });

  const res = await fetch(config.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`SF token HTTP request failed with status ${res.status}`);
  }

  const json = (await res.json()) as SfTokenResponse;
  if (json.apiResultCode !== 'A1000' || !json.accessToken) {
    throw new Error(
      `SF token request failed [${json.apiResultCode}]: ${json.apiErrorMsg ?? 'missing accessToken'}`
    );
  }

  return json;
}

/**
 * Queries status.
 *
 * @param trackingNumber - SF waybill number.
 * @param phoneLast4 - Last four digits of sender or recipient phone number for verification.
 * @param lang - Requested response language.
 * @returns List of tracking route items ordered as returned by SF Express.
 */
export async function queryTrack(
  trackingNumber: string,
  phoneLast4: string,
  lang: ResLang | string = 'zh-CN'
): Promise<RouteItem[]> {
  if (!config.apiUrl) {
    throw new Error('SF API URL is not configured');
  }

  const timestamp = Date.now().toString();
  const msgData = JSON.stringify({
    language: lang,
    trackingType: 1, // 1 = query by waybill number
    trackingNumber: [trackingNumber],
    methodType: 1, // 1 = standard route details
    checkPhoneNo: phoneLast4,
  });

  const tokenResp = await getAccessToken();
  const accessToken = tokenResp.accessToken as string;

  const body = new URLSearchParams({
    partnerID: config.partnerId,
    requestID: randomUUID(),
    serviceCode: 'EXP_RECE_SEARCH_ROUTES',
    timestamp,
    accessToken,
    msgData,
  });

  const res = await fetch(config.apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`SF route HTTP request failed with status ${res.status}`);
  }

  const json = (await res.json()) as SfServiceResponse;
  if (json.apiResultCode !== 'A1000') {
    throw new Error(
      `SF API error [${json.apiResultCode}]: ${json.apiErrorMsg ?? 'unknown error'}`
    );
  }

  const parsed = JSON.parse(json.apiResultData || '{}') as SfRouteResultData;
  if (!parsed.success) {
    throw new Error(`SF business error: ${parsed.errorMsg ?? 'request unsuccessful'}`);
  }

  // Extract route milestones from the first waybill response entry
  const routeResps = parsed.msgData?.routeResps ?? [];
  const primaryResp = routeResps[0];

  if (primaryResp?.reasonCode) {
    throw new Error(
      `SF route query rejected [${primaryResp.reasonCode}]: ${primaryResp.reasonRemark ?? 'no detail'}`
    );
  }

  return primaryResp?.routes ?? [];
}
