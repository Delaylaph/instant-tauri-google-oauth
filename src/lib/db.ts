import { init } from '@instantdb/core';
import schema from '../../instant.schema';

// Initialize InstantDB client with typed schema
export const db = init({
    appId: import.meta.env.VITE_INSTANT_APP_ID as string,
    schema,
});

// Re-export types for convenience
export type { Schema } from '../../instant.schema';
