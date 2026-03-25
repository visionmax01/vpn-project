import dotenv from 'dotenv';

dotenv.config();

function required(name, fallback = undefined) {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') {
    throw new Error(`Missing required env: ${name}`);
  }
  return v;
}

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  mongoUri: required('MONGODB_URI'),
  jwtSecret: required('JWT_SECRET'),
  /** Optional until first Google auth call — required for POST /api/auth/google */
  firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',

  wgEndpoint: required('WG_ENDPOINT'),
  wgServerPublicKey: required('WG_SERVER_PUBLIC_KEY'),
  vpnSubnetCidr: process.env.VPN_SUBNET_CIDR || '10.0.0.0/24',
  wgListenPort: parseInt(process.env.WG_LISTEN_PORT || '51820', 10),

  wgEc2Host: required('WG_EC2_HOST'),
  wgEc2User: process.env.WG_EC2_USER || 'ubuntu',
  wgEc2PrivateKey: required('WG_EC2_PRIVATE_KEY').replace(/\\n/g, '\n'),

  defaultServerName: process.env.DEFAULT_SERVER_NAME || 'India Server',
  defaultServerCountry: process.env.DEFAULT_SERVER_COUNTRY || 'India',
  defaultServerFlag: process.env.DEFAULT_SERVER_FLAG || '🇮🇳',

  usageCronEnabled: process.env.USAGE_CRON_ENABLED !== 'false',
  cronSecret: process.env.CRON_SECRET || '',
};
