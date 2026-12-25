export type StorageProviderId =
  | 'firestore'
  | 'postgres'
  | 'supabase'
  | 's3_minio'
  | 'mongodb'
  | 'local';

export interface StorageProviderMeta {
  id: StorageProviderId;
  name: string;
  category: 'Managed NoSQL' | 'Relational SQL' | 'Object Vault' | 'Document DB' | 'Local Sandbox';
  bestFor: string;
  envHint: string;
}

export const STORAGE_PROVIDERS: StorageProviderMeta[] = [
  {
    id: 'firestore',
    name: 'Firebase Firestore',
    category: 'Managed NoSQL',
    bestFor: 'Default real-time records, auth, and security rules across devices.',
    envHint: 'firebase-applet-config.json',
  },
  {
    id: 'postgres',
    name: 'PostgreSQL / Cloud SQL',
    category: 'Relational SQL',
    bestFor: 'Strict enterprise SOR compliance, payroll joins, and SQL reporting.',
    envHint: 'DATABASE_URL=postgres://user:pass@host:5432/humios',
  },
  {
    id: 'supabase',
    name: 'Supabase (Postgres + Storage)',
    category: 'Relational SQL',
    bestFor: 'Open-source SQL database plus encrypted payslip & ID buckets.',
    envHint: 'SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY',
  },
  {
    id: 's3_minio',
    name: 'AWS S3 / Self-hosted MinIO',
    category: 'Object Vault',
    bestFor: 'Encrypted binary storage for resumes, payslips, tax forms, and videos.',
    envHint: 'S3_ENDPOINT + S3_BUCKET + S3_ACCESS_KEY',
  },
  {
    id: 'mongodb',
    name: 'MongoDB / DocumentDB',
    category: 'Document DB',
    bestFor: 'Flexible candidate profiles, digital footprints, and audit events.',
    envHint: 'MONGODB_URI=mongodb://host:27017/humios',
  },
  {
    id: 'local',
    name: 'Browser Local Storage',
    category: 'Local Sandbox',
    bestFor: 'Offline demos, air-gapped testing, and QA with zero backend setup.',
    envHint: 'No credentials required (device-local only)',
  },
];

const KEY_DB = 'humios_sor_db_provider';
const KEY_BLOB = 'humios_sor_blob_provider';

export interface ActiveStorageConfig {
  databaseProvider: StorageProviderId;
  documentVaultProvider: StorageProviderId;
}

export function loadStorageConfig(): ActiveStorageConfig {
  try {
    const db = (localStorage.getItem(KEY_DB) as StorageProviderId) || 'firestore';
    const blob = (localStorage.getItem(KEY_BLOB) as StorageProviderId) || 's3_minio';
    return {
      databaseProvider: STORAGE_PROVIDERS.some((p) => p.id === db) ? db : 'firestore',
      documentVaultProvider: STORAGE_PROVIDERS.some((p) => p.id === blob) ? blob : 's3_minio',
    };
  } catch {
    return { databaseProvider: 'firestore', documentVaultProvider: 's3_minio' };
  }
}

export function saveStorageConfig(config: ActiveStorageConfig): void {
  try {
    localStorage.setItem(KEY_DB, config.databaseProvider);
    localStorage.setItem(KEY_BLOB, config.documentVaultProvider);
  } catch {
    // Ignore storage errors
  }
}
